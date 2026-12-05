import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import process from 'node:process';

if (existsSync('.env')) process.loadEnvFile('.env');
process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/routine';
process.env.WEB_ORIGIN ??= 'http://localhost:5173';
process.env.API_PORT ??= '3000';

const children = new Set();
let shuttingDown = false;
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: process.platform === 'win32',
      ...options,
    });
    children.add(child);
    child.once('error', reject);
    child.once('exit', (code) => {
      children.delete(child);
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} exited with code ${code ?? 'unknown'}`));
    });
  });
}

async function stop(signal = 'SIGTERM') {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) child.kill(signal);
  try {
    await run('docker', ['compose', 'down']);
  } catch {
    /* Preserve the original shutdown or startup result. */
  }
}

process.once('SIGINT', () => void stop('SIGINT'));
process.once('SIGTERM', () => void stop('SIGTERM'));

try {
  await run('docker', ['compose', 'up', '-d', '--wait', 'mongodb', 'mailpit']);
  await run(pnpm, ['--filter', '@routine/shared', 'build']);
  const api = spawn(pnpm, ['--filter', '@routine/api', 'dev'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  const web = spawn(pnpm, ['--filter', '@routine/web', 'dev'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  children.add(api);
  children.add(web);
  const exit = await Promise.race(
    [api, web].map((child) => new Promise((resolve) => child.once('exit', resolve))),
  );
  if (!shuttingDown) {
    await stop();
    process.exitCode = Number(exit) || 1;
  }
} catch (error) {
  console.error(error);
  await stop();
  process.exitCode = 1;
}
