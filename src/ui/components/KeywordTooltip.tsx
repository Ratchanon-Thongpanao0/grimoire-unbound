import { useEffect, useRef, type ReactNode } from 'react';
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

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    const closedDetails = el.closest('details:not([open])');
    if (closedDetails && el.tagName !== 'SUMMARY') return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return el.getClientRects().length > 0;
  });
}

export function ModalFrame({ title, subtitle, onClose, children, maxWidth = 780 }: ModalFrameProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const container = dialogRef.current;

    if (container) {
      const focusables = getVisibleFocusables(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onCloseRef.current) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab' && container) {
        const focusables = getVisibleFocusables(container);
        if (focusables.length === 0) {
          e.preventDefault();
          container.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!container.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, []);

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
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="grimoire-panel grimoire-folio-corners g-modal-card"
        style={{ maxWidth, outline: 'none' }}
      >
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
