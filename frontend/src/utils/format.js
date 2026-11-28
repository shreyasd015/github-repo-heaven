export const LANGUAGE_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572A5',
  Rust: '#dea584',
  Go: '#00ADD8',
  'C++': '#f34b7d',
  C: '#555555',
  Java: '#b07219',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  Shell: '#89e051',
  Zig: '#ec915c',
  Markdown: '#083fa1',
  HTML: '#e34c26',
  CSS: '#563d7c'
};

export function getLangColor(lang) {
  return LANGUAGE_COLORS[lang] || '#8b5cf6';
}

export function formatCompactNumber(num) {
  const n = Number(num || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

export function formatRelativeTime(isoDate) {
  if (!isoDate) return 'recently';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderSimpleMarkdown(md = '') {
  if (!md) return '<p>No README preview available.</p>';
  const lines = md.split(/\r?\n/);
  const out = [];
  let inCode = false;
  let codeLines = [];

  const formatInline = (text) => {
    let safe = escapeHtml(text);
    safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>');
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    safe = safe.replace(/!\[([^\]]*)\]\((https?:\/\/[^)]+)\)/g, '<span class="md-img-badge">[Image: $1]</span>');
    safe = safe.replace(
      /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );
    return safe;
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Skip raw HTML image/badge tags common in GitHub READMEs
    if (trimmed.startsWith('<') && trimmed.endsWith('>')) continue;

    if (trimmed.startsWith('### ')) {
      out.push(`<h3>${formatInline(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith('## ')) {
      out.push(`<h2>${formatInline(trimmed.slice(3))}</h2>`);
    } else if (trimmed.startsWith('# ')) {
      out.push(`<h1>${formatInline(trimmed.slice(2))}</h1>`);
    } else if (trimmed.startsWith('> ')) {
      out.push(`<blockquote>${formatInline(trimmed.slice(2))}</blockquote>`);
    } else if (/^[-*+]\s+/.test(trimmed)) {
      out.push(`<li>${formatInline(trimmed.replace(/^[-*+]\s+/, ''))}</li>`);
    } else {
      out.push(`<p>${formatInline(trimmed)}</p>`);
    }
  }

  if (inCode && codeLines.length) {
    out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }

  return out
    .join('\n')
    .replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`);
}

export function generateAwesomeMarkdown(collections, bookmarks) {
  const lines = ['# My Awesome GitHub Repositories\n', '_Exported from RepoPulse_\n'];
  for (const col of collections) {
    const items = bookmarks.filter((b) => b.collectionId === col.id);
    if (!items.length) continue;
    lines.push(`\n## ${col.name}\n`);
    for (const item of items) {
      const repo = item.repo;
      const url = repo?.html_url || `https://github.com/${item.full_name}`;
      const stars = repo?.stargazers_count ? ` (${formatCompactNumber(repo.stargazers_count)} ★)` : '';
      const desc = repo?.description ? ` — ${repo.description}` : '';
      const note = item.note ? ` _Note: ${item.note}_` : '';
      lines.push(`- [${item.full_name}](${url})${stars}${desc}${note}`);
    }
  }
  return lines.join('\n');
}
