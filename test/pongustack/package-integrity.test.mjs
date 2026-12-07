import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { verifyDistribution } from '../../scripts/pongustack-verify-package.mjs';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'pongustack-package-test-'));
  const info = JSON.stringify({ product: 'ponguStack', signed: false });
  writeFileSync(join(root, 'distribution.json'), info);
  writeFileSync(join(root, 'FILES.sha256.json'), JSON.stringify({ 'distribution.json': createHash('sha256').update(info).digest('hex') }));
  return root;
}
test('a candidate verifies without pretending its hashes constitute a signature', () => {
  const root = fixture();
  try { assert.equal(verifyDistribution(root).signed, false); }
  finally { rmSync(root, { recursive: true, force: true }); }
});
test('changed bytes and unlisted files fail integrity verification', () => {
  const root = fixture();
  try {
    writeFileSync(join(root, 'extra.txt'), 'unexpected');
    assert.throws(() => verifyDistribution(root), /Unlisted/);
    rmSync(join(root, 'extra.txt'));
    writeFileSync(join(root, 'distribution.json'), '{}');
    assert.throws(() => verifyDistribution(root), /integrity mismatch/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
test('manifest traversal cannot request files outside the candidate', () => {
  const root = fixture();
  try {
    writeFileSync(join(root, 'FILES.sha256.json'), JSON.stringify({ '../outside': 'a'.repeat(64) }));
    assert.throws(() => verifyDistribution(root), /Invalid or missing/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});


test('even hash-listed inherited skills cannot enter the declared canonical catalog', () => {
  const root = fixture();
  try {
    const names = ['pongustack-review', 'gstack-unported'];
    for (const name of names) {
      mkdirSync(join(root, '.agents/skills', name), { recursive: true });
      writeFileSync(join(root, '.agents/skills', name, 'SKILL.md'), 'fixture');
    }
    writeFileSync(join(root, 'distribution.json'), JSON.stringify({ product: 'ponguStack', signed: false, skills: ['pongustack-review'] }));
    const files = ['distribution.json', ...names.map(name => `.agents/skills/${name}/SKILL.md`)];
    writeFileSync(join(root, 'FILES.sha256.json'), JSON.stringify(Object.fromEntries(files.map(name => [name,
      createHash('sha256').update(readFileSync(join(root, name))).digest('hex')]))));
    assert.throws(() => verifyDistribution(root), /canonical manifest/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
