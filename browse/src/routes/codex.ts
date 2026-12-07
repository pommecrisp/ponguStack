/** Authenticated local tasks with one-task write consent and interactive Codex approvals. */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolveConfig } from '../config';
import { CodexSession, type TaskApproval } from '../codex-session';
import { json, jsonError, type RouteEntry } from './table';

type Task = { id: number; status: string; output: string; exitCode: number | null; truncated: boolean;
  mode: 'read-only' | 'workspace-write'; project: string; prompt: string; approval: TaskApproval | null };
let task: Task | null = null;
let child: ChildProcess | null = null;
let session: CodexSession | null = null;
let sequence = 0;
let deadline: ReturnType<typeof setTimeout> | undefined;
const OUTPUT_LIMIT = 1024 * 1024;
const active = () => !!child || !!task && ['awaiting-approval', 'awaiting-input', 'awaiting-handoff', 'running'].includes(task.status);
function append(current: Task, text: string) {
  const room = OUTPUT_LIMIT - current.output.length;
  if (text.length > room) current.truncated = true;
  if (room > 0) current.output += text.slice(0, room);
}
const state = () => ({ task, sandbox: task?.mode || 'read-only', project: task?.project || realpathSync(process.env.PONGUSTACK_PROJECT_DIR || resolveConfig().projectDir) });

export function stopCodexTask(reason = 'cancelled'): boolean {
  const owned = child;
  if (owned && owned.exitCode === null && owned.signalCode === null) {
    if (process.platform === 'win32' && owned.pid) {
      const result = spawnSync('taskkill.exe', ['/PID', String(owned.pid), '/T', '/F'], { windowsHide: true, timeout: 10000, stdio: 'ignore' });
      if (result.status !== 0) return false;
    } else if (owned.pid) {
      try { process.kill(-owned.pid, 'SIGKILL'); } catch { if (!owned.kill('SIGKILL')) return false; }
    }
  }
  session?.dispose(); session = null;
  if (deadline) clearTimeout(deadline); deadline = undefined;
  if (task && active()) { task.status = reason; task.approval = null; }
  return true;
}
process.once('exit', () => stopCodexTask('daemon-stopped'));

export function createCodexRoutes(binary = process.env.PONGUSTACK_CODEX_PATH || (process.platform === 'win32' ? 'codex.exe' : 'codex'), prefixArgs: string[] = []): RouteEntry[] {
  function launch(current: Task) {
    current.status = 'running'; current.approval = null;
    // Never override the configured model, provider or reasoning effort.
    const windowsSandbox = process.platform === 'win32' && process.env.PONGUSTACK_WINDOWS_SANDBOX === 'mxc'
      ? ['-c', 'windows.sandbox="mxc"'] : [];
    const proc = spawn(binary, [...prefixArgs, ...windowsSandbox, ...(current.mode === 'workspace-write' ? ['app-server', '--stdio'] : ['exec', '--json', '--sandbox', 'read-only', '-'])], {
      cwd: current.project, env: process.env, windowsHide: true, detached: process.platform !== 'win32', stdio: ['pipe', 'pipe', 'pipe'],
    });
    child = proc;
    proc.stderr?.on('data', chunk => append(current, chunk.toString('utf8')));
    proc.once('error', error => { current.status = 'failed'; current.approval = null; append(current, `\n${error.message}`); });
    proc.once('close', code => {
      if (child === proc) {
        if (deadline) clearTimeout(deadline); deadline = undefined;
        child = null; session?.dispose(); session = null;
      }
      current.exitCode = current.mode === 'workspace-write' && current.status === 'completed' ? 0 : code;
      if (current.status !== 'awaiting-handoff' || current.approval?.kind !== 'handoff') {
        if (['running', 'awaiting-approval', 'awaiting-input', 'awaiting-handoff'].includes(current.status)) current.status = code === 0 && current.mode === 'read-only' ? 'completed' : 'failed';
        current.approval = null;
      }
    });
    if (current.mode === 'workspace-write') {
      const bridge = new CodexSession(proc, {
        output: text => append(current, text),
        approval: approval => {
          current.approval = approval;
          current.status = approval ? approval.kind === 'handoff' ? 'awaiting-handoff' : approval.kind === 'input' ? 'awaiting-input' : 'awaiting-approval' : 'running';
        },
        finish: (status, error) => {
          if (task !== current || child !== proc) return;
          if (error) append(current, `\n${error}\n`);
          if (!stopCodexTask(status)) { current.status = 'awaiting-handoff'; append(current, '\nCould not stop the owned Codex process. Cancel it in Codex.'); }
          else if (status === 'failed' && error) {
            current.status = 'awaiting-handoff';
            current.approval = { id: randomUUID(), kind: 'handoff', title: 'Codex needs attention',
              details: /Windows sandbox provisioning/.test(error) ? error : `${error}\n\nCheck the selected model and codex login status in Codex. Complete any sign-in yourself. Cancel this task here, correct the problem, then run it again. Your task draft is preserved.` };
          }
        },
      });
      session = bridge;
      bridge.start(current.project, current.prompt).catch(error => {
        if (task !== current || child !== proc || !['running', 'awaiting-approval', 'awaiting-input', 'awaiting-handoff'].includes(current.status)) return;
        append(current, `\n${error.message}\nCheck codex login status and complete sign-in in Codex, then retry.\n`);
        stopCodexTask('failed');
      });
    } else {
      proc.stdout?.on('data', chunk => append(current, chunk.toString('utf8')));
      proc.stdin?.on('error', () => {}); proc.stdin?.end(current.prompt);
    }
  }
  async function body(req: Request): Promise<any> {
    if (Number(req.headers.get('content-length') || 0) > 20000) throw new Error('Request is too large.');
    const raw = await req.text(); if (raw.length > 20000) throw new Error('Request is too large.');
    const result = JSON.parse(raw);
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('Expected a JSON object.');
    return result;
  }
  return [
    { method: 'GET', path: '/codex/task', auth: 'root-bearer', surfaces: ['local'], handler: () => json(state()) },
    { method: 'POST', path: '/codex/task', auth: 'root-bearer', surfaces: ['local'], handler: async req => {
      if (active()) return jsonError(409, 'A Codex task is active. Finish or cancel it before starting another.');
      let input: any; try { input = await body(req); } catch (error) { return jsonError(400, (error as Error).message); }
      if (typeof input.prompt !== 'string' || !input.prompt.trim() || input.prompt.length > 16000) return jsonError(400, 'Prompt must contain 1–16000 characters.');
      if (input.mode !== undefined && !['read-only', 'workspace-write'].includes(input.mode)) return jsonError(400, 'Choose read-only or workspace-write.');
      if (process.env.PONGUSTACK_WINDOWS_SANDBOX && process.env.PONGUSTACK_WINDOWS_SANDBOX !== 'mxc') return jsonError(503, 'Unsupported Windows task sandbox override. Use mxc or remove PONGUSTACK_WINDOWS_SANDBOX to use your Codex configuration.');
      // Body reads yield: another request may have acquired the runner meanwhile.
      if (active()) return jsonError(409, 'A Codex task is active. Finish or cancel it before starting another.');
      const project = realpathSync(process.env.PONGUSTACK_PROJECT_DIR || resolveConfig().projectDir);
      const current: Task = { id: ++sequence, status: 'awaiting-approval', output: '', exitCode: null, truncated: false,
        mode: input.mode || 'read-only', project, prompt: input.prompt, approval: null };
      task = current;
      deadline = setTimeout(() => {
        if (task === current && !stopCodexTask('timed-out')) append(current, '\nDeadline exceeded; the owned process could not be stopped. Cancel it in Codex.');
      }, 600000); deadline.unref();
      if (current.mode === 'workspace-write') current.approval = { id: randomUUID(), kind: 'task', title: 'Allow this task to edit your project?',
        details: `Project: ${project}\n\nTask:\n${current.prompt}\n\nCodex may edit files and run commands inside this project. Network access is restricted. Further approval requests will pause here. Review the result before committing.` };
      else launch(current);
      return json(state(), { status: 202 });
    } },
    { method: 'POST', path: '/codex/approval', auth: 'root-bearer', surfaces: ['local'], handler: async req => {
      let input: any; try { input = await body(req); } catch (error) { return jsonError(400, (error as Error).message); }
      if (!task?.approval || input.taskId !== task.id || input.approvalId !== task.approval.id) return jsonError(409, 'This approval is no longer pending. Refresh the task.');
      const approval = task.approval;
      if (approval.kind === 'task') {
        if (!['approve', 'decline'].includes(input.decision)) return jsonError(400, 'Choose approve or decline.');
        append(task, JSON.stringify({ type: 'item.completed', item: { text: `Project edit task ${input.decision === 'approve' ? 'approved' : 'declined'}.` } }) + '\n');
        if (input.decision === 'decline') stopCodexTask('declined');
        else launch(task);
      } else {
        try { if (!session) throw new Error('Codex connection closed.'); session.respond(input.approvalId, input.decision, input.answers); }
        catch (error) { return jsonError(400, (error as Error).message); }
      }
      return json(state());
    } },
    { method: 'POST', path: '/codex/cancel', auth: 'root-bearer', surfaces: ['local'],
      handler: () => stopCodexTask() ? json(state()) : jsonError(503, 'Could not stop the owned Codex process. Task remains active.') },
  ];
}
export const codexRoutes = createCodexRoutes();
