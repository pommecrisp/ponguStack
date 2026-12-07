import { test, expect } from 'bun:test';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { createTaskExtension, removeTaskExtension } from '../../browse/src/task-extension';

test('launcher copies bind separate browser sessions without copying private bootstrap state', () => {
  const source = mkdtempSync(join(tmpdir(), 'pongustack-extension-source-'));
  writeFileSync(join(source, 'manifest.json'), '{}'); writeFileSync(join(source, '.auth.json'), 'private-fixture');
  const a = createTaskExtension(source, 45001); const b = createTaskExtension(source, 45002);
  try {
    expect(a).not.toBe(b);
    expect(JSON.parse(readFileSync(join(a, 'connection.json'), 'utf8')).port).toBe(45001);
    expect(JSON.parse(readFileSync(join(b, 'connection.json'), 'utf8')).port).toBe(45002);
    expect(existsSync(join(a, '.auth.json'))).toBe(false);
    expect(() => removeTaskExtension(source)).toThrow('unowned');
  } finally { removeTaskExtension(a); removeTaskExtension(b); rmSync(source, { recursive: true, force: true }); }
});

test('the real extension bootstrap prefers its session binding over a stale default port', async () => {
  const source = readFileSync(join(import.meta.dir, '../../extension/background.js'), 'utf8');
  const bootstrap = source.slice(0, source.indexOf('async function savePort'));
  const result = await runInNewContext(bootstrap + '\nloadPort();', {
    importScripts() {},
    chrome: { runtime: { getURL: (file: string) => `chrome-extension://fixture/${file}` },
      storage: { local: { get: async () => ({ port: 34567 }) } } },
    fetch: async () => ({ ok: true, json: async () => ({ port: 45003 }) }),
  });
  expect(result).toBe(45003);
});


test('direct headed startup and headless promotion share one session-bound extension', async () => {
  const { BrowserManager } = await import('../../browse/src/browser-manager');
  const source = mkdtempSync(join(tmpdir(), 'pongustack-promoted-extension-'));
  writeFileSync(join(source, 'manifest.json'), '{}');
  const manager = new BrowserManager() as any;
  manager.findExtensionPath = () => source;
  manager.serverPort = 45003;
  const previous = process.env.PONGUSTACK_CODEX_SIDEBAR;
  process.env.PONGUSTACK_CODEX_SIDEBAR = '1';
  try {
    const first = manager.findSessionExtensionPath();
    expect(manager.findSessionExtensionPath()).toBe(first);
    expect(JSON.parse(readFileSync(join(first, 'connection.json'), 'utf8')).port).toBe(45003);
    await manager.close();
    expect(existsSync(first)).toBe(false);
  } finally {
    if (previous === undefined) delete process.env.PONGUSTACK_CODEX_SIDEBAR;
    else process.env.PONGUSTACK_CODEX_SIDEBAR = previous;
    await manager.close();
    rmSync(source, { recursive: true, force: true });
  }
});
