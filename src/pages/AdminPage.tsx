import React from 'react';
import { Activity, Shield, Sparkles, User } from 'lucide-react';
import { useEkiddy } from '../context/EkiddyContext';
import { STORY_GENRES } from '../data/presets';

export const AdminPage: React.FC = () => {
  const { user, jobs, navigate } = useEkiddy();
  const failedCount = jobs.filter((j) => j.status === 'failed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      <section className="card card-soft" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.8rem' }}>
        <Shield size={22} style={{ color: 'var(--color-primary)', flexShrink: 0, marginTop: 2 }} />
        <div>
          <h2 className="section-title">Admin Workspace (Browser-Local)</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: '0.2rem' }}>
            Each signed-in creator works privately in their own browser (<code>localStorage</code>); this standalone
            frontend has no shared server account store. Admin controls apply to this browser session only.
          </p>
        </div>
      </section>

      <section className="grid-stats">
        <article className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Local Creator Profile
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 900, marginTop: '0.35rem' }}>
            {user.signedIn ? 1 : 0}
          </div>
        </article>
        <article className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Generation Jobs Logged
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 900, marginTop: '0.35rem' }}>
            {jobs.length}
          </div>
        </article>
        <article className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Failed Jobs
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 900, marginTop: '0.35rem' }}>
            {failedCount === 0 ? 'None' : failedCount}
          </div>
        </article>
        <article className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Active Profile
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.45rem', fontWeight: 700 }}>
            <User size={17} style={{ color: 'var(--color-primary)' }} />
            <span>{user.name}</span>
          </div>
        </article>
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div className="section-header">
          <h2 className="section-title">Story Genre Templates</h2>
          <Sparkles size={17} style={{ color: 'var(--color-primary)' }} />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {STORY_GENRES.map((g) => (
            <button
              key={g.genre}
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('book', { route: 'book', genre: g.genre, idea: g.starterIdea })}
            >
              <span>{g.emoji}</span>
              <span>{g.genre}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div className="section-header">
          <h2 className="section-title">Generation Jobs</h2>
          <Activity size={17} style={{ color: 'var(--color-primary)' }} />
        </div>
        {jobs.length === 0 ? (
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>No jobs logged yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Studio</th>
                  <th>Provider</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td style={{ fontWeight: 700 }}>{j.title}</td>
                    <td>{j.type}</td>
                    <td>{j.provider}</td>
                    <td>
                      <span className="badge badge-success">{j.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
