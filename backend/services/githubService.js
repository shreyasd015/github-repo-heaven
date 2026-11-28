import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURATED_REPOS } from '../data/curatedRepos.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, '../data');
const CACHE_PATH = resolve(DATA_DIR, 'cache.json');
const GITHUB_API = 'https://api.github.com';

const SEARCH_TTL_MS = 15 * 60 * 1000;
const DETAIL_TTL_MS = 60 * 60 * 1000;

let memoryCache = null;

function loadCache() {
  if (memoryCache) return memoryCache;
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (existsSync(CACHE_PATH)) {
    try {
      memoryCache = JSON.parse(readFileSync(CACHE_PATH, 'utf8'));
      return memoryCache;
    } catch {
      memoryCache = { entries: {} };
    }
  } else {
    memoryCache = { entries: {} };
  }
  return memoryCache;
}

function writeCache() {
  try {
    if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(CACHE_PATH, JSON.stringify(memoryCache, null, 2), 'utf8');
  } catch {
    // non-fatal disk cache write failure
  }
}

function getCached(key, ttlMs) {
  const cache = loadCache();
  const item = cache.entries?.[key];
  if (!item) return null;
  if (Date.now() - item.timestamp > ttlMs) return null;
  return item.data;
}

function setCached(key, data) {
  const cache = loadCache();
  if (!cache.entries) cache.entries = {};
  cache.entries[key] = { timestamp: Date.now(), data };
  // Keep cache bounded to 100 entries
  const keys = Object.keys(cache.entries);
  if (keys.length > 100) {
    keys
      .sort((a, b) => cache.entries[a].timestamp - cache.entries[b].timestamp)
      .slice(0, keys.length - 100)
      .forEach((k) => delete cache.entries[k]);
  }
  writeCache();
}

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'RepoPulse-Explorer/1.0'
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function normalizeRepo(raw, category = 'all') {
  return {
    id: raw.id,
    full_name: raw.full_name,
    name: raw.name,
    owner: {
      login: raw.owner?.login || raw.full_name.split('/')[0],
      avatar_url: raw.owner?.avatar_url || `https://github.com/${raw.full_name.split('/')[0]}.png`,
      html_url: raw.owner?.html_url || `https://github.com/${raw.full_name.split('/')[0]}`
    },
    html_url: raw.html_url,
    clone_url: raw.clone_url || `${raw.html_url}.git`,
    ssh_url: raw.ssh_url || `git@github.com:${raw.full_name}.git`,
    homepage: raw.homepage || '',
    description: raw.description || 'No description provided.',
    stargazers_count: raw.stargazers_count ?? 0,
    forks_count: raw.forks_count ?? 0,
    open_issues_count: raw.open_issues_count ?? 0,
    watchers_count: raw.watchers_count ?? raw.stargazers_count ?? 0,
    language: raw.language || 'Unknown',
    topics: Array.isArray(raw.topics) ? raw.topics.slice(0, 6) : [],
    license: raw.license ? { spdx_id: raw.license.spdx_id, name: raw.license.name } : null,
    updated_at: raw.updated_at || raw.pushed_at || new Date().toISOString(),
    created_at: raw.created_at || new Date().toISOString(),
    category: raw.category || category,
    velocity_score: raw.velocity_score || Math.min(99, Math.max(70, Math.round(Math.log10((raw.stargazers_count || 100) + 1) * 18))),
    highlight: raw.highlight || ''
  };
}

function buildGitHubQuery({ q, language, mode, category }) {
  const parts = [];
  if (q && q.trim()) {
    parts.push(q.trim());
  } else if (category && category !== 'all') {
    const categoryQueries = {
      'ai-ml': 'topic:llm OR topic:ai OR topic:machine-learning',
      'web-ui': 'topic:react OR topic:frontend OR topic:ui',
      'backend-db': 'topic:database OR topic:api OR topic:backend',
      'devops-cloud': 'topic:kubernetes OR topic:docker OR topic:devops',
      'systems-rust': 'topic:rust OR topic:compiler OR topic:runtime',
      'cli-tools': 'topic:cli OR topic:developer-tools OR topic:terminal',
      security: 'topic:security OR topic:vulnerability-scanner',
      mobile: 'topic:mobile OR topic:flutter OR topic:react-native'
    };
    parts.push(categoryQueries[category] || 'stars:>5000');
  }

  if (language && language !== 'all') {
    parts.push(`language:"${language}"`);
  }

  const now = new Date();
  if (mode === 'rising') {
    const weekAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    parts.push(`created:>${weekAgo}`);
    if (!q) parts.push('stars:>200');
  } else if (mode === 'gems') {
    parts.push('stars:1000..18000');
  } else if (!q) {
    parts.push('stars:>10000');
  } else {
    parts.push('stars:>50');
  }

  return parts.join(' ');
}

export async function searchLiveGitHub({ q = '', language = 'all', mode = 'all-time', category = 'all', sort = 'stars', page = 1, perPage = 24 }) {
  const ghQuery = buildGitHubQuery({ q, language, mode, category });
  const ghSort = sort === 'forks' ? 'forks' : sort === 'updated' ? 'updated' : 'stars';
  const cacheKey = `search:${ghQuery}:${ghSort}:${page}:${perPage}`;

  const cached = getCached(cacheKey, SEARCH_TTL_MS);
  if (cached) {
    return { ...cached, source: 'github-cached' };
  }

  const url = new URL(`${GITHUB_API}/search/repositories`);
  url.searchParams.set('q', ghQuery);
  url.searchParams.set('sort', ghSort);
  url.searchParams.set('order', 'desc');
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(perPage));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(url, { headers: buildHeaders(), signal: controller.signal });
    const rateRemaining = res.headers.get('x-ratelimit-remaining');
    if (!res.ok) {
      throw new Error(`GitHub API responded with ${res.status}`);
    }
    const json = await res.json();
    const items = (json.items || []).map((item) => normalizeRepo(item, category));
    const payload = {
      items,
      totalCount: json.total_count || items.length,
      rateLimitRemaining: rateRemaining ? Number(rateRemaining) : null,
      source: 'github-live'
    };
    setCached(cacheKey, payload);
    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchRepoDetails(owner, repo) {
  const fullName = `${owner}/${repo}`;
  const cacheKey = `detail:${fullName.toLowerCase()}`;
  const cached = getCached(cacheKey, DETAIL_TTL_MS);
  if (cached) {
    return { ...cached, source: 'github-cached' };
  }

  const curatedMatch = CURATED_REPOS.find((r) => r.full_name.toLowerCase() === fullName.toLowerCase());
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const headers = buildHeaders();
    const [repoRes, langRes, readmeRes] = await Promise.allSettled([
      fetch(`${GITHUB_API}/repos/${owner}/${repo}`, { headers, signal: controller.signal }),
      fetch(`${GITHUB_API}/repos/${owner}/${repo}/languages`, { headers, signal: controller.signal }),
      fetch(`${GITHUB_API}/repos/${owner}/${repo}/readme`, { headers, signal: controller.signal })
    ]);

    let repoData = curatedMatch ? { ...curatedMatch } : null;
    let source = 'curated';

    if (repoRes.status === 'fulfilled' && repoRes.value.ok) {
      const liveRepo = await repoRes.value.json();
      repoData = normalizeRepo({ ...curatedMatch, ...liveRepo }, curatedMatch?.category || 'all');
      source = 'github-live';
    }

    if (!repoData) {
      throw new Error(`Repository ${fullName} not found`);
    }

    let languages = {};
    if (langRes.status === 'fulfilled' && langRes.value.ok) {
      languages = await langRes.value.json();
    } else if (repoData.language && repoData.language !== 'Unknown') {
      languages = { [repoData.language]: 100000 };
    }

    let readme = '';
    if (readmeRes.status === 'fulfilled' && readmeRes.value.ok) {
      const readmeJson = await readmeRes.value.json();
      if (readmeJson.content) {
        readme = Buffer.from(readmeJson.content, 'base64').toString('utf8').slice(0, 12000);
      }
    } else {
      readme = `# ${repoData.full_name}\n\n${repoData.description}\n\n${repoData.highlight ? `> **Why it stands out:** ${repoData.highlight}\n\n` : ''}## Quick Start\n\n\`\`\`bash\ngit clone ${repoData.clone_url}\ncd ${repoData.name}\n\`\`\`\n\nExplore full documentation on [GitHub](${repoData.html_url}).`;
    }

    const result = { repo: repoData, languages, readme, source };
    if (source === 'github-live') {
      setCached(cacheKey, result);
    }
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

export function parseGitHubSlug(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  const urlMatch = raw.match(/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)/i);
  if (urlMatch) {
    return `${urlMatch[1]}/${urlMatch[2].replace(/\.git$/i, '')}`;
  }
  const slugMatch = raw.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (slugMatch) {
    return `${slugMatch[1]}/${slugMatch[2].replace(/\.git$/i, '')}`;
  }
  return null;
}

export async function lookupAndNormalizeRepo(input, category = 'all') {
  const slug = parseGitHubSlug(input);
  if (!slug) {
    throw new Error('Please enter a valid GitHub URL or owner/repo slug (e.g. vercel/next.js)');
  }
  const [owner, repo] = slug.split('/');
  const curatedMatch = CURATED_REPOS.find((r) => r.full_name.toLowerCase() === slug.toLowerCase());

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(`${GITHUB_API}/repos/${owner}/${repo}`, {
      headers: buildHeaders(),
      signal: controller.signal
    });
    if (res.ok) {
      const json = await res.json();
      return normalizeRepo(json, category);
    }
    if (curatedMatch) {
      return curatedMatch;
    }
    throw new Error(`Could not find "${slug}" on GitHub (HTTP ${res.status})`);
  } catch (err) {
    if (curatedMatch) return curatedMatch;
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
