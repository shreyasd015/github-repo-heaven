import { ArrowUpRight, Bookmark, Download, FolderPlus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { formatCompactNumber, generateAwesomeMarkdown } from '../utils/format';

export function CollectionsDrawer({
  collections,
  bookmarks,
  onClose,
  onCreateCollection,
  onDeleteCollection,
  onRemoveBookmark,
  onInspectRepo,
  onCopy
}) {
  const [activeCollection, setActiveCollection] = useState('all');
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#8b5cf6');

  const filteredBookmarks =
    activeCollection === 'all'
      ? bookmarks
      : bookmarks.filter((b) => b.collectionId === activeCollection);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreateCollection(newName.trim(), newColor);
    setNewName('');
  };

  const handleExportMarkdown = () => {
    const md = generateAwesomeMarkdown(collections, bookmarks);
    navigator.clipboard?.writeText(md);
    onCopy?.('Copied Awesome-List Markdown to clipboard!');
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify({ collections, bookmarks }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'repopulse-collections.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="backdrop-overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bookmark size={20} color="#fbbf24" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>Saved Collections</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {bookmarks.length} saved repositories across {collections.length} lists
              </div>
            </div>
          </div>
          <button type="button" className="icon-action" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={handleExportMarkdown}>
              <Download size={14} />
              <span>Copy Awesome-List Markdown</span>
            </button>
            <button type="button" className="btn" onClick={handleDownloadJson}>
              <Download size={14} />
              <span>Export JSON</span>
            </button>
          </div>

          <form onSubmit={handleCreate} style={{ display: 'flex', gap: 8 }}>
            <input
              className="input-field"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New collection name (e.g. Rust CLI)..."
            />
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              title="Collection accent color"
              style={{
                width: 44,
                height: 40,
                borderRadius: 10,
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-card)',
                padding: 4,
                cursor: 'pointer'
              }}
            />
            <button type="submit" className="btn">
              <FolderPlus size={15} />
              <span>Create</span>
            </button>
          </form>

          <div className="category-pills" style={{ flex: 'none' }}>
            <button
              type="button"
              className={`cat-pill ${activeCollection === 'all' ? 'active' : ''}`}
              onClick={() => setActiveCollection('all')}
            >
              All ({bookmarks.length})
            </button>
            {collections.map((col) => {
              const count = bookmarks.filter((b) => b.collectionId === col.id).length;
              return (
                <div key={col.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    className={`cat-pill ${activeCollection === col.id ? 'active' : ''}`}
                    onClick={() => setActiveCollection(col.id)}
                  >
                    <span className="lang-dot" style={{ backgroundColor: col.color }} />
                    <span>{col.name}</span>
                    <span className="cat-count">{count}</span>
                  </button>
                  {col.id !== 'must-watch' && (
                    <button
                      type="button"
                      className="icon-action"
                      style={{ width: 26, height: 26 }}
                      onClick={() => onDeleteCollection(col.id)}
                      title={`Delete ${col.name}`}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {filteredBookmarks.length === 0 ? (
            <div className="empty-state">
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                No repositories saved in this collection yet. Click the bookmark icon on any repo card!
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredBookmarks.map((item) => {
                const repo = item.repo || {
                  full_name: item.full_name,
                  html_url: `https://github.com/${item.full_name}`,
                  description: ''
                };
                return (
                  <div
                    key={item.full_name}
                    className="stat-box"
                    style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10
                      }}
                    >
                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="repo-link"
                        style={{ fontSize: '0.96rem' }}
                      >
                        {item.full_name}
                        <ArrowUpRight size={14} />
                      </a>

                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {repo.stargazers_count ? (
                          <span className="mono metric-star" style={{ fontSize: '0.78rem' }}>
                            ★ {formatCompactNumber(repo.stargazers_count)}
                          </span>
                        ) : null}
                        <button
                          type="button"
                          className="mini-btn mini-btn-accent"
                          onClick={() => onInspectRepo(repo)}
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          className="icon-action"
                          style={{ width: 28, height: 28 }}
                          onClick={() => onRemoveBookmark(repo)}
                          title="Remove bookmark"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {repo.description && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {repo.description}
                      </div>
                    )}

                    {item.note && (
                      <div className="repo-highlight">Note: {item.note}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
