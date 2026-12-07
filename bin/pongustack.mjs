#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve, join, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export function runtimeEnv(env = process.env, cwd = process.cwd()) {
  const home = resolve(env.PONGUSTACK_HOME || join(homedir(), '.pongustack'));
  const state = resolve(env.PONGUSTACK_STATE_DIR || join(cwd, '.pongustack'));
  // Desktop and shell installations can differ. Use the app's runtime without
  // changing the user's model configuration or global PATH.
  const codex = env.PONGUSTACK_CODEX_PATH ||
    (env.CODEX_APP_RUNTIME_CLI_PATH && existsSync(env.CODEX_APP_RUNTIME_CLI_PATH) ? env.CODEX_APP_RUNTIME_CLI_PATH :
      process.platform === 'win32' ? 'codex.exe' : 'codex');
  return { ...env, PATH: [join(root, 'runtime'), join(root, '.tools/node_modules/bun/bin'), env.PATH || ''].join(delimiter),
    PONGUSTACK_CODEX_PATH: codex,
    PONGUSTACK_CODEX_SIDEBAR: '1', PONGUSTACK_BROWSER_RUNTIME: 'node',
    PONGUSTACK_PROJECT_DIR: resolve(cwd), GSTACK_STATE_ROOT: home, GSTACK_HOME: home, GSTACK_SKILL_ROOT: root,
    BROWSE_STATE_FILE: join(state, 'browse.json'),
    ...(existsSync(join(root, 'runtime/browsers')) ? { PLAYWRIGHT_BROWSERS_PATH: join(root, 'runtime/browsers') } : {}),
    BROWSE_EXTENSIONS_DIR: join(root, 'extension'),
    ...(env.PONGUSTACK_CHROMIUM_PATH ? { GSTACK_CHROMIUM_PATH: env.PONGUSTACK_CHROMIUM_PATH } : {}),
  };
}

export async function openTaskWindow(env, navigate) {
  const state = JSON.parse(readFileSync(env.BROWSE_STATE_FILE, 'utf8'));
  if (!Number.isInteger(state.port) || state.port < 1 || state.port > 65535 || typeof state.token !== 'string' || !state.token) throw new Error('Invalid browser state.');
  const origin = `http://127.0.0.1:${state.port}`;
  const response = await fetch(`${origin}/welcome/open`, { method: 'POST',
    headers: { Authorization: `Bearer ${state.token}` }, signal: AbortSignal.timeout(12000), redirect: 'error' });
  if (!response.ok) throw new Error('Task connection unavailable. Rebuild ponguStack and reconnect the browser.');
  const { url } = await response.json();
  const target = new URL(url);
  if (target.origin !== origin || target.username || target.password || target.pathname !== '/welcome' || target.search || !/^#task-session=[a-f0-9]{64}$/.test(target.hash)) throw new Error('Invalid task window address.');
  return navigate(target.href);
}

export async function main(args = process.argv.slice(2)) {
  const env = runtimeEnv();
  const [command, ...rest] = args;
  if (command === 'tasks') {
    const result = spawnSync(process.execPath, [join(root, 'bin/pongustack-tasks.mjs'), ...rest], { env, stdio: 'inherit', windowsHide: true });
    return result.status ?? 1;
  }
  if (command === 'doctor') {
    let failed = false;
    for (const [label, exe, argv] of [
      ['Node.js', process.execPath, ['--version']], ['Git', 'git', ['--version']],
    ...(!existsSync(join(root, 'distribution.json')) ? [['Bun', 'bun', ['--version']]] : []), ['Codex', env.PONGUSTACK_CODEX_PATH, ['--version']],
    ]) {
      const result = spawnSync(exe, argv, { env, encoding: 'utf8', timeout: 10000, windowsHide: true });
      const ok = result.status === 0;
      console.log(`${ok ? 'OK' : 'MISSING'} ${label}: ${ok ? result.stdout.trim() : result.error?.message || result.stderr.trim()}`);
      if (!ok) failed = true;
    }
    for (const file of ['browse/dist/.pongustack-build.json', 'browse/dist/server-node.mjs']) {
      const ok = existsSync(join(root, file));
      console.log(`${ok ? 'OK' : 'MISSING'} ${file}`); if (!ok) failed = true;
    }
    try {
      const { chromium } = spawnChromiumProbe(env);
      console.log(`${chromium ? 'OK' : 'MISSING'} Chromium executable`);
      if (!chromium) failed = true;
    } catch { console.log('MISSING Playwright; run setup'); failed = true; }
    const auth = spawnSync(env.PONGUSTACK_CODEX_PATH, ['login', 'status'], { env, encoding: 'utf8', timeout: 10000, windowsHide: true });
    console.log(`${auth.status === 0 ? 'OK' : 'MISSING'} Codex authentication${auth.status === 0 ? '' : ': run codex login'}`);
    if (auth.status !== 0) failed = true;
    console.log('Codex tasks: read-only by default; project edits require approval. Unsupported requests hand off to Codex. PTY is not provided.');
    console.log('Optional CSO, cookie import and remote pairing need separate qualification.');
    return failed ? 1 : 0;
  }
  if (command === 'browse' || command === 'browser') {
    const binary = join(root, 'browse/dist/pongustack-browse' + (process.platform === 'win32' ? '.exe' : ''));
    if (!existsSync(binary)) { console.error('ponguStack browser is not built. Run the documented setup.'); return 1; }
    const taskWindow = command === 'browser' && rest.includes('--task-window');
    const result = spawnSync(binary, command === 'browser' ? ['connect', ...rest.filter(arg => arg !== '--task-window')] : rest,
      { env, stdio: 'inherit', windowsHide: true });
    if (result.error) console.error(result.error.message);
    if (result.status === 0 && taskWindow) {
      try { return await openTaskWindow(env, url => spawnSync(binary, ['newtab', url],
        { env, stdio: 'inherit', windowsHide: true }).status ?? 1); }
      catch (error) { console.error(error.message); return 1; }
    }
    return result.status ?? 1;
  }
  console.log('ponguStack: doctor | browser [--task-window] [connect options] | tasks [--json] | browse <command>\nExample: node bin/pongustack.mjs browser --task-window');
  return command ? 1 : 0;
}

function spawnChromiumProbe(env) {
  const result = spawnSync(process.execPath, ['--input-type=module', '-e',
    "import {chromium} from 'playwright'; import {existsSync} from 'node:fs'; console.log(JSON.stringify({chromium:existsSync(chromium.executablePath())}));"],
  { cwd: root, env, encoding: 'utf8', timeout: 10000, windowsHide: true });
  if (result.status !== 0) throw new Error('Playwright unavailable');
  return JSON.parse(result.stdout);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
