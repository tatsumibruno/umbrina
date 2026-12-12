import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const scripts = fileURLToPath(new URL('../scripts/', import.meta.url));
function command(cwd, executable, args, ok = true) {
  const result = spawnSync(executable, args, { cwd, encoding: 'utf8', timeout: 30000 });
  if (ok) assert.equal(result.status, 0, result.stderr + result.stdout);
  return result;
}
function git(cwd, ...args) { return command(cwd, 'git', args).stdout.trim(); }
function cli(cwd, ...args) { return command(cwd, 'python3', [join(scripts, 'workflow.py'), ...args]); }
function reject(cwd, ...args) {
  const result = command(cwd, 'python3', [join(scripts, 'workflow.py'), ...args], false);
  assert.notEqual(result.status, 0); return result.stderr;
}
function preview(cwd, ...args) {
  return JSON.parse(command(cwd, 'python3', [join(scripts, 'preview.py'), ...args]).stdout);
}
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'umbrina-workflow-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.name', 'Workflow Test');
  git(root, 'config', 'user.email', 'workflow@example.invalid');
  mkdirSync(join(root, 'src'));
  writeFileSync(join(root, '.gitignore'), '.worktrees/\n');
  writeFileSync(join(root, '.nojekyll'), '');
  writeFileSync(join(root, 'index.html'), '<p>fixture</p>');
  writeFileSync(join(root, 'src/a.js'), 'const valid = true;\n');
  writeFileSync(join(root, 'src/z.js'), 'const alsoValid = true;\n');
  writeFileSync(join(root, 'sw.js'), "const CORE = ['./', 'index.html', 'src/a.js', 'src/z.js'];\n");
  commit(root); return root;
}
function commit(root) { git(root, 'add', '.'); git(root, 'commit', '-qm', 'Fixture change'); }
function prepare(root, role = 'design') {
  return JSON.parse(cli(root, 'prepare', '42', 'stage', '--role', role).stdout);
}

test('sequential roles reuse the same worktree and branch after handoff', t => {
  const root = fixture(t); const design = prepare(root);
  assert.equal(git(root, 'branch', '--show-current'), 'main');
  assert.equal(prepare(root).path, design.path);
  assert.match(reject(root, 'prepare', '42', 'stage', '--role', 'developer'), /owned by design/);
  cli(design.path, 'handoff', '42', '--from', 'design', '--to', 'developer',
    '--summary', 'Assets ready', '--evidence', 'Visual inspection', '--next', 'Implement');
  assert.equal(prepare(root, 'developer').path, design.path);
});

test('prepare refuses dirty reused worktrees without discarding edits', t => {
  const root = fixture(t); const work = prepare(root);
  writeFileSync(join(work.path, 'notes.txt'), 'keep me');
  assert.match(reject(root, 'prepare', '42', 'stage', '--role', 'design'), /dirty/);
  assert.equal(readFileSync(join(work.path, 'notes.txt'), 'utf8'), 'keep me');
});

test('parallel branches inherit the contract and keep separate worktrees', t => {
  const root = fixture(t); const parent = prepare(root, 'pm');
  writeFileSync(join(parent.path, 'contract.txt'), 'agreed'); commit(parent.path);
  for (const part of ['design', 'dev']) {
    const child = JSON.parse(cli(root, 'prepare', '42', 'stage', '--role', part === 'dev' ? 'developer' : part,
      '--part', part, '--base', parent.branch).stdout);
    assert.equal(readFileSync(join(child.path, 'contract.txt'), 'utf8'), 'agreed');
    assert.notEqual(child.path, parent.path);
  }
});

test('syntax verification catches an invalid second file', t => {
  const root = fixture(t);
  writeFileSync(join(root, 'src/z.js'), 'const broken = ;');
  assert.match(reject(root, 'check', '--static-only'), /z.js/);
});

test('CORE rejects missing entries and missing src coverage', t => {
  const root = fixture(t);
  writeFileSync(join(root, 'src/new.js'), 'const added = true;');
  assert.match(reject(root, 'check', '--static-only'), /src\/new.js/);
  rmSync(join(root, 'src/new.js'));
  writeFileSync(join(root, 'sw.js'), "const CORE = ['./', 'missing.js', 'src/a.js', 'src/z.js'];");
  assert.match(reject(root, 'check', '--static-only'), /missing.js/);
});

test('handoff refuses partial, failed, dirty and outdated verification', t => {
  const root = fixture(t); const { path } = prepare(root, 'developer');
  const args = ['handoff', '42', '--from', 'developer', '--to', 'pm', '--summary', 'Implemented',
    '--evidence', 'Browser smoke passed', '--next', 'Acceptance'];
  cli(path, 'check', '--static-only');
  assert.match(reject(path, ...args), /verification/);
  cli(path, 'check');
  writeFileSync(join(path, 'notes.txt'), 'uncommitted');
  assert.match(reject(path, ...args), /dirty/);
  commit(path);
  assert.match(reject(path, ...args), /verification/);
  cli(path, 'check');
  assert.match(cli(path, ...args).stdout, /result: handoff pm/);
  cli(path, 'check', '--static-only');
  assert.match(reject(path, ...args), /verification/);
});

test('a failing Node test blocks full verification', t => {
  const root = fixture(t);
  mkdirSync(join(root, 'tests'));
  writeFileSync(join(root, 'tests/failure.test.mjs'), "import test from 'node:test'; test('fails', () => { throw Error('regression'); });");
  commit(root);
  assert.match(reject(root, 'check'), /regression|tests failed/);
});

test('preview start repeats safely and stop cannot stop another worktree', async t => {
  const root = fixture(t); const { path } = prepare(root);
  try {
    const first = preview(root, 'start');
    const second = preview(path, 'start');
    assert.notEqual(first.url, second.url);
    assert.equal(preview(root, 'start').url, first.url);
    assert.equal((await (await fetch(first.url + '/__umbrina_preview')).json()).root, resolve(root));
    const denied = await fetch(first.url + '/__umbrina_stop', { method: 'POST' });
    assert.equal(denied.status, 403);
    preview(path, 'stop');
    assert.equal((await fetch(first.url)).status, 200);
    assert.equal(preview(path, 'stop').running, false);
  } finally {
    preview(root, 'stop');
    preview(path, 'stop');
  }
});

test('preview refuses an occupied port and preserves the unrelated server', async t => {
  const root = fixture(t);
  const server = net.createServer(socket => socket.end());
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const result = command(root, 'python3', [join(scripts, 'preview.py'), 'start', '--port', String(server.address().port)], false);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Address already in use/);
  assert.equal(server.listening, true);
});

test('handoff retries reproduce the same block and lead returns require the recorded commit', t => {
  const root = fixture(t); const { path, commit: sha } = prepare(root, 'pm');
  const args = ['handoff', '42', '--from', 'pm', '--to', 'lead', '--summary', 'Contract ready',
    '--evidence', 'Criteria defined', '--next', 'Route to developer'];
  const first = cli(path, ...args).stdout;
  assert.equal(cli(path, ...args).stdout, first);
  assert.match(reject(root, 'prepare', '42', 'stage', '--role', 'developer'), /awaits lead/);
  assert.equal(JSON.parse(cli(root, 'prepare', '42', 'stage', '--role', 'developer', '--resume-from', sha).stdout).path, path);
});

test('parallel subtask ID is distinct from the parent branch ID', t => {
  const root = fixture(t); const parent = prepare(root, 'pm');
  const child = JSON.parse(cli(root, 'prepare', '42', 'stage', '--part', 'design', '--task-id', '43',
    '--role', 'design', '--base', parent.branch).stdout);
  assert.match(cli(child.path, 'handoff', '43', '--from', 'design', '--to', 'lead',
    '--summary', 'Assets ready', '--evidence', 'Image inspection', '--next', 'Integrate parent 42').stdout, /GTD #43/);
});

test('release check refuses unrelated or changed approved versions', t => {
  const root = fixture(t); const task = prepare(root, 'developer');
  writeFileSync(join(task.path, 'feature.txt'), 'ready'); commit(task.path);
  const approved = git(task.path, 'rev-parse', 'HEAD');
  git(root, 'merge', '--no-ff', task.branch, '-m', 'Merge approved task');
  cli(root, 'check');
  assert.equal(JSON.parse(cli(root, 'release-check', approved).stdout).publishable, true);
  writeFileSync(join(root, 'unexpected.txt'), 'not reviewed'); commit(root);
  cli(root, 'check');
  assert.match(reject(root, 'release-check', approved), /approved/);
});
