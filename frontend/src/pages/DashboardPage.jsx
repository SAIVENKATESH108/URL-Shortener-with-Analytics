import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  RotateCw,
  BarChart2,
  MousePointerClick,
  Link2,
  TrendingUp,
  Inbox,
} from 'lucide-react';
import { api } from '../api/client.js';
import { UrlShortenerCard } from '../components/UrlShortenerCard.jsx';
import { LinkCard } from '../components/LinkCard.jsx';
import { AnalyticsView } from '../components/AnalyticsView.jsx';

export function DashboardPage({ onOpenQR, showToast, initialShortCode = null }) {
  const [links, setLinks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShortCode, setSelectedShortCode] = useState(initialShortCode);
  const [showCreateCard, setShowCreateCard] = useState(false);

  const fetchLinks = async () => {
    setIsLoading(true);
    try {
      const res = await api.getUserLinks();
      setLinks(res.data?.links || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load user links.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLinks();
  }, []);

  const totalClicks = links.reduce((sum, link) => sum + (link.totalClicks || 0), 0);
  const avgClicks = links.length > 0 ? Math.round(totalClicks / links.length) : 0;

  const filteredLinks = links.filter(
    (link) =>
      link.shortCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      link.originalUrl.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // If viewing a specific link's analytics
  if (selectedShortCode) {
    return (
      <div style={{ paddingTop: '1.5rem' }}>
        <AnalyticsView
          shortCode={selectedShortCode}
          onBack={() => setSelectedShortCode(null)}
          showToast={showToast}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', paddingTop: '1.5rem' }}>
      {/* Dashboard Top Header */}
      <div
        className="glass-card"
        style={{
          padding: '2rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1.25rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>
            Links <span className="text-gradient">Dashboard</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Manage your shortened URLs and monitor real-time visitor telemetry.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={fetchLinks} title="Refresh links">
            <RotateCw size={16} />
            <span>Refresh</span>
          </button>

          <button
            className="btn btn-primary"
            onClick={() => setShowCreateCard(!showCreateCard)}
          >
            <Plus size={18} />
            <span>{showCreateCard ? 'Close Form' : 'Shorten New Link'}</span>
          </button>
        </div>
      </div>

      {/* Metrics Summary Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
              Total Links
            </span>
            <div style={{ padding: '0.35rem', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)' }}>
              <Link2 size={18} color="var(--accent-primary)" />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
            {links.length}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Created URLs</span>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
              Total Lifetime Clicks
            </span>
            <div style={{ padding: '0.35rem', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.15)' }}>
              <MousePointerClick size={18} color="var(--accent-emerald)" />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-emerald)' }}>
            {totalClicks.toLocaleString()}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Aggregate traffic</span>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
              Average Clicks / Link
            </span>
            <div style={{ padding: '0.35rem', borderRadius: '8px', background: 'rgba(6, 182, 212, 0.15)' }}>
              <TrendingUp size={18} color="var(--accent-cyan)" />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
            {avgClicks}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Per-link performance</span>
        </div>
      </div>

      {/* Expandable Creation Form */}
      {showCreateCard && (
        <div style={{ animation: 'fadeIn 0.25s ease' }}>
          <UrlShortenerCard
            onShortened={(newLink) => {
              fetchLinks();
              setShowCreateCard(false);
            }}
            onOpenQR={onOpenQR}
            onViewAnalytics={(code) => setSelectedShortCode(code)}
            showToast={showToast}
          />
        </div>
      )}

      {/* Links List Filter and Search */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1.4rem' }}>
            Your Links ({filteredLinks.length})
          </h2>

          {/* Search bar */}
          <div style={{ position: 'relative', width: '100%', maxWidth: '320px' }}>
            <Search
              size={17}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              placeholder="Search by code or URL..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field"
              style={{ paddingLeft: '2.4rem', fontSize: '0.88rem' }}
            />
          </div>
        </div>

        {/* Links Display */}
        {isLoading ? (
          <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
            <RotateCw className="animate-spin" size={28} color="var(--accent-primary)" style={{ margin: '0 auto 0.75rem' }} />
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading your links...</p>
          </div>
        ) : filteredLinks.length === 0 ? (
          <div className="glass-card" style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem',
              }}
            >
              <Inbox size={26} color="var(--text-muted)" />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>No links found</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
              {searchQuery
                ? 'No short links matched your search query. Try another keyword.'
                : "You haven't shortened any links yet. Create your first link above!"}
            </p>
            {!searchQuery && (
              <button className="btn btn-primary" onClick={() => setShowCreateCard(true)}>
                <Plus size={16} />
                <span>Create Your First Link</span>
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredLinks.map((link) => (
              <LinkCard
                key={link.id}
                link={link}
                onSelectAnalytics={(code) => setSelectedShortCode(code)}
                onOpenQR={onOpenQR}
                showToast={showToast}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;
