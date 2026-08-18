import React, { useState } from 'react';
import { Link2, Sparkles, Copy, Check, QrCode, ExternalLink, BarChart3, Loader2 } from 'lucide-react';
import { api } from '../api/client.js';

export function UrlShortenerCard({ onShortened, onOpenQR, onViewAnalytics, showToast }) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setCopied(false);

    try {
      let formattedUrl = url.trim();
      if (!/^https?:\/\//i.test(formattedUrl)) {
        formattedUrl = `https://${formattedUrl}`;
      }

      const res = await api.shorten(formattedUrl);
      setResult(res.data);
      onShortened?.(res.data);
      showToast?.(
        res.data.isExisting
          ? 'Link found! Returning your existing short code.'
          : 'Short link generated successfully!',
        'success'
      );
    } catch (err) {
      showToast?.(err.message || 'Failed to shorten URL. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result?.shortUrl) return;
    navigator.clipboard.writeText(result.shortUrl);
    setCopied(true);
    showToast?.('Short link copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="glass-card highlight" style={{ padding: '2rem 2.5rem', width: '100%' }}>
      <form onSubmit={handleSubmit}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '0.5rem 0.6rem 0.5rem 1rem',
            transition: 'border-color var(--transition-fast)',
          }}
        >
          <Link2 size={22} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            required
            placeholder="Paste your long link here (e.g. https://example.com/very/long/url)..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              color: 'var(--text-primary)',
              fontSize: '1.05rem',
              fontFamily: 'var(--font-sans)',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading || !url.trim()}
            style={{ padding: '0.75rem 1.5rem', minWidth: '130px' }}
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Shortening...</span>
              </>
            ) : (
              <>
                <Sparkles size={18} />
                <span>Shorten</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Result Presentation */}
      {result && (
        <div
          style={{
            marginTop: '1.75rem',
            padding: '1.25rem 1.5rem',
            background: 'rgba(99, 102, 241, 0.08)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: 'var(--radius-md)',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <div style={{ minWidth: '220px', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span className="badge badge-emerald">Ready</span>
                {result.isExisting && <span className="badge badge-indigo">Existing Link</span>}
              </div>
              <a
                href={result.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="mono"
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: 'var(--text-accent)',
                  textDecoration: 'none',
                  wordBreak: 'break-all',
                }}
              >
                {result.shortUrl}
              </a>
              <p
                style={{
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                  marginTop: '0.35rem',
                  maxWidth: '500px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={result.originalUrl}
              >
                Redirects to: {result.originalUrl}
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                className={`btn ${copied ? 'btn-secondary' : 'btn-primary'}`}
                onClick={handleCopy}
                style={{ padding: '0.6rem 1.1rem' }}
              >
                {copied ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-icon"
                onClick={() => onOpenQR?.(result)}
                title="View QR Code"
              >
                <QrCode size={18} />
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-icon"
                onClick={() => onViewAnalytics?.(result.shortCode)}
                title="View Analytics"
              >
                <BarChart3 size={18} />
              </button>

              <a
                href={result.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-icon"
                title="Test Redirect"
              >
                <ExternalLink size={18} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UrlShortenerCard;
