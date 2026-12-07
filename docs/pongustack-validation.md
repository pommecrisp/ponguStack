# ponguStack validation record

Recorded December 5, 2026. Development version: **0.1.0-dev.4**.
Base source: `376cfdb35715b93b9b273d911bdbcbc6ddcede4a`.
Changes and archives are local, unsigned and unpublished. This record separates
browser/package checks from acceptance of the inherited fork.

## Browser connection

Update 2026-12-07: [task approval support](pongustack-task-approvals.md) now
supports workspace-write tasks after explicit task consent, one-time command/file
decisions and manual handoff. Native focused and route-authentication checks pass.
The initial browser-approved live request was rejected because configured model
`gpt-6.1-sol` is unavailable to the login; the target file stayed unchanged.
A user-authorized desktop CLI retry accepted configured `gpt-6.1-sol` but could
not start file-operation tools: Windows sandbox provisioning is incomplete.
The file remained unchanged in that legacy-mode attempt. The bridge now produces
a handoff for this specific runtime failure. A subsequent native MXC run passed
the complete browser approval, live model, file edit and exact-byte verification
workflow without registry changes. See the task approval report for evidence and
the per-launch setting. The December 5 evidence below remains
historical; it does not certify the new task flow or updated packages.

The dedicated native Windows Chromium session is connected. Disposable tests use
separate state, profiles and ports. Direct headed startup and headless-to-headed
handoff share a private extension copy bound to the owning daemon port. The new
regression checks reuse and cleanup, and real smoke checks navigation, input,
clicks, screenshots, authenticated Codex routes and shutdown.

No paid model request was made. Codex task lifecycle tests use an executable stub;
the installed Windows Codex authentication status was checked separately. The
sidebar remains read-only and uses the configured Codex model.

## Native Windows validation

Environment: native Windows, Node 22.23.2, Bun 1.4.0, Git for Windows 2.54.0,
Codex 0.139.0. The working directory contains spaces.

- Product build, types, 38-skill freshness and doctor passed.
- New core: **45 passed, 0 failed** in Bun; **6 passed, 0 failed** in Node.
- Headless, headed and headless-to-headed source browser smoke passed.
- dev.4 ZIP round-trip passed checksum, file integrity, all three browser modes,
  confirmed shutdown and packaged doctor.
- Last complete inherited Windows-safe run selected 575 files: **12,072 passed,
  223 failed, 292 skipped**, across three shards. It is a failing run.
- Subsequent focused repairs passed the 17 publication-hook cases. Other focused
  portability checks cover short/long native paths, Opera layout diagnostics,
  shell quoting, linked-worktree hooks and the canonical skill catalog.

Windows symlink creation returns `EPERM`. This blocks ownership and hostile-path
fixtures, including fixtures used by mock PTY cases. Developer Mode or a suitable
privileged session is needed for those checks. The gbrain readiness source-ownership repair subsequently passed all eight
focused tests. Optional gbrain remote-caller transport cases remain uncertified. No failure was
converted to a skip or passing platform verdict.

Private evidence: `.context/pongustack-windows-qualified.log`,
`windows-qualified-shards/`, `pongustack-windows-qualified-causes.txt`,
`pongustack-dev4-windows-core.log`, and focused portability logs.

## Linux validation

Environment: isolated Ubuntu 22.04 under WSL2, native Linux Node 22.23.2 and
Bun 1.4.0. Chromium libraries, Xvfb, xdpyinfo and compiler prerequisites are
installed in the validation environment. Git 2.54.0 is staged locally because
Ubuntu's Git 2.34 lacks an inspection option used by fail-closed review checks.
Executable modes and source symlinks are restored from Git metadata.

The last complete integrated free run finished: **25,188 passed, 4 failed,
162 skipped**, across 1,041 files and seven strictly checked shards. It is a
failing run. The remaining cases are:

- `test/plan-count-timeout.test.ts`: deadline boundaries and cleanup.
- `test/plan-floor-target.test.ts`: real PTY target delivery and floor assessment.
- `browse/test/xvfb.test.ts`: concurrent display allocators.
- `test/test-free-shards.test.ts`: cancellation with cold process probes.

Earlier complete runs and exact failures are retained. Different native deadline
and ownership checks fail across runs on this shared WSL environment; this is
not a Linux release pass. The measured clock mismatch is established. Its effect
on every remaining failure is an inference, not a proven root cause. A stable
native Linux or hosted CI runner is needed for release qualification.

The hashed Rails corpus now keeps LF bytes without changing its manifest. The
recall hook reserves 1,000 ms of its existing 4.5-second deadline for cleanup and
outcome persistence. The section fixture emits native init before clock work.
Their focused Linux check passed **112 tests**, plus the six Node checks.

A PTY diagnostic measured 1,836 ms of wall time against 1,011 ms of monotonic time
in the same operation. Its elapsed assertion now uses the monotonic clock with
the unchanged 1,100 ms budget and 500 ms settlement allowance. Ownership timestamps
and the caller's absolute deadline retain their original wall-clock semantics.

Linux build, product types and browser core passed. Real browser smoke passed
headless, headed under Xvfb, and headless-to-headed handoff. dev.3 bundled-runtime
archives passed integrity and both browser modes. The dev.4 tarball round-trip
passed checksum, file integrity, all three browser modes and confirmed shutdown.
All four outstanding full-suite cases passed in subsequent isolated checks; the
full-suite verdict remains failing. WSL validation does not certify
a clean Linux desktop installation, native Windows or Linux Codex authentication.

## Packaging

See [packaging instructions](pongustack-packaging.md). The packager explicitly
selects the 38 canonical `pongustack-*` skills and excludes generated inherited
catalogs. Candidates include bundled Node and matched Chromium, licenses,
`distribution.json`, a dependency inventory, file SHA-256 hashes, an archive
checksum, the actual source archive and source executable/symlink metadata.

The verifier rejects altered bytes, extra files, traversal and undeclared skill
catalog entries. Hashes are integrity checks, not publisher signatures.

dev.4 archive inventories and extracted-runtime checks are recorded in the
private `.context/pongustack-package-validation.json` evidence. The portable
archives are development previews while both inherited platform gates are blocked.

## Release gates

Public release acceptance is blocked until Windows inherited coverage passes,
remote Windows/Linux CI and clean-machine lifecycle checks run, a live Codex task
is qualified, and signing/distribution review is complete. Optional native cookie
import, CSO, remote pairing, memory and document features need their own platform
qualification. Docker-specific checks and paid model evaluations were not run.
