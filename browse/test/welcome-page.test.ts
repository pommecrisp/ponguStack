import { afterAll, beforeAll, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Exercise the public welcome resource as served, without retired PTY/arrow UI.
const html = readFileSync(join(import.meta.dir, '../src/welcome.html'), 'utf8');
let server: ReturnType<typeof Bun.serve>;
beforeAll(() => {
  server = Bun.serve({ hostname: '127.0.0.1', port: 0,
    fetch: () => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) });
});
afterAll(() => server.stop(true));
test('the HTTP welcome page describes the current Codex task and human handoff contract', async () => {
  const response = await fetch(`http://127.0.0.1:${server.port}`);
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toContain('charset=utf-8');
  const page = await response.text();
  expect(page).toContain('<title>ponguStack Browser</title>');
  expect(page).toContain('Project edits require your approval');
  expect(page).toContain('Task context');
  expect(page).toContain('id="task-prompt"');
  expect(page).toContain('id="task-context"');
  expect(page).toContain('/welcome/tasks.js');
  expect(page).toContain('codex login');
  expect(page).not.toContain('Claude Code');
});
test('the public welcome resource needs no remote font or script to explain browser startup', async () => {
  const page = await (await fetch(`http://127.0.0.1:${server.port}`)).text();
  expect(page).toContain('node bin/pongustack.mjs browser --task-window');
  expect(page).not.toContain('A dedicated Chromium profile');
  expect(page).not.toContain('Development launcher:');
  expect(page).not.toMatch(/<(?:script|link)[^>]*(?:src|href)=['"]https?:/);
  expect(page).toContain('https://github.com/pommecrisp/ponguStack');
});
