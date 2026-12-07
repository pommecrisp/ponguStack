# Task approvals and handoff

Implemented locally on 2026-12-07. No release or deployment was published.

## User workflow

Open a connected task window with `node bin/pongustack.mjs browser --task-window`,
or use the extension sidebar. Read only is the default permission mode.
Choose **Edit project files**, enter the task and constraints, and select
**Run task**. No Codex process starts until **Approve task** is selected on
the review card showing the exact submitted prompt and canonical project path.
Changing the draft after submission does not change the task being approved.
**Decline** ends the pending task without launching Codex.

Write execution uses the installed Codex app-server over an owned stdio process,
following its [interactive approval protocol](https://developers.openai.com/codex/app-server/).
It preserves the configured model/provider/reasoning selection, requests a
workspace-write sandbox, limits writable roots to the selected project,
excludes temporary-directory write exemptions and restricts command network
access. The model's service connection still uses the existing Codex login.

Command requests show the command, working directory, reason and network context
when supplied. **Approve once** maps to the one-request `accept` decision;
**Decline** maps to `decline`. Command approval may allow that action outside
the sandbox, which the card states explicitly. No session-wide grant or
exec-policy amendment is accepted. File requests require patch details; requests
for a broader write root are handed off instead of granted.

Nonsecret user questions can be answered inline. Unsupported protocol requests,
secret questions, missing action details and broader permission requests pause
for handoff. Complete manual steps in Codex, cancel the browser task and submit
again. This is a cancel/retry handoff, not transfer of the same conversation to
the desktop app. Model/auth failures retain an actionable handoff after the
owned process exits. Credentials are never requested through the page.

Read-only tasks retain the existing `codex exec --sandbox read-only` path.
The ten-minute total deadline includes time waiting for approval. Cancellation
clears pending decisions and stops the owned process tree. It does not undo
edits already applied; review the Activity output and project diff afterward.

## Authentication and replay boundaries

- `/codex/approval` requires the daemon root bearer and is local-only, matching
  the existing task/cancel endpoints.
- `/welcome/approval` requires the same-origin task capability and is local-only.
  The daemon bearer remains absent from the welcome page.
- Decisions must match both the current task ID and pending random approval ID.
  A decision is consumed once. Stale requests return 409; unsupported decisions
  are rejected. New tasks are refused while one is running or waiting.
- The page and sidebar render approval text, commands, diffs and output as text,
  including model-provided content. They do not interpret it as HTML.
- Project paths, prompts, commands and sandbox policies cannot be replaced by
  the approval request. The server launches the previously reviewed task.

## Verification so far

Native Windows with Node.js 22.23.2, local Bun 1.4.0, shell Codex CLI 0.139.0
and desktop Codex CLI 0.174.0-alpha.17:

- Native build, product TypeScript check and 38-skill freshness check passed.
- Node port suite: 9 passed, including browser interactions and shared CLI resolution. The UI regression
  now covers write-consent display, safe text rendering, decline, approval,
  cancellation and recovering a pending decision after reload.
- Focused task routes, welcome and approval bridge tests passed. The bridge
  tests use a local JSON-RPC fixture; they cover command accept/decline, patch
  detail display, user questions, unsupported requests and failure handoff.
- Route inventory/authentication plus extension tests: 291 passed. New approval
  routes remain local-only; scoped tokens and tunnel access cannot use them.
- Native browser smoke passed navigation, snapshot, input, click, screenshot,
  task-route authentication and shutdown of its owned test daemon.
- In the actual connected browser, a disposable project task was submitted and
  declined. `message.txt` retained its original SHA-256
  `95790fc219ce8ddd71336312c14a4833c1ef2aa6d8e556ac0b4f70fd74af7582`.
- A second task was approved in the browser and reached the live Codex service.
  The service rejected the configured `gpt-6.1-sol` with `model_not_found` /
  `model_not_in_accessible_catalog`. The file remained unchanged. The login's
  older CLI's local catalog listed GPT-5.5 as default. The user authorized a
  test-only GPT-5.5 override; the live service rejected that model too, and the
  file stayed unchanged. The browser's actionable failure handoff was verified.

The shell CLI was version 0.139.0 while the installed desktop runtime was
0.174.0-alpha.17. The newer runtime's catalog lists the user's configured
`gpt-6.1-sol`. The launcher now uses `PONGUSTACK_CODEX_PATH` when explicitly set,
otherwise the existing `CODEX_APP_RUNTIME_CLI_PATH` supplied by Codex desktop,
otherwise the shell executable. Doctor and task execution use that same
selection. No model/provider/reasoning config is rewritten.

## Authorized desktop CLI live test

The user authorized desktop CLI execution with the existing `gpt-6.1-sol`
configuration. The actual browser workflow submitted and approved task 3 in
the disposable project. The model was accepted and began the requested
read/apply_patch/verify workflow. Its first command failed before process creation:

```text
Failed to create unified exec process: app runtime provisioning service is unavailable; refusing helper fallback
Exit: -1
```

The model reported that no files were changed and that no commit or push was
attempted. Independent SHA-256 verification confirmed `message.txt` remained
unchanged. This is a failed file-edit qualification, not a successful live edit.

Read-only desktop `codex doctor --json` reported `sandbox.helpers` warning:
“elevated Windows sandbox provisioning is incomplete or outdated”, with
provisioning `incomplete`. The Codex sandbox service was running; the
`HKLM:\SOFTWARE\OpenAI\Codex\WindowsSandboxService\RegisteredCore` key was absent.
The missing key alone is not a complete root-cause diagnosis. The local doctor
report and the actual command failure establish the provisioning blocker.

The original run completed its model turn with exit 0 despite the failed tool.
The bridge now recognizes this specific process-creation failure and stops in
`awaiting-handoff`, preserving sandbox enforcement. A regression reproduces
the failed tool followed by a completed turn and verifies that it cannot be
reported as a completed task. All 6 approval-bridge tests pass after this fix;
the native rebuild, product typecheck and whitespace check also pass.
The live model was not rerun after this status fix because provisioning is still
unavailable and a repeat would not qualify editing.

## Successful solution without registry changes

The user ruled out registry edits and registry permission changes. No such
changes were made. Read-only inspection found the sandbox service and setup
executables present, and the service running. A missing winapp executable was
not established as a Codex dependency or the cause of this failure.

The current [Windows sandbox guide](https://learn.chatgpt.com/docs/windows/windows-sandbox#enable-mxc)
documents Microsoft Execution Containers (MXC) as a supported native alternative
to the legacy elevated sandbox. Its one-command compatibility probe succeeded
on this machine with MXC_OK and exit 0, preserving managed configuration and the
workspace permission profile. No saved setting was changed by the probe.

Added an optional per-launch PONGUSTACK_WINDOWS_SANDBOX=mxc setting. On native
Windows it passes only the windows.sandbox=mxc override to the task CLI. It
does not change the model, global Codex config, writable roots, network policy,
registry, accounts or firewall. Explicit MXC selection fails when unsupported;
it does not silently enable a legacy or unsandboxed fallback.

A separate browser daemon on loopback port 58744 used desktop CLI
0.174.0-alpha.17 and the existing gpt-6.1-sol configuration. The complete
browser workflow passed: submit task, review the exact task/project, approve,
read message.txt, apply_patch, verify and render completion. The model turn
completed with exit 0. Independent verification confirmed these exact 36 bytes:

```text
ponguStack live workflow verified.\r\n
```

The ending is CRLF, preserving the fixture's Windows newline convention; the
prompt required a final newline and did not require LF specifically. The model
initially checked against LF, reported the mismatch, then verified the actual
CRLF bytes successfully. Independent verification confirmed no BOM and the exact
content, plus unchanged fixture instructions. SHA-256:
6a779c05ed127ef3d23474ae55967ab17842e571f230984f4743f104227021b2.
The Activity patch identified only message.txt. Nothing was committed or pushed.

All 15 focused route/approval/welcome tests passed after adding the MXC option,
including a check that the runtime override does not override model selection.
The native build, product typecheck and whitespace checks passed. Linux and
release gates remain separate. The earlier legacy provisioning failure remains
real, but repairing it is unnecessary for this verified MXC path.

For another native Windows project, first run the documented MXC probe. Launch
an idle/new ponguStack session with the setting in that shell:

```powershell
$env:PONGUSTACK_WINDOWS_SANDBOX = 'mxc'
node bin/pongustack.mjs browser --task-window
```

Use an absolute launcher path from other project directories. Existing daemons
retain the environment they started with; finish their work before disconnecting
and relaunching, or use a separate project-local state directory. The global
Codex configuration is unchanged.

Private evidence is in `.context/pongustack-live-write-evidence.json`; the
disposable project is `.context/live approval project`. No real application
source was submitted as the live edit target.
The rejected GPT-5.5 attempt is retained separately in
`.context/pongustack-live-gpt55-evidence.json`. Its local test wrapper was used
only by that disposable daemon; normal launcher sessions have no model override.
The desktop attempt is retained in `.context/pongustack-live-desktop-evidence.json`;
its redacted doctor report is `.context/pongustack-desktop-doctor.json`.

Successful MXC evidence is retained in .context/pongustack-live-mxc-evidence.json
and .context/pongustack-live-mxc-verification.json.

This does not certify full release readiness. Linux execution, signed packages,
clean-machine workflows and the full inherited suite remain separate gates.
Older portable archives must be rebuilt and reverified to include this change.
