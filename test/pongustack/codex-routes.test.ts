import { test, expect, afterAll } from 'bun:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createCodexRoutes, stopCodexTask } from '../../browse/src/routes/codex';

const fixture = mkdtempSync(join(tmpdir(), 'pongustack-codex-'));
const fake = join(fixture, 'fake.mjs');
writeFileSync(fake, `let input=''; process.stdin.on('data', c=>input+=c); process.stdin.on('end',()=>{ if(input==='wait') setInterval(()=>{},1000); else { console.log(JSON.stringify({args:process.argv.slice(2),prompt:input})); } });`);
const routes = createCodexRoutes('node', [fake]);
const route = (method: string, path: string) => routes.find(r => r.method === method && r.path === path)!;
const invoke = async (method: string, path: string, body?: unknown) => route(method, path).handler(
  new Request(`http://127.0.0.1${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), {} as any, {} as any);
afterAll(() => { stopCodexTask(); rmSync(fixture, { recursive: true, force: true }); });

test('Codex task surfaces require root authentication and are local-only', () => {
  for (const entry of routes) { expect(entry.auth).toBe('root-bearer'); expect(entry.surfaces).toEqual(['local']); }
});
test('invalid task bodies do not start a process', async () => {
  for (const prompt of ['', 123, 'x'.repeat(16001)]) expect((await invoke('POST', '/codex/task', { prompt })).status).toBe(400);
});
test('task runner preserves prompt input and model selection; cancellation frees the runner', async () => {
  const response = await invoke('POST', '/codex/task', { prompt: 'literal & $(text) `prompt`' });
  expect(response.status).toBe(202);
  let state: any;
  for (let i = 0; i < 100; i++) {
    state = await (await invoke('GET', '/codex/task')).json();
    if (state.task.status !== 'running') break;
    await Bun.sleep(20);
  }
  expect(state.task.status).toBe('completed');
  const observed = JSON.parse(state.task.output.trim());
  expect(observed.prompt).toBe('literal & $(text) `prompt`');
  expect(observed.args).toEqual(['exec', '--json', '--sandbox', 'read-only', '-']);
  expect((await invoke('POST', '/codex/task', { prompt: 'wait' })).status).toBe(202);
  expect((await invoke('POST', '/codex/task', { prompt: 'second' })).status).toBe(409);
  await invoke('POST', '/codex/cancel', {});
  for (let i = 0; i < 100; i++) {
    const result = await invoke('POST', '/codex/task', { prompt: 'after cancel' });
    if (result.status === 202) { expect(result.status).toBe(202); return; }
    await Bun.sleep(20);
  }
  throw new Error('Cancelled process did not release the runner');
}, 15000);
