import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  Eye,
  Flame,
  GitFork,
  Star,
  ThumbsUp
} from 'lucide-react';
import { useState } from 'react';
import { formatCompactNumber, formatRelativeTime, getLangColor } from '../utils/format';

export function RepoCard({
  repo,
  onInspect,
  onToggleBookmark,
  onUpvote,
  onTopicClick,
  onCopy
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyClone = (e) => {
    e.stopPropagation();
    const cmd = `git clone ${repo.clone_url || `${repo.html_url}.git`}`;
    navigator.clipboard?.writeText(cmd);
    setCopied(true);
    onCopy?.(`Copied clone command for ${repo.full_name}`);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <article className="repo-card">
      <div className="repo-card-header">
        <div className="repo-identity">
          <img
            className="repo-avatar"
            src={repo.owner?.avatar_url}
            alt={repo.owner?.login}
            loading="lazy"
          />
          <div className="repo-title-wrap">
            <span className="repo-owner">{repo.owner?.login}</span>
            <a
              className="repo-link"
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              title={`Open ${repo.full_name} on GitHub`}
            >
              <span>{repo.name}</span>
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>

        <div className="repo-card-top-actions">
          <button
            type="button"
            className="icon-action"
            onClick={() => onUpvote(repo)}
            title="Upvote in RepoPulse"
          >
            <ThumbsUp size={14} />
          </button>
          <button
            type="button"
            className={`icon-action ${repo.isBookmarked ? 'bookmarked' : ''}`}
            onClick={() => onToggleBookmark(repo)}
            title={repo.isBookmarked ? 'Saved in Collections' : 'Save to Collection'}
          >
            <Bookmark size={14} fill={repo.isBookmarked ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <p className="repo-desc">{repo.description}</p>

      {repo.highlight && <div className="repo-highlight">{repo.highlight}</div>}

      {repo.topics?.length > 0 && (
        <div className="repo-topics">
          {repo.topics.slice(0, 4).map((topic) => (
            <button
              key={topic}
              type="button"
              className="topic-pill"
              onClick={() => onTopicClick(topic)}
            >
              {topic}
            </button>
          ))}
        </div>
      )}

      <div className="repo-metrics">
        <span className="metric-item metric-star" title="GitHub Stars">
          <Star size={14} fill="currentColor" />
          <span className="mono">{formatCompactNumber(repo.stargazers_count)}</span>
        </span>

        <span className="metric-item" title="Forks">
          <GitFork size={14} />
          <span className="mono">{formatCompactNumber(repo.forks_count)}</span>
        </span>

        {repo.language && repo.language !== 'Unknown' && (
          <span className="metric-item">
            <span className="lang-dot" style={{ backgroundColor: getLangColor(repo.language) }} />
            <span>{repo.language}</span>
          </span>
        )}

        <span className="metric-item" title="Rising Pulse Score" style={{ marginLeft: 'auto' }}>
          <Flame size={13} color="#fb7185" />
          <span className="mono">{repo.velocity_score || 85}</span>
        </span>
      </div>

      <div className="repo-footer-actions">
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="mini-btn" onClick={handleCopyClone}>
            {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'git clone'}</span>
          </button>
          {repo.upvotes > 0 && (
            <span className="mini-btn mono" style={{ cursor: 'default' }}>
              +{repo.upvotes} pulse
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="mini-btn mini-btn-accent" onClick={() => onInspect(repo)}>
            <Eye size={13} />
            <span>Inspect</span>
          </button>
          <a
            className="mini-btn"
            href={repo.html_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>GitHub</span>
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </article>
  );
}
