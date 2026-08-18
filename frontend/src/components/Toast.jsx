import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        onClose();
      }, toast.duration || 4000);
      return () => clearTimeout(timer);
    }
  }, [toast, onClose]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '2rem',
        right: '2rem',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.85rem 1.25rem',
        borderRadius: '12px',
        backgroundColor: '#0f172a',
        border: `1px solid ${
          isSuccess
            ? 'rgba(16, 185, 129, 0.4)'
            : isError
            ? 'rgba(244, 63, 94, 0.4)'
            : 'rgba(99, 102, 241, 0.4)'
        }`,
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(12px)',
        color: '#f8fafc',
        maxWidth: '420px',
        animation: 'modalPop 0.25s ease',
      }}
    >
      {isSuccess && <CheckCircle2 size={20} color="#10b981" />}
      {isError && <AlertCircle size={20} color="#f43f5e" />}
      {!isSuccess && !isError && <Info size={20} color="#6366f1" />}

      <span style={{ fontSize: '0.9rem', fontWeight: 500, flex: 1 }}>
        {toast.message}
      </span>

      <button
        onClick={onClose}
        style={{
          background: 'none',
          border: 'none',
          color: '#94a3b8',
          cursor: 'pointer',
          padding: '2px',
          display: 'flex',
        }}
      >
        <X size={16} />
      </button>
    </div>
  );
}

export default Toast;
