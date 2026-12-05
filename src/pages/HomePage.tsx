import React, { useEffect } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookText,
  Download,
  Film,
  FolderKanban,
  Library,
  MessageSquareMore,
  Music,
  Sparkles,
  Wand2,
  type LucideIcon,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ImageNotReady } from '../components/common/ImageProcessing';
import { useEkiddy } from '../context/EkiddyContext';
import { HERO_CHARACTERS } from '../data/presets';
import { SITE_IMAGES } from '../data/siteImages';
import type { ProjectType, RouteId } from '../types/ekiddy';
import { isRouteHidden } from '../data/hiddenStudios';

const QUICK_STUDIOS: {
  id: RouteId;
  type: ProjectType;
  title: string;
  desc: string;
  badge: string;
  accent: string;
  icon: LucideIcon;
}[] = [
  {
    id: 'story',
    type: 'story',
    title: 'Story',
    desc: 'Chaptered tales with read-aloud narration',
    badge: 'Text + Audio',
    accent: 'rgba(101, 88, 232, 0.12)',
    icon: BookText,
  },
  {
    id: 'book',
    type: 'book',
    title: 'Picture Book',
    desc: 'Illustrated pages, Character Bible & PDF',
    badge: 'Flagship',
    accent: 'rgba(255, 128, 107, 0.14)',
    icon: BookOpen,
  },
  {
    id: 'animation',
    type: 'animation',
    title: 'Animation',
    desc: 'Scene storyboards & browser video renderer',
    badge: '1-Min Film',
    accent: 'rgba(255, 214, 107, 0.28)',
    icon: Film,
  },
  {
    id: 'music',
    type: 'music',
    title: 'Music Video',
    desc: 'Kids lyrics, gentle melody & visual scenes',
    badge: 'Lyrics + Audio',
    accent: 'rgba(101, 88, 232, 0.14)',
    icon: Music,
  },
  {
    id: 'comic',
    type: 'comic',
    title: 'Comic',
    desc: 'Multi-panel layouts with speech bubbles',
    badge: 'Print PDF',
    accent: 'rgba(255, 128, 107, 0.14)',
    icon: MessageSquareMore,
  },
];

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
    user,
    projects,
    characters,
    navigate,
    openProjectInStudio,
    setInstallModalOpen,
    setReaderProject,
  } = useEkiddy();

  const recentProjects = projects.slice(0, 4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* Welcome Strip */}
      <section
        className="card card-soft"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
            <span className="badge badge-primary">
              <Sparkles size={13} />
              Free · Unlimited · Private
            </span>
            <span className="badge badge-neutral">
              {projects.length} project{projects.length === 1 ? '' : 's'} · {characters.length} character
              {characters.length === 1 ? '' : 's'}
            </span>
          </div>
          <h2 style={{ fontSize: 'clamp(1.15rem, 1.5vw, 1.5rem)', fontWeight: 800, marginTop: '0.25rem' }}>
            Welcome back{user.signedIn ? `, ${user.name}` : ''} — what will you create today?
          </h2>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('book')}>
            <Wand2 size={16} />
            Create Picture Book
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setInstallModalOpen(true)}>
            <Download size={16} />
            Install App
          </button>
        </div>
      </section>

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

      {/* Quick Creation Studio Cards */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Quick Creation Studios</h2>
            <p className="section-subtitle">Pick a format to jump straight into its studio workspace.</p>
          </div>
        </div>

        <div className="grid-studios">
          {QUICK_STUDIOS.filter((studio) => !isRouteHidden(studio.id)).map((studio) => {
            const Icon = studio.icon;
            return (
              <button
                key={studio.id}
                type="button"
                className="card card-interactive"
                onClick={() => navigate(studio.id)}
                style={{
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      background: studio.accent,
                      color: 'var(--color-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <span className="badge badge-neutral">{studio.badge}</span>
                </div>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.2rem' }}>{studio.title}</h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>{studio.desc}</p>
                </div>
                <span
                  style={{
                    marginTop: 'auto',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: 'var(--color-primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  Open studio <ArrowRight size={14} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

            {/* The same four heroes across the whole website */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Choose Your Hero</h2>
            <p className="section-subtitle">The same 4 heroes in every studio — picture book and animation. Tap one to start a picture book.</p>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.65rem' }}>
          {HERO_CHARACTERS.map((hero) => (
            <button
              key={hero.id}
              type="button"
              className="card card-interactive"
              onClick={() => navigate('book', { route: 'book', idea: hero.storyIdea, genre: 'Adventure', heroId: hero.id })}
              style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'center', cursor: 'pointer', padding: '0.6rem' }}
            >
              <img src={hero.image} alt={hero.name} style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 10 }} />
              <div style={{ fontWeight: 800 }}>{hero.name}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>{hero.role}</div>
            </button>
          ))}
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
