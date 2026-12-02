import React, { useState } from 'react';
import {
  Download,
  LogIn,
  LogOut,
  Palette,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { useEkiddy } from '../context/EkiddyContext';
import { downloadTextFile } from '../engines/mediaEngine';
import type { ThemeMode } from '../types/ekiddy';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    setTheme,
    updateSettings,
    user,
    setSignInModalOpen,
    signOutUser,
    exportAllData,
    importAllData,
    deleteAllLocalData,
    pushToast,
  } = useEkiddy();

  const [confirmClear, setConfirmClear] = useState(false);

  const handleExport = () => {
    const json = exportAllData();
    downloadTextFile(`ekiddy-backup-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
    pushToast({ type: 'success', title: 'Exported all local data (.json)' });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importAllData(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* Generation Limits & Privacy */}
      <section className="card card-soft" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
        <ShieldCheck size={24} style={{ color: 'var(--color-primary)', flexShrink: 0, marginTop: 2 }} />
        <div>
          <h2 className="section-title">Unlimited Private Generation</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem' }}>
            Generation limits: <strong>None</strong>. Unlimited, private, browser-local generation with no daily caps or
            token counting. Stories, illustrations, music beds, and video rendering run right here in your browser.
          </p>
        </div>
      </section>

      <div className="grid-two-col">
        {/* Theme & Preferences */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Palette size={19} style={{ color: 'var(--color-primary)' }} />
            <h2 className="section-title">Appearance & Workspace</h2>
          </div>

          <div className="field-group">
            <span className="field-label">Color Theme</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.55rem' }}>
              {(
                [
                  { id: 'indigo-coral', label: 'Indigo / Coral (Default)', swatch: ['#6558E8', '#FF806B', '#FAF9F6'] },
                  { id: 'light', label: 'Light Clean', swatch: ['#6558E8', '#FFD66B', '#F7F8FC'] },
                  { id: 'dark', label: 'Dark Studio', swatch: ['#6558E8', '#FF806B', '#141422'] },
                ] as { id: ThemeMode; label: string; swatch: string[] }[]
              ).map((th) => {
                const active = settings.theme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setTheme(th.id)}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${active ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: active ? 'var(--color-primary-soft)' : 'var(--color-surface)',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      {th.swatch.map((hex) => (
                        <span
                          key={hex}
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: hex,
                            border: '1px solid var(--color-border-strong)',
                          }}
                        />
                      ))}
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.84rem' }}>{th.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Auto-save generated creations</div>
              <div className="field-hint">Automatically saves stories, books, and storyboards to My Projects.</div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoSave}
              onChange={(e) => updateSettings({ autoSave: e.target.checked })}
            />
          </label>
        </section>

        {/* Built-in Engine — no keys needed */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={19} style={{ color: 'var(--color-primary)' }} />
              <h2 className="section-title">Story & Video Engine</h2>
            </div>
          </div>

          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
            All studios run <strong>in your browser (free, no API key needed)</strong>. Stories are written
            on your device, and real video clips are made through the site&apos;s own secure
            video service when it is available — nothing to connect, no key to paste, no extra billing.
          </p>
        </section>
      </div>

      {/* Account & Data Export / Deletion */}
      <div className="grid-two-col">
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h2 className="section-title">Account Profile</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div style={{ fontWeight: 800 }}>{user.name}</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>{user.email}</div>
            </div>
            {user.signedIn ? (
              <button type="button" className="btn btn-outline btn-sm" onClick={signOutUser}>
                <LogOut size={15} />
                Sign out
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setSignInModalOpen(true)}>
                <LogIn size={15} />
                Sign in
              </button>
            )}
          </div>
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h2 className="section-title">Your Data & Backups</h2>
          <p className="field-hint">
            Export all projects, Character Bibles, and preferences to a JSON file, or wipe browser storage.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleExport}>
              <Download size={15} />
              Export all data (.json)
            </button>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={15} />
              Import backup
              <input type="file" accept=".json,application/json" hidden onChange={handleImport} />
            </label>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmClear(true)}>
              <Trash2 size={15} />
              Delete all local data
            </button>
          </div>
        </section>
      </div>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Delete all local data?"
        subtitle="This permanently clears your saved stories, books, characters, and settings from this browser."
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          <button type="button" className="btn btn-outline" onClick={() => setConfirmClear(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              deleteAllLocalData();
              setConfirmClear(false);
            }}
          >
            Yes, delete everything
          </button>
        </div>
      </Modal>
    </div>
  );
};
