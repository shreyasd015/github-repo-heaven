import { ArrowUpRight, Bookmark, Eye, GitFork, Star } from 'lucide-react';
import { formatCompactNumber, formatRelativeTime, getLangColor } from '../utils/format';

export function RepoTable({ repos, onInspect, onToggleBookmark }) {
  return (
    <div className="table-wrap">
      <table className="repo-table">
        <thead>
          <tr>
            <th>Repository</th>
            <th>Language</th>
            <th>Stars</th>
            <th>Forks</th>
            <th>License</th>
            <th>Updated</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {repos.map((repo) => (
            <tr key={repo.full_name}>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img
                    src={repo.owner?.avatar_url}
                    alt={repo.owner?.login}
                    style={{ width: 28, height: 28, borderRadius: 7 }}
                  />
                  <div>
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="repo-link"
                      style={{ fontSize: '0.92rem' }}
                    >
                      {repo.full_name}
                      <ArrowUpRight size={13} />
                    </a>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)',
                        maxWidth: 420,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {repo.description}
                    </div>
                  </div>
                </div>
              </td>
              <td>
                <span className="metric-item">
                  <span className="lang-dot" style={{ backgroundColor: getLangColor(repo.language) }} />
                  <span>{repo.language || 'Unknown'}</span>
                </span>
              </td>
              <td className="mono metric-star">
                <span className="metric-item">
                  <Star size={13} fill="currentColor" />
                  {formatCompactNumber(repo.stargazers_count)}
                </span>
              </td>
              <td className="mono">
                <span className="metric-item">
                  <GitFork size={13} />
                  {formatCompactNumber(repo.forks_count)}
                </span>
              </td>
              <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {repo.license?.spdx_id || '—'}
              </td>
              <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {formatRelativeTime(repo.updated_at)}
              </td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'inline-flex', gap: 6 }}>
                  <button
                    type="button"
                    className={`icon-action ${repo.isBookmarked ? 'bookmarked' : ''}`}
                    onClick={() => onToggleBookmark(repo)}
                    title="Save to Collection"
                  >
                    <Bookmark size={14} fill={repo.isBookmarked ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    className="mini-btn mini-btn-accent"
                    onClick={() => onInspect(repo)}
                  >
                    <Eye size={13} />
                    <span>Inspect</span>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
