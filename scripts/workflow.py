#!/usr/bin/env python3
"""Local verification helper: syntax, PWA paths, CDN pins and the Node test suite. No network or git writes."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys


def run(*args, cwd=None):
    result = subprocess.run(args, cwd=cwd, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip() or f'{args[0]} failed')
    return result.stdout.strip()


def git(*args, cwd=None):
    return run('git', *args, cwd=cwd)


def root():
    return Path(git('rev-parse', '--show-toplevel')).resolve()


def metadata(repo):
    directory = Path(git('rev-parse', '--absolute-git-dir', cwd=repo)) / 'umbrina-workflow'
    directory.mkdir(exist_ok=True)
    return directory


def read_json(path):
    return json.loads(path.read_text()) if path.exists() else {}


def save_json(path, value):
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(value, indent=2) + '\n')
    temporary.replace(path)


def clean(repo):
    if git('status', '--porcelain', '--untracked-files=all', cwd=repo):
        raise RuntimeError(f'dirty worktree: {repo}; commit or preserve your changes before continuing')


def identity(repo):
    return {'branch': git('branch', '--show-current', cwd=repo),
            'commit': git('rev-parse', 'HEAD', cwd=repo)}


def static_checks(repo):
    version = run('node', '--version')
    if int(version.lstrip('v').split('.')[0]) < 22:
        raise RuntimeError('Node 22 or newer is required')
    for path in sorted(repo.joinpath('src').rglob('*.js')) + [repo / 'sw.js']:
        run('node', '--check', str(path))
    if not (repo / '.nojekyll').is_file():
        raise RuntimeError('missing .nojekyll')
    sw = (repo / 'sw.js').read_text()
    match = re.search(r'const CORE\s*=\s*\[([\s\S]*?)\];', sw)
    if not match:
        raise RuntimeError('cannot inspect CORE: expected a literal array in sw.js')
    core = re.findall(r"['\"]([^'\"]+)['\"]", match[1])
    for entry in core:
        if entry.startswith('https://'):
            continue
        target = (repo / entry).resolve()
        if entry.startswith('/') or not target.is_relative_to(repo) or not target.exists():
            raise RuntimeError(f'CORE has an invalid or missing path: {entry}')
    for path in sorted((repo / 'src').rglob('*')):
        if path.is_file() and path.suffix in ('.js', '.css') and path.relative_to(repo).as_posix() not in core:
            raise RuntimeError(f'CORE does not cover {path.relative_to(repo)}')
    html = (repo / 'index.html').read_text()
    three = re.search(r'"three"\s*:\s*"([^"]+)"', html)
    if three and (three[1] not in core or not re.search(r'three@\d+\.\d+\.\d+/', three[1])):
        raise RuntimeError('three CDN must be pinned and present in CORE')
    mp_pattern = r'https://cdn\.jsdelivr\.net/npm/@mediapipe/tasks-vision@[^\s\'"`]+'
    sw_mp = re.findall(mp_pattern, sw)
    for name in ('pose.js', 'pose-worker.js'):
        path = repo / 'src' / name
        if path.exists():
            sources = re.findall(mp_pattern, path.read_text())
            if not sources or sources != sw_mp or not all(re.search(r'@\d+\.\d+\.\d+$', url) for url in sources):
                raise RuntimeError(f'MediaPipe CDN mismatch or unpinned version in {name} / sw.js')


def verify(args):
    repo = root()
    receipt = metadata(repo) / 'verification.json'
    receipt.unlink(missing_ok=True)
    if not args.static_only:
        clean(repo)
    before = identity(repo)
    static_checks(repo)
    if args.static_only:
        return {'verified': False, 'checks': 'syntax, CORE, CDN; no full verification receipt'}
    # stdout stays machine-readable; detailed suite evidence is in the worktree Git directory.
    env = {key: value for key, value in os.environ.items() if key != 'NODE_TEST_CONTEXT'}
    result = subprocess.run(['node', '--test'], cwd=repo, capture_output=True, text=True, env=env)
    log = metadata(repo) / 'tests.log'
    log.write_text(result.stdout + result.stderr)
    if result.returncode:
        raise RuntimeError(f'Node tests failed; see {log}\n{(result.stdout + result.stderr)[-4000:]}')
    clean(repo)
    if identity(repo) != before:
        raise RuntimeError('commit changed during verification; rerun')
    data = {**before, 'checks': 'syntax, CORE, CDN, node --test', 'log': str(log)}
    save_json(receipt, data)
    return {'verified': True, **data}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    check_parser = sub.add_parser('check', help='verify a clean commit; commit locally before running')
    check_parser.add_argument('--static-only', action='store_true', help='inspect edits without issuing verified evidence')
    check_parser.set_defaults(action=verify)
    args = parser.parse_args()
    try:
        data = args.action(args)
        if data is not None:
            print(json.dumps(data, indent=2))
    except (RuntimeError, OSError, ValueError, KeyError) as error:
        print(f'workflow: {error}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
