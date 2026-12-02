import React from 'react';
import { ArrowRight, Check, Info, ShieldCheck, Sparkles } from 'lucide-react';
import { useEkiddy } from '../context/EkiddyContext';

export const PricingPage: React.FC = () => {
  const { navigate } = useEkiddy();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
      {/* Hero Banner */}
      <section className="hero-banner" style={{ gridTemplateColumns: '1fr' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '72ch' }}>
          <span
            className="badge"
            style={{ alignSelf: 'flex-start', background: '#FFD66B', color: '#24243A', fontWeight: 800 }}
          >
            <Sparkles size={13} />
            Transparent · Free Studio
          </span>
          <h2 className="hero-title">Free, Unlimited, Private — ₹0</h2>
          <p className="hero-lead">
            No subscriptions, no tokens, and no daily limits. Everything in eKiddy’s creative studio runs
            privately in your browser at zero cost.
          </p>
        </div>
      </section>

      {/* Core Pricing Cards (Faithful to ekiddy.com — no invented paid tiers) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.1rem' }}>
        {/* Free Built-In Plan */}
        <article
          className="card"
          style={{
            borderColor: 'var(--color-primary)',
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-success">Active</span>
          </div>

          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '2.1rem', fontWeight: 900 }}>
              Free — ₹0
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem' }}>
              Unlimited picture books, stories, animations, songs and comics. No payment, no server upload — your work
              stays private in your browser.
            </p>
          </div>

          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {[
              'Story Generator + Web Speech Read Aloud',
              'Picture Book Studio + Character Bible',
              'Animation Studio + Browser Video Renderer',
              'Music Video Creator + Melody Synthesizer',
              'Comic Creator + PDF & PNG Export',
              'Library, My Projects & JSON Backup',
            ].map((item) => (
              <li key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
                <Check size={16} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 'auto' }}
            onClick={() => navigate('book')}
          >
            Create Your Story
            <ArrowRight size={16} />
          </button>
        </article>

        {/* What is Included */}
        <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <span className="badge badge-coral" style={{ alignSelf: 'flex-start' }}>
            Everything Included
          </span>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>No Hidden Paywalls</h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            Every creative tool—Picture Book Studio, Animation Studio, Music Video Creator, Comic Creator, Library, PDF
            export, and read-aloud—is unlocked for every creator without upgrades or watermarks.
          </p>
          <div className="card-soft" style={{ padding: '0.9rem', borderRadius: 'var(--radius-md)', display: 'flex', gap: '0.65rem' }}>
            <ShieldCheck size={20} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
            <p style={{ fontSize: '0.84rem' }}>
              <strong>Privacy First:</strong> Projects, characters, and backups live locally in your browser.
            </p>
          </div>
        </article>

        {/* Optional External Provider Costs */}
        <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <span className="badge badge-yellow" style={{ alignSelf: 'flex-start' }}>
            Optional Bring-Your-Own Key
          </span>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Optional External Provider Costs</h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            You do <strong>not</strong> need any external API keys to use eKiddy. However, if you choose to configure a
            third-party provider endpoint and API key in <strong>Settings</strong>, any token or media charges from that
            external service are billed directly by your chosen provider.
          </p>
          <div
            style={{
              padding: '0.85rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-surface-muted)',
              display: 'flex',
              gap: '0.6rem',
              alignItems: 'flex-start',
            }}
          >
            <Info size={18} style={{ color: 'var(--color-text-secondary)', flexShrink: 0, marginTop: 2 }} />
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
              The free mode remains ₹0 forever and works automatically as fallback.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline"
            style={{ marginTop: 'auto' }}
            onClick={() => navigate('settings')}
          >
            Review Provider Settings
          </button>
        </article>
      </div>
    </div>
  );
};
