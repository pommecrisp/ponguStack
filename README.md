# ponguStack

Codex-first engineering workflows and a dedicated Chromium automation environment
for Windows and Linux. Adapted from [gstack](https://github.com/garrytan/gstack).

**Development rebuild:** 38 Codex skills, a branded launcher and a native build
path are implemented. See [migration status](docs/pongustack-migration.md) for
verification results and remaining work. Unsigned portable development archives
and their [packaging instructions](docs/pongustack-packaging.md) are available locally;
full release acceptance remains blocked in the [validation record](docs/pongustack-validation.md).

## Get started

```powershell
git clone https://github.com/pommecrisp/ponguStack.git
Set-Location -LiteralPath ./ponguStack
./setup.ps1
```

On Linux:

```bash
git clone https://github.com/pommecrisp/ponguStack.git
cd ponguStack
bash ./setup.sh
```

Prerequisites: Git, Node.js 22+, npm and authenticated Codex. Setup installs a
repository-local Bun 1.4.0, the locked dependencies, browser binaries and skills.
It does not install Claude Code or change your Codex model configuration.
Run `codex login status` to check authentication. Corporate TLS environments may
need their trusted CA supplied through `NODE_EXTRA_CA_CERTS`; keep verification on.

Open this checkout in Codex to discover `.agents/skills/pongustack-*`. Invoke
`$pongustack-office-hours` to clarify a problem, then use planning, implementation,
review and QA workflows. The skills are structured instructions; they do not
install third-party integrations or guarantee model behavior.

For another project, use `node /absolute/path/to/ponguStack/bin/pongustack.mjs`
from that project's directory. Skill installation into other projects is manual:
copy only the selected `.agents/skills/pongustack-*` folders into their
`.agents/skills/`, and use the absolute launcher path for browser commands.

## Browser

```powershell
node bin/pongustack.mjs doctor
node bin/pongustack.mjs browser --task-window
node bin/pongustack.mjs browse goto https://example.com
node bin/pongustack.mjs browse snapshot -i
node bin/pongustack.mjs browse disconnect
```

Use `browser --task-window` to open a connected Run Task page, including in an
already running headed browser. Plain `/welcome` and the static preview cannot
authorize tasks. If the connection expires, rerun the command; it preserves
existing tabs. Check `doctor` and `codex login status` if execution fails.

Use `browser` for visible Chromium or a browse command for headless automation.
A live session is preserved; switch modes only after disconnecting it.
Browser state and evidence belong in the target project's ignored `.pongustack/`.
Do not commit profiles, cookies or captured network credentials.

The [browser strategy](docs/pongustack-browser-plan.md) retains Playwright's
matched Chromium and owns the launcher, profile, controls and evidence layer.
Chromium retains its vendor executable identity. A fully branded signed desktop
installer is tracked separately. Tasks are read-only by default. Choose
**Edit project files** to review and approve the exact task and project before
Codex starts. Command/file approval requests pause for a one-time decision;
questions can be answered inline. Unsupported requests and sign-in require
handoff to Codex. Cancel remains available while waiting. Aside is not part
of the core workflow. Browser sign-in and MFA remain explicit user handoff steps.

Approval controls are available in both the welcome task window and extension
sidebar. Write tasks use Codex app-server with a workspace-write sandbox,
restricted command network access and no additional writable roots. They use
your configured model; an unavailable model produces an actionable handoff.
Read-only tasks retain the existing noninteractive runner. See
[approval workflow and validation](docs/pongustack-task-approvals.md).

Optional environment settings:

| Setting | Meaning |
| --- | --- |
| `PONGUSTACK_CODEX_PATH` | Explicit Codex executable; otherwise prefer the desktop runtime when available, then shell Codex. No model override. |
| `PONGUSTACK_WINDOWS_SANDBOX=mxc` | Use native MXC for tasks on a compatible Windows device, without changing global Codex settings. Explicit selection fails if MXC is unavailable. |
| `PONGUSTACK_HOME` | Private global state directory; default `~/.pongustack`. |
| `PONGUSTACK_STATE_DIR` | Project browser state; default `<working-directory>/.pongustack`. |
| `PONGUSTACK_CHROMIUM_PATH` | Explicit compatible Chromium executable. |

## Workflows

| Stage | Skills (prefix each with `pongustack-`) |
| --- | --- |
| Think and plan | office-hours, spec, plan-ceo-review, plan-eng-review, plan-design-review, plan-devex-review, autoplan |
| Build and design | design-consultation, design-shotgun, design-html, investigate, learn |
| Review and test | review, deslop-shared-libs, test-audit, qa, qa-only, design-review, devex-review, cso, benchmark, health |
| Ship and reflect | ship, land-and-deploy, canary, document-release, document-generate, retro, setup-deploy |
| Browser | browse, open-pongustack-browser, scrape |
| Scope and continuity | careful, freeze, guard, unfreeze, context-save, context-restore |

`qa-only` reports without editing product code or tests. API, CLI, worker and
webhook QA uses native tools and isolated fixtures. Unavailable tooling is a
coverage gap. Safety and scope skills are advisory; Codex permissions remain
the execution boundary. External reviewers and paid evaluations are optional.

## Contributing

Read [AGENTS.md](AGENTS.md) for the current build and validation contract, and
[migration status](docs/pongustack-migration.md) before porting an inherited helper.
Generate skills with `npm run skills:generate`; check them with
`npm run skills:check`. Canonical Codex skills and metadata are versioned.

The inherited gstack workflow templates, host adapters, historical documentation
and evaluation tooling remain in this checkout for reference and regression
work. They are not all ported or registered by ponguStack setup. Internal
`GSTACK_*` names remain compatibility details behind the branded launcher.

## Attribution

ponguStack is pommecrisp's Codex adaptation of gstack, created by Garry Tan and
contributors. Preserve [LICENSE](LICENSE) and [third-party notices](NOTICE.md).
Playwright, Chromium and bundled dependencies retain their own notices.
