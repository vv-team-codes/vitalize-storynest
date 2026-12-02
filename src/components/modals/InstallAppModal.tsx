import React from 'react';
import { MonitorSmartphone, Share, Smartphone } from 'lucide-react';
import { useEkiddy } from '../../context/EkiddyContext';
import { Modal } from '../common/Modal';

export const InstallAppModal: React.FC = () => {
  const { installModalOpen, setInstallModalOpen } = useEkiddy();

  return (
    <Modal
      open={installModalOpen}
      onClose={() => setInstallModalOpen(false)}
      title="Install eKiddy App"
      subtitle="Add eKiddy to your desktop or home screen for instant offline-friendly access."
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="card" style={{ display: 'flex', gap: '0.8rem', alignItems: 'flex-start' }}>
          <MonitorSmartphone size={22} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, marginBottom: '0.2rem' }}>Desktop Chrome / Edge</div>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
              Click the <strong>Install icon</strong> in the right edge of your browser address bar, or open the browser menu and select <strong>Install eKiddy</strong>.
            </p>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', gap: '0.8rem', alignItems: 'flex-start' }}>
          <Smartphone size={22} style={{ color: 'var(--color-secondary)', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, marginBottom: '0.2rem' }}>Android Chrome</div>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
              Tap the <strong>⋮ Menu</strong> and choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.
            </p>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', gap: '0.8rem', alignItems: 'flex-start' }}>
          <Share size={22} style={{ color: 'var(--color-warning)', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, marginBottom: '0.2rem' }}>iPhone / iPad Safari</div>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
              Tap the <strong>Share</strong> icon in Safari and tap <strong>Add to Home Screen</strong>.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-primary btn-full-mobile" onClick={() => setInstallModalOpen(false)}>
            Got it
          </button>
        </div>
      </div>
    </Modal>
  );
};
