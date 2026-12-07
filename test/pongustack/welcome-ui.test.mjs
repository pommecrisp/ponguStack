/** Real page interactions against an owned synthetic task API; no model calls. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

test('page task context connects, submits literal context, renders output safely, cancels and survives reload', { timeout: 45000 }, async () => {
  const nonce = 'owned-test-nonce', capability = 'owned-test-task-capability';
  let task = null, submitted;
  const server = createServer(async (req, res) => {
    if (req.url === '/welcome') { res.setHeader('Content-Type', 'text/html'); res.end(readFileSync(new URL('../../browse/src/welcome.html', import.meta.url))); return; }
    if (req.url === '/welcome/approvals.js') { res.setHeader('Content-Type', 'text/javascript'); res.end(readFileSync(new URL('../../extension/task-approval.js', import.meta.url))); return; }
    if (req.url === '/welcome/tasks.js') { res.setHeader('Content-Type', 'text/javascript'); res.end(readFileSync(new URL('../../browse/src/welcome-tasks.js', import.meta.url))); return; }
    res.setHeader('Content-Type', 'application/json');
    let raw = ''; for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw || '{}');
    if (req.url === '/welcome/session' && body.nonce === nonce) { res.end(JSON.stringify({ capability })); return; }
    if (req.headers.authorization !== `PonguTask ${capability}`) { res.writeHead(401); res.end('{"error":"Denied"}'); return; }
    if (req.url === '/welcome/task') {
      submitted = body.prompt;
      task = { id: 1, status: 'running', exitCode: null, truncated: false,
        output: JSON.stringify({ type: 'item.completed', item: { text: '<img src=x onerror=alert(1)> literal output' } }) };
      if (body.mode === 'workspace-write') {
        task.status = 'awaiting-approval'; task.output = '';
        task.approval = { id: 'fixture-consent', kind: 'task', title: 'Allow this task to edit your project?', details: 'Project: owned-fixture\nTask: ' + submitted };
      }
    }
    if (req.url === '/welcome/approval') {
      assert.equal(body.taskId, task.id); assert.equal(body.approvalId, task.approval.id);
      task.status = body.decision === 'approve' ? 'running' : 'declined'; task.approval = null;
    }
    if (req.url === '/welcome/cancel') { task.status = 'cancelled'; task.approval = null; }
    res.end(JSON.stringify({ task, project: 'owned-fixture', sandbox: 'read-only' }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true, chromiumSandbox: process.platform === 'win32' });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/welcome`);
    assert.equal(await page.getByRole('button', { name: 'Run task' }).isEnabled(), false);
    assert.equal(await page.locator('#task-connect').isVisible(), true);
    assert.match(await page.locator('#task-connect').innerText(), /browser --task-window/);
    await page.goto(`http://127.0.0.1:${server.address().port}/welcome#task-session=${nonce}`);
    await page.reload();
    await page.waitForFunction(() => document.getElementById('task-status').textContent.includes('Connected'));
    assert.equal(new URL(page.url()).hash, '');
    await page.getByLabel('What are we working on?', { exact: true }).fill('Inspect docs & $HOME');
    await page.getByLabel('Context & constraints', { exact: true }).fill('No file edits. Keep `literal` context.');
    await page.getByRole('button', { name: 'Run task' }).click();
    await page.waitForFunction(() => document.getElementById('task-status').textContent.includes('running'));
    assert.equal(submitted, 'Inspect docs & $HOME\n\nContext & constraints:\nNo file edits. Keep `literal` context.');
    assert.equal(await page.getByRole('button', { name: 'Run task' }).isEnabled(), false);
    assert.equal(await page.locator('#task-output img').count(), 0);
    assert.match(await page.locator('#task-output').innerText(), /<img src=x/);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('task-status').textContent.includes('cancelled'));
    await page.reload();
    await page.waitForFunction(() => document.getElementById('task-status').textContent.includes('cancelled'));
    assert.equal(await page.getByLabel('Context & constraints', { exact: true }).inputValue(), 'No file edits. Keep `literal` context.');
    assert.equal(await page.getByRole('button', { name: 'Run task' }).isEnabled(), true);
    assert.equal(await page.locator('#task-connect').isVisible(), false);
    await page.getByLabel('Context & constraints', { exact: true }).fill('');
    await page.getByLabel('What are we working on?', { exact: true }).fill('Edit <img src=x onerror=alert(1)> literally');
    await page.getByLabel('Task permissions', { exact: true }).selectOption('workspace-write');
    await page.getByRole('button', { name: 'Run task' }).click();
    await page.getByRole('button', { name: 'Approve task', exact: true }).waitFor();
    assert.equal(await page.locator('#task-approval img').count(), 0);
    assert.match(await page.locator('#task-approval').innerText(), /owned-fixture/);
    assert.match(await page.locator('#task-output').innerText(), /Waiting for your decision/);
    await page.reload();
    await page.getByRole('button', { name: 'Decline', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('task-status').textContent.includes('declined'));
    await page.getByLabel('Task permissions', { exact: true }).selectOption('workspace-write');
    await page.getByRole('button', { name: 'Run task' }).click();
    await page.getByRole('button', { name: 'Approve task', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('task-status').textContent.includes('running'));
    assert.equal(await page.locator('#task-approval').isVisible(), false);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('task-status').textContent.includes('cancelled'));
    await page.evaluate(() => sessionStorage.setItem('pongustack.task-capability', 'expired'));
    await page.reload();
    await page.waitForFunction(() => document.getElementById('task-status').textContent.includes('expired'));
    assert.equal(await page.getByRole('button', { name: 'Run task' }).isEnabled(), false);
    assert.equal(await page.locator('#task-connect').isVisible(), true);
    const storageBlocked = await browser.newContext();
    await storageBlocked.addInitScript(() => Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('Storage blocked'); } }));
    const fresh = await storageBlocked.newPage();
    await fresh.goto(`http://127.0.0.1:${server.address().port}/welcome#task-session=${nonce}`);
    await fresh.waitForFunction(() => !document.getElementById('task-run').disabled);
    assert.equal(await fresh.getByRole('button', { name: 'Run task' }).isEnabled(), true);
    await storageBlocked.close();
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
});
