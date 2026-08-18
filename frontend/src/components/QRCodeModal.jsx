import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Download, Copy, ExternalLink } from 'lucide-react';

export function QRCodeModal({ link, isOpen, onClose, onCopy }) {
  if (!isOpen || !link) return null;

  const downloadQR = () => {
    const svg = document.getElementById('uswa-qrcode-svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width + 40;
      canvas.height = img.height + 40;
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 20, 20);
        const pngFile = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `uswa-${link.shortCode}-qr.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ padding: '2rem', textAlign: 'center', maxWidth: '420px' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1.25rem',
          }}
        >
          <h3 style={{ fontSize: '1.25rem' }}>QR Code</h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* QR Code Container */}
        <div
          style={{
            background: '#ffffff',
            padding: '1.5rem',
            borderRadius: 'var(--radius-md)',
            display: 'inline-block',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.4)',
            marginBottom: '1.25rem',
          }}
        >
          <QRCodeSVG
            id="uswa-qrcode-svg"
            value={link.shortUrl}
            size={200}
            level="H"
            includeMargin={false}
          />
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <p
            className="mono"
            style={{
              fontSize: '0.95rem',
              fontWeight: 600,
              color: 'var(--text-accent)',
              marginBottom: '0.25rem',
            }}
          >
            {link.shortUrl}
          </p>
          <p
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            Target: {link.originalUrl}
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={downloadQR} style={{ flex: 1 }}>
            <Download size={16} />
            <span>Download PNG</span>
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => onCopy(link.shortUrl)}
            style={{ flex: 1 }}
          >
            <Copy size={16} />
            <span>Copy Link</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default QRCodeModal;
