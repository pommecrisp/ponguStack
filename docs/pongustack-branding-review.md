# ponguStack branding and browser review

Reviewed 2026-12-07. This is a scoped UI/task-connection verification, not full
release acceptance. Existing workspace changes were retained.

Subsequent work added [task approval and handoff support](pongustack-task-approvals.md).
The read-only limitations below describe the earlier branding-review revision.

## Project branding check

An automated content scan enumerated 3,225 tracked and nonignored untracked
project files using Git's file inventory; 3,215 were text files. Private ignored
profiles, dependencies, generated packages and Git internals were excluded.
The local per-file inventory is `.context/pongustack-branding-inventory.json`.
This was a repository-wide text scan with focused manual review of current
product surfaces, not a manual review of every source line.

The launcher, package metadata, current README, extension manifest, popup,
sidebar, welcome page and canonical skill names use ponguStack. The visible
content-script connection pill and refs heading still said gstack; both now
say ponguStack. Browser palette guidance is recorded in DESIGN.md.

2,093 text files contained an upstream/legacy term (gstack, Aside or Claude Code).
Those matches include inherited workflow templates, historical documentation,
fixtures, legacy host adapters, compatibility identifiers and upstream credits.
AGENTS.md and the migration record explicitly retain these sources. Do not
globally rename protocol keys, CSS IDs, environment variables or historical
fixtures as a branding substitution. Copyright, NOTICE and third-party credits
remain applicable. A complete retirement of legacy adapters is separate work.

## Background and copy

The welcome page now uses Tokyo Night navy surfaces, blue actions and lavender
text. The extension sidebar, popup, status pill and inspector stylesheet use
the same browser palette. Removed the welcome hero subparagraph, workflow-help
paragraph cards and development-status paragraph from the background. Task
instructions and connection recovery stay inside the task panel; attribution
stays in the footer. The community website's Odiambo direction is preserved.

Desktop and 390px-wide welcome layouts were visually inspected in the Codex
browser. The preview welcome page, script and stylesheet returned HTTP 200.
The connected review page visibly showed an enabled Run Task button and
“Connected · Ready for a read-only task”.

## Run Task diagnosis and recovery

The public welcome page is deliberately unable to authorize tasks on its own.
Fresh headed startup supplied a one-use nonce, but reconnecting to an existing
headed browser returned without supplying a fresh task window. Expired or plain
welcome URLs therefore left Run Task disabled. Unguarded sessionStorage access
could also stop the client before connection when storage was unavailable.

The launcher now supports:

```powershell
node bin/pongustack.mjs browser --task-window
```

Run this from the target project's directory (use an absolute launcher path
for other projects). It connects using the existing browser lifecycle rules,
authenticates locally to `/welcome/open`, validates the returned local address,
and opens a new tab with task-only authority. It preserves existing headed tabs
and does not force-restart a healthy headless daemon. A plain static preview
remains disconnected. The page now explains recovery, survives unavailable
storage for its current connection, handles expired capabilities and transport
failures, and prevents duplicate form submissions while a request is pending.
Authentication and the read-only execution boundary were retained.

If blocked:

1. Run `node bin/pongustack.mjs doctor`. Repair missing build/runtime/browser
   dependencies using the documented setup. Native checks here found Node,
   Git, local Bun, Chromium, built server and Codex authentication available.
2. Check `codex login status`; complete `codex login` yourself if needed.
3. Open a fresh task window with the command above. If a healthy headless daemon
   is active, finish that session before intentionally disconnecting it and
   launching headed; do not force-restart a session containing work.
4. Submit a read-only project task and inspect the Activity result. Live model
   execution was not submitted in this review; the interaction tests use an
   owned synthetic API and the route runner uses a local executable fixture.
5. Write-capable tasks still require interactive approval/handoff implementation
   and Windows/Linux end-to-end qualification. Enabling the button alone cannot
   provide write access. Previously produced portable archives must be rebuilt
   and reverified to include these source changes; no release was published.

## Validation

- Native build passed.
- Node port suite: 8 passed, including fresh/missing/expired task connection,
  context submission, safe output, cancellation, reload, storage denial and
  rejecting an unexpected task-window navigation target.
- Focused Bun routes, welcome and extension suite: 11 passed.
- Product TypeScript check passed; JavaScript syntax checks passed.
- All 38 canonical Codex skills passed freshness validation.
- Native browser smoke passed navigation, snapshot, input, click, screenshot,
  Codex endpoint authentication and confirmed shutdown of its owned test daemon.
- Fresh headed launch and reopening an already running headed browser both
  produced a connected task page; Codex browser inspection confirmed activation.

Initial sandbox runs could not access native loopback/browser resources and
could not complete process cancellation; the same focused checks passed with
native execution and the installed Playwright browser path. Two added UI test
waits were corrected: hash-only navigation needed an explicit reload, and a
persisted cancelled task correctly displays its status instead of “Connected”.
The full inherited free suite and platform release gates were not rerun for
this scoped change; their outstanding failures remain in the validation record.
