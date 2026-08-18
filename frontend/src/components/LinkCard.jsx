import React, { useState } from 'react';
import { Copy, Check, QrCode, BarChart2, ExternalLink, Calendar, MousePointerClick } from 'lucide-react';

export function LinkCard({ link, onSelectAnalytics, onOpenQR, showToast }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(link.shortUrl);
    setCopied(true);
    showToast?.('Short link copied!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedDate = new Date(link.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      className="glass-card"
      style={{
        padding: '1.25rem 1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        transition: 'transform var(--transition-fast), border-color var(--transition-fast)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '220px' }}>
          <div
            style={{
              padding: '0.5rem',
              borderRadius: '8px',
              background: 'rgba(99, 102, 241, 0.12)',
              display: 'flex',
            }}
          >
            <MousePointerClick size={20} color="var(--accent-primary)" />
          </div>

          <div style={{ overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <a
                href={link.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="mono"
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  color: 'var(--text-accent)',
                  textDecoration: 'none',
                }}
              >
                /{link.shortCode}
              </a>
              <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                {link.totalClicks} {link.totalClicks === 1 ? 'click' : 'clicks'}
              </span>
            </div>
            <p
              style={{
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '450px',
                marginTop: '0.2rem',
              }}
              title={link.originalUrl}
            >
              {link.originalUrl}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            className={`btn ${copied ? 'btn-secondary' : 'btn-outline'} btn-icon`}
            onClick={handleCopy}
            title="Copy link"
          >
            {copied ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={() => onOpenQR(link)}
            title="QR Code"
          >
            <QrCode size={16} />
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onSelectAnalytics(link.shortCode)}
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
          >
            <BarChart2 size={15} />
            <span>Analytics</span>
          </button>

          <a
            href={link.shortUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-icon"
            title="Visit URL"
          >
            <ExternalLink size={16} />
          </a>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          paddingTop: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Calendar size={13} />
          <span>Created on {formattedDate}</span>
        </div>
        <span className="mono">{link.shortUrl}</span>
      </div>
    </div>
  );
}

export default LinkCard;
