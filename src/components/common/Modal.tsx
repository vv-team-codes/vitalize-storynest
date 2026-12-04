import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'xl';
  dismissible?: boolean;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  dismissible = true,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (dismissible && ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, dismissible]);

  if (!open) return null;

  return (
    <div
      className="modal-overlay no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(ev) => {
        if (dismissible && ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className={`modal-panel ${size === 'xl' ? 'modal-xl' : ''}`}>
        <div className="section-header" style={{ alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <h2 className="section-title">{title}</h2>
            {subtitle && (
              <p className="section-subtitle" style={{ marginTop: '0.2rem' }}>
                {subtitle}
              </p>
            )}
          </div>
          {dismissible ? (
            <button
              type="button"
              className="btn-icon"
              onClick={onClose}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
};
