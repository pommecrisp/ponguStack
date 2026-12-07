import { cpSync, mkdtempSync, realpathSync, lstatSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';

const owned = new Set<string>();
export function createTaskExtension(source: string, port: number): string {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid browser session port');
  const directory = realpathSync.native(mkdtempSync(join(tmpdir(), 'pongustack-extension-')));
  owned.add(directory);
  try {
    cpSync(source, directory, { recursive: true, dereference: true,
      filter: file => !basename(file).startsWith('.') });
    writeFileSync(join(directory, 'connection.json'), JSON.stringify({ port }) + '\n', { mode: 0o600 });
    return directory;
  } catch (error) { removeTaskExtension(directory); throw error; }
}
export function removeTaskExtension(directory: string): void {
  if (!owned.has(directory) || lstatSync(directory).isSymbolicLink() || realpathSync.native(directory) !== directory) {
    throw new Error('Refusing to remove an unowned extension directory');
  }
  rmSync(directory, { recursive: true, force: true });
  owned.delete(directory);
}
