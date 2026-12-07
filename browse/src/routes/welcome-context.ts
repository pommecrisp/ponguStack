/** A one-use, page-scoped task capability; never exposes the daemon bearer. */
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { codexRoutes } from './codex';
import { json, jsonError, type RouteEntry, type RouteContext } from './table';
import { resolveConfig } from '../config';

type Session = { nonce: string; expires: number; capabilities: Map<string, number> };
const sessions = new Map<string, Session>();
const equal = (a: unknown, b: string) => typeof a === 'string' && /^[a-f0-9]{64}$/.test(a) && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function issueWelcomeBootstrap(root: string): string {
  let state = sessions.get(root);
  if (!state) {
    if (sessions.size >= 16) sessions.delete(sessions.keys().next().value!);
    state = { nonce: '', expires: 0, capabilities: new Map() }; sessions.set(root, state);
  }
  state.nonce = randomBytes(32).toString('hex'); state.expires = Date.now() + 60000;
  return state.nonce;
}
function sameOrigin(req: Request): boolean {
  const url = new URL(req.url);
  return req.headers.get('origin') === url.origin && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
}
function authorized(req: Request, ctx: RouteContext): boolean {
  if (!sameOrigin(req)) return false;
  const capability = req.headers.get('authorization')?.replace(/^PonguTask /, '');
  const state = sessions.get(ctx.bootstrapRootToken);
  if (!capability || !state || !/^PonguTask /.test(req.headers.get('authorization') || '')) return false;
  const expires = state.capabilities.get(capability);
  return expires !== undefined && expires > Date.now();
}
const handlerAuth = 'same-origin POST plus an eight-hour task-only capability exchanged from a one-use launcher fragment; no daemon bearer is released';
export const welcomeContextRoutes: RouteEntry[] = [
  { method: 'POST', path: '/welcome/open', auth: 'root-bearer', surfaces: ['local'],
    handler: (req, _r, ctx) => json({ url: `${new URL(req.url).origin}/welcome#task-session=${issueWelcomeBootstrap(ctx.bootstrapRootToken)}` },
      { headers: { 'Cache-Control': 'no-store' } }) },
  { method: 'POST', path: '/welcome/session', auth: 'handler', surfaces: ['local'],
    handlerAuth: 'same-origin POST with a single-use, sixty-second launcher nonce; returns only a task-scoped capability',
    handler: async (req, _r, ctx) => {
      if (!sameOrigin(req)) return jsonError(403, 'Open this page from the ponguStack browser.');
      const state = sessions.get(ctx.bootstrapRootToken);
      let nonce: unknown;
      try { const raw = await req.text(); if (raw.length > 256) return jsonError(400, 'Invalid session.'); nonce = JSON.parse(raw).nonce; }
      catch { return jsonError(400, 'Invalid session.'); }
      if (!state || Date.now() >= state.expires || !equal(nonce, state.nonce)) return jsonError(401, 'This page connection has expired.');
      state.nonce = ''; state.expires = 0;
      const capability = randomBytes(32).toString('hex');
      if (state.capabilities.size >= 8) state.capabilities.delete(state.capabilities.keys().next().value!);
      state.capabilities.set(capability, Date.now() + 8 * 60 * 60 * 1000);
      return json({ capability }, { headers: { 'Cache-Control': 'no-store' } });
    } },
  ...(['state', 'task', 'cancel', 'approval'] as const).map(action => ({
    method: 'POST', path: `/welcome/${action}`, auth: 'handler' as const, surfaces: ['local' as const], handlerAuth,
    handler: async (req: Request, r: any, ctx: RouteContext) => {
      if (!authorized(req, ctx)) return jsonError(401, 'Connect this task window through the ponguStack browser.');
      const method = action === 'state' ? 'GET' : 'POST';
      const path = action === 'cancel' ? '/codex/cancel' : action === 'approval' ? '/codex/approval' : '/codex/task';
      const route = codexRoutes.find(entry => entry.method === method && entry.path === path)!;
      const internal = new Request(new URL(path, req.url), { method,
        ...(method === 'POST' ? { body: await req.text(), headers: { 'Content-Type': 'application/json' } } : {}) });
      const response = await route.handler(internal, r, ctx);
      const body = await response.json();
      return json({ ...body, project: body.project || process.env.PONGUSTACK_PROJECT_DIR || resolveConfig().projectDir },
        { status: response.status, headers: { 'Cache-Control': 'no-store' } });
    },
  })),
];
