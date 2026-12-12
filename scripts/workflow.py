#!/usr/bin/env python3
"""Local workflow helpers. No board, network, merge, push or cleanup operations."""
import argparse
import fcntl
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


def check_id(value):
    if not re.fullmatch(r'[1-9][0-9]*', value):
        raise argparse.ArgumentTypeError('task ID must be a positive integer')
    return value


def prepare(args):
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', args.slug):
        raise RuntimeError('slug must contain lowercase words separated by hyphens')
    repo = root()
    common = Path(git('rev-parse', '--path-format=absolute', '--git-common-dir'))
    # Serialize preparation across roles, including branch/worktree creation.
    with (common / 'umbrina-prepare.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        entries = [dict(line.split(' ', 1) for line in item.splitlines() if ' ' in line)
                   for item in git('worktree', 'list', '--porcelain').split('\n\n')]
        primary = Path(entries[0]['worktree'])
        if not primary.is_dir():
            raise RuntimeError('primary worktree is unavailable; run inside the same host/container namespace')
        task_id = args.task_id or args.id
        suffix = f'-{args.part}' if args.part else ''
        branch = f'gtd/{args.id}-{args.slug}{suffix}'
        existing = next((entry for entry in entries if entry.get('branch') == f'refs/heads/{branch}'), None)
        path = Path(existing['worktree']) if existing else primary / '.worktrees' / f'{args.id}{suffix}'
        if path == primary:
            raise RuntimeError('task branch occupies the primary checkout; keep it on main')
        if existing and not path.is_dir():
            raise RuntimeError('branch is occupied in another environment; do not prune or force it')
        if not existing:
            ignored = subprocess.run(['git', 'check-ignore', '-q', '.worktrees/'], cwd=primary)
            if ignored.returncode:
                raise RuntimeError('add .worktrees/ to the primary checkout ignore rules before preparing a task')
            if path.exists():
                raise RuntimeError(f'worktree destination already exists: {path}')
            exists = subprocess.run(['git', 'show-ref', '--verify', '--quiet', f'refs/heads/{branch}'], cwd=repo)
            if exists.returncode == 0:
                git('worktree', 'add', str(path), branch, cwd=repo)
            else:
                base = git('rev-parse', '--verify', '--end-of-options', args.base + '^{commit}', cwd=repo)
                git('worktree', 'add', '-b', branch, str(path), base, cwd=repo)
        clean(path)
        state_path = metadata(path) / 'task.json'
        state = read_json(state_path)
        if state and (state['id'] != task_id or state['branch'] != branch):
            raise RuntimeError('worktree belongs to a different task')
        if state.get('owner') not in (None, args.role):
            raise RuntimeError(f"worktree owned by {state['owner']}; request an explicit handoff")
        if state.get('next') not in (None, args.role):
            if state.get('next') not in ('lead', 'person', 'review') or args.resume_from != state.get('commit') or args.resume_from != identity(path)['commit']:
                raise RuntimeError(f"worktree awaits {state['next']}; lead must reconcile the handoff first (use --resume-from with its exact commit)")
        state.update(id=task_id, parent=args.id, branch=branch, owner=args.role, next=None)
        save_json(state_path, state)
        return {'path': str(path), **identity(path), 'owner': args.role}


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


def handoff(args):
    repo = root()
    with (metadata(repo) / 'handoff.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        clean(repo)
        current = identity(repo)
        path = metadata(repo) / 'task.json'
        state = read_json(path)
        if state.get('id') != args.id or state.get('branch') != current['branch']:
            raise RuntimeError('task ID does not match the prepared task branch')
        signature = [args.sender, args.to, args.summary, args.evidence, args.next, current['commit']]
        retry = state.get('owner') is None and state.get('signature') == signature
        if state.get('owner') != args.sender and not retry:
            raise RuntimeError('prepare this task for the sending role before handing it off')
        receipt = read_json(metadata(repo) / 'verification.json')
        needs_checks = args.sender == 'developer' or args.to == 'review'
        if needs_checks and any(receipt.get(key) != current[key] for key in ('branch', 'commit')):
            raise RuntimeError('full verification for this commit is missing or outdated; run check')
        if retry:
            print(state['last_handoff'])
            return
        if args.to == 'review' and args.sender != 'pm':
            raise RuntimeError('only PM acceptance can send a whole task to review')
        for text in (args.summary, args.evidence, args.next):
            if '\n' in text or '\r' in text:
                raise RuntimeError('handoff fields must be single lines')
        result = 'done' if args.to == 'review' else ('ask' if args.to == 'person' else f'handoff {args.to}')
        lines = [f'GTD #{args.id}', f'result: {result}',
                 f"branch: {current['branch']} @ {current['commit']}", f'summary: {args.summary}',
                 f'evidence: {args.evidence}' + (f"; {receipt['checks']}" if needs_checks else '')]
        if args.to not in ('review', 'person'):
            if not args.next:
                raise RuntimeError('--next is required for a handoff')
            lines.append(f'next: {args.next}')
        block = '\n'.join(lines)
        # The lead/PM must explicitly route the next turn. No terminal is messaged here.
        state.update(owner=None, next=args.to, last_handoff=block, commit=current['commit'], signature=signature)
        save_json(path, state)
        print(block)


def release_check(args):
    repo = root()
    clean(repo)
    current = identity(repo)
    approved = git('rev-parse', '--verify', '--end-of-options', args.approved + '^{commit}')
    if current['branch'] != 'main':
        raise RuntimeError('release check must run on main after the approved local merge')
    parents = git('rev-list', '--parents', '-n', '1', 'HEAD').split()[1:]
    matches = current['commit'] == approved or (len(parents) == 2 and parents[1] == approved)
    if not matches or git('rev-parse', 'HEAD^{tree}') != git('rev-parse', approved + '^{tree}'):
        raise RuntimeError('main differs from the approved version; review the integrated candidate again')
    receipt = read_json(metadata(repo) / 'verification.json')
    if any(receipt.get(key) != current[key] for key in ('branch', 'commit')):
        raise RuntimeError('full verification of main is required before publication')
    return {'publishable': True, 'approved': approved, **current,
            'note': 'Version checks only. The lead must separately verify recorded publication authorization.'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    prepare_parser = sub.add_parser('prepare', help='create/reuse a task worktree without switching the primary checkout')
    prepare_parser.add_argument('id', type=check_id)
    prepare_parser.add_argument('slug')
    prepare_parser.add_argument('--role', choices=['pm', 'design', 'developer'], required=True)
    prepare_parser.add_argument('--part', choices=['design', 'dev'])
    prepare_parser.add_argument('--base', default='main')
    prepare_parser.add_argument('--task-id', type=check_id, help='board subtask ID; positional ID remains the parent')
    prepare_parser.add_argument('--resume-from', help='exact handoff commit explicitly routed back by the lead')
    prepare_parser.set_defaults(action=prepare)
    check_parser = sub.add_parser('check', help='verify a clean commit; commit locally before running')
    check_parser.add_argument('--static-only', action='store_true', help='inspect edits without issuing verified evidence')
    check_parser.set_defaults(action=verify)
    handoff_parser = sub.add_parser('handoff', help='print a GTD block and release ownership to the named role')
    handoff_parser.add_argument('id', type=check_id)
    handoff_parser.add_argument('--from', dest='sender', choices=['pm', 'design', 'developer'], required=True)
    handoff_parser.add_argument('--to', choices=['pm', 'design', 'developer', 'lead', 'review', 'person'], required=True)
    handoff_parser.add_argument('--summary', required=True)
    handoff_parser.add_argument('--evidence', required=True)
    handoff_parser.add_argument('--next', default='')
    handoff_parser.set_defaults(action=handoff)
    release_parser = sub.add_parser('release-check', help='check main matches the approved version; never pushes')
    release_parser.add_argument('approved')
    release_parser.set_defaults(action=release_check)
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
