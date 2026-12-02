import React from 'react';
import {
  Activity,
  CheckCircle2,
  FolderKanban,
  Infinity as InfinityIcon,
  Sparkles,
  Users,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { useEkiddy } from '../context/EkiddyContext';
import type { ProjectType } from '../types/ekiddy';

const TYPE_LABELS: { type: ProjectType; label: string; color: string }[] = [
  { type: 'book', label: 'Picture Books', color: '#6558E8' },
  { type: 'story', label: 'Stories', color: '#8B63F6' },
  { type: 'animation', label: 'Animations', color: '#FF806B' },
  { type: 'music', label: 'Music Videos', color: '#F59E0B' },
  { type: 'comic', label: 'Comics', color: '#10B981' },
];

export const DashboardPage: React.FC = () => {
  const { projects, characters, jobs, navigate, openProjectInStudio } = useEkiddy();

  const completedCount = projects.filter((p) => p.status === 'completed').length;
  const maxTypeCount = Math.max(
    1,
    ...TYPE_LABELS.map((t) => projects.filter((p) => p.type === t.type).length)
  );

  const stats = [
    {
      label: 'Total Projects',
      value: String(projects.length),
      hint: 'Stored privately in browser',
      icon: FolderKanban,
      color: 'var(--color-primary)',
    },
    {
      label: 'Completed / Illustrated',
      value: String(completedCount),
      hint: `${projects.length - completedCount} draft(s) in progress`,
      icon: CheckCircle2,
      color: 'var(--color-success)',
    },
    {
      label: 'Saved Characters',
      value: String(characters.length),
      hint: 'Character Bible consistency locks',
      icon: Users,
      color: 'var(--color-secondary)',
    },
    {
      label: 'Daily Limit',
      value: 'Unlimited',
      hint: 'Unlimited · ₹0',
      icon: InfinityIcon,
      color: '#D97706',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* Stat Cards */}
      <section className="grid-stats">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <article key={st.label} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                  {st.label}
                </span>
                <Icon size={19} style={{ color: st.color }} />
              </div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.5rem, 2vw, 2rem)', fontWeight: 900 }}>
                {st.value}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>{st.hint}</div>
            </article>
          );
        })}
      </section>

      <div className="grid-two-col">
        {/* Studio Breakdown Chart */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <div className="section-header">
            <h2 className="section-title">Creations by Studio</h2>
            <Activity size={18} style={{ color: 'var(--color-primary)' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {TYPE_LABELS.map((item) => {
              const count = projects.filter((p) => p.type === item.type).length;
              const pct = Math.round((count / maxTypeCount) * 100);
              return (
                <div key={item.type} style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600 }}>
                    <span>{item.label}</span>
                    <span>{count}</span>
                  </div>
                  <div style={{ height: 10, borderRadius: 999, background: 'var(--color-surface-muted)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${count === 0 ? 0 : Math.max(8, pct)}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: item.color,
                        transition: 'width 300ms ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Creations */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="section-header">
            <h2 className="section-title">Recent Creations</h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('projects')}>
              All Projects
            </button>
          </div>

          {projects.length === 0 ? (
            <EmptyState
              title="No creations yet"
              description="Generate a story, picture book, or animation to populate your recent creations."
              action={
                <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('book')}>
                  <Sparkles size={15} /> Start Creating
                </button>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {projects.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.65rem 0.8rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.title}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
                      {p.type} · {new Date(p.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => openProjectInStudio(p)}
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Generation History Log */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="section-header">
          <h2 className="section-title">Generation History</h2>
          <span className="badge badge-neutral">{jobs.length} runs logged</span>
        </div>

        {jobs.length === 0 ? (
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            No generation history yet. Each story, picture book, animation, song, or comic run is logged privately here.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Studio</th>
                  <th>Engine / Provider</th>
                  <th>Details</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td style={{ fontWeight: 700 }}>{job.title}</td>
                    <td>
                      <span className="badge badge-primary">{job.type}</span>
                    </td>
                    <td>{job.provider}</td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>{job.summary}</td>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--color-text-secondary)' }}>
                      {new Date(job.createdAt).toLocaleTimeString()}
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
