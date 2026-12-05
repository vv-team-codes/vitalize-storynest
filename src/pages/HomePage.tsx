import React, { useEffect } from 'react';
import {
  ArrowRight,
  BookText,
  FolderKanban,
  Library,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { StartBox } from '../components/home/StartBox';
import { ImageNotReady } from '../components/common/ImageProcessing';
import { useEkiddy } from '../context/EkiddyContext';
import { SITE_IMAGES } from '../data/siteImages';


export const HomePage: React.FC = () => {
  // The user's own hero clip (looping video background). The video data
  // lives in public/hero-video.js; loading it after mount guarantees the
  // <video> element exists when the script sets its source.
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const script = document.createElement('script');
    script.src = '/hero-video.js';
    script.defer = true;
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, []);

  const {
    projects,
    navigate,
    openProjectInStudio,
    setReaderProject,
  } = useEkiddy();

  const recentProjects = projects.slice(0, 4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* One-shot start: photo -> storybook or animation */}
      <StartBox />

      {/* Large Creative Hero Area */}
      <section className="hero-banner" aria-label="Creative hero">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <span
              style={{
                padding: '0.28rem 0.75rem',
                borderRadius: 'var(--radius-pill)',
                background: 'rgba(255, 255, 255, 0.16)',
                fontSize: '0.78rem',
                fontWeight: 700,
              }}
            >
              Where Little Ideas Become Big Stories
            </span>
          </div>
          <h2 className="hero-title">Build Magical Stories for Curious Minds ✨</h2>
          <p className="hero-lead">
            Create picture books, animated adventures, original songs, and illustrated comics for children—privately in
            your browser with zero limits.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.25rem' }}>
            <button
              type="button"
              className="btn btn-accent btn-full-mobile"
              onClick={() => navigate('book')}
            >
              Create Your Story
              <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-outline btn-full-mobile"
              onClick={() => navigate('projects')}
              style={{
                background: 'rgba(255, 255, 255, 0.14)',
                color: '#FFFFFF',
                borderColor: 'rgba(255, 255, 255, 0.34)',
              }}
            >
              <FolderKanban size={17} />
              Explore Projects
            </button>
          </div>
        </div>

        <div
          style={{
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            border: '2px solid rgba(255, 255, 255, 0.28)',
            boxShadow: 'var(--shadow-lg)',
            background: 'rgba(20, 20, 34, 0.28)',
          }}
        >
          <video
            id="heroVideo"
            className="hero-video"
            muted
            loop
            autoPlay
            playsInline
            preload="auto"
            poster={SITE_IMAGES['hero-storybook']}
            aria-label="Enchanted storybook treehouse, young explorer, puppy, and fairytale castle at sunset"
            style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }}
          />
        </div>
      </section>

      {/* Recent Projects */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Your Recent Creations</h2>
            <p className="section-subtitle">Everything you save stays private in this browser.</p>
          </div>
          {projects.length > 0 && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('projects')}>
              View all ({projects.length})
            </button>
          )}
        </div>

        {recentProjects.length === 0 ? (
          <EmptyState
            title="No stories or projects yet"
            description="Start your first chaptered story, illustrated picture book, animation, song, or comic in seconds."
            action={
              <button type="button" className="btn btn-primary" onClick={() => navigate('book')}>
                <BookText size={17} />
                Create First Picture Book
              </button>
            }
            secondaryAction={
              <button type="button" className="btn btn-outline" onClick={() => navigate('library')}>
                <Library size={17} />
                Explore Library
              </button>
            }
          />
        ) : (
          <div className="grid-auto-cards">
            {recentProjects.map((proj) => {
              const preview = proj.pages?.[0]?.illustrationSvgDataUrl;
              return (
                <article key={proj.id} className="card card-interactive" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {preview ? (
                    <img
                      src={preview}
                      alt={proj.title}
                      style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                    />
                  ) : (
                    <ImageNotReady aspectRatio="16 / 10" note="Picture not ready yet." />
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span className="badge badge-primary">{proj.type}</span>
                    <span className={`badge ${proj.status === 'completed' ? 'badge-success' : 'badge-yellow'}`}>
                      {proj.status}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.02rem', fontWeight: 800 }}>{proj.title}</h3>
                  <p
                    style={{
                      fontSize: '0.83rem',
                      color: 'var(--color-text-secondary)',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {proj.idea || 'Saved creative project'}
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => openProjectInStudio(proj)}
                    >
                      Edit
                    </button>
                    {proj.pages && proj.pages.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setReaderProject(proj)}
                      >
                        Read
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
