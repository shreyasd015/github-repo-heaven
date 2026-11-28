import { CheckCircle2, Github, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api/client';
import { CollectionsDrawer } from './components/CollectionsDrawer';
import { FilterBar } from './components/FilterBar';
import { HeroTelemetry } from './components/HeroTelemetry';
import { LanguagePulseBar } from './components/LanguagePulseBar';
import { Navbar } from './components/Navbar';
import { RepoCard } from './components/RepoCard';
import { RepoInspectorModal } from './components/RepoInspectorModal';
import { RepoTable } from './components/RepoTable';
import { SubmitRepoModal } from './components/SubmitRepoModal';

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('rp-theme') || 'dark');
  const [meta, setMeta] = useState({ categories: [], languages: [] });
  const [repos, setRepos] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [source, setSource] = useState('curated');
  const [rateLimitRemaining, setRateLimitRemaining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [mode, setMode] = useState('all-time');
  const [category, setCategory] = useState('all');
  const [language, setLanguage] = useState('all');
  const [sort, setSort] = useState('stars');
  const [liveMode, setLiveMode] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);

  const [collections, setCollections] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [inspectedRepo, setInspectedRepo] = useState(null);
  const [showCollections, setShowCollections] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [toasts, setToasts] = useState([]);

  const searchRef = useRef(null);

  const pushToast = useCallback((message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('rp-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setInspectedRepo(null);
        setShowCollections(false);
        setShowSubmitModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCollections = useCallback(async () => {
    try {
      const data = await api.getCollections();
      setCollections(data.collections || []);
      setBookmarks(data.bookmarks || []);
    } catch {
      // ignore initial collection errors
    }
  }, []);

  const loadMeta = useCallback(async () => {
    try {
      const data = await api.getMeta();
      setMeta(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadMeta();
    loadCollections();
  }, [loadMeta, loadCollections]);

  const fetchRepos = useCallback(async () => {
    setLoading(true);
    setWarning('');
    try {
      const res = await api.getRepos({
        q: debouncedQuery,
        mode,
        category,
        language,
        sort,
        live: liveMode || mode === 'live',
        page,
        perPage: 24
      });
      setRepos(res.items || []);
      setTotalCount(res.totalCount || 0);
      setSource(res.source || 'curated');
      setRateLimitRemaining(res.rateLimitRemaining ?? null);
      if (res.warning) setWarning(res.warning);
    } catch (err) {
      setWarning(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, mode, category, language, sort, liveMode, page]);

  useEffect(() => {
    fetchRepos();
  }, [fetchRepos]);

  const handleToggleLive = () => {
    const next = !liveMode;
    setLiveMode(next);
    if (next && mode === 'spotlight') setMode('all-time');
    if (!next && mode === 'live') setMode('all-time');
    setPage(1);
    pushToast(next ? 'Live GitHub Search enabled' : 'Switched to Curated + Auto-Live mode');
  };

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    if (nextMode === 'live') setLiveMode(true);
    else if (liveMode && nextMode === 'spotlight') setLiveMode(false);
    setPage(1);
  };

  const handleResetHome = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setMode('all-time');
    setCategory('all');
    setLanguage('all');
    setSort('stars');
    setLiveMode(false);
    setPage(1);
  };

  const handleToggleBookmark = async (repo) => {
    const [owner, name] = repo.full_name.split('/');
    try {
      if (repo.isBookmarked) {
        await api.removeBookmark(owner, name);
        pushToast(`Removed ${repo.full_name} from collections`);
      } else {
        await api.saveBookmark({
          full_name: repo.full_name,
          collectionId: 'must-watch',
          note: '',
          repoSnapshot: repo
        });
        pushToast(`Saved ${repo.full_name} to Must Watch`);
      }
      await Promise.all([loadCollections(), fetchRepos()]);
    } catch (err) {
      pushToast(err.message);
    }
  };

  const handleSaveBookmark = async ({ repo, collectionId, note }) => {
    try {
      await api.saveBookmark({
        full_name: repo.full_name,
        collectionId,
        note,
        repoSnapshot: repo
      });
      pushToast(`Saved ${repo.full_name}`);
      await Promise.all([loadCollections(), fetchRepos()]);
    } catch (err) {
      pushToast(err.message);
    }
  };

  const handleRemoveBookmark = async (repo) => {
    const [owner, name] = repo.full_name.split('/');
    await api.removeBookmark(owner, name);
    pushToast(`Removed ${repo.full_name}`);
    await Promise.all([loadCollections(), fetchRepos()]);
  };

  const handleUpvote = async (repo) => {
    const [owner, name] = repo.full_name.split('/');
    try {
      const res = await api.upvoteRepo(owner, name);
      setRepos((prev) =>
        prev.map((r) =>
          r.full_name === repo.full_name ? { ...r, upvotes: res.upvotes } : r
        )
      );
      pushToast(`Upvoted ${repo.full_name}!`);
    } catch (err) {
      pushToast(err.message);
    }
  };

  const handleCreateCollection = async (name, color) => {
    try {
      await api.createCollection(name, color);
      await loadCollections();
      pushToast(`Created collection "${name}"`);
    } catch (err) {
      pushToast(err.message);
    }
  };

  const handleDeleteCollection = async (id) => {
    try {
      await api.deleteCollection(id);
      await loadCollections();
      pushToast('Collection deleted');
    } catch (err) {
      pushToast(err.message);
    }
  };

  const handleSubmitRepo = async (input, cat) => {
    const res = await api.lookupRepo(input, cat);
    pushToast(`Added ${res.repo.full_name} to Community Spotlight!`);
    setMode('spotlight');
    setLiveMode(false);
    setCategory('all');
    await Promise.all([loadMeta(), fetchRepos()]);
  };

  const totalPages = Math.max(1, Math.ceil(Math.min(totalCount, 240) / 24));

  return (
    <div className="app-shell">
      <div className="app-backdrop" />

      <Navbar
        liveMode={liveMode}
        onToggleLive={handleToggleLive}
        bookmarkCount={bookmarks.length}
        onOpenCollections={() => setShowCollections(true)}
        onOpenSubmit={() => setShowSubmitModal(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onResetHome={handleResetHome}
      />

      <main className="container" style={{ paddingBottom: 48 }}>
        <HeroTelemetry
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onSearchSubmit={() => {
            setDebouncedQuery(searchInput);
            if (searchInput.trim()) setLiveMode(true);
            setPage(1);
          }}
          inputRef={searchRef}
          repos={repos}
          totalCount={totalCount}
          source={source}
          rateLimitRemaining={rateLimitRemaining}
          liveMode={liveMode}
        />

        <FilterBar
          mode={mode}
          onModeChange={handleModeChange}
          categories={meta.categories}
          category={category}
          onCategoryChange={(c) => {
            setCategory(c);
            setPage(1);
          }}
          languages={meta.languages}
          language={language}
          onLanguageChange={(l) => {
            setLanguage(l);
            setPage(1);
          }}
          sort={sort}
          onSortChange={(s) => {
            setSort(s);
            setPage(1);
          }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />

        {warning && (
          <div
            style={{
              marginBottom: 16,
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              color: '#fcd34d',
              fontSize: '0.84rem'
            }}
          >
            Live GitHub API note: {warning} — showing curated/cached results seamlessly.
          </div>
        )}

        <LanguagePulseBar
          repos={repos}
          activeLanguage={language}
          onSelectLanguage={(l) => {
            setLanguage(l);
            setPage(1);
          }}
        />

        {loading ? (
          <div className="repo-grid">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-card" />
            ))}
          </div>
        ) : repos.length === 0 ? (
          <div className="empty-state">
            <h3 style={{ margin: '0 0 8px' }}>No matching repositories found</h3>
            <p style={{ margin: '0 0 18px', color: 'var(--text-muted)' }}>
              {mode === 'spotlight'
                ? 'No repositories have been added to Community Spotlight yet. Add your favorite GitHub repo!'
                : 'Try clearing filters or searching all of GitHub live.'}
            </p>
            <div style={{ display: 'inline-flex', gap: 10 }}>
              <button type="button" className="btn" onClick={handleResetHome}>
                <RotateCcw size={15} />
                <span>Reset Filters</span>
              </button>
              {mode === 'spotlight' ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowSubmitModal(true)}
                >
                  Add a GitHub Repo
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setLiveMode(true);
                    setMode('live');
                  }}
                >
                  Search Live GitHub
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="repo-grid">
            {repos.map((repo) => (
              <RepoCard
                key={repo.full_name}
                repo={repo}
                onInspect={setInspectedRepo}
                onToggleBookmark={handleToggleBookmark}
                onUpvote={handleUpvote}
                onTopicClick={(topic) => setSearchInput(topic)}
                onCopy={pushToast}
              />
            ))}
          </div>
        ) : (
          <RepoTable
            repos={repos}
            onInspect={setInspectedRepo}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {!loading && totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 12,
              marginTop: 28
            }}
          >
            <button
              type="button"
              className="btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className="btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </main>

      <footer className="footer">
        <div
          className="container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Github size={15} />
            <span>RepoPulse — Popular GitHub Repository Discovery &amp; Awesome-List Builder</span>
          </span>
          <span className="mono" style={{ fontSize: '0.76rem' }}>
            Press Ctrl+K to search • Powered by Express + React + GitHub REST API
          </span>
        </div>
      </footer>

      {inspectedRepo && (
        <RepoInspectorModal
          repo={inspectedRepo}
          collections={collections}
          bookmarks={bookmarks}
          onClose={() => setInspectedRepo(null)}
          onSaveBookmark={handleSaveBookmark}
          onRemoveBookmark={handleRemoveBookmark}
          onCopy={pushToast}
        />
      )}

      {showCollections && (
        <CollectionsDrawer
          collections={collections}
          bookmarks={bookmarks}
          onClose={() => setShowCollections(false)}
          onCreateCollection={handleCreateCollection}
          onDeleteCollection={handleDeleteCollection}
          onRemoveBookmark={handleRemoveBookmark}
          onInspectRepo={(repo) => {
            setShowCollections(false);
            setInspectedRepo(repo);
          }}
          onCopy={pushToast}
        />
      )}

      {showSubmitModal && (
        <SubmitRepoModal
          categories={meta.categories}
          onClose={() => setShowSubmitModal(false)}
          onSubmit={handleSubmitRepo}
        />
      )}

      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <CheckCircle2 size={16} color="#10b981" />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
