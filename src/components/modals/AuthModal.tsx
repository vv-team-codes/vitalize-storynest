import type { FC } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useEkiddy } from '../../context/EkiddyContext';
import { SITE_IMAGES } from '../../data/siteImages';
import { Modal } from '../common/Modal';

export const AuthModal: FC = () => {
  const { signInModalOpen, setSignInModalOpen, signInWithGoogle } = useEkiddy();

  return (
    <Modal
      open={signInModalOpen}
      onClose={() => setSignInModalOpen(false)}
      title="Sign in to eKiddy"
      subtitle="Where Little Ideas Become Big Stories"
    >
      <div
        className="card-soft"
        style={{
          borderRadius: 'var(--radius-md)',
          padding: '0.9rem 1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.7rem',
        }}
      >
        <ShieldCheck size={22} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
        <p style={{ fontSize: '0.86rem', color: 'var(--color-text)' }}>
          <strong>Free · Unlimited · Private.</strong> Your books, animations, and characters stay in your browser.
        </p>
      </div>

      <img
        src={SITE_IMAGES['logo-ekiddy']}
        alt="ekiddy — Where Little Ideas Become Big Stories"
        style={{ width: '100%', maxWidth: 260, height: 'auto', margin: '0 auto', display: 'block' }}
      />

      <button
        type="button"
        className="btn btn-primary btn-full-mobile"
        onClick={signInWithGoogle}
        style={{ justifyContent: 'center', minHeight: 46 }}
      >
        Continue with Google
      </button>

      <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', textAlign: 'center', margin: 0 }}>
        Real Google sign-in. No password is ever typed or stored here.
      </p>

      <button
        type="button"
        className="btn btn-outline btn-full-mobile"
        onClick={() => setSignInModalOpen(false)}
      >
        Maybe later
      </button>
    </Modal>
  );
};
