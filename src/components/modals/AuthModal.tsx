import { useState, type FC, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useEkiddy } from '../../context/EkiddyContext';
import { SITE_IMAGES } from '../../data/siteImages';
import { Modal } from '../common/Modal';

export const AuthModal: FC = () => {
  const { signInModalOpen, setSignInModalOpen, signInWithPassword } = useEkiddy();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signInWithPassword(username, password);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid username or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={signInModalOpen}
      onClose={() => setSignInModalOpen(false)}
      title="Private sign in"
      subtitle="Where Little Ideas Become Big Stories"
      dismissible={false}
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
          <strong>Private access only.</strong> There is no public sign-up.
        </p>
      </div>

      <img
        src={SITE_IMAGES['logo-ekiddy']}
        alt="ekiddy — Where Little Ideas Become Big Stories"
        style={{ width: '100%', maxWidth: 260, height: 'auto', margin: '0 auto', display: 'block' }}
      />

      <form onSubmit={submit} style={{ display: 'grid', gap: '0.85rem' }}>
        <label style={{ display: 'grid', gap: '0.4rem' }}>
          <span className="field-label">Private username</span>
          <input
            className="input"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            required
          />
        </label>

        <label style={{ display: 'grid', gap: '0.4rem' }}>
          <span className="field-label">Password</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {error ? (
          <p role="alert" style={{ color: 'var(--color-danger, #b42318)', fontSize: '0.86rem', margin: 0 }}>
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn btn-primary btn-full-mobile"
          disabled={busy}
          style={{ justifyContent: 'center', minHeight: 46 }}
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

    </Modal>
  );
};
