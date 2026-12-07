/** Real CLI → authenticated daemon → Chromium regression, using an owned fixture. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root } from '../bin/pongustack.mjs';

const fixture = mkdtempSync(join(tmpdir(), 'pongustack smoke '));
const runtimeRoot = process.env.PONGUSTACK_TEST_RUNTIME_ROOT || root;
const bundledNode = join(runtimeRoot, 'runtime', process.platform === 'win32' ? 'node.exe' : 'node');
const server = createServer((_req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.end('<!doctype html><title>ponguStack fixture</title><h1>Browser smoke</h1><label>Name <input id="name"></label><button id="submit" onclick="document.querySelector(\'output\').textContent=document.querySelector(\'input\').value">Submit</button><output>Waiting</output>');
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const env = { ...process.env, PONGUSTACK_STATE_DIR: join(fixture, '.pongustack'), PONGUSTACK_HOME: join(fixture, 'home') };
// A headed user's browser may already own the standard port. Request an OS port
// for this disposable daemon instead of interfering with that live session.
const reservation = createServer();
await new Promise(resolve => reservation.listen(0, '127.0.0.1', resolve));
env.BROWSE_PORT = String(reservation.address().port);
await new Promise(resolve => reservation.close(resolve));
const run = async (...args) => (await promisify(execFile)(existsSync(bundledNode) ? bundledNode : process.execPath, [join(runtimeRoot, 'bin/pongustack.mjs'), 'browse', ...args],
  { cwd: root, env, timeout: 180000, windowsHide: true, maxBuffer: 2 * 1024 * 1024 })).stdout;
let stopped = false;
let daemonPid;
let browserPids = [];
function ownedLinuxBrowserPids() {
  if (process.platform !== 'linux') return [];
  const profiles = [join(env.PONGUSTACK_STATE_DIR, 'extensions/chromium-profile'), join(env.PONGUSTACK_STATE_DIR, 'chromium-profile')];
  return readdirSync('/proc').filter(pid => /^\d+$/.test(pid)).filter(pid => {
    try {
      const args = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0');
      return profiles.some(profile => args.includes(`--user-data-dir=${profile}`));
    } catch { return false; }
  }).map(Number);
}
try {
  if (process.argv.includes('--headed')) await run('connect');
  const url = `http://127.0.0.1:${server.address().port}`;
  assert.match(await run('goto', url), /Navigated/);
  if (process.argv.includes('--handoff')) {
    assert.match(await run('handoff', 'ponguStack package test'), /HANDOFF:/);
    assert.match(await run('text'), /Browser smoke/);
    assert.match(await run('resume'), /RESUMED/);
  }
  const snapshot = await run('snapshot', '-i');
  assert.match(snapshot, /Submit/);
  await run('fill', '#name', 'ponguStack verified');
  await run('click', '#submit');
  assert.match(await run('text'), /ponguStack verified/);
  if (process.platform === 'win32') assert.match(await run('js', 'navigator.userAgent'), /Windows/);
  const screenshot = join(fixture, 'evidence.png');
  await run('screenshot', screenshot);
  assert.ok(statSync(screenshot).size > 1000);
  const state = JSON.parse(readFileSync(join(env.PONGUSTACK_STATE_DIR, 'browse.json'), 'utf8'));
  daemonPid = state.pid;
  const endpoint = `http://127.0.0.1:${state.port}/codex/task`;
  assert.equal((await fetch(endpoint)).status, 401);
  const authorized = await fetch(endpoint, { headers: { Authorization: `Bearer ${state.token}` } });
  assert.equal(authorized.status, 200);
  assert.equal((await authorized.json()).sandbox, 'read-only');
  browserPids = ownedLinuxBrowserPids();
  await run('disconnect'); stopped = true;

} finally {
  if (!daemonPid) {
    try { daemonPid = JSON.parse(readFileSync(join(env.PONGUSTACK_STATE_DIR, 'browse.json'), 'utf8')).pid; } catch {}
  }
  if (!browserPids.length) browserPids = ownedLinuxBrowserPids();
  if (!stopped) { try { await run('disconnect'); stopped = true; } catch {} }
  await new Promise(resolve => server.close(resolve));
  // Never remove a profile that may still have a live browser owner.
  if (stopped && !daemonPid) stopped = false;
  if (stopped && daemonPid) {
    const alive = () => [daemonPid, ...browserPids].some(pid => {
      try {
        process.kill(pid, 0);
        if (process.platform === 'linux' && readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').at(-1).startsWith('Z ')) return false;
        return true;
      } catch (error) { return !['ESRCH', 'ENOENT'].includes(error.code); }
    });
    const deadline = performance.now() + 15000;
    while (alive() && performance.now() < deadline) await new Promise(resolve => setTimeout(resolve, 50));
    if (alive()) { stopped = false; throw new Error(`Owned process exit unconfirmed; retained fixture: ${fixture}`); }
  }
  if (stopped) {
    // Re-scan the whole tree after a late atomic Preferences rename. Node's
    // internal rmdir retries do not re-read entries added after its first walk.
    for (let attempt = 0; ; attempt++) {
      try { rmSync(fixture, { recursive: true, force: true }); break; }
      catch (error) {
        if (error.code !== 'ENOTEMPTY' || attempt >= 9) throw error;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }
  else console.error(`Browser cleanup unconfirmed; retained fixture: ${fixture}`);
}

console.log('PASS native browser navigation, snapshot, input, click, screenshot, Codex route authentication and confirmed shutdown.');
