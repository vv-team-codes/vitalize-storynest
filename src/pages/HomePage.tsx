import React, { useEffect } from 'react';
import {
  ArrowRight,
  BookText,
  FolderKanban,
  Library,
  Shield,
  Clapperboard,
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
      {/* New (18 Dec 2026): Superhero Storybook */}
      <section className="card" aria-label="Superhero Storybook" style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', background: 'linear-gradient(135deg, #1b1f3b 0%, #3a1c6b 60%, #6b2b8f 100%)', color: '#fff', border: 'none' }}>
        <Shield size={40} style={{ color: '#ffd13f', flexShrink: 0 }} />
        <div style={{ flex: '1 1 260px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.08em', color: '#ffd13f' }}>NEW</div>
          <h2 style={{ margin: '0.15rem 0', color: '#fff' }}>Superhero Storybook</h2>
          <p style={{ margin: 0, opacity: 0.9 }}>Upload your child's photo and get a realistic, cinematic 12-page superhero adventure with two pictures on every page, ready to print in HD.</p>
        </div>
        <button type="button" className="btn btn-accent btn-full-mobile" onClick={() => navigate('herobook')}>
          Make a Superhero Book <ArrowRight size={16} />
        </button>
      </section>

      {/* New (19 Dec 2026): Superhero Movie */}
      <section className="card" aria-label="Superhero Movie" style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', background: 'linear-gradient(135deg, #0f2a3b 0%, #1c3f6b 60%, #2b6b8f 100%)', color: '#fff', border: 'none' }}>
        <Clapperboard size={40} style={{ color: '#ffd13f', flexShrink: 0 }} />
        <div style={{ flex: '1 1 260px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.08em', color: '#ffd13f' }}>NEW</div>
          <h2 style={{ margin: '0.15rem 0', color: '#fff' }}>Superhero Movie</h2>
          <p style={{ margin: 0, opacity: 0.9 }}>Upload your child's photo and pick an adventure: get an animated movie with your child as the hero, talking characters, a narrator and captions.</p>
        </div>
        <button type="button" className="btn btn-accent btn-full-mobile" onClick={() => navigate('heromovie')}>
          Make a Superhero Movie <ArrowRight size={16} />
        </button>
      </section>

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
