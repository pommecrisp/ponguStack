/* ponguStack Codex tasks: explicit submission, bounded output, cancellation. */
const codexForm = document.getElementById('codex-form');
const codexPrompt = document.getElementById('codex-prompt');
const codexOutput = document.getElementById('codex-output');
const codexStatus = document.getElementById('codex-status');
let codexPolling = false;
let codexSubmitting = false;
let codexActive = false;
function codexControls() {
  const connected = !!window.gstackServerPort && !!window.gstackAuthToken;
  document.getElementById('codex-run').disabled = !connected || codexActive || codexSubmitting;
  document.getElementById('codex-mode').disabled = codexActive || codexSubmitting;
  document.getElementById('codex-cancel').disabled = !connected || !codexActive;
}
const codexApproval = window.createPonguTaskApproval(document.getElementById('codex-approval'), async body => {
  showCodexTask((await codexRequest(body.decision === 'cancel' ? 'cancel' : 'approval', body)).task);
}, message => { codexStatus.textContent = message; });
async function codexRequest(route, body) {
  const port = window.gstackServerPort;
  const token = window.gstackAuthToken;
  if (!port || !token) throw new Error('Connect the ponguStack browser first.');
  const response = await fetch(`http://127.0.0.1:${port}/codex/${route}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
  return result;
}
function showCodexTask(task) {
  codexStatus.textContent = task ? `Task ${task.id}: ${task.status}${task.exitCode === null ? '' : ` (exit ${task.exitCode})`}` : 'Ready · Codex read-only tasks';
  const readable = task ? task.output.split('\n').map(line => {
    try {
      const event = JSON.parse(line);
      if (event.type === 'item.completed') return event.item?.text || '';
      if (event.type === 'error' || event.type === 'turn.failed') return event.message || event.error?.message || line;
      return '';
    } catch { return line; }
  }).filter(Boolean).join('\n\n') : '';
  codexOutput.textContent = readable + (task?.truncated ? '\n[Output truncated]' : '');
  codexActive = ['running', 'awaiting-approval', 'awaiting-input', 'awaiting-handoff'].includes(task?.status);
  codexControls();
  codexApproval(task);
}
codexForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (codexSubmitting) return;
  codexSubmitting = true; document.getElementById('codex-run').disabled = true;
  try { showCodexTask((await codexRequest('task', { prompt: codexPrompt.value, mode: document.getElementById('codex-mode').value })).task); }
  catch (error) { codexStatus.textContent = error.message; }
  finally { codexSubmitting = false; codexControls(); }
});
document.getElementById('codex-cancel').addEventListener('click', async () => {
  try { showCodexTask((await codexRequest('cancel', {})).task); }
  catch (error) { codexStatus.textContent = error.message; }
});
// Existing inspector/cleanup controls may stage text; submission stays explicit.
window.gstackInjectToTerminal = (text) => { codexPrompt.value = text; codexPrompt.focus(); return true; };
setInterval(async () => {
  codexControls();
  if (codexPolling || !window.gstackAuthToken) return;
  codexPolling = true;
  try { showCodexTask((await codexRequest('task')).task); }
  catch (error) { codexStatus.textContent = error.message; }
  finally { codexPolling = false; }
}, 1500);
codexControls();
