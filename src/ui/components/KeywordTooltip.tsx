import type { ReactNode } from 'react';
import type { Keyword } from '../../engine/types.ts';
import { KEYWORD_DESCRIPTIONS } from '../theme/schools.ts';

interface KeywordTooltipProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function InfoTooltip({ title, description, children }: KeywordTooltipProps) {
  return (
    <span className="g-tooltip-wrap" tabIndex={0}>
      {children}
      <span className="g-tooltip-box" role="tooltip">
        <strong style={{ color: 'var(--gold-bright)', display: 'block', marginBottom: 2 }}>
          {title}
        </strong>
        {description}
      </span>
    </span>
  );
}

export function KeywordBadge({ keyword }: { keyword: Keyword }) {
  const desc = KEYWORD_DESCRIPTIONS[keyword] ?? keyword;
  return (
    <InfoTooltip title={keyword} description={desc}>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 7px',
          borderRadius: 4,
          background: 'rgba(201, 166, 107, 0.14)',
          border: '1px solid rgba(201, 166, 107, 0.38)',
          color: 'var(--gold-bright)',
          fontSize: 11,
          fontWeight: 600,
          cursor: 'help',
        }}
      >
        {keyword}
      </span>
    </InfoTooltip>
  );
}

interface ModalFrameProps {
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children: ReactNode;
  maxWidth?: number;
}

export function ModalFrame({ title, subtitle, onClose, children, maxWidth = 780 }: ModalFrameProps) {
  return (
    <div
      className="g-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="grimoire-panel g-modal-card" style={{ maxWidth }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingBottom: 12,
            marginBottom: 14,
            borderBottom: '1px solid rgba(201, 166, 107, 0.3)',
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                color: 'var(--gold-bright)',
                fontSize: 20,
              }}
            >
              {title}
            </h3>
            {subtitle && (
              <div style={{ fontSize: 12.5, color: 'var(--parchment-muted)', marginTop: 2 }}>
                {subtitle}
              </div>
            )}
          </div>
          {onClose && (
            <button className="g-btn" onClick={onClose} aria-label="Close modal">
              ปิด
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
