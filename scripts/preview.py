#!/usr/bin/env python3
"""Identified localhost previews, isolated per worktree, with authenticated shutdown."""
import argparse
import fcntl
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import threading
import time
from urllib.error import URLError
from urllib.request import Request, urlopen

sys.dont_write_bytecode = True

from workflow import identity, metadata, read_json, root, save_json


def request(state, stop=False):
    endpoint = '/__umbrina_stop' if stop else '/__umbrina_preview'
    req = Request(state['url'] + endpoint, method='POST' if stop else 'GET',
                  headers={'X-Umbrina-Token': state['token']})
    with urlopen(req, timeout=1) as response:
        return json.load(response)


def live(state):
    if not state:
        return False
    try:
        response = request(state)
        return response.get('instance') == state['instance'] and response.get('root') == state['root']
    except (OSError, ValueError, KeyError, URLError):
        return False


def serve(args):
    repo = Path(args.root).resolve()
    state_path = Path(args.state)
    state = {'root': str(repo), **identity(repo), 'instance': secrets.token_hex(16),
             'token': secrets.token_hex(32)}

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def end_headers(self):
            self.send_header('Cache-Control', 'no-store')
            super().end_headers()

        def reply(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path == '/__umbrina_preview':
                self.reply(200, {k: v for k, v in state.items() if k != 'token'})
            else:
                super().do_GET()

        def do_POST(self):
            if self.path != '/__umbrina_stop':
                self.reply(404, {'error': 'unknown endpoint'})
            elif not secrets.compare_digest(self.headers.get('X-Umbrina-Token', ''), state['token']):
                self.reply(403, {'error': 'invalid preview token'})
            else:
                self.reply(200, {'stopping': True})
                threading.Thread(target=server.shutdown, daemon=True).start()

    with ThreadingHTTPServer(('127.0.0.1', args.port), partial(Handler, directory=str(repo))) as server:
        state['url'] = f'http://127.0.0.1:{server.server_port}'
        save_json(state_path, state)
        server.serve_forever(poll_interval=0.05)
    # The controller owns state cleanup, avoiding races with a later start.


def control(args):
    repo = root()
    directory = metadata(repo)
    state_path = directory / 'preview.json'
    with (directory / 'preview.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        state = read_json(state_path)
        running = live(state)
        if args.command == 'stop':
            if running:
                request(state, stop=True)
                for _ in range(50):
                    if not live(state):
                        break
                    time.sleep(0.05)
                else:
                    raise RuntimeError('preview did not stop; state preserved')
            state_path.unlink(missing_ok=True)
            return {'running': False}
        if args.command == 'status':
            return {'running': running, **({k: v for k, v in state.items() if k != 'token'} if state else {})}
        if running:
            if state['root'] != str(repo) or any(state[k] != identity(repo)[k] for k in ('branch', 'commit')):
                raise RuntimeError('preview belongs to an older commit; stop and start it again')
            return {'running': True, **{k: v for k, v in state.items() if k != 'token'}}
        state_path.unlink(missing_ok=True)
        log_path = directory / 'preview.log'
        with log_path.open('w') as log:
            process = subprocess.Popen([sys.executable, str(Path(__file__).resolve()), '_serve',
                                        '--root', str(repo), '--state', str(state_path), '--port', str(args.port)],
                                       stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                                       start_new_session=True, close_fds=True)
        for _ in range(100):
            state = read_json(state_path)
            if live(state):
                return {'running': True, **{k: v for k, v in state.items() if k != 'token'}}
            if process.poll() is not None:
                raise RuntimeError(f'preview failed to start: {log_path.read_text().strip()}')
            time.sleep(0.05)
        process.terminate()
        process.wait(timeout=3)
        raise RuntimeError(f'preview startup timed out; see {log_path}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    start = sub.add_parser('start')
    start.add_argument('--port', type=int, default=0, help='0 chooses an available dedicated port')
    sub.add_parser('status')
    sub.add_parser('stop')
    child = sub.add_parser('_serve', help=argparse.SUPPRESS)
    child.add_argument('--port', type=int, required=True)
    child.add_argument('--root', required=True)
    child.add_argument('--state', required=True)
    args = parser.parse_args()
    try:
        if args.command == '_serve':
            serve(args)
        else:
            print(json.dumps(control(args), indent=2))
    except (RuntimeError, OSError, ValueError, KeyError) as error:
        print(f'preview: {error}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
