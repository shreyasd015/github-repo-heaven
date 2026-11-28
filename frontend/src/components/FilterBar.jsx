import { Cpu, Flame, Gem, Globe, LayoutGrid, List, Sparkles, Trophy } from 'lucide-react';

const MODES = [
  { id: 'all-time', label: 'All-Time Legends', icon: Trophy },
  { id: 'rising', label: 'Rising Fast', icon: Flame },
  { id: 'ai', label: 'AI & LLM Boom', icon: Cpu },
  { id: 'gems', label: 'Hidden Gems', icon: Gem },
  { id: 'spotlight', label: 'Community Spotlight', icon: Sparkles },
  { id: 'live', label: 'Live GitHub Search', icon: Globe }
];

export function FilterBar({
  mode,
  onModeChange,
  categories,
  category,
  onCategoryChange,
  languages,
  language,
  onLanguageChange,
  sort,
  onSortChange,
  viewMode,
  onViewModeChange
}) {
  return (
    <section className="filter-section">
      <div className="mode-tabs">
        {MODES.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              className={`mode-tab ${mode === m.id ? 'active' : ''}`}
              onClick={() => onModeChange(m.id)}
            >
              <Icon size={15} />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      <div className="filter-controls-row">
        <div className="category-pills">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`cat-pill ${category === cat.id ? 'active' : ''}`}
              onClick={() => onCategoryChange(cat.id)}
              title={cat.description}
            >
              <span>{cat.label}</span>
              <span className="cat-count">{cat.count}</span>
            </button>
          ))}
        </div>

        <div className="select-group">
          <select
            className="select-input"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            aria-label="Filter by language"
          >
            <option value="all">All Languages</option>
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <select
            className="select-input"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Sort repositories"
          >
            <option value="stars">Sort: Most Stars</option>
            <option value="velocity">Sort: Rising Pulse</option>
            <option value="forks">Sort: Most Forks</option>
            <option value="updated">Sort: Recently Updated</option>
          </select>

          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === 'grid' ? 'active' : ''}
              onClick={() => onViewModeChange('grid')}
              title="Grid view"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              className={viewMode === 'table' ? 'active' : ''}
              onClick={() => onViewModeChange('table')}
              title="Telemetry table view"
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
