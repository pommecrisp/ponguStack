/** Native Windows/Linux build. No Bash, Perl, global installs or optional CSO. */
import { mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const suffix = process.platform === 'win32' ? '.exe' : '';
const stamp = join(root, 'browse/dist/.pongustack-build.json');
rmSync(stamp, { force: true });
mkdirSync('browse/dist', { recursive: true });
mkdirSync('extension/lib', { recursive: true });
for (const [src, dest] of [
  ['xterm/lib/xterm.js', 'xterm.js'],
  ['xterm/css/xterm.css', 'xterm.css'],
  ['xterm-addon-fit/lib/xterm-addon-fit.js', 'xterm-addon-fit.js'],
]) copyFileSync(`node_modules/${src}`, `extension/lib/${dest}`);

function run(args: string[]) {
  const result = Bun.spawnSync([process.execPath, ...args], { cwd: root, stdio: ['inherit', 'inherit', 'inherit'], windowsHide: true });
  if (result.exitCode !== 0) throw new Error(`Build step failed (${result.exitCode}): ${args.join(' ')}`);
}

run(['build', '--compile', '--no-compile-autoload-dotenv', '--no-compile-autoload-bunfig',
  'browse/src/cli.ts', '--outfile', `browse/dist/pongustack-browse${suffix}`]);
// The inherited CLI resolves this sibling helper by its internal filename.
run(['build', '--compile', '--no-compile-autoload-dotenv', '--no-compile-autoload-bunfig',
  'browse/src/find-browse.ts', '--outfile', `browse/dist/find-browse${suffix}`]);
run(['build', 'browse/src/server.ts', '--target=node', '--outfile', 'browse/dist/server-node.mjs',
  ...['playwright', 'playwright-core', 'diff', 'bun:sqlite', '@ngrok/ngrok', 'socks', 'sharp'].flatMap(pkg => ['--external', pkg])]);
const server = readFileSync('browse/dist/server-node.mjs', 'utf8').replaceAll('import.meta.dir', '__browseNodeSrcDir');
const header = `import { createRequire as _ponguRequire } from 'node:module';
import { fileURLToPath as _ponguFile } from 'node:url';
const __browseNodeSrcDir = _ponguFile(new URL('../src/', import.meta.url));
_ponguRequire(import.meta.url)('./bun-polyfill.cjs');\n`;
writeFileSync('browse/dist/server-node.mjs', header + server);
copyFileSync('browse/src/bun-polyfill.cjs', 'browse/dist/bun-polyfill.cjs');
run(['run', 'scripts/pongustack-skills.mjs']);
writeFileSync('browse/dist/.version', readFileSync('VERSION', 'utf8').trim() + '\n');
const pendingStamp = `${stamp}.tmp-${process.pid}`;
writeFileSync(pendingStamp, JSON.stringify({ product: 'ponguStack', version: JSON.parse(readFileSync('package.json', 'utf8')).version,
  platform: process.platform, bun: Bun.version, browserTransport: 'node', optionalCso: 'not-built' }, null, 2) + '\n');
renameSync(pendingStamp, stamp);
console.log('ponguStack browser and Codex skills built. Run node bin/pongustack.mjs doctor.');
