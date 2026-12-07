#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
for task_command in node npm git codex; do
  command -v "$task_command" >/dev/null || { echo "Missing prerequisite: $task_command" >&2; exit 1; }
done
if [[ ! -x .tools/node_modules/bun/bin/bun ]]; then
  npm install --prefix .tools --no-audit --no-fund bun@1.4.0
fi
export PATH="$PWD/.tools/node_modules/bun/bin:$PATH"
bun install --frozen-lockfile
bun run build
node node_modules/playwright/cli.js install chromium
node bin/pongustack.mjs doctor
