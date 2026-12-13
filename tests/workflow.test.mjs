import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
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
function worktree(root) {
  const path = join(root, '.worktrees', 'other');
  git(root, 'worktree', 'add', '-q', '-b', 'feature/other', path);
  return { path };
}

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

test('a failing Node test blocks full verification', t => {
  const root = fixture(t);
  mkdirSync(join(root, 'tests'));
  writeFileSync(join(root, 'tests/failure.test.mjs'), "import test from 'node:test'; test('fails', () => { throw Error('regression'); });");
  commit(root);
  assert.match(reject(root, 'check'), /regression|tests failed/);
});

test('preview start repeats safely and stop cannot stop another worktree', async t => {
  const root = fixture(t); const { path } = worktree(root);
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
