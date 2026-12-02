import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useEkiddy } from '../../context/EkiddyContext';

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useEkiddy();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-viewport no-print" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'warning'
              ? AlertTriangle
              : toast.type === 'error'
                ? XCircle
                : Info;
        const iconColor =
          toast.type === 'success'
            ? 'var(--color-success)'
            : toast.type === 'warning'
              ? 'var(--color-warning)'
              : toast.type === 'error'
                ? 'var(--color-danger)'
                : 'var(--color-primary)';

        return (
          <div key={toast.id} className="toast-card" role="status">
            <Icon size={20} style={{ color: iconColor, flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{toast.title}</div>
              {toast.description && (
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                  {toast.description}
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              style={{ border: 0, padding: '0.2rem', borderRadius: 8 }}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
