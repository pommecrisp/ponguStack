import { test, expect } from 'bun:test';
import { runBashScript } from '../helpers/bash-script';

test.skipIf(process.platform !== 'win32')('Windows fixtures use Git Bash and can invoke the current Bun executable', () => {
  const binary = process.execPath.replaceAll('\\', '/').replaceAll("'", "'\\''");
  const result = runBashScript(`set -eu\nprintf '%s\\n' "$(uname -s)"\ncommand -v cygpath\n'${binary}' --version\nbun --version\n`);
  expect(result.status).toBe(0);
  expect(result.stdout).toMatch(/MINGW|MSYS/);
  expect(result.stdout).toContain(Bun.version);
});
