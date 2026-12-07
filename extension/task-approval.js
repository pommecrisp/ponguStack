/* Shared welcome/sidebar approval UI. Server-provided text is never interpreted as HTML. */
window.createPonguTaskApproval = (container, decide, fail) => {
  let shown, busy = false;
  const node = (tag, text) => { const element = document.createElement(tag); if (text) element.textContent = text; return element; };
  return task => {
    const approval = task?.approval;
    container.hidden = !approval;
    if (!approval) { shown = undefined; container.replaceChildren(); return; }
    if (shown === approval.id) return;
    shown = approval.id; container.replaceChildren();
    container.append(node('h3', approval.title), node('pre', approval.details));
    const answers = [];
    for (const question of approval.questions || []) {
      const label = node('label', question.question);
      const field = node('textarea'); field.rows = 2; field.maxLength = 4000;
      label.append(field); container.append(label); answers.push([question.id, field]);
      if (question.options?.length) container.append(node('p', question.options.map(option => `${option.label}: ${option.description}`).join('\n')));
    }
    const actions = node('div'); actions.className = 'actions';
    const button = (title, decision) => {
      const control = node('button', title); control.type = 'button';
      control.addEventListener('click', async () => {
        if (busy) return;
        busy = true; for (const child of actions.children) child.disabled = true;
        try { await decide({ taskId: task.id, approvalId: approval.id, decision,
          ...(answers.length ? { answers: Object.fromEntries(answers.map(([id, field]) => [id, field.value])) } : {}) }); }
        catch (error) { fail(error.message); }
        finally { busy = false; for (const child of actions.children) child.disabled = false; }
      });
      actions.append(control);
    };
    if (approval.kind === 'input') button('Send answers', 'answer');
    else if (approval.kind !== 'handoff') {
      button(approval.kind === 'task' ? 'Approve task' : 'Approve once', 'approve');
      button('Decline', 'decline');
    }
    button('Cancel task', 'cancel');
    container.append(actions);
  };
};
