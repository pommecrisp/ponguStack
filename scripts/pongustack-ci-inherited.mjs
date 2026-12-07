/** Hosted-only inherited validation. Never commits the user's checkout. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, symlinkSync, lstatSync, realpathSync, rmSync } from 'node:fs';
import { join, dirname, delimiter } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
if (process.env.CI !== 'true' || process.env.GITHUB_ACTIONS !== 'true') throw new Error('This entry point only runs in an ephemeral GitHub Actions checkout.');
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const env = { ...process.env };
if (process.platform === 'win32') {
  env.PATH = ['C:/Program Files/Git/bin', 'C:/Program Files/Git/usr/bin', env.PATH || env.Path || ''].join(delimiter);
  env.Path = env.PATH;
}
const probe = mkdtempSync(join(tmpdir(), 'pongustack-symlink-probe-'));
try {
  writeFileSync(join(probe, 'target'), 'owned fixture');
  symlinkSync(join(probe, 'target'), join(probe, 'link'), 'file');
  if (!lstatSync(join(probe, 'link')).isSymbolicLink() || realpathSync.native(join(probe, 'link')) !== realpathSync.native(join(probe, 'target'))) throw new Error('Native file symlinks are unavailable.');
} finally { rmSync(probe, { recursive: true, force: true }); }
function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: 'inherit', windowsHide: true });
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed (${result.status ?? result.error?.code}).`);
}
run('git', ['ls-files', '--sparse']);
const { chromium } = await import('playwright');
env.PLAYWRIGHT_BROWSERS_PATH = dirname(dirname(dirname(chromium.executablePath())));
const home = join(root, '.context/ci-home'); mkdirSync(home, { recursive: true });
env.HOME = home; env.USERPROFILE = home;
env.GIT_CONFIG_GLOBAL = join(root, '.context/ci.gitconfig');
writeFileSync(env.GIT_CONFIG_GLOBAL, '[user]\n name = ponguStack CI Validation\n email = validation@pongustack.invalid\n');
env.GSTACK_FREE_JOBS = process.platform === 'win32' ? '3' : '6';
run('bun', ['run', 'scripts/gen-skill-docs.ts', '--host', 'all']);
run('bun', ['run', 'build']);
if (process.platform === 'linux') run('bun', ['run', 'build:cso']);
run('git', ['add', '-A']);
run('git', ['-c', 'user.name=ponguStack CI Validation', '-c', 'user.email=validation@pongustack.invalid', 'commit', '--allow-empty', '-m', 'Ephemeral inherited validation render snapshot']);
run('bun', ['run', process.platform === 'win32' ? 'test:windows' : 'test:free']);
