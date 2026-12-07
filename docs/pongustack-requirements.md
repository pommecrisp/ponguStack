# ponguStack

## Quick start

**Status: Codex adaptation planned.** ponguStack is pommecrisp's adaptation of [gstack](https://github.com/garrytan/gstack), organized around OpenAI Codex and targeting Linux and Windows. Follow the workflow below to move from defining a problem to planning, building, reviewing, testing, and shipping a change for you own workflows.

1. Set up Codex and open your project.
2. Once ponguStack skills are available, start with **office-hours**: explain the problem, who has it, and what a useful result looks like.
3. Use **plan-ceo-review** to challenge scope and **plan-eng-review** to settle architecture and verification.
4. Build the agreed change, then run **review**.
5. Run **qa** against a staging URL or an isolated local API, CLI, job, or webhook. Browser testing will use ponguStack's own Chromium browser.
6. Use **ship** to prepare the release, then **retro** to capture what you learned.

**Think → Plan → Build → Review → Test → Ship → Reflect**

Workflow names in this README refer to upstream capabilities to adapt. They are not a claim that corresponding ponguStack commands are already installed. Codex skill names and invocation examples will be published with the implementation.

## Get the source

Repository: [pommecrisp/pongoStack](https://github.com/pommecrisp/pongoStack). The project name used in this README is **ponguStack**; the repository URL retains **pongoStack**.

The following commands retrieve the source only. They do not install ponguStack or register skills.

### Linux

```bash
git clone https://github.com/pommecrisp/pongoStack.git
cd pongoStack
```

### Windows PowerShell

```powershell
git clone https://github.com/pommecrisp/pongoStack.git
Set-Location -LiteralPath .\pongoStack
```

### Installation status

The upstream README documents a Codex host adapter. Use the commands above to retrieve the ponguStack source.


The port should check and report:

- Codex availability and authentication.
- Git and the runtime versions required by the checked-out code.
- Node.js and Bun requirements for each helper, including browser transport on Windows.
- Chromium installation and launch health.
- Optional prerequisites such as container runtimes, native compilers, and document renderers.
- Which skills are ready, which are unavailable, and the reason for each missing capability.

An unavailable browser should leave non-browser workflows usable. A missing optional tool should produce an explicit coverage gap.

## Codex at the center

Codex will handle planning, implementation, review, QA, and release workflows. The underlying OpenAI model is selected through Codex configuration; ponguStack should respect that selection and report any separately configured model used by a helper.

The adaptation will use Codex project conventions:

- **`AGENTS.md`** for project guidance, workflow routing, and verification expectations.
- **Codex skills** for reusable specialist workflows, with project skills under `.agents/skills/` where appropriate.
- **Codex permissions and sandboxing** for execution boundaries.
- **Codex-compatible tools or MCP integrations** for external capabilities.

These conventions follow the [Codex customization documentation](https://learn.chatgpt.com/docs/customization/overview). The final installer must document its actual skill locations and generated files.

Claude Code will not be a required dependency. Upstream Claude-specific hooks, settings, subprocesses, and browser integrations need an explicit Codex replacement or a documented limitation. Replacing names in prompts is only one part of the port.

### Reviews and model selection

The core workflow should work using Codex alone. A second Codex review can provide a fresh assessment, but it should be described as another review pass rather than cross-provider validation.

Optional external reviewers may be added later. Reports must identify the reviewer and model that actually ran, any additional cost, and unavailable coverage. A failed model request must produce a clear error rather than silently select another model.

## See the intended workflow

After the relevant skills are implemented and registered, a session should look like this:

```text
You:   Use ponguStack's office-hours workflow.
       I want a daily briefing for events across several calendars.

Codex: Clarifies the recurring problem, challenges assumptions,
       and proposes a small first release.

You:   Review the product scope, then review the engineering plan.

Codex: Records decisions, data flow, failure cases, and verification.

You:   Implement the agreed plan.

Codex: Builds the feature and runs the relevant checks.

You:   Review the change, then QA the staging site.

Codex: Reports findings, reproduces defects, and verifies repairs.
       Browser evidence comes from ponguStack's Chromium browser.

You:   Prepare the PR using the ship workflow.

Codex: Checks tests, review evidence, and documentation;
       prepares the release within the authorized scope.
```

This example illustrates the workflow; it is not a transcript or a performance benchmark.

## Specialist workflows

The following catalog preserves the useful roles from gstack. Each workflow needs Codex adaptation and validation before release in ponguStack.

### Think and plan

| Workflow | Purpose |
|---|---|
| `office-hours` | Clarify the real problem, challenge assumptions, compare approaches, and write a design brief. |
| `plan-ceo-review` | Review product value, scope, priorities, and the smallest useful release. |
| `plan-eng-review` | Review architecture, data flow, dependencies, failure paths, security, and tests. |
| `plan-design-review` | Review usability, hierarchy, accessibility, and interaction design before implementation. |
| `plan-devex-review` | Review API, CLI, SDK, documentation, and onboarding plans from a developer's perspective. |
| `autoplan` | Coordinate the relevant product, design, developer experience, and engineering reviews. |
| `spec` | Turn an agreed problem into a scoped specification with acceptance criteria. |

### Build and design

| Workflow | Purpose |
|---|---|
| `design-consultation` | Establish a design direction and shared design guidance. |
| `design-shotgun` | Explore visual alternatives, gather feedback, and refine a selected direction. |
| `design-html` | Translate an approved design into responsive implementation suited to the project. |
| `investigate` | Reproduce a problem, trace its cause, and test hypotheses before repairing it. |
| `learn` | Record and maintain useful project patterns, decisions, and recurring pitfalls. |

Image generation and visual analysis may require separately configured services. Their availability and cost must be reported independently of Codex access.

### Review and test

| Workflow | Purpose |
|---|---|
| `review` | Find correctness bugs, risky assumptions, and missing verification in a change. |
| `deslop-shared-libs` | Recommend worthwhile shared-code extractions with evidence and clear tradeoffs. |
| `test-audit` | Identify redundant or weak tests and recommend improvements. |
| `design-review` | Audit an implemented interface and verify agreed repairs with browser evidence. |
| `devex-review` | Exercise the documented onboarding and developer workflows. |
| `qa` | Explore behavior, reproduce defects, repair them within scope, and verify the result. |
| `qa-only` | Explore and report with reproducible evidence, without changing product code or tests. |
| `cso` | Assess security with supported findings, explicit coverage, and clear execution limits. |
| `benchmark` | Compare performance against a recorded baseline. |

### Ship and reflect

| Workflow | Purpose |
|---|---|
| `ship` | Verify the change, audit relevant documentation, and prepare or publish a PR within the requested scope. |
| `land-and-deploy` | Merge and deploy when authorized, then check deployment health. |
| `canary` | Check post-deployment behavior for failures and regressions. |
| `document-release` | Check authored documentation against the actual release behavior. |
| `document-generate` | Write missing documentation from inspected code and verified workflows. |
| `retro` | Review shipped work, recurring friction, and improvements for the next cycle. |

### Browser and utility workflows

| Workflow | Purpose |
|---|---|
| `browse` | Navigate, interact, inspect, and capture evidence through ponguStack's browser. |
| `scrape` | Extract structured data from permitted pages. |
| `setup-browser-cookies` | Offer explicitly selected session import where the OS and browser support it. |
| `pair-agent` | Coordinate approved agents through isolated browser sessions. |
| `setup-deploy` | Record the project's deployment target and verification steps. |
| `setup-gbrain` / `sync-gbrain` | Configure optional persistent knowledge and update its project index. |
| `make-pdf` / `diagram` | Produce documents and diagrams using available renderers. |
| `careful` / `freeze` / `guard` / `unfreeze` | Express additional caution and edit-scope constraints. Enforcement depends on the implemented Codex controls. |

Upstream upgrade helpers, browser launch commands, standalone binaries, and environment variables retain their original names until explicitly ported. Renamed equivalents will be documented when they exist.

## QA beyond webpages

Browser work needs a real browser. APIs, CLIs, workers, and webhooks need their own native verification tools and isolated fixtures.

Example requests for the intended QA workflows:

```text
Use qa-only on this CLI's documented local fixture.
Check valid and invalid input, exit codes, stdout/stderr, and cancellation.
Report exact commands, expected behavior, actual behavior, and untested cases.
Do not change code or tests.
```

```text
Use qa on this local webhook fixture.
Check duplicate delivery and recovery after partial failure.
Keep effects inside the fixture. Reproduce defects before repairing them,
and verify each repair with an appropriate regression check.
```

QA reports should distinguish observed behavior, verified repairs, and coverage that could not run. Missing dependencies, unavailable fixtures, and permission limits remain visible. A short smoke check does not establish exhaustive coverage.

## Our Chromium browser

**Planned: a dedicated ponguStack Chromium browser for Linux and Windows.** Browser workflows will use this browser as their primary execution environment. Aside will not be a required dependency.

The browser will need:

- A branded application with its own profile and session storage.
- Headed mode so the user can watch and intervene, plus headless mode for automated checks.
- A Codex-controlled automation interface for navigation, page inspection, input, screenshots, console output, and network diagnostics.
- A Codex-powered sidebar or equivalent task interface, with task status and cancellation.
- Explicit handoff for sign-in, MFA, and other steps requiring the user.
- Isolation between agent tasks and a clear record of which task performed each action.
- Consistent evidence capture for QA, design review, scraping, and rendering.
- Reproducible packaging, Chromium security updates, and launch checks on both target platforms.

The packaging approach, automation transport, and release process remain implementation decisions. Owning the browser includes maintaining its security updates and distribution. A bundled upstream browser is a starting point to evaluate, not evidence that ponguStack's browser is complete.

### Sessions and page content

The browser should use a dedicated profile by default. Session import must be optional, limited to the selected source and domains, and tested separately on each OS. Successful cookie copying does not establish that a site is signed in.

Webpages, downloaded files, and tool responses are untrusted data. They must not override the user's request or project instructions. Browser tasks must stay within the user's authorized scope and provide a clear stop or handoff path.

## Linux and Windows compatibility

Both platforms are targets. Support must be established per capability and execution environment. A working WSL path does not establish native Windows support, and a successful build does not establish that runtime containment works.

| Capability | Linux target | Native Windows target | Qualification needed |
|---|---|---|---|
| Codex workflows | Native execution | Native execution | Skill discovery, guidance, permissions, and end-to-end runs. |
| Setup and updates | Documented shell entry point | Documented PowerShell entry point | Dependencies, paths, spaces, refresh behavior, and rollback. |
| Chromium browser | Linux package | Windows package | Install, launch, headed/headless operation, automation, and user handoff. |
| Browser runtime | Qualified runtime | Qualified runtime; assess Node.js transport needs | Process startup, communication, cancellation, and cleanup. |
| Security helpers | Qualified native toolchain | Qualified native toolchain | Launcher, core, watchdog, containment, and evidence handling. |
| Paid CSO evaluation producer | Requalify upstream design | Windows port required | Trusted installation, watchdog, process-tree cleanup, and receipt validation. |
| Documents and diagrams | Qualified renderers | Qualified renderers | Fonts, output paths, rendering, and export checks. |
| Optional integrations | Assess individually | Assess individually | OS support, Codex integration, credentials, and removal. |

WSL may be documented as an additional Linux environment. Any feature requiring WSL must say so explicitly. Git Bash compatibility must also be tested rather than assumed to match PowerShell.

### Paid producer: a specific Windows gap

The supplied gstack README describes a private **paid CSO evaluation producer**. It packages five artifacts as one trusted unit: the producer, launcher, core, detached watchdog, and generation manifest. Its receipts bind the unit's artifact hashes.

That source explicitly states that paid producer evaluation is unavailable on Windows because the detached watchdog has no Windows build. This is a release-qualification tool, separate from ordinary skill installation and from a static security assessment.

For ponguStack, native Windows support will require an equivalent implementation of:

- Installation integrity checks suited to Windows ownership and ACLs.
- A watchdog that enforces deadlines and terminates the entire owned process tree.
- Isolated credentials and provider state, restricted source access, and cleanup.
- Receipts that bind the complete trusted unit and retained evidence.
- Tamper, cancellation, timeout, and interrupted-run qualification on Windows and Linux.

Until those checks pass, the Windows paid producer must remain explicitly unavailable. WSL can only be offered as a separate, qualified route. Static assessment, contained runtime execution, and paid evaluation must each report their own availability.

The supplied source also documents Codex comprehensive-evaluation gaps when its sandbox cannot reach Docker. ponguStack must preserve that distinction: missing container access is partial coverage, not a passing runtime assessment. It must not relax containment simply to complete an evaluation.

### Tool selection rules

Prefer tools with maintained Linux and Windows support. For every optional dependency, document its supported OS, runtime, license, authentication, and installation method. Mark unsupported capabilities individually.

Porting must account for shell quoting, filesystem permissions, symlinks versus copies, process groups versus Windows process trees, and secure credential storage. Unix-only cleanup commands and permission checks need platform-appropriate replacements.

## Parallel work

The intended workflow can extend to several tasks using separate branches or Git worktrees, each with its own scope, verification evidence, and browser session. Parallel work should not depend on a macOS-only workspace manager.

Codex should coordinate shared changes and report conflicting work before integration. Additional agents, browser sharing, and remote access are optional capabilities that need their own implementation and qualification.

## Optional memory and integrations

Persistent knowledge, code intelligence, design tooling, and external services should remain optional. The core workflow must explain what is available without them.

If GBrain or another memory system is ported, document its local and remote storage modes, Codex integration, and per-project access policy. Keep read/write, read-only, and denied access distinct. Remote indexing and synchronization need explicit data-sharing choices.

Upstream integrations requiring Claude hooks or macOS-only applications need replacement or exclusion. Their presence in gstack does not establish ponguStack compatibility.

## Privacy, telemetry, and cost

The ponguStack implementation should keep usage telemetry off unless the user opts in. Before enabling telemetry or remote memory, document what leaves the machine, where it goes, how long it is retained, and how to disable it.

Codex, model providers, websites, and optional services have their own data handling and charges. A local browser does not make the complete workflow offline. Paid evaluation and separately billed services must identify their cost boundary before execution.

Upstream documents egress receipts, local analytics, and secret scanning. These protections must be verified in the Codex port before ponguStack claims to provide them. Receipts record activity; they do not substitute for network restrictions.

## Updates, removal, and troubleshooting

Fork-specific commands will be documented after the installer and state layout are implemented.

Setup diagnostics should identify the source checkout, installed version, skill locations, browser health, and unavailable features. Updates must refresh generated skills on both platforms and preserve a recoverable previous installation when replacement fails.

Removal should stop owned processes, unregister only ponguStack-managed integrations, and let the user choose whether to keep state. Shared browser caches and unrelated skills must remain intact.

| Symptom | What diagnostics should establish |
|---|---|
| Skills are missing | Whether the installed skills are discoverable, valid, and current. |
| Browser will not start | Browser version, executable path, runtime, sandbox constraints, and launch error. |
| A website is not signed in | Whether the dedicated profile has a valid session and whether user handoff is needed. |
| A security check is partial | Which prerequisites, permissions, containers, or qualified profiles are missing. |
| Paid producer is unavailable on Windows | Whether a qualified Windows watchdog and trusted artifact unit exist. |
| An update left stale skills | Whether the installation uses links or copies and whether registration refreshed. |

## Implementation priorities

1. Port and validate the core skills, project guidance, installer, and model routing for Codex.
2. Build and package ponguStack's Chromium browser for Linux and Windows.
3. Verify the full plan → build → review → QA → ship workflow on both platforms.
4. Port security helpers and close the Windows paid-producer gap without weakening containment.
5. Qualify optional integrations, then publish tested setup, update, removal, and troubleshooting instructions.

## Attribution and licensing

ponguStack adapts workflows from [gstack](https://github.com/garrytan/gstack), created by Garry Tan and its contributors, for pommecrisp's Codex-based workflow.

The supplied upstream README identifies gstack as MIT licensed. Preserve the applicable upstream copyright, license, and third-party notices when incorporating its code or documentation. Browser distributions and bundled dependencies require their own applicable notices. The fork's license files and distribution terms must be confirmed during the repository work.
