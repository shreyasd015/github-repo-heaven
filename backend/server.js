import cors from 'cors';
import express from 'express';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, CURATED_REPOS, LANGUAGE_COLORS } from './data/curatedRepos.js';
import {
  fetchRepoDetails,
  lookupAndNormalizeRepo,
  searchLiveGitHub
} from './services/githubService.js';
import {
  addSpotlightRepo,
  createCollection,
  deleteCollection,
  getBookmarks,
  getCollections,
  getSpotlightRepos,
  getUpvotes,
  removeBookmark,
  toggleUpvote,
  upsertBookmark
} from './services/storeService.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST = resolve(__dirname, '../frontend/dist');

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

function mergeWithStore(repos) {
  const upvotes = getUpvotes();
  const bookmarks = getBookmarks();
  const bookmarkMap = new Map(bookmarks.map((b) => [b.full_name.toLowerCase(), b]));

  return repos.map((repo) => {
    const key = repo.full_name.toLowerCase();
    const bm = bookmarkMap.get(key);
    return {
      ...repo,
      upvotes: upvotes[key] || 0,
      isBookmarked: Boolean(bm),
      collectionId: bm?.collectionId || null
    };
  });
}

function filterCurated({ q = '', category = 'all', language = 'all', mode = 'all-time', sort = 'stars' }) {
  const spotlight = getSpotlightRepos();
  const combinedMap = new Map();
  for (const r of [...spotlight, ...CURATED_REPOS]) {
    const key = r.full_name.toLowerCase();
    if (!combinedMap.has(key)) combinedMap.set(key, r);
  }
  let list = Array.from(combinedMap.values());

  if (mode === 'spotlight') {
    list = spotlight;
  } else if (mode === 'ai') {
    list = list.filter((r) => r.category === 'ai-ml');
  } else if (mode === 'gems') {
    list = list.filter((r) => r.stargazers_count >= 5000 && r.stargazers_count <= 55000);
  } else if (mode === 'rising') {
    list = list.filter((r) => (r.velocity_score || 0) >= 94);
  }

  if (category && category !== 'all') {
    list = list.filter((r) => r.category === category);
  }

  if (language && language !== 'all') {
    list = list.filter((r) => (r.language || '').toLowerCase() === language.toLowerCase());
  }

  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    list = list.filter(
      (r) =>
        r.full_name.toLowerCase().includes(needle) ||
        (r.description || '').toLowerCase().includes(needle) ||
        (r.language || '').toLowerCase().includes(needle) ||
        (r.topics || []).some((t) => t.toLowerCase().includes(needle))
    );
  }

  list.sort((a, b) => {
    if (sort === 'forks') return (b.forks_count || 0) - (a.forks_count || 0);
    if (sort === 'updated') return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    if (sort === 'velocity') return (b.velocity_score || 0) - (a.velocity_score || 0);
    return (b.stargazers_count || 0) - (a.stargazers_count || 0);
  });

  return list;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'repopulse-api',
    curatedCount: CURATED_REPOS.length,
    spotlightCount: getSpotlightRepos().length,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/meta', (_req, res) => {
  const spotlight = getSpotlightRepos();
  const all = [...spotlight, ...CURATED_REPOS];
  const languages = Array.from(new Set(all.map((r) => r.language).filter(Boolean))).sort();
  const categoryCounts = {};
  for (const cat of CATEGORIES) {
    categoryCounts[cat.id] = cat.id === 'all' ? all.length : all.filter((r) => r.category === cat.id).length;
  }
  res.json({
    categories: CATEGORIES.map((c) => ({ ...c, count: categoryCounts[c.id] || 0 })),
    languages,
    languageColors: LANGUAGE_COLORS
  });
});

app.get('/api/repos', async (req, res) => {
  const {
    q = '',
    category = 'all',
    language = 'all',
    mode = 'all-time',
    sort = 'stars',
    live = 'false',
    page = '1',
    perPage = '24'
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const perPageNum = Math.min(40, Math.max(6, Number(perPage) || 24));
  const useLive = live === 'true' || mode === 'live';

  if (useLive) {
    try {
      const result = await searchLiveGitHub({
        q: String(q),
        language: String(language),
        mode: String(mode),
        category: String(category),
        sort: String(sort),
        page: pageNum,
        perPage: perPageNum
      });
      return res.json({
        items: mergeWithStore(result.items),
        totalCount: result.totalCount,
        source: result.source,
        rateLimitRemaining: result.rateLimitRemaining,
        page: pageNum,
        perPage: perPageNum
      });
    } catch (err) {
      const fallback = filterCurated({ q: String(q), category: String(category), language: String(language), mode: String(mode), sort: String(sort) });
      return res.json({
        items: mergeWithStore(fallback.slice((pageNum - 1) * perPageNum, pageNum * perPageNum)),
        totalCount: fallback.length,
        source: 'curated-fallback',
        warning: err.message,
        page: pageNum,
        perPage: perPageNum
      });
    }
  }

  const filtered = filterCurated({
    q: String(q),
    category: String(category),
    language: String(language),
    mode: String(mode),
    sort: String(sort)
  });

  // If user searches in curated mode and gets 0 local matches, automatically try live GitHub!
  if (q && String(q).trim().length >= 2 && filtered.length === 0) {
    try {
      const liveResult = await searchLiveGitHub({
        q: String(q),
        language: String(language),
        mode: 'all-time',
        category: String(category),
        sort: String(sort),
        page: 1,
        perPage: perPageNum
      });
      return res.json({
        items: mergeWithStore(liveResult.items),
        totalCount: liveResult.totalCount,
        source: liveResult.source,
        rateLimitRemaining: liveResult.rateLimitRemaining,
        autoExpandedToLive: true,
        page: 1,
        perPage: perPageNum
      });
    } catch {
      // keep empty curated response
    }
  }

  const paged = filtered.slice((pageNum - 1) * perPageNum, pageNum * perPageNum);
  return res.json({
    items: mergeWithStore(paged),
    totalCount: filtered.length,
    source: 'curated',
    page: pageNum,
    perPage: perPageNum
  });
});

app.get('/api/repos/:owner/:repo', async (req, res) => {
  try {
    const details = await fetchRepoDetails(req.params.owner, req.params.repo);
    const [mergedRepo] = mergeWithStore([details.repo]);
    res.json({ ...details, repo: mergedRepo });
  } catch (err) {
    res.status(404).json({ error: err.message || 'Repository not found' });
  }
});

app.post('/api/repos/lookup', async (req, res) => {
  try {
    const { input, category = 'all', addToSpotlight = true } = req.body || {};
    const repo = await lookupAndNormalizeRepo(input, category);
    const saved = addToSpotlight ? addSpotlightRepo(repo) : repo;
    const [merged] = mergeWithStore([saved]);
    res.status(201).json({ repo: merged });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to look up repository' });
  }
});

app.post('/api/repos/:owner/:repo/upvote', (req, res) => {
  const fullName = `${req.params.owner}/${req.params.repo}`;
  const result = toggleUpvote(fullName);
  res.json(result);
});

app.get('/api/collections', (_req, res) => {
  const collections = getCollections();
  const bookmarks = getBookmarks();
  const spotlight = getSpotlightRepos();
  const allReposMap = new Map(
    [...spotlight, ...CURATED_REPOS].map((r) => [r.full_name.toLowerCase(), r])
  );

  const enrichedBookmarks = bookmarks.map((b) => ({
    ...b,
    repo: allReposMap.get(b.full_name.toLowerCase()) || b.repoSnapshot || null
  }));

  res.json({ collections, bookmarks: enrichedBookmarks });
});

app.post('/api/collections', (req, res) => {
  try {
    const col = createCollection(req.body || {});
    res.status(201).json(col);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/collections/:id', (req, res) => {
  try {
    const collections = deleteCollection(req.params.id);
    res.json({ collections });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/bookmarks', (req, res) => {
  try {
    const entry = upsertBookmark(req.body || {});
    res.status(201).json(entry);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/bookmarks/:owner/:repo', (req, res) => {
  const fullName = `${req.params.owner}/${req.params.repo}`;
  const bookmarks = removeBookmark(fullName);
  res.json({ bookmarks });
});

if (existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(resolve(FRONTEND_DIST, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`RepoPulse API running on http://localhost:${PORT}`);
});
