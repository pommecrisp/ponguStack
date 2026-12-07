# ponguStack browser strategy

Status: implementation plan, presented before browser changes.

## Decision

Retain Playwright's matched Chromium distribution and the existing browser
command engine. Own the launcher, profiles, task controls, extension, and QA
evidence. Do not fork Chromium's engine or modify a signed browser binary.
The executable's vendor identity remains Chromium; ponguStack branding belongs
to our launcher and interface. A separately signed desktop application is a
later packaging milestone, not a claim made by the development launcher.

Playwright recommends its bundled Chromium for compatibility:
<https://playwright.dev/docs/browsers>.

An Electron shell is a viable later option if a custom tab strip and desktop
installer become requirements. It adds another browser embedding and security
surface before improving the existing QA engine. See
<https://www.electronjs.org/docs/latest/tutorial/security>.

## What the fork already contains

- Playwright navigation, snapshots, input, screenshots and diagnostics.
- Headed Chromium with a persistent project profile and an extension sidebar.
- A Node.js server bundle for Windows, where Bun's Playwright transport fails.
- Loopback authentication, scoped browser pairing and permission helpers.

The inherited Bash/Perl build, Aside-first skill routing and Claude terminal
are migration work. A successful build does not qualify every inherited helper.

## Implementation order

1. Add a cross-platform build and a branded Node launcher. Keep Node as the
   Windows browser server runtime and use repository-scoped state by default.
2. Make Codex-discoverable skills canonical, with concise SKILL.md entrypoints,
   optional references and agents/openai.yaml metadata. Remove Aside and Claude
   dependencies from the installed core workflows.
3. Qualify browser launch, navigation, interaction, evidence and shutdown on
   Windows and Linux. Retain real failures and unsupported coverage.
4. Port sidebar task execution to Codex with cancellation, explicit user
   handoff and project-local execution. Do not expose an unauthenticated shell
   or claim native Windows PTY support from a Linux-only implementation.
5. Package signed Windows and Linux releases, preserving Chromium and other
   dependency notices. Add clean-machine install, update and rollback checks.

## Release acceptance

Each OS needs install and refresh checks from a path with spaces, headed and
headless smoke tests, isolated profiles, authenticated command transport,
shutdown and cancellation checks, and a complete Codex task run. Sign-in and
MFA remain user handoff steps. Cookie import is optional and must be qualified
separately. Paid security evaluation and optional integrations must report their
own readiness; they cannot inherit a passing browser verdict.

## Task approval implementation (2026-12-07)

The task window and sidebar now stage project-edit tasks for explicit one-task
consent. Write execution uses Codex app-server over owned stdio with
workspace-write containment, restricted command network access, and one-time
command/file decisions. Inline user questions and fail-closed handoff are
supported. Read-only remains the default. See
[task approvals](pongustack-task-approvals.md) for validation and remaining gates.

## Proposed production host adapters

Keep the browser/evidence engine separate from the coding host. The original
gstack workflow runs skills in the host coding agent; its optional browser
terminal launches Claude Code through a PTY. That is not a workaround for the
Codex Windows provisioning service.

For production, prefer a host adapter that submits the reviewed task and project
to a supported Codex host interface, with the host retaining its permissions,
approvals and model configuration. Use an explicit task/context handoff when a
host cannot accept programmatic submissions. Do not assume an API can inject
arbitrary prompts into any existing desktop chat. A Claude terminal adapter can
provide the original style of interactive experience where its PTY is qualified.

This host-routing direction is proposed, not implemented by the current
standalone task endpoints. Keep the independent app-server worker as an optional
execution provider for self-contained browser sessions. Its native Windows MXC
path has now passed the browser-to-file-edit workflow without registry changes;
the legacy elevated provisioning path remains blocked on this machine. A host
adapter does not grant broader filesystem access or bypass host approvals.
