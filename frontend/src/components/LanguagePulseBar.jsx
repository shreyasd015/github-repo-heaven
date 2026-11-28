import { getLangColor } from '../utils/format';

export function LanguagePulseBar({ repos, activeLanguage, onSelectLanguage }) {
  if (!repos.length) return null;

  const counts = {};
  for (const repo of repos) {
    const lang = repo.language || 'Unknown';
    counts[lang] = (counts[lang] || 0) + 1;
  }

  const total = repos.length;
  const entries = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return (
    <div className="lang-pulse">
      <div className="lang-pulse-header">
        <span>Language distribution across current results (click any language to filter)</span>
        {activeLanguage !== 'all' && (
          <button
            type="button"
            className="mini-btn"
            onClick={() => onSelectLanguage('all')}
          >
            Reset ({activeLanguage})
          </button>
        )}
      </div>

      <div className="lang-bar-track">
        {entries.map(([lang, count]) => (
          <div
            key={lang}
            className="lang-bar-segment"
            style={{
              width: `${(count / total) * 100}%`,
              backgroundColor: getLangColor(lang)
            }}
            title={`${lang}: ${count} repos (${Math.round((count / total) * 100)}%)`}
            onClick={() => onSelectLanguage(activeLanguage === lang ? 'all' : lang)}
          />
        ))}
      </div>

      <div className="lang-legend">
        {entries.map(([lang, count]) => (
          <button
            key={lang}
            type="button"
            className="lang-legend-item"
            onClick={() => onSelectLanguage(activeLanguage === lang ? 'all' : lang)}
            style={{
              fontWeight: activeLanguage === lang ? 700 : 500,
              color: activeLanguage === lang ? 'var(--text)' : undefined
            }}
          >
            <span className="lang-dot" style={{ backgroundColor: getLangColor(lang) }} />
            <span>{lang}</span>
            <span className="mono" style={{ opacity: 0.7 }}>
              {Math.round((count / total) * 100)}%
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
