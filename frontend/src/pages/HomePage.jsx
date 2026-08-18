import React from 'react';
import {
  Zap,
  BarChart3,
  ShieldCheck,
  Globe2,
  Database,
  ArrowRight,
  Sparkles,
  QrCode,
  Gauge,
} from 'lucide-react';
import { UrlShortenerCard } from '../components/UrlShortenerCard.jsx';

export function HomePage({ onOpenAuth, onOpenQR, onViewAnalytics, showToast }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '5rem', paddingTop: '2.5rem' }}>
      {/* Hero Section */}
      <section style={{ textAlign: 'center', position: 'relative' }}>
        <div style={{ maxWidth: '820px', margin: '0 auto', marginBottom: '2.5rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.4rem 1rem',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(99, 102, 241, 0.12)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              marginBottom: '1.5rem',
            }}
          >
            <Zap size={15} color="var(--text-accent)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-accent)' }}>
              Sub-Millisecond Redis Cached Redirects
            </span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.5rem, 5vw, 3.8rem)',
              lineHeight: 1.15,
              marginBottom: '1.25rem',
              letterSpacing: '-0.03em',
            }}
          >
            Shorten Links with <span className="text-gradient">Real-Time Intelligence</span>
          </h1>

          <p
            style={{
              fontSize: '1.15rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              maxWidth: '650px',
              margin: '0 auto',
            }}
          >
            A high-performance full-stack URL shortener engineered with PostgreSQL, Redis cache-aside architecture, and comprehensive click analytics.
          </p>
        </div>

        {/* Shortener Card */}
        <div style={{ maxWidth: '780px', margin: '0 auto' }}>
          <UrlShortenerCard
            onOpenQR={onOpenQR}
            onViewAnalytics={onViewAnalytics}
            showToast={showToast}
          />
        </div>
      </section>

      {/* Engineering Feature Cards */}
      <section>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>
            Engineered for <span className="text-gradient">Scale & Speed</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '540px', margin: '0 auto' }}>
            Built with production architectural patterns tested for high-concurrency environments.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {/* Feature 1 */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(99, 102, 241, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <Zap size={24} color="#6366f1" />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Redis Caching Layer</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Write-through cache on link creation and Cache-Aside on redirects. Enables sub-2ms lookups while sparing PostgreSQL from heavy read traffic.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(6, 182, 212, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <BarChart3 size={24} color="#06b6d4" />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Deep Click Analytics</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Asynchronous non-blocking telemetry logging capturing daily 30-day buckets, referrer domains, client browser engines, and operating systems.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <Database size={24} color="#10b981" />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Base62 Encoding</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              6-character Base62 keys yield 56.8 billion collision-resistant unique combinations, coupled with duplicate detection idempotency.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(168, 85, 247, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <ShieldCheck size={24} color="#a855f7" />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Rate Limiting & Auth</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              IP-based rate limits protect backend servers against abuse. Optional JWT auth empowers power users with an interactive link management dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section>
        <div
          className="glass-card highlight"
          style={{
            padding: '3rem 2rem',
            textAlign: 'center',
            background: 'var(--gradient-card)',
          }}
        >
          <h2 style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>
            Ready to track your links like a pro?
          </h2>
          <p
            style={{
              color: 'var(--text-secondary)',
              maxWidth: '520px',
              margin: '0 auto 2rem',
              fontSize: '1rem',
            }}
          >
            Create a free account to unlock your personal links dashboard, detailed click trends, and customizable QR codes.
          </p>

          <button
            className="btn btn-primary"
            onClick={() => onOpenAuth('register')}
            style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}
          >
            <span>Get Started for Free</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
