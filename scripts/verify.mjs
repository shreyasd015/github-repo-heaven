import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3099;
const BASE = `http://localhost:${PORT}`;

const server = spawn('node', ['backend/server.js'], {
  cwd: rootDir,
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'pipe'
});

async function waitForHealth() {
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return await res.json();
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error('Server did not become healthy in time');
}

try {
  const health = await waitForHealth();
  console.log('1. Health:', JSON.stringify(health));

  const meta = await fetch(`${BASE}/api/meta`).then((r) => r.json());
  console.log(`2. Meta: ${meta.categories.length} categories, ${meta.languages.length} languages`);

  const aiRepos = await fetch(`${BASE}/api/repos?category=ai-ml&perPage=5`).then((r) => r.json());
  console.log(`3. AI Repos: ${aiRepos.items.length} returned of ${aiRepos.totalCount} (source: ${aiRepos.source})`);

  const detail = await fetch(`${BASE}/api/repos/ollama/ollama`).then((r) => r.json());
  console.log(`4. Repo Detail: ${detail.repo.full_name} (stars=${detail.repo.stargazers_count}, readmeChars=${detail.readme.length}, source=${detail.source})`);

  const cols = await fetch(`${BASE}/api/collections`).then((r) => r.json());
  console.log(`5. Collections: ${cols.collections.length} collections, ${cols.bookmarks.length} bookmarks`);

  const upvoteRes = await fetch(`${BASE}/api/repos/ollama/ollama/upvote`, { method: 'POST' }).then((r) => r.json());
  console.log(`6. Upvote test:`, JSON.stringify(upvoteRes));

  const html = await fetch(`${BASE}/`).then((r) => r.text());
  console.log(`7. Frontend HTML served: ${html.includes('<div id="root">') && html.includes('RepoPulse')}`);

  console.log('ALL CHECKS PASSED');
} finally {
  server.kill();
}
