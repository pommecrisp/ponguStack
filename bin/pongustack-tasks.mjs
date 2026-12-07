/** Open the page through a one-use task capability; never print the root token. */
import { readFileSync } from 'node:fs';
import { runtimeEnv } from './pongustack.mjs';
try {
  const env = runtimeEnv();
  const state = JSON.parse(readFileSync(env.BROWSE_STATE_FILE, 'utf8'));
  if (!Number.isInteger(state.port) || state.port < 1 || state.port > 65535 || typeof state.token !== 'string') throw new Error('Invalid browser state.');
  const response = await fetch(`http://127.0.0.1:${state.port}/welcome/open`, {
    method: 'POST', headers: { Authorization: `Bearer ${state.token}` }, signal: AbortSignal.timeout(10000),
  });
  const result = await response.json();
  if (!response.ok || typeof result.url !== 'string') throw new Error(result.error || 'Task page connection failed.');
  console.log(process.argv.includes('--json') ? JSON.stringify(result) : `Open this one-use task page link within 60 seconds:\n${result.url}`);
} catch (error) { console.error(`ponguStack tasks: ${error.message} Start the browser first with pongustack browser.`); process.exitCode = 1; }
