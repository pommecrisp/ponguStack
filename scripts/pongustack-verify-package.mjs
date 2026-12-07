import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function verifyDistribution(directory) {
  const root = resolve(directory);
  const manifest = JSON.parse(readFileSync(join(root, 'FILES.sha256.json'), 'utf8'));
  const actual = new Set();
  function walk(dir) {
    for (const name of readdirSync(dir)) {
      const file = join(dir, name); const stat = lstatSync(file);
      if (stat.isSymbolicLink()) throw new Error(`Unexpected symlink: ${file}`);
      if (stat.isDirectory()) walk(file);
      else if (stat.isFile()) actual.add(relative(root, file).replaceAll('\\', '/'));
      else throw new Error(`Unexpected object: ${file}`);
    }
  }
  walk(root); actual.delete('FILES.sha256.json');
  for (const [name, expected] of Object.entries(manifest)) {
    if (isAbsolute(name) || name.split(/[\\/]/).includes('..') || !actual.delete(name)) throw new Error(`Invalid or missing package file: ${name}`);
    const hash = createHash('sha256').update(readFileSync(join(root, name))).digest('hex');
    if (hash !== expected) throw new Error(`Package integrity mismatch: ${name}`);
  }
  if (actual.size) throw new Error(`Unlisted package files: ${[...actual].slice(0, 5).join(', ')}`);
  const distribution = JSON.parse(readFileSync(join(root, 'distribution.json'), 'utf8'));
  if (distribution.skills) {
    const declared = distribution.skills;
    const installed = readdirSync(join(root, '.agents/skills')).sort();
    if (!Array.isArray(declared) || declared.some(name => !/^pongustack-[a-z0-9-]+$/.test(name))
      || JSON.stringify([...declared].sort()) !== JSON.stringify(installed)) {
      throw new Error('Package skill catalog does not match its canonical manifest');
    }
  }
  return distribution;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('Usage: node scripts/pongustack-verify-package.mjs <extracted-candidate>');
  const result = verifyDistribution(process.argv[2]);
  console.log(`PASS integrity: ponguStack ${result.version}, ${result.platform}/${result.arch}, signed=${result.signed}`);
}
