import { test, expect, afterAll } from 'bun:test';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createCodexRoutes, stopCodexTask } from '../../browse/src/routes/codex';

const fixture = mkdtempSync(join(tmpdir(), 'pongustack write protocol '));
const log = join(fixture, 'requests.jsonl');
const fake = join(fixture, 'server.mjs');
writeFileSync(fake, `
import {createInterface} from 'node:readline'; import {appendFileSync} from 'node:fs';
const send=x=>console.log(JSON.stringify(x)); let prompt;
appendFileSync(${JSON.stringify(log)},JSON.stringify({argv:process.argv.slice(2)})+'\\n');
createInterface({input:process.stdin}).on('line',line=>{
const m=JSON.parse(line); appendFileSync(${JSON.stringify(log)},line+'\\n');
if(m.method==='initialize')send({id:m.id,result:{}});
if(m.method==='thread/start')send({id:m.id,result:{thread:{id:'thread-fixture'}}});
if(m.method==='turn/start'){
prompt=m.params.input[0].text;send({id:m.id,result:{turn:{id:'turn-fixture'}}});
if(prompt==='command')send({id:'approval',method:'item/commandExecution/requestApproval',params:{itemId:'cmd',threadId:'thread-fixture',turnId:'turn-fixture',command:'echo fixture',cwd:${JSON.stringify(fixture)},reason:'Fixture approval'}});
else if(prompt==='files'){
send({method:'item/started',params:{item:{id:'patch',type:'fileChange',changes:[{path:'fixture.txt',kind:{type:'add'},diff:'+hello'}]}}});
send({id:'approval',method:'item/fileChange/requestApproval',params:{itemId:'patch',threadId:'thread-fixture',turnId:'turn-fixture'}});
}else if(prompt==='input')send({id:'approval',method:'item/tool/requestUserInput',params:{questions:[{id:'choice',question:'Which fixture?',isSecret:false,options:null}]}});
else if(prompt==='fail')send({method:'turn/completed',params:{turn:{status:'failed',error:{message:JSON.stringify({error:{message:'Fixture model unavailable'}})}}}});
else if(prompt==='stdin')send({id:'approval',method:'item/commandExecution/requestApproval',params:{kind:'writeStdin',command:'echo earlier-command',threadId:'thread-fixture'}});
else if(prompt==='runtime-fail'){
send({method:'item/completed',params:{item:{id:'runtime',type:'commandExecution',command:'Get-Content message.txt',aggregatedOutput:'Failed to create unified exec process: app runtime provisioning service is unavailable; refusing helper fallback',exitCode:-1}}});
send({method:'turn/completed',params:{turn:{status:'completed'}}});
}
else send({id:'approval',method:'unsupported/privilege',params:{}});
}
if(m.id==='approval'&&m.result){send({method:'item/completed',params:{item:{type:'agentMessage',text:JSON.stringify(m.result)}}});send({method:'turn/completed',params:{turn:{status:'completed'}}});}
});
`);
const routes = createCodexRoutes('node', [fake]);
const invoke = async (method: string, path: string, body?: unknown) => routes.find(r => r.method === method && r.path === path)!.handler(
  new Request(`http://127.0.0.1${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), {} as any, {} as any);
const state = async () => (await (await invoke('GET', '/codex/task')).json() as any).task;
async function waitFor(predicate: (task: any) => boolean) {
  for (let i = 0; i < 200; i++) { const task = await state(); if (predicate(task)) return task; await Bun.sleep(20); }
  throw new Error('Task did not reach the expected state: ' + JSON.stringify(await state()));
}
async function settled() { await Bun.sleep(100); }
const decide = (task: any, decision: string, extra = {}) => invoke('POST', '/codex/approval', { taskId: task.id, approvalId: task.approval.id, decision, ...extra });
afterAll(() => { stopCodexTask(); rmSync(fixture, { recursive: true, force: true }); });

test('write tasks cannot launch without exact one-task consent, and stale approvals cannot authorize another task', async () => {
  const response = await invoke('POST', '/codex/task', { prompt: 'command', mode: 'workspace-write' });
  expect(response.status).toBe(202);
  const task = await state();
  expect(task.status).toBe('awaiting-approval'); expect(task.approval.kind).toBe('task');
  expect(task.approval.details).toContain(task.project); expect(task.approval.details).toContain('command');
  expect(existsSync(log)).toBe(false);
  expect((await invoke('POST', '/codex/approval', { taskId: task.id, approvalId: 'stale', decision: 'approve' })).status).toBe(409);
  expect((await invoke('POST', '/codex/task', { prompt: 'concurrent' })).status).toBe(409);
  expect((await decide(task, 'decline')).status).toBe(200);
  expect((await state()).status).toBe('declined'); expect(existsSync(log)).toBe(false);
  await invoke('POST', '/codex/task', { prompt: 'command', mode: 'workspace-write' });
  expect((await decide(task, 'approve')).status).toBe(409);
  await invoke('POST', '/codex/cancel', {});
});

test('interactive command approval is once only, preserves model selection and enforces workspace sandbox', async () => {
  await invoke('POST', '/codex/task', { prompt: 'command', mode: 'workspace-write' });
  await decide(await state(), 'approve');
  const task = await waitFor(t => t.approval?.kind === 'command');
  expect(task.approval.details).toContain('echo fixture');
  expect((await decide(task, 'acceptForSession')).status).toBe(400);
  expect((await decide(task, 'approve')).status).toBe(200);
  expect((await decide(task, 'approve')).status).toBe(409);
  const final = await waitFor(t => t.status === 'completed');
  expect(final.output).toContain('accept'); await settled();
  const requests = readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line));
  const start = requests.find(m => m.method === 'thread/start').params;
  expect(start.approvalPolicy).toBe('on-request'); expect(start.approvalsReviewer).toBe('user');
  expect(start.model).toBeUndefined(); expect(start.sandbox).toBe('workspace-write');
  const policy = requests.find(m => m.method === 'turn/start').params.sandboxPolicy;
  expect(policy.writableRoots).toEqual([task.project]); expect(policy.networkAccess).toBe(false);
  expect(policy.excludeTmpdirEnvVar).toBe(true); expect(policy.excludeSlashTmp).toBe(true);
});

test('concurrent task submissions cannot replace an owned pending task', async () => {
  const responses = await Promise.all([
    invoke('POST', '/codex/task', { prompt: 'first', mode: 'workspace-write' }),
    invoke('POST', '/codex/task', { prompt: 'second', mode: 'workspace-write' }),
  ]);
  expect(responses.map(response => response.status).sort()).toEqual([202, 409]);
  await invoke('POST', '/codex/cancel', {});
});

test('file declines, user input and unsupported handoff never silently approve requests', async () => {
  for (const kind of ['files', 'input', 'unsupported', 'stdin']) {
    await invoke('POST', '/codex/task', { prompt: kind, mode: 'workspace-write' });
    await decide(await state(), 'approve');
    const task = await waitFor(t => t.approval && t.approval.kind !== 'task');
    if (kind === 'files') {
      expect(task.approval.details).toContain('+hello'); await decide(task, 'decline');
      expect((await waitFor(t => t.status === 'completed')).output).toContain('decline');
    } else if (kind === 'input') {
      expect((await decide(task, 'answer', { answers: {} })).status).toBe(400);
      await decide(task, 'answer', { answers: { choice: 'literal & answer' } });
      expect((await waitFor(t => t.status === 'completed')).output).toContain('literal & answer');
    } else {
      expect(task.status).toBe('awaiting-handoff');
      expect((await decide(task, 'approve')).status).toBe(400);
      await invoke('POST', '/codex/cancel', {});
      expect((await state()).status).toBe('cancelled');
    }
    await settled();
  }
}, 20000);

test('a failed model turn retains actionable handoff after the process exits', async () => {
  await invoke('POST', '/codex/task', { prompt: 'fail', mode: 'workspace-write' });
  await decide(await state(), 'approve');
  const task = await waitFor(t => t.status === 'awaiting-handoff');
  await settled();
  expect((await state()).approval.details).toContain('Fixture model unavailable');
  expect((await decide(task, 'approve')).status).toBe(400);
  await invoke('POST', '/codex/cancel', {});
  expect((await state()).status).toBe('cancelled');
});

test('a runtime provisioning failure cannot be reported as a completed task', async () => {
  await invoke('POST', '/codex/task', { prompt: 'runtime-fail', mode: 'workspace-write' });
  await decide(await state(), 'approve');
  await waitFor(t => t.status === 'awaiting-handoff');
  await settled();
  expect((await state()).approval.details).toContain('Windows sandbox setup or repair');
  expect((await state()).status).not.toBe('completed');
  await invoke('POST', '/codex/cancel', {});
});

test('explicit Windows MXC selection is passed to Codex without overriding the model', async () => {
  if (process.platform !== 'win32') return;
  const previous = process.env.PONGUSTACK_WINDOWS_SANDBOX;
  process.env.PONGUSTACK_WINDOWS_SANDBOX = 'mxc';
  try {
    await invoke('POST', '/codex/task', { prompt: 'command', mode: 'workspace-write' });
    await decide(await state(), 'approve');
    const task = await waitFor(t => t.approval?.kind === 'command');
    await decide(task, 'decline'); await waitFor(t => t.status === 'completed'); await settled();
    const starts = readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line)).filter(row => row.argv);
    expect(starts.at(-1).argv).toEqual(['-c', 'windows.sandbox="mxc"', 'app-server', '--stdio']);
  } finally {
    stopCodexTask();
    if (previous === undefined) delete process.env.PONGUSTACK_WINDOWS_SANDBOX;
    else process.env.PONGUSTACK_WINDOWS_SANDBOX = previous;
  }
});
