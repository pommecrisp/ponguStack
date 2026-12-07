# ponguStack migration and validation

Development version: **0.1.0-dev.4**. Source inspected on December 5, 2026,
from `pommecrisp/ponguStack` main, commit
`376cfdb35715b93b9b273d911bdbcbc6ddcede4a` (gstack source version 1.91.19).
This rebuild is local and uncommitted. No release, push or deployment was made.

## Implemented

- A branded Node launcher, native PowerShell setup and portable Bun build.
  Setup uses a local Bun runtime and does not require Git Bash or Perl.
- Thirty-eight canonical Codex skills in `.agents/skills/pongustack-*`, with
  concise SKILL.md entrypoints and `agents/openai.yaml` metadata. The generator
  supports freshness checking. Core skills do not require Claude or Aside.
- Dedicated project browser state, a maintained Playwright Chromium engine,
  headed/headless operation and the existing browser command surface.
- A Codex sidebar using authenticated, local-only task endpoints. Tasks use
  read-only execution and existing Codex model configuration. Output is bounded,
  tasks have a ten-minute deadline, and owned-process cancellation is explicit.
  The legacy Claude PTY is disabled through the ponguStack launcher.
- A branded browser welcome page and extension, without modifying Chromium's
  signed binaries. Native Windows sessions retain their correct OS user agent.
- Windows Chromium requests sandboxing through the Node transport. This passed
  launch and interaction smoke checks in both headed and headless modes.
- A repair for screenshot/read-path validation mixing Windows short and long
  physical path names. The same canonicalization now applies to allowed roots
  and destinations; containment remains in place.
- Current README, AGENTS guidance, environment example, attribution and browser
  plan. Older architectural and contribution documents are marked as inherited.
- A Windows/Linux native-core GitHub Actions workflow, prepared locally with verified action commit pins. Its
  remote jobs have not run. It supplements the inherited regression workflows.

## Verified on native Windows

Environment: Windows, Node.js 22.23.2, Bun 1.4.0, Codex CLI 0.139.0.
The checkout path includes spaces. No live model request was used for testing.

| Check | Result |
| --- | --- |
| Locked dependency install and PowerShell setup refresh | Passed; existing Chromium reused. |
| Portable browser build | Passed; compiled launcher and Node server produced. |
| Product TypeScript check | Passed with pinned TypeScript 5.9.3 and DOM.Iterable. |
| Canonical skill freshness and skill-creator validation | All 38 passed. |
| Launcher project isolation and explicit paths | 2 tests passed. |
| Browser-manager, Codex task lifecycle and Windows path checks | 30 tests passed, 0 failed. |
| Inherited skill parity and sync-spawn tripwire | 5 tests passed, 0 failed. |
| Adjacent physical-path symlink cases | 2 POSIX-only cases skipped on Windows; no coverage claimed. |
| Real browser smoke, headless and headed | Passed navigation, snapshot, input, click, screenshot, correct OS identity, authenticated task-route access/denial and shutdown. |
| Sidebar UI preview | Inspected at desktop and 400px viewport; disconnected-task feedback verified. |

The installed Codex CLI contract and `codex login status` were checked successfully.
The task regression uses a local executable stub. It proves process launch,
literal prompt handling, no model override, concurrent-task refusal and
cancellation/restart. It does not prove live Codex authentication, model quality
or a complete autonomous task. Real sidebar task execution still needs an
authenticated user run.

The registry initially rejected TypeScript 7.0.2's tarball with HTTP 403. The
rebuild pins available TypeScript 5.9.3, updates the lockfile and passes product
typechecking. The initial corporate TLS-chain failure was resolved with Windows
root certificates through `NODE_EXTRA_CA_CERTS`, keeping TLS verification on.

## Rebuild continuation: packaging candidates

The browser is connected in headed mode. Windows unsigned dev.2 passed bundled-runtime
headed/headless smoke, inventory verification and doctor. Windows and Linux dev.3 archives passed integrity and bundled-runtime
headed/headless smoke checks. The dev.4 inputs add shared session binding for
headless-to-headed handoff and integrated portability fixture repairs. See
[packaging instructions](pongustack-packaging.md) for contents and limitations.

Inherited repairs cover Git Bash resolution, Windows short paths, line endings,
legacy installer script aliases, Codex route inventories, UI assertions, preserved
historical review fixtures, and separate inherited skill/host inventories. A catalog
collision in legacy setup now counts only its own `gstack-*` render. Linux validation
restores executable bits and symlinks from Git metadata; the staged Git 2.54 supports
the inspection option required by fail-closed snapshot checks.

The integrated Linux run recorded 25,140 passes, six failures, 162 skips and
one unhandled corpus error. Normalizing the embedded Rails lockfile preserves
the original corpus hashes and resolves that error. A bounded four-worker rerun
reduced failures to a legacy PTY deadline assertion; its complete verdict and a
final integrated check are being retained in the validation record. Native
Windows-safe reruns now use verified dependency files, local jq and a private HOME. Windows
symlink creation still returns EPERM; Developer Mode or suitable session privilege
is required to cover those fixtures. WSL results do not certify native Windows.

## Initial inherited suite evidence: release acceptance is blocked

The sandboxed Windows suite failed on ACL, symlink and local network operations.
A second run in native Windows also failed and was explicitly stopped after
546 failing result lines had been recorded. That is an interrupted run, not a
complete test count or verdict for every selected case. No failing threshold was
lowered, and no tests were removed to manufacture a pass.

Known failure groups include Bash/WSL path interpretation of Windows executables,
symlink privileges, legacy generated host fixtures absent from the new setup,
and source assertions tied to inherited workflow behavior. The short-path output
defect discovered by browser smoke was separately repaired and verified.
The initial failures have since been triaged and focused repairs are under validation. Do not call them
pre-existing without comparing the original revision under the same environment.

Local evidence is retained under `.context/`, including
`pongustack-windows-native.log`, `pongustack-final-focused.log` and
`pongustack-adjacent.log`. These are private, ignored development logs.
The final local Linux free run recorded 25,188 passes, four failures and 162 skips.
Native Windows inherited coverage is also failing and lacks symlink privileges.
See the [validation record](pongustack-validation.md) for the complete remaining
gates. Passing the core checks is not full fork acceptance.

## Remaining release work

The 2026-12-07 [task approval implementation](pongustack-task-approvals.md)
adds one-task project-edit consent, interactive command/file decisions, inline
questions and fail-closed handoff to both task surfaces. Native focused checks
pass. Initial old-shell CLI trials failed model access. The user then authorized
the desktop CLI with the existing configuration. It accepted `gpt-6.1-sol`, but its
file-operation process could not start because Windows runtime provisioning was
unavailable. The target hash remained unchanged. The bridge now turns that
specific runtime failure into an actionable handoff. See the linked report for
the history. A subsequent native MXC compatibility probe and browser-approved
live gpt-6.1-sol task passed read, apply_patch, exact-byte verification and UI
completion. No registry edits or global sandbox changes were required. The
optional PONGUSTACK_WINDOWS_SANDBOX=mxc setting selects this verified path.
This supersedes earlier statements
that interactive task approvals are entirely unimplemented; release/platform
qualification remains separate.

The 2026-12-07 [branding and browser review](pongustack-branding-review.md)
records the Tokyo Night browser UI, simplified welcome copy and recovery for
Run Task through `browser --task-window`. Focused native checks passed; sandbox
loopback/browser/process restrictions required native reruns. Live model tasks,
write approvals and full inherited release gates remain separately qualified.

1. Triage inherited regression failures into actual product defects, outdated
   fixtures, platform assumptions and environment limits; repair and rerun the
   required suites on the integrated revision.
2. Run the prepared Linux/Windows CI matrix and perform a clean-machine install,
   upgrade, uninstall and complete Codex workflow qualification on both OSes.
3. Qualify live Codex sidebar tasks and add interactive approval/handoff support
   before enabling write-capable sidebar execution. Complete sign-in and MFA in
   the user-controlled browser or Codex session.
4. Build signed Windows and Linux desktop distributions, preserve dependency
   notices, and test updates and rollback. Portable unsigned development archives are implemented; signing and clean-machine
   lifecycle qualification remain outstanding.
5. Port optional cookie import, remote pairing, persistent memory, document
   renderers and security producer tooling individually. Windows paid-producer
   watchdog qualification remains outstanding. No optional feature inherits a
   passing readiness verdict from the core browser build.

## Source boundaries

The root-level gstack workflow templates, legacy host adapters, historical docs
and evaluation infrastructure remain as migration/reference source. The canonical
Codex instructions are the namespaced `.agents/skills/pongustack-*` folders.
Internal `GSTACK_*` names and selected helper filenames remain behind the launcher
to preserve tested engine contracts; the public entry point is `pongustack`.

The original user brief is retained in
[pongustack-requirements.md](pongustack-requirements.md). It describes intended
capabilities, not completed implementation. Use this status record to assess
what actually ran.
