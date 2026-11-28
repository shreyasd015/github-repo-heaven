const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getMeta: () => request('/meta'),

  getRepos: (params = {}) => {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') {
        search.set(k, String(v));
      }
    }
    return request(`/repos?${search.toString()}`);
  },

  getRepoDetails: (owner, repo) => request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`),

  lookupRepo: (input, category = 'all') =>
    request('/repos/lookup', {
      method: 'POST',
      body: JSON.stringify({ input, category, addToSpotlight: true })
    }),

  upvoteRepo: (owner, repo) =>
    request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/upvote`, {
      method: 'POST'
    }),

  getCollections: () => request('/collections'),

  createCollection: (name, color) =>
    request('/collections', {
      method: 'POST',
      body: JSON.stringify({ name, color })
    }),

  deleteCollection: (id) =>
    request(`/collections/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    }),

  saveBookmark: (payload) =>
    request('/bookmarks', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  removeBookmark: (owner, repo) =>
    request(`/bookmarks/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
      method: 'DELETE'
    })
};
