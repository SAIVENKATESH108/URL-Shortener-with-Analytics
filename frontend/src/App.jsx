import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { Navbar } from './components/Navbar.jsx';
import { Toast } from './components/Toast.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { QRCodeModal } from './components/QRCodeModal.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { AnalyticsView } from './components/AnalyticsView.jsx';
import { Github, Database, Cpu, Shield, Heart } from 'lucide-react';

function AppContent() {
  const [activeTab, setActiveTab] = useState('home');
  const [authModalState, setAuthModalState] = useState({ isOpen: false, mode: 'login' });
  const [qrModalState, setQrModalState] = useState({ isOpen: false, link: null });
  const [toast, setToast] = useState(null);
  const [directAnalyticsCode, setDirectAnalyticsCode] = useState(null);

  const { isAuthenticated } = useAuth();

  const showToast = (message, type = 'info', duration = 4000) => {
    setToast({ message, type, duration });
  };

  const handleOpenAuth = (mode = 'login') => {
    setAuthModalState({ isOpen: true, mode });
  };

  const handleCloseAuth = () => {
    setAuthModalState({ isOpen: false, mode: 'login' });
  };

  const handleOpenQR = (link) => {
    setQrModalState({ isOpen: true, link });
  };

  const handleCloseQR = () => {
    setQrModalState({ isOpen: false, link: null });
  };

  const handleViewAnalytics = (shortCode) => {
    if (isAuthenticated) {
      setActiveTab('dashboard');
    }
    setDirectAnalyticsCode(shortCode);
  };

  const handleCopyLink = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!', 'success');
  };

  return (
    <>
      <Navbar
        onOpenAuth={handleOpenAuth}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setDirectAnalyticsCode(null);
          setActiveTab(tab);
        }}
      />

      <main className="main-content container">
        {directAnalyticsCode ? (
          <div style={{ paddingTop: '2rem' }}>
            <AnalyticsView
              shortCode={directAnalyticsCode}
              onBack={() => setDirectAnalyticsCode(null)}
              showToast={showToast}
            />
          </div>
        ) : activeTab === 'dashboard' && isAuthenticated ? (
          <DashboardPage
            onOpenQR={handleOpenQR}
            showToast={showToast}
          />
        ) : (
          <HomePage
            onOpenAuth={handleOpenAuth}
            onOpenQR={handleOpenQR}
            onViewAnalytics={handleViewAnalytics}
            showToast={showToast}
          />
        )}
      </main>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid var(--border-subtle)',
          padding: '2.5rem 0',
          marginTop: 'auto',
          backgroundColor: 'rgba(9, 13, 22, 0.9)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>USWA</span>
            <span>— Full-Stack URL Shortener & Click Analytics Platform</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span className="badge badge-indigo">
              <Database size={12} /> PostgreSQL (Prisma)
            </span>
            <span className="badge badge-emerald">
              <Cpu size={12} /> Redis Caching
            </span>
            <span className="badge badge-cyan">
              <Shield size={12} /> JWT Auth
            </span>
          </div>
        </div>
      </footer>

      {/* Modals & Toasts */}
      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        onClose={handleCloseAuth}
        onSuccess={(msg) => {
          showToast(msg, 'success');
          setActiveTab('dashboard');
        }}
      />

      <QRCodeModal
        isOpen={qrModalState.isOpen}
        link={qrModalState.link}
        onClose={handleCloseQR}
        onCopy={handleCopyLink}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
