/* Task-only browser page client. No root token or automatic task submission. */
(() => {
  const $ = id => document.getElementById(id);
  const form = $('task-form'), prompt = $('task-prompt'), context = $('task-context');
  const status = $('task-status'), output = $('task-output');
  const mode = $('task-mode');
  let capability;
  try { capability = sessionStorage.getItem('pongustack.task-capability'); } catch {}
  let connected = false, running = false, polling = false, submitting = false;
  try {
    const saved = JSON.parse(sessionStorage.getItem('pongustack.task-draft') || '{}');
    if (typeof saved.prompt === 'string') prompt.value = saved.prompt.slice(0, 10000);
    if (typeof saved.context === 'string') context.value = saved.context.slice(0, 5000);
  } catch {}
  form.addEventListener('input', () => {
    try { sessionStorage.setItem('pongustack.task-draft', JSON.stringify({ prompt: prompt.value, context: context.value })); } catch {}
  });
  const say = (message, error = false) => { status.textContent = message; status.dataset.state = error ? 'error' : 'ready'; };
  const controls = () => { $('task-run').disabled = !connected || running || submitting; $('task-cancel').disabled = !connected || !running; mode.disabled = running || submitting; $('task-connect').hidden = connected; };
  const renderApproval = window.createPonguTaskApproval($('task-approval'), async body => {
    show(await request(body.decision === 'cancel' ? 'cancel' : 'approval', body));
  }, message => say(message, true));
  const draft = () => context.value.trim() ? `${prompt.value.trim()}\n\nContext & constraints:\n${context.value.trim()}` : prompt.value.trim();
  async function request(action, body = {}) {
    const response = await fetch(`/welcome/${action}`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(capability ? { Authorization: `PonguTask ${capability}` } : {}) },
      body: JSON.stringify(body), signal: AbortSignal.timeout(12000), cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 401) {
        connected = false; capability = undefined;
        try { sessionStorage.removeItem('pongustack.task-capability'); } catch {}
        controls();
        throw new Error('Task connection expired. Open a fresh task window using the command below.');
      }
      throw new Error(result.error || `Request failed (${response.status}).`);
    }
    return result;
  }
  function show(result) {
    connected = true;
    const task = result.task; running = ['running', 'awaiting-approval', 'awaiting-input', 'awaiting-handoff'].includes(task?.status); controls();
    renderApproval(task);
    if (result.project) $('task-project').textContent = result.project;
    say(task ? `Task ${task.id} · ${task.status}${task.exitCode == null ? '' : ` · exit ${task.exitCode}`}` : 'Connected · Ready for a read-only task');
    if (!task) return;
    output.textContent = task.output.split('\n').map(line => {
      try { const event = JSON.parse(line);
        return event.type === 'item.completed' ? event.item?.text || '' : event.type === 'error' || event.type === 'turn.failed' ? event.message || event.error?.message || line : '';
      } catch { return line; }
    }).filter(Boolean).join('\n\n') || (task.status === 'running' ? 'Codex is working…' : task.approval ? 'Waiting for your decision. Codex has not been authorized to continue.' : 'No text output.');
    if (task.truncated) output.textContent += '\n[Output truncated]';
  }
  async function refresh() {
    if (!capability || polling) return;
    polling = true;
    try { show(await request('state')); } catch (error) { connected = false; controls(); say(error.message, true); }
    finally { polling = false; }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (!connected || running || submitting) return;
    const text = draft(); if (!text || text.length > 16000) { say('Keep the task and context within 16,000 characters.', true); return; }
    submitting = true; controls();
    try { show(await request('task', { prompt: text, mode: mode.value })); } catch (error) { say(error.message, true); }
    finally { submitting = false; controls(); }
  });
  $('task-cancel').addEventListener('click', async () => {
    try { show(await request('cancel')); } catch (error) { say(error.message, true); }
  });
  $('task-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(draft()); say('Task context copied.'); }
    catch { say('Clipboard unavailable. Select and copy the context fields.', true); }
  });
  async function connect() {
    const nonce = new URLSearchParams(location.hash.slice(1)).get('task-session');
    if (nonce) {
      history.replaceState(null, '', location.pathname + location.search);
      try {
        const result = await request('session', { nonce }); capability = result.capability;
        try { sessionStorage.setItem('pongustack.task-capability', capability); } catch {}
      }
      catch (error) { say(error.message, true); return; }
    }
    if (capability) await refresh();
  }
  connect();
  const timer = setInterval(refresh, 1500);
  window.addEventListener('pagehide', () => clearInterval(timer), { once: true });
})();
