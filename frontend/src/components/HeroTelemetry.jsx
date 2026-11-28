import { Activity, Database, Search, Sparkles, Star } from 'lucide-react';
import { formatCompactNumber } from '../utils/format';

const QUICK_PICKS = [
  'llm',
  'react',
  'rust',
  'self-hosted',
  'agents',
  'postgres',
  'docker',
  'editor'
];

export function HeroTelemetry({
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  inputRef,
  repos,
  totalCount,
  source,
  rateLimitRemaining,
  liveMode
}) {
  const visibleStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const avgVelocity = repos.length
    ? Math.round(repos.reduce((sum, r) => sum + (r.velocity_score || 85), 0) / repos.length)
    : 0;

  return (
    <section className="hero">
      <div className="hero-top">
        <div className="hero-pill">
          <span className="pulse-dot" />
          <span>
            {source === 'github-live'
              ? 'Connected directly to GitHub Search API'
              : source === 'github-cached'
              ? 'Serving high-speed cached GitHub telemetry'
              : 'Curated High-Signal Open-Source Index'}
          </span>
        </div>

        <h1>
          Discover the Web&apos;s Most <span className="gradient-text">Popular GitHub</span> Repos
        </h1>

        <p className="hero-sub">
          Explore battle-tested frameworks, rising AI infrastructure, Rust dev tools, and direct repository links —
          with live GitHub API search, README inspection, and exportable Awesome lists.
        </p>

        <div className="search-command-wrap">
          <form
            className="search-command"
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
          >
            <Search size={19} color="var(--text-muted)" />
            <input
              ref={inputRef}
              type="text"
              value={searchInput}
              onChange={(e) => onSearchInputChange(e.target.value)}
              placeholder={
                liveMode
                  ? 'Search all of GitHub live (e.g. mcp server, vector db, zig)...'
                  : 'Filter popular repos or press Enter to search GitHub (e.g. ollama, tailwind, rust)...'
              }
            />
            {searchInput && (
              <button
                type="button"
                className="mini-btn"
                onClick={() => onSearchInputChange('')}
              >
                Clear
              </button>
            )}
            <span className="kbd hide-mobile">Ctrl K</span>
            <button type="submit" className="btn btn-primary">
              <Sparkles size={14} />
              <span>Explore</span>
            </button>
          </form>

          <div className="quick-tags">
            {QUICK_PICKS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="quick-tag"
                onClick={() => onSearchInputChange(tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="telemetry-strip">
        <div className="telemetry-card">
          <div>
            <div className="telemetry-label">Matching Repos</div>
            <div className="telemetry-value mono">{totalCount.toLocaleString()}</div>
          </div>
          <Database size={22} color="#a78bfa" />
        </div>

        <div className="telemetry-card">
          <div>
            <div className="telemetry-label">Stars in View</div>
            <div className="telemetry-value mono">{formatCompactNumber(visibleStars)}</div>
          </div>
          <Star size={22} color="#fbbf24" />
        </div>

        <div className="telemetry-card">
          <div>
            <div className="telemetry-label">Avg Pulse Score</div>
            <div className="telemetry-value mono">{avgVelocity}/100</div>
          </div>
          <Activity size={22} color="#34d399" />
        </div>

        <div className="telemetry-card">
          <div>
            <div className="telemetry-label">Data Source</div>
            <div className="telemetry-value mono" style={{ fontSize: '0.98rem' }}>
              {source === 'github-live'
                ? `GitHub Live${rateLimitRemaining !== null ? ` (${rateLimitRemaining} left)` : ''}`
                : source === 'github-cached'
                ? 'GitHub Cached'
                : source === 'curated-fallback'
                ? 'Curated Fallback'
                : 'Curated + Live'}
            </div>
          </div>
          <Sparkles size={22} color="#38bdf8" />
        </div>
      </div>
    </section>
  );
}
