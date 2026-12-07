import { test, expect } from 'bun:test';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { join, parse } from 'node:path';
import { tmpdir } from 'node:os';
import { validateOutputPath, validateReadPath } from '../../browse/src/path-security';

test('temporary output accepts both OS spelling and native physical spelling', () => {
  const fixture = mkdtempSync(join(tmpdir(), 'pongustack path '));
  try {
    for (const folder of [fixture, realpathSync.native(fixture)]) {
      expect(() => validateOutputPath(join(folder, 'new screenshot.png'))).not.toThrow();
      expect(() => validateReadPath(join(folder, 'new screenshot.png'))).not.toThrow();
    }
    expect(() => validateOutputPath(join(parse(tmpdir()).root, 'pongustack-denied-location', 'capture.png'))).toThrow();
  } finally { rmSync(fixture, { recursive: true, force: true }); }
});
