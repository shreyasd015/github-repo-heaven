import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  GitFork,
  Globe,
  Scale,
  Star,
  X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import {
  formatCompactNumber,
  formatRelativeTime,
  getLangColor,
  renderSimpleMarkdown
} from '../utils/format';

export function RepoInspectorModal({
  repo,
  collections,
  bookmarks,
  onClose,
  onSaveBookmark,
  onRemoveBookmark,
  onCopy
}) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedType, setCopiedType] = useState('');

  const existingBookmark = bookmarks.find(
    (b) => b.full_name.toLowerCase() === repo.full_name.toLowerCase()
  );
  const [collectionId, setCollectionId] = useState(existingBookmark?.collectionId || 'must-watch');
  const [note, setNote] = useState(existingBookmark?.note || '');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const [owner, name] = repo.full_name.split('/');
    api
      .getRepoDetails(owner, name)
      .then((res) => {
        if (active) setDetails(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [repo.full_name]);

  const activeRepo = details?.repo || repo;
  const languages = details?.languages || {};
  const totalBytes = Object.values(languages).reduce((sum, v) => sum + v, 0);
  const langEntries = Object.entries(languages).slice(0, 6);

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text);
    setCopiedType(label);
    onCopy?.(`Copied ${label}`);
    setTimeout(() => setCopiedType(''), 1600);
  };

  return (
    <div className="backdrop-overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <img
              src={activeRepo.owner?.avatar_url}
              alt={activeRepo.owner?.login}
              style={{ width: 40, height: 40, borderRadius: 10, border: '1px solid var(--border)' }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                {activeRepo.owner?.login}
              </div>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: '1.1rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {activeRepo.full_name}
              </div>
            </div>
          </div>

          <button type="button" className="icon-action" onClick={onClose} title="Close inspector">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <p style={{ margin: 0, color: 'var(--text-muted)', lineHeight: 1.55 }}>
            {activeRepo.description}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a
              className="btn btn-primary"
              href={activeRepo.html_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Open on GitHub</span>
              <ArrowUpRight size={15} />
            </a>

            {activeRepo.homepage && (
              <a
                className="btn"
                href={activeRepo.homepage}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Globe size={15} />
                <span>Website</span>
                <ExternalLink size={13} />
              </a>
            )}

            <button
              type="button"
              className="btn"
              onClick={() =>
                copyText(
                  `git clone ${activeRepo.clone_url || `${activeRepo.html_url}.git`}`,
                  'HTTPS clone'
                )
              }
            >
              {copiedType === 'HTTPS clone' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
              <span>Clone HTTPS</span>
            </button>

            <button
              type="button"
              className="btn"
              onClick={() => copyText(`git clone ${activeRepo.ssh_url}`, 'SSH clone')}
            >
              {copiedType === 'SSH clone' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
              <span>Clone SSH</span>
            </button>
          </div>

          <div className="stat-grid-4">
            <div className="stat-box">
              <div className="stat-box-label">Stars</div>
              <div className="stat-box-val mono metric-star" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Star size={14} fill="currentColor" />
                {formatCompactNumber(activeRepo.stargazers_count)}
              </div>
            </div>

            <div className="stat-box">
              <div className="stat-box-label">Forks</div>
              <div className="stat-box-val mono" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <GitFork size={14} />
                {formatCompactNumber(activeRepo.forks_count)}
              </div>
            </div>

            <div className="stat-box">
              <div className="stat-box-label">Open Issues</div>
              <div className="stat-box-val mono" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <AlertCircle size={14} />
                {formatCompactNumber(activeRepo.open_issues_count)}
              </div>
            </div>

            <div className="stat-box">
              <div className="stat-box-label">License</div>
              <div className="stat-box-val mono" style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.95rem' }}>
                <Scale size={14} />
                {activeRepo.license?.spdx_id || 'N/A'}
              </div>
            </div>
          </div>

          {totalBytes > 0 && (
            <div className="stat-box">
              <div className="stat-box-label" style={{ marginBottom: 8 }}>
                Language Composition • Updated {formatRelativeTime(activeRepo.updated_at)}
              </div>
              <div className="lang-bar-track">
                {langEntries.map(([lang, bytes]) => (
                  <div
                    key={lang}
                    className="lang-bar-segment"
                    style={{
                      width: `${(bytes / totalBytes) * 100}%`,
                      backgroundColor: getLangColor(lang)
                    }}
                    title={`${lang}: ${((bytes / totalBytes) * 100).toFixed(1)}%`}
                  />
                ))}
              </div>
              <div className="lang-legend">
                {langEntries.map(([lang, bytes]) => (
                  <span key={lang} className="lang-legend-item" style={{ cursor: 'default' }}>
                    <span className="lang-dot" style={{ backgroundColor: getLangColor(lang) }} />
                    <span>{lang}</span>
                    <span className="mono">{((bytes / totalBytes) * 100).toFixed(1)}%</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Save to Collection */}
          <div className="stat-box" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="stat-box-label">Save to Personal Collection</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select
                className="select-input"
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
              >
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <input
                className="input-field"
                style={{ flex: 1, minWidth: 180 }}
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a personal note (optional)..."
              />

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onSaveBookmark({ repo: activeRepo, collectionId, note })}
              >
                <Bookmark size={14} />
                <span>{existingBookmark ? 'Update' : 'Save'}</span>
              </button>

              {existingBookmark && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => onRemoveBookmark(activeRepo)}
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* README Preview */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8
              }}
            >
              <span className="stat-box-label">README Preview</span>
              {details?.source && (
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-soft)' }}>
                  source: {details.source}
                </span>
              )}
            </div>

            {loading ? (
              <div className="skeleton-card" style={{ height: 180 }} />
            ) : error ? (
              <div className="readme-box">Could not load live README: {error}</div>
            ) : (
              <div
                className="readme-box"
                dangerouslySetInnerHTML={{ __html: renderSimpleMarkdown(details?.readme) }}
              />
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
