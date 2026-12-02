import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
  secondaryAction,
}) => {
  return (
    <div className="empty-state">
      <svg
        width="108"
        height="86"
        viewBox="0 0 108 86"
        fill="none"
        aria-hidden="true"
      >
        <rect x="12" y="14" width="84" height="58" rx="16" fill="var(--color-primary-soft)" />
        <path
          d="M28 30c0-3 2.5-5 5.5-5H53v34H33.5c-2.5 0-5.5 1.4-5.5 3.4V30z"
          fill="var(--color-surface)"
          stroke="var(--color-primary)"
          strokeWidth="2.2"
        />
        <path
          d="M80 30c0-3-2.5-5-5.5-5H55v34h19.5c2.5 0 5.5 1.4 5.5 3.4V30z"
          fill="var(--color-surface)"
          stroke="var(--color-primary)"
          strokeWidth="2.2"
        />
        <circle cx="84" cy="20" r="8" fill="#FFD66B" />
        <circle cx="23" cy="59" r="6" fill="#FF806B" opacity="0.85" />
        <path d="M54 11l2 4.2 4.6.7-3.3 3.2.8 4.6-4.1-2.2-4.1 2.2.8-4.6-3.3-3.2 4.6-.7L54 11z" fill="#FFD66B" />
      </svg>
      <div style={{ maxWidth: '46ch' }}>
        <h3 style={{ fontSize: '1.08rem', fontWeight: 800, marginBottom: '0.35rem' }}>{title}</h3>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>{description}</p>
      </div>
      {(action || secondaryAction) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center', marginTop: '0.35rem' }}>
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
};
