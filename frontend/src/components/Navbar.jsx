import { Bookmark, Moon, Plus, Radio, Sparkles, Sun, Terminal } from 'lucide-react';

export function Navbar({
  liveMode,
  onToggleLive,
  bookmarkCount,
  onOpenCollections,
  onOpenSubmit,
  theme,
  onToggleTheme,
  onResetHome
}) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button className="brand" onClick={onResetHome} title="Reset filters">
          <div className="brand-icon">
            <Terminal size={20} />
          </div>
          <div className="brand-text">
            <span className="brand-name">RepoPulse</span>
            <span className="brand-tag">GitHub Discovery Radar</span>
          </div>
        </button>

        <div className="nav-actions">
          <button
            className={`btn ${liveMode ? 'btn-live-active' : ''}`}
            onClick={onToggleLive}
            title="Toggle between Curated Index and Live GitHub API Search"
          >
            <Radio size={15} />
            <span>{liveMode ? 'Live GitHub: ON' : 'Live GitHub'}</span>
          </button>

          <button className="btn" onClick={onOpenCollections}>
            <Bookmark size={15} />
            <span className="hide-mobile">Collections</span>
            <span className="badge-count">{bookmarkCount}</span>
          </button>

          <button className="btn btn-primary" onClick={onOpenSubmit}>
            <Plus size={15} />
            <span className="hide-mobile">Add Repo</span>
          </button>

          <button
            className="btn btn-icon"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
