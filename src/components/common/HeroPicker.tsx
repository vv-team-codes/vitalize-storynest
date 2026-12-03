import React from 'react';
import { HERO_CHARACTERS, type HeroCharacter } from '../../data/presets';

// The same four hero characters, with the same image each, offered
// in every studio: story, picture book, animation, music, comic.
export const HeroPicker: React.FC<{
  selectedId: string | null;
  onPick: (hero: HeroCharacter) => void;
  label?: string;
}> = ({ selectedId, onPick, label = 'Choose your hero — only 4 options' }) => (
  <div className="field-group">
    <div className="field-label">
      <span>{label}</span>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
      {HERO_CHARACTERS.map((hero) => {
        const selected = selectedId === hero.id;
        return (
          <button
            key={hero.id}
            type="button"
            onClick={() => onPick(hero)}
            aria-pressed={selected}
            style={{
              padding: '0.45rem',
              borderRadius: 'var(--radius-md)',
              border: `2px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
              background: selected ? 'var(--color-primary-soft)' : 'var(--color-surface)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
              alignItems: 'center',
              cursor: 'pointer',
            }}
          >
            <img
              src={hero.image}
              alt={hero.name}
              style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 8 }}
            />
            <div style={{ fontWeight: 800, fontSize: '0.85rem' }}>{hero.name}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>{hero.role}</div>
          </button>
        );
      })}
    </div>
  </div>
);
