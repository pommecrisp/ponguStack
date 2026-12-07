/** Disconnected UI preview. Serves an explicit asset allowlist, never repo files. */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const files = new Map([
  ['/', ['sidepanel.html', 'text/html']],
  ['/sidepanel.css', ['sidepanel.css', 'text/css']],
  ['/sidepanel-codex.js', ['sidepanel-codex.js', 'text/javascript']],
  ['/welcome', ['../browse/src/welcome.html', 'text/html']],
  ['/welcome/tasks.js', ['../browse/src/welcome-tasks.js', 'text/javascript']],
  ['/welcome/approvals.js', ['task-approval.js', 'text/javascript']],
  ['/task-approval.js', ['task-approval.js', 'text/javascript']],
]);
createServer((req, res) => {
  const entry = files.get(new URL(req.url, 'http://127.0.0.1').pathname);
  if (!entry) { res.writeHead(404); res.end('Not found'); return; }
  let content = readFileSync(fileURLToPath(new URL(`../extension/${entry[0]}`, import.meta.url)), 'utf8');
  if (entry[0] === 'sidepanel.html') content = content
    .replace(/\s*<script src="(?:lib\/xterm(?:-addon-fit)?\.js|sidepanel\.js)"><\/script>/g, '')
    .replace(/\s*<link rel="stylesheet" href="lib\/xterm.css">/, '');
  res.writeHead(200, { 'Content-Type': `${entry[1]}; charset=utf-8`, 'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'" });
  res.end(content);
}).listen(4318, '127.0.0.1', () => console.log('ponguStack disconnected sidebar preview: http://127.0.0.1:4318'));
