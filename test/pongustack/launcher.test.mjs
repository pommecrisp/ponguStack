import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runtimeEnv, openTaskWindow } from '../../bin/pongustack.mjs';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

test('reopening a task window authenticates locally and rejects an unexpected navigation target', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pongustack task window '));
  let unexpected = false;
  const server = createServer((req, res) => {
    assert.equal(req.method, 'POST');
    assert.equal(req.url, '/welcome/open');
    assert.equal(req.headers.authorization, 'Bearer fixture-secret');
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ url: unexpected ? 'https://example.com/welcome' :
      `http://127.0.0.1:${server.address().port}/welcome#task-session=${'a'.repeat(64)}` }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const state = join(dir, 'browse.json');
    writeFileSync(state, JSON.stringify({ port: server.address().port, token: 'fixture-secret' }));
    let visited;
    assert.equal(await openTaskWindow({ BROWSE_STATE_FILE: state }, url => { visited = url; return 0; }), 0);
    assert.match(visited, /\/welcome#task-session=a{64}$/);
    unexpected = true;
    await assert.rejects(openTaskWindow({ BROWSE_STATE_FILE: state }, () => assert.fail('must not navigate')), /Invalid task window address/);
  } finally { await new Promise(resolve => server.close(resolve)); rmSync(dir, { recursive: true, force: true }); }
});

test('browser state stays isolated across project directories with spaces', () => {
  const a = runtimeEnv({ PATH: 'existing' }, resolve('fixture project A'));
  const b = runtimeEnv({ PATH: 'existing' }, resolve('fixture project B'));
  assert.notEqual(a.BROWSE_STATE_FILE, b.BROWSE_STATE_FILE);
  assert.equal(a.BROWSE_STATE_FILE, join(resolve('fixture project A'), '.pongustack', 'browse.json'));
  assert.equal(a.GSTACK_HOME, a.GSTACK_STATE_ROOT);
  assert.equal(a.PONGUSTACK_BROWSER_RUNTIME, 'node');
  assert.match(a.GSTACK_HOME, /\.pongustack$/);
  assert.ok(a.PATH.endsWith('existing'));
});

test('explicit state and Chromium paths survive without shell interpolation', () => {
  const env = runtimeEnv({ PONGUSTACK_HOME: resolve('private home'),
    PONGUSTACK_STATE_DIR: resolve('project state'), PONGUSTACK_CHROMIUM_PATH: 'C:/Browser & Tools/chrome.exe' });
  assert.equal(env.GSTACK_CHROMIUM_PATH, 'C:/Browser & Tools/chrome.exe');
  assert.equal(env.BROWSE_STATE_FILE, join(resolve('project state'), 'browse.json'));
  assert.equal(env.GSTACK_STATE_ROOT, resolve('private home'));
  assert.equal(env.PONGUSTACK_PROJECT_DIR, resolve(process.cwd()));
});

test('Codex tasks and doctor share the desktop runtime, with an explicit host override taking precedence', () => {
  assert.equal(runtimeEnv({ CODEX_APP_RUNTIME_CLI_PATH: process.execPath }).PONGUSTACK_CODEX_PATH, process.execPath);
  assert.equal(runtimeEnv({ CODEX_APP_RUNTIME_CLI_PATH: process.execPath, PONGUSTACK_CODEX_PATH: 'explicit-codex' }).PONGUSTACK_CODEX_PATH, 'explicit-codex');
  assert.equal(runtimeEnv({ CODEX_APP_RUNTIME_CLI_PATH: resolve('missing-codex') }).PONGUSTACK_CODEX_PATH, process.platform === 'win32' ? 'codex.exe' : 'codex');
});
