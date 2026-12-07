# ponguStack project guidance

ponguStack adapts gstack for Codex on native Windows and Linux. The primary
entry point is `node bin/pongustack.mjs`; Claude Code and Aside are not required
by the installed core skills. Respect the model selected in Codex configuration.

## Skills and documentation

Canonical Codex skills live in `.agents/skills/pongustack-*/SKILL.md`, with UI
metadata in `agents/openai.yaml`. Their source is `scripts/pongustack-skills.mjs`.
Run `npm run skills:generate` after editing that source and `npm run skills:check`
to verify freshness. Invoke a skill as `$pongustack-office-hours`, for example.
Use concise instructions and load references only when needed.

Root-level workflow folders, their `.tmpl` files, legacy host adapters and most
older docs are inherited gstack source. They are retained for migration and
regression checking; the new setup does not register their Claude workflows.
Read `docs/pongustack-migration.md` before extending an inherited helper.
Preserve applicable copyright, licenses and third-party notices.

## Build and verification

- Windows setup: `./setup.ps1`; Linux setup: `./setup.sh`.
- Native build: `bun run build` (Bun 1.4.0 or newer).
- Readiness: `node bin/pongustack.mjs doctor`.
- Port regressions: `npm run test:pongustack`.
- Product types: `bun run typecheck`.
- Inherited Windows tests: `bun run test:windows`.
- Inherited skill parity: `bun test test/parity-suite.test.ts`.
- Final inherited free suite: `bun run test`.

Reproduce failures before repairing them. Keep an inventory of blocked checks
and causes in the migration record. A passing subset is not release acceptance.
Never run paid model evaluations without authorization for their cost. Do not
publish with failing required checks without a specific user-granted exception.

## Browser and platform boundaries

Follow `docs/pongustack-browser-plan.md`. The branded launcher uses maintained
Playwright Chromium and project-local `.pongustack` state; it does not modify
signed Chromium binaries. Windows browser transport runs under Node.js.
Browser HTTP routes belong in `browse/src/routes/` and require an explicit auth
kind and listener surface. Do not weaken authentication, process ownership or
containment to make a check pass. User sign-in and MFA require handoff.

Check native Windows quoting, paths with spaces, hidden helper windows and owned
process-tree cleanup. WSL success is not native Windows qualification. Safety
skills are advisory; Codex permissions provide enforcement. Optional CSO,
cookie import, remote pairing and memory require separate qualification.
