import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function launch(name, args, color) {
  const child = spawn(npmCmd, args, {
    cwd: rootDir,
    stdio: 'pipe',
    shell: isWin
  });

  const prefix = `\x1b[${color}m[${name}]\x1b[0m`;
  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.log(`${prefix} ${line}`);
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.error(`${prefix} ${line}`);
    }
  });
  return child;
}

const backend = launch('backend', ['--prefix', 'backend', 'run', 'dev'], '36');
const frontend = launch('frontend', ['--prefix', 'frontend', 'run', 'dev'], '35');

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
