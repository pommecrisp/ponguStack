/** Produce an unsigned, offline browser candidate from an explicit file allowlist. */
import { cpSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const stamp = JSON.parse(readFileSync(join(root, 'browse/dist/.pongustack-build.json'), 'utf8'));
if (stamp.version !== pkg.version) throw new Error('Build version does not match package version. Rebuild first.');
if (stamp.platform !== process.platform) throw new Error('Build on the target OS before packaging.');
const name = `pongustack-${pkg.version}-${process.platform}-${process.arch}`;
mkdirSync(join(root, 'dist'), { recursive: true });
const final = join(root, 'dist', name);
if (existsSync(final)) throw new Error(`Candidate already exists: ${final}. Retain it as evidence or choose a new version.`);
const work = mkdtempSync(join(root, 'dist', '.package-'));
const target = join(work, name);
mkdirSync(target);
const copy = (from, to = from) => {
  const dest = join(target, to); mkdirSync(dirname(dest), { recursive: true });
  cpSync(join(root, from), dest, { recursive: true, dereference: true });
};
// Refuse private bootstrap state before copying anything into a candidate.
if (existsSync(join(root, 'extension/.auth.json'))) throw new Error('Remove private extension bootstrap state before packaging.');
const suffix = process.platform === 'win32' ? '.exe' : '';
for (const file of ['bin/pongustack.mjs', 'bin/pongustack-tasks.mjs', 'browse/dist/server-node.mjs', 'browse/dist/bun-polyfill.cjs',
  'browse/dist/.version', 'browse/dist/.pongustack-build.json', `browse/dist/pongustack-browse${suffix}`,
  `browse/dist/find-browse${suffix}`, 'browse/src/welcome.html', 'browse/src/welcome-tasks.js', 'LICENSE', 'NOTICE.md', 'docs/third-party',
  'extension']) copy(file);
const skills = readdirSync(join(root, '.agents/skills'), { withFileTypes: true })
  .filter(entry => entry.isDirectory() && /^pongustack-[a-z0-9-]+$/.test(entry.name)).map(entry => entry.name).sort();
if (!skills.length) throw new Error('Generate canonical ponguStack skills before packaging.');
for (const skill of skills) copy(`.agents/skills/${skill}`);
mkdirSync(join(target, 'runtime'), { recursive: true });
copyFileSync(process.execPath, join(target, 'runtime', `node${suffix}`));

const dependencies = new Map();
function packageRoot(name, from) {
  const require = createRequire(join(from, 'package.json'));
  let entry;
  try { entry = require.resolve(`${name}/package.json`); } catch { entry = require.resolve(name); }
  let dir = dirname(entry);
  while (!existsSync(join(dir, 'package.json')) || JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name !== name) {
    const parent = dirname(dir); if (parent === dir) throw new Error(`Cannot resolve package ${name}`); dir = parent;
  }
  return dir;
}
function dependency(name, from = root) {
  const source = packageRoot(name, from);
  const info = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
  if (dependencies.has(name)) {
    if (dependencies.get(name).version !== info.version) throw new Error(`Dependency version conflict: ${name}`);
    return;
  }
  dependencies.set(name, { name, version: info.version, license: info.license || 'SEE PACKAGE NOTICES' });
  cpSync(source, join(target, 'node_modules', name), { recursive: true, dereference: true });
  for (const next of Object.keys(info.dependencies || {})) dependency(next, source);
}
for (const name of ['playwright', 'playwright-core', 'cross-spawn', 'diff', 'socks']) dependency(name);
// Optional network tunneling, ML classifiers and native cookie decryption are not shipped.
const { chromium } = await import('playwright');
const cache = dirname(dirname(dirname(chromium.executablePath())));
const browsers = JSON.parse(readFileSync(join(packageRoot('playwright-core', root), 'browsers.json'), 'utf8')).browsers;
for (const name of ['chromium', 'chromium-headless-shell', 'ffmpeg']) {
  const spec = browsers.find(b => b.name === name);
  if (!spec) throw new Error(`Browser revision missing: ${name}`);
  const dir = `${name.replaceAll('-', '_')}-${spec.revision}`;
  const source = join(cache, dir);
  if (!existsSync(source)) throw new Error(`Install matched Chromium before packaging: ${source}`);
  cpSync(source, join(target, 'runtime/browsers', dir), { recursive: true, dereference: true });
}
for (const extra of readdirSync(cache).filter(n => /^winldd-\d+$/.test(n))) {
  cpSync(join(cache, extra), join(target, 'runtime/browsers', extra), { recursive: true });
}
writeFileSync(join(target, 'package.json'), JSON.stringify({ name: pkg.name, version: pkg.version, type: 'module', private: true }, null, 2) + '\n');
writeFileSync(join(target, 'pongustack.cmd'), '@echo off\r\n"%~dp0runtime\\node.exe" "%~dp0bin\\pongustack.mjs" %*\r\n');
writeFileSync(join(target, 'pongustack'), '#!/bin/sh\nROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)\nexec "$ROOT/runtime/node" "$ROOT/bin/pongustack.mjs" "$@"\n', { mode: 0o755 });
writeFileSync(join(target, 'README.txt'), `ponguStack ${pkg.version} — UNSIGNED DEVELOPMENT CANDIDATE\n\nRun pongustack.cmd (Windows) or ./pongustack (Linux).\nUse browser to launch visible Chromium, browse --help for commands, and doctor for prerequisites.\nGit and authenticated Codex remain host prerequisites. Node and matched Chromium are bundled.\nLinux also needs Playwright Chromium system libraries and a display for headed mode; see docs/pongustack-packaging.md in source.tar.gz.\nThis is not an installer. Remove this extracted folder to remove the application.\nProject profiles remain in each project's .pongustack folder; remove those only when no browser owns them.\nOptional native cookie import, remote pairing and ML classifiers are not qualified in this candidate.\nSee distribution.json, FILES.sha256.json, source.tar.gz and third-party notices.\n`);

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', timeout: 300000, windowsHide: true });
  if (result.status !== 0) throw new Error(`${command} failed: ${result.error?.message || result.stderr}`);
  return result.stdout;
}
// Include the actual dirty source snapshot used for the candidate, not just HEAD.
const sources = run('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean);
if (sources.some(p => /^(?:\.git|\.tools|\.context|\.pongustack|\.aws|\.codex|dist)\//.test(p) || /(?:^|\/)\.env(?:$|\.(?!example$))/.test(p))) {
  throw new Error('Private or generated files appeared in the source inventory.');
}
const inventory = join(work, 'source-files'); writeFileSync(inventory, sources.join('\0') + '\0');
run('tar', ['-czf', join(target, 'source.tar.gz'), '--null', '-T', inventory]);
// Windows archives cannot represent Git executable bits or source symlinks.
// Preserve those separately so the embedded source is reproducible on Linux.
const sourceMetadata = {};
for (const entry of run('git', ['ls-files', '--stage', '-z']).split('\0').filter(Boolean)) {
  const [metadata, path] = entry.split('\t');
  const mode = metadata.split(' ')[0];
  if (mode === '100755') sourceMetadata[path] = { mode };
  if (mode === '120000') sourceMetadata[path] = { mode, target: run('git', ['show', `:${path}`]) };
}
writeFileSync(join(target, 'SOURCE-METADATA.json'), JSON.stringify(sourceMetadata, null, 2) + '\n');
const sourceHash = createHash('sha256').update(readFileSync(join(target, 'source.tar.gz'))).digest('hex');
writeFileSync(join(target, 'distribution.json'), JSON.stringify({ product: 'ponguStack', version: pkg.version,
  platform: process.platform, arch: process.arch, node: process.version, signed: false,
  sourceRevision: run('git', ['rev-parse', 'HEAD']).trim(), sourceSha256: sourceHash,
  sourceDirty: run('git', ['status', '--porcelain']).length > 0,
  capabilities: { browser: true, codexTasks: 'read-only', nativeCookieImport: 'unqualified', remotePairing: 'not-bundled', mlClassifier: 'not-bundled' },
  skills,
  dependencies: [...dependencies.values()].sort((a, b) => a.name.localeCompare(b.name)) }, null, 2) + '\n');
const hashes = {};
function hashFiles(dir) {
  for (const file of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const absolute = join(dir, file.name);
    if (file.isDirectory()) hashFiles(absolute);
    else if (file.isFile()) hashes[relative(target, absolute).replaceAll('\\', '/')] = createHash('sha256').update(readFileSync(absolute)).digest('hex');
    else throw new Error(`Unexpected link or device in candidate: ${absolute}`);
  }
}
hashFiles(target);
writeFileSync(join(target, 'FILES.sha256.json'), JSON.stringify(hashes, null, 2) + '\n');
renameSync(target, final);
const archive = `${final}${process.platform === 'win32' ? '.zip' : '.tar.gz'}`;
run('tar', ['-a', '-cf', archive, '-C', dirname(final), name]);
writeFileSync(`${archive}.sha256`, createHash('sha256').update(readFileSync(archive)).digest('hex') + `  ${name}${process.platform === 'win32' ? '.zip' : '.tar.gz'}\n`);
console.log(`Unsigned candidate: ${archive}\nFiles: ${Object.keys(hashes).length}; archive bytes: ${statSync(archive).size}`);
