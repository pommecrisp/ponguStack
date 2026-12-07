import { test, expect } from 'bun:test';
import { issueWelcomeBootstrap, welcomeContextRoutes } from '../../browse/src/routes/welcome-context';
import { dispatchRoute } from '../../browse/src/routes/table';
import { codexRoutes } from '../../browse/src/routes/codex';

const origin = 'http://127.0.0.1:4319';
const root = 'root-secret-that-must-never-reach-the-page';
const ctx = { bootstrapRootToken: root, validateAuth: (req: Request) => req.headers.get('authorization') === `Bearer ${root}`, isRootRequest: (req: Request) => req.headers.get('authorization') === `Bearer ${root}` } as any;
const call = (path: string, body: unknown, capability?: string, from = origin, context = ctx) => {
  const request = new Request(origin + path, { method: 'POST', headers: { origin: from, 'Content-Type': 'application/json',
    ...(capability ? { Authorization: `PonguTask ${capability}` } : {}) }, body: JSON.stringify(body) });
  return dispatchRoute(welcomeContextRoutes, request, new URL(request.url), 'local', context);
};
test('the page exchanges a one-use launcher nonce for task-only authority', async () => {
  const nonce = issueWelcomeBootstrap(root);
  expect((await call('/welcome/session', { nonce }, undefined, 'http://evil.test')).status).toBe(403);
  expect((await call('/welcome/session', { nonce: 'é'.repeat(64) })).status).toBe(401);
  const response = await call('/welcome/session', { nonce });
  const result = await response.json() as any;
  expect(response.status).toBe(200); expect(result.capability).toMatch(/^[a-f0-9]{64}$/);
  expect(JSON.stringify(result)).not.toContain(root);
  expect((await call('/welcome/session', { nonce })).status).toBe(401);
  expect((await call('/welcome/state', {}, result.capability)).status).toBe(200);
  expect((await call('/welcome/state', {}, result.capability, 'http://127.0.0.1:9999')).status).toBe(401);
  expect((await call('/welcome/state', {}, result.capability, origin, { ...ctx, bootstrapRootToken: 'another-daemon' })).status).toBe(401);
  expect((await call('/welcome/task', { prompt: '' }, result.capability)).status).toBe(400);
  const req = new Request(origin + '/codex/task', { headers: { Authorization: `PonguTask ${result.capability}` } });
  expect((await dispatchRoute(codexRoutes, req, new URL(req.url), 'local', ctx)).status).toBe(401);
});
test('anonymous requests and tunnel requests cannot read or start page tasks', async () => {
  for (const path of ['/welcome/state', '/welcome/task', '/welcome/cancel', '/welcome/approval']) expect((await call(path, {})).status).toBe(401);
  const req = new Request(origin + '/welcome/state', { method: 'POST', body: '{}' });
  expect((await dispatchRoute(welcomeContextRoutes, req, new URL(req.url), 'tunnel', ctx)).status).toBe(401);
});


test('opening another task page needs the daemon bearer and returns no bearer', async () => {
  expect((await call('/welcome/open', {})).status).toBe(401);
  const req = new Request(origin + '/welcome/open', { method: 'POST', headers: { Authorization: `Bearer ${root}` } });
  const response = await dispatchRoute(welcomeContextRoutes, req, new URL(req.url), 'local', ctx);
  expect(response.status).toBe(200);
  const result = await response.json() as any;
  expect(result.url).toMatch(/\/welcome#task-session=[a-f0-9]{64}$/);
  expect(JSON.stringify(result)).not.toContain(root);
});
