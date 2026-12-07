/** Select native Git Bash for Windows fixtures; never dispatch them into WSL. */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export let windowsGitBash: string | undefined;

export function prepareWindowsTestRuntime(): void {
  if (process.platform !== 'win32') return;
  const git = Bun.which('git');
  const candidates = [
    ...(git ? [join(dirname(git), '..')] : []),
    join(process.env.ProgramFiles || 'C:\\Program Files', 'Git'),
    join(process.env.LOCALAPPDATA || '', 'Programs', 'Git'),
  ];
  const installation = candidates.find(root => existsSync(join(root, 'bin', 'bash.exe')) && existsSync(join(root, 'usr', 'bin', 'cygpath.exe')));
  if (!installation) throw new Error('Windows inherited tests require Git for Windows (Git Bash and cygpath). WSL bash is not a native fixture runner.');
  windowsGitBash = join(installation, 'bin', 'bash.exe');
  const current = process.env.PATH || process.env.Path || '';
  process.env.PATH = [dirname(process.execPath), join(installation, 'bin'), join(installation, 'usr', 'bin'), current].join(';');
  // Bun can expose both casings even though CreateProcess treats them as one.
  // Keep the preload's two-key restore from reintroducing a stale mixed-case Path.
  process.env.Path = process.env.PATH;
}
