import { Loader2, Plus, Sparkles, X } from 'lucide-react';
import { useState } from 'react';

export function SubmitRepoModal({ categories, onClose, onSubmit }) {
  const [input, setInput] = useState('');
  const [category, setCategory] = useState('ai-ml');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await onSubmit(input.trim(), category);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="backdrop-overlay center" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Sparkles size={18} color="#a78bfa" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Add Repo to Community Spotlight</h2>
          </div>
          <button type="button" className="icon-action" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Paste any GitHub repository URL or <code className="mono">owner/repo</code> slug.
          RepoPulse fetches live stars, license, and metadata directly from GitHub.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: 6, color: 'var(--text-muted)' }}>
              GitHub Repository URL or Slug
            </label>
            <input
              className="input-field"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. https://github.com/astral-sh/ruff or sveltejs/svelte"
              autoFocus
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: 6, color: 'var(--text-muted)' }}>
              Category
            </label>
            <select
              className="select-input"
              style={{ width: '100%' }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories
                .filter((c) => c.id !== 'all')
                .map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
            </select>
          </div>

          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#fca5a5',
                fontSize: '0.84rem'
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
              <span>{submitting ? 'Fetching from GitHub...' : 'Fetch & Add Repo'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
