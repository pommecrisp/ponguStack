/** Codex app-server stdio bridge. Approvals are single-use; unknown requests wait for handoff. */
import type { ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import { randomUUID } from 'node:crypto';

export type TaskApproval = {
  id: string; kind: 'task' | 'command' | 'files' | 'input' | 'handoff';
  title: string; details: string;
  questions?: { id: string; question: string; options?: { label: string; description: string }[] }[];
};
type Call = { resolve: (value: any) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> };
type Pending = { rpcId: string | number; approval: TaskApproval };

export class CodexSession {
  private seq = 0;
  private calls = new Map<number, Call>();
  private pending: Pending[] = [];
  private items = new Map<string, any>();
  private closed = false;
  private threadId?: string;
  constructor(private proc: ChildProcess, private hooks: {
    output: (text: string) => void;
    approval: (approval: TaskApproval | null) => void;
    finish: (status: string, error?: string) => void;
  }) {
    const lines = createInterface({ input: proc.stdout! });
    lines.on('line', line => {
      if (this.closed) return;
      if (line.length > 2 * 1024 * 1024) { this.hooks.finish('failed', 'Codex protocol message exceeded the limit.'); return; }
      try { this.message(JSON.parse(line)); }
      catch (error) { this.hooks.finish('failed', `Codex protocol error: ${(error as Error).message}`); }
    });
    proc.once('close', () => { lines.close(); this.dispose(); });
    proc.stdin?.on('error', () => {});
  }
  private send(value: unknown) {
    if (this.closed || !this.proc.stdin?.writable) throw new Error('Codex connection closed.');
    this.proc.stdin.write(JSON.stringify(value) + '\n');
  }
  private call(method: string, params: unknown): Promise<any> {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.calls.delete(id); reject(new Error(`Codex ${method} timed out.`)); }, 30000);
      this.calls.set(id, { resolve, reject, timer });
      try { this.send({ id, method, params }); }
      catch (error) { clearTimeout(timer); this.calls.delete(id); reject(error as Error); }
    });
  }
  async start(project: string, prompt: string) {
    await this.call('initialize', { clientInfo: { name: 'pongustack', title: 'ponguStack Browser', version: '0.1.0' },
      capabilities: { experimentalApi: false } });
    this.send({ method: 'initialized' });
    const result = await this.call('thread/start', { cwd: project, sandbox: 'workspace-write', approvalPolicy: 'on-request',
      approvalsReviewer: 'user', ephemeral: true,
      developerInstructions: 'Work only on the submitted task in the selected project. Do not spawn subagents. Ask for approval before actions outside the workspace sandbox. Never request persistent permission grants.' });
    this.threadId = result.thread.id;
    const started = await this.call('turn/start', { threadId: this.threadId,
      input: [{ type: 'text', text: prompt, text_elements: [] }],
      sandboxPolicy: { type: 'workspaceWrite', writableRoots: [project], networkAccess: false, excludeTmpdirEnvVar: true, excludeSlashTmp: true } });
    if (!started.turn?.id) throw new Error('Codex did not start a turn.');
  }
  private message(message: any) {
    if (!message.method && message.id !== undefined) {
      const call = this.calls.get(message.id);
      if (!call) return;
      this.calls.delete(message.id); clearTimeout(call.timer);
      if (message.error) call.reject(new Error(message.error.message || 'Codex request failed.'));
      else call.resolve(message.result);
      return;
    }
    const p = message.params || {};
    if (message.id !== undefined) {
      if (this.pending.length >= 16) { this.hooks.finish('failed', 'Too many pending Codex requests.'); return; }
      const item = this.items.get(p.itemId);
      const approval: TaskApproval = { id: randomUUID(), kind: 'handoff', title: 'Continue in Codex',
        details: `Codex requested ${message.method}. This request is not supported here. Complete sign-in or other manual steps in Codex, cancel this task, then submit it again. No permission has been granted.` };
      if (message.method === 'item/commandExecution/requestApproval') {
        approval.kind = 'command'; approval.title = 'Approve this command once?';
        approval.details = JSON.stringify({ command: p.command || item?.command, cwd: p.cwd || item?.cwd,
          reason: p.reason, network: p.networkApprovalContext,
          scope: 'This command may run outside the project sandbox. Approval applies only to this request.' }, null, 2);
        if (!p.command && !item?.command) { approval.kind = 'handoff'; approval.details = 'Command details were not provided. Cancel and continue in Codex.'; }
        if ((p.kind && p.kind !== 'command') || p.environmentId) {
          approval.kind = 'handoff'; approval.details = 'Codex requested input to an existing terminal, a human command, or a remote environment action. Cancel and continue in Codex to review its full context.';
        }
      } else if (message.method === 'item/fileChange/requestApproval') {
        approval.kind = 'files'; approval.title = 'Approve these file changes once?';
        approval.details = JSON.stringify({ reason: p.reason, grantRoot: p.grantRoot, changes: item?.changes }, null, 2);
        // Root grants are persistent permission changes, not one-off patch approvals.
        if (p.grantRoot || !item?.changes?.length) { approval.kind = 'handoff'; approval.details = 'Codex requested a broader write root or supplied no patch details. Cancel and continue in Codex; this browser does not grant broader write roots.'; }
      } else if (message.method === 'item/tool/requestUserInput' || message.method === 'tool/requestUserInput') {
        if (Array.isArray(p.questions) && p.questions.length > 0 && p.questions.length <= 8 && p.questions.every((q: any) => typeof q.id === 'string' && typeof q.question === 'string' && !q.isSecret)) {
          approval.kind = 'input'; approval.title = 'Codex needs your input'; approval.details = '';
          approval.questions = p.questions.map((q: any) => ({ id: q.id, question: q.question, options: q.options || undefined }));
        }
      }
      if (p.threadId && p.threadId !== this.threadId) {
        approval.kind = 'handoff'; approval.details = 'This request belongs to a different Codex chat. Cancel and continue in Codex.';
      }
      this.pending.push({ rpcId: message.id, approval }); this.hooks.approval(this.pending[0].approval);
      return;
    }
    if (message.method === 'item/started' && p.item?.id) {
      if (this.items.size >= 128) this.items.delete(this.items.keys().next().value!);
      this.items.set(p.item.id, p.item);
    }
    if (message.method === 'item/completed' && p.item) {
      const item = p.item;
      this.items.delete(item.id);
      const text = item.type === 'agentMessage' ? item.text : item.type === 'commandExecution'
        ? `$ ${item.command}\n${item.aggregatedOutput || ''}\nExit: ${item.exitCode}`
        : item.type === 'fileChange' ? JSON.stringify({ status: item.status, changes: item.changes }, null, 2) : '';
      if (text) this.hooks.output(JSON.stringify({ type: 'item.completed', item: { text } }) + '\n');
      if (item.type === 'commandExecution' && item.exitCode !== 0 &&
          /Failed to create unified exec process: app runtime provisioning service is unavailable; refusing helper fallback/.test(item.aggregatedOutput || '')) {
        this.hooks.finish('failed', 'Windows sandbox provisioning is unavailable. Complete Windows sandbox setup or repair in Codex desktop, then cancel this task and retry. No sandbox fallback was enabled.');
      }
    }
    if (message.method === 'turn/completed') {
      let error = p.turn?.error?.message;
      try { const nested = JSON.parse(error); error = nested.error?.message || error; } catch {}
      this.hooks.finish(p.turn?.status === 'completed' ? 'completed' : p.turn?.status === 'interrupted' ? 'cancelled' : 'failed', error);
    }
    if (message.method === 'error' && p.error?.message) this.hooks.output(JSON.stringify({ type: 'error', message: p.error.message }) + '\n');
    if (message.method === 'serverRequest/resolved') {
      this.pending = this.pending.filter(entry => entry.rpcId !== p.requestId);
      this.hooks.approval(this.pending[0]?.approval || null);
    }
  }
  respond(id: string, decision: string, answers?: Record<string, string>) {
    const pending = this.pending[0];
    if (!pending || pending.approval.id !== id) throw new Error('This approval is no longer pending.');
    const approval = pending.approval;
    if (approval.kind === 'handoff') throw new Error('Complete the manual step in Codex and cancel this task.');
    let result: unknown;
    if (approval.kind === 'input') {
      if (decision !== 'answer' || !answers || typeof answers !== 'object') throw new Error('Answer the pending questions.');
      const values: Record<string, { answers: string[] }> = Object.create(null);
      for (const q of approval.questions!) {
        const answer = answers[q.id];
        if (typeof answer !== 'string' || !answer.trim() || answer.length > 4000) throw new Error('Each answer needs 1–4000 characters.');
        values[q.id] = { answers: [answer] };
      }
      result = { answers: values };
    } else {
      if (decision !== 'approve' && decision !== 'decline') throw new Error('Choose approve or decline.');
      result = { decision: decision === 'approve' ? 'accept' : 'decline' };
    }
    this.send({ id: pending.rpcId, result });
    this.pending.shift(); this.hooks.approval(this.pending[0]?.approval || null);
  }
  dispose() {
    this.closed = true; this.pending = []; this.items.clear();
    for (const call of this.calls.values()) { clearTimeout(call.timer); call.reject(new Error('Codex connection closed.')); }
    this.calls.clear();
  }
}
