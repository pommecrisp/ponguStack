# ponguStack development packaging

The portable archives are unsigned development candidates. They bundle the browser CLI,
Node, matched Playwright Chromium/headless Chromium/FFmpeg, the local extension and
38 Codex skills. They are ready for package testing; public release acceptance is
tracked separately in [migration status](pongustack-migration.md).

## Build and verify

Build on each target OS using Node 22 and Bun 1.4.0. From the source checkout:

```sh
bun install --frozen-lockfile
bun run build
bun run typecheck
node --test test/pongustack/*.test.mjs
bun test test/pongustack
node node_modules/playwright/cli.js install chromium
node scripts/pongustack-package.mjs
```

On Linux install the Chromium system dependencies using Playwright's documented
`install-deps chromium` command. Headed testing needs a display; CI uses Xvfb.
On Windows, Git Bash, jq and symlink privileges are prerequisites for inherited test
fixtures. The shipped browser launcher runs natively through bundled Node.

The packager refuses an existing versioned candidate and private extension auth.
It records the actual source snapshot, source revision, dirty state, dependency
versions and licenses, file hashes, and an archive checksum. It also preserves Git
executable modes and symlink targets in `SOURCE-METADATA.json`: Windows tar cannot
represent those source properties. Restore them when reconstructing Linux source.
New source launchers use the modes in their archive; rebuild with Bun on the target OS.

```sh
node scripts/pongustack-verify-package.mjs dist/pongustack-VERSION-PLATFORM-ARCH
```

Verify the archive's adjacent SHA-256 checksum before extraction, then verify the
extracted directory. Hashes detect changed bytes; they do not authenticate a publisher.
The manifest deliberately reports `signed: false`. Each candidate includes licenses
and Chromium notices; a signed release still needs its distribution review.

Set `PONGUSTACK_TEST_RUNTIME_ROOT` to the extracted candidate and run
`node scripts/pongustack-smoke.mjs` and its `--headed` and `--handoff` variants. This exercises
bundled Node and Chromium, isolated state, authentication, interaction, screenshot
output and shutdown. Smoke fixtures use separate ports from an open user browser.

## Use and removal

Run `pongustack.cmd browser` on Windows or `./pongustack browser` on Linux.
`doctor` checks prerequisites. Git and authenticated Codex remain host requirements;
no Codex credentials are copied into the package. These previously built archives
use read-only Codex tasks. The source now includes
[task approvals](pongustack-task-approvals.md); rebuild and reverify candidates
before claiming that support in a portable package.
Linux system libraries and display services remain host dependencies.

Remove the extracted directory to remove the portable candidate. Project profiles
remain in `.pongustack/`; disconnect their browser before removing that state.
Automatic installation, upgrades, rollback, signing, live Codex task qualification,
remote pairing, ML classifiers and native cookie decryption remain separate work.

## CI

The prepared Windows/Linux native-core workflow builds, checks skills and types,
runs task/transport tests, exercises headed and headless Chromium, creates unsigned
archives, verifies their inventories and uploads short-lived CI artifacts. It does
not replace the complete inherited free suite or authorize paid evaluations.
Remote CI has not run from this local, uncommitted rebuild.
