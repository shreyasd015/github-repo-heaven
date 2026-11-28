import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, '../data');
const STORE_PATH = resolve(DATA_DIR, 'store.json');

const DEFAULT_STORE = {
  collections: [
    { id: 'must-watch', name: 'Must Watch', color: '#8b5cf6', createdAt: '2026-01-01T00:00:00Z' },
    { id: 'ai-stack', name: 'AI Stack', color: '#06b6d4', createdAt: '2026-01-01T00:00:00Z' },
    { id: 'frontend-gems', name: 'Frontend Gems', color: '#f59e0b', createdAt: '2026-01-01T00:00:00Z' }
  ],
  bookmarks: [
    {
      full_name: 'ollama/ollama',
      collectionId: 'ai-stack',
      note: 'Run Llama and DeepSeek models locally with zero friction',
      savedAt: '2026-11-20T12:00:00Z'
    },
    {
      full_name: 'shadcn-ui/ui',
      collectionId: 'frontend-gems',
      note: 'Go-to UI primitives for React + Tailwind projects',
      savedAt: '2026-11-21T12:00:00Z'
    }
  ],
  spotlight: [],
  upvotes: {}
};

function ensureStore() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!existsSync(STORE_PATH)) {
    writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8');
    return structuredClone(DEFAULT_STORE);
  }
  try {
    const raw = readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      collections: Array.isArray(parsed.collections) ? parsed.collections : DEFAULT_STORE.collections,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      spotlight: Array.isArray(parsed.spotlight) ? parsed.spotlight : [],
      upvotes: parsed.upvotes && typeof parsed.upvotes === 'object' ? parsed.upvotes : {}
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function saveStore(store) {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

export function getStore() {
  return ensureStore();
}

export function getCollections() {
  return ensureStore().collections;
}

export function createCollection({ name, color = '#6366f1' }) {
  const store = ensureStore();
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Collection name is required');
  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `col-${Date.now()}`;

  const id = store.collections.some((c) => c.id === slug) ? `${slug}-${Date.now().toString(36)}` : slug;
  const col = { id, name: cleanName, color, createdAt: new Date().toISOString() };
  store.collections.push(col);
  saveStore(store);
  return col;
}

export function deleteCollection(id) {
  const store = ensureStore();
  if (id === 'must-watch') throw new Error('Default Must Watch collection cannot be deleted');
  store.collections = store.collections.filter((c) => c.id !== id);
  store.bookmarks = store.bookmarks.map((b) => (b.collectionId === id ? { ...b, collectionId: 'must-watch' } : b));
  saveStore(store);
  return store.collections;
}

export function getBookmarks() {
  return ensureStore().bookmarks;
}

export function upsertBookmark({ full_name, collectionId = 'must-watch', note = '', repoSnapshot = null }) {
  const store = ensureStore();
  if (!full_name) throw new Error('full_name is required');
  const idx = store.bookmarks.findIndex((b) => b.full_name.toLowerCase() === full_name.toLowerCase());
  const entry = {
    full_name,
    collectionId,
    note,
    repoSnapshot: repoSnapshot || (idx >= 0 ? store.bookmarks[idx].repoSnapshot : null),
    savedAt: new Date().toISOString()
  };
  if (idx >= 0) {
    store.bookmarks[idx] = entry;
  } else {
    store.bookmarks.unshift(entry);
  }
  saveStore(store);
  return entry;
}

export function removeBookmark(full_name) {
  const store = ensureStore();
  store.bookmarks = store.bookmarks.filter((b) => b.full_name.toLowerCase() !== full_name.toLowerCase());
  saveStore(store);
  return store.bookmarks;
}

export function getSpotlightRepos() {
  return ensureStore().spotlight;
}

export function addSpotlightRepo(repo) {
  const store = ensureStore();
  const idx = store.spotlight.findIndex((r) => r.full_name.toLowerCase() === repo.full_name.toLowerCase());
  const enriched = {
    ...repo,
    addedToSpotlightAt: new Date().toISOString(),
    isSpotlight: true
  };
  if (idx >= 0) {
    store.spotlight[idx] = enriched;
  } else {
    store.spotlight.unshift(enriched);
  }
  saveStore(store);
  return enriched;
}

export function toggleUpvote(full_name) {
  const store = ensureStore();
  const key = full_name.toLowerCase();
  store.upvotes[key] = (store.upvotes[key] || 0) + 1;
  saveStore(store);
  return { full_name, upvotes: store.upvotes[key] };
}

export function getUpvotes() {
  return ensureStore().upvotes;
}
