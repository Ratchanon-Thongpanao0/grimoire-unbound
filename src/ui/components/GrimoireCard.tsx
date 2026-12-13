import type { CSSProperties, PointerEvent } from 'react';
import { getCardKeywordEntries } from '../../data/keywords.ts';
import { getCardDef, getEffectiveManaCost } from '../../engine/catalog.ts';
import type { CardDefinition, CardInstance } from '../../engine/types.ts';
import { RARITY_THEMES, SCHOOL_THEMES } from '../theme/schools.ts';
import { CardArtPlaceholder } from './CardArtPlaceholder.tsx';
import { SchoolSigil } from './SchoolSigil.tsx';

interface GrimoireCardProps {
  card: CardDefinition | CardInstance;
  upgraded?: boolean;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  playable?: boolean;
  disabledReason?: string;
  showDisabledReason?: boolean;
  onClick?: () => void;
  onPointerDown?: (e: PointerEvent<HTMLDivElement>) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  className?: string;
  style?: CSSProperties;
}

function isInstance(c: CardDefinition | CardInstance): c is CardInstance {
  return 'instanceId' in c;
}

export function GrimoireCard({
  card,
  upgraded: upgradedOverride,
  size = 'md',
  selected = false,
  playable = true,
  disabledReason,
  showDisabledReason = false,
  onClick,
  onPointerDown,
  onMouseEnter,
  onMouseLeave,
  className = '',
  style,
}: GrimoireCardProps) {
  const inst: CardInstance | null = isInstance(card) ? card : null;
  const def: CardDefinition = isInstance(card) ? getCardDef(card.cardId) : card;
  const isUpgraded = upgradedOverride ?? inst?.upgraded ?? false;
  const manaCost = inst ? getEffectiveManaCost(inst) : def.manaCost;
  const isDiscounted = inst ? manaCost < def.manaCost : false;
  const isMirage = inst?.temporary ?? false;
  const isRetained = inst?.retainedLastTurn ?? false;
  const hasRetainKeyword = def.keywords.includes('Retain');

  const schoolTheme = SCHOOL_THEMES[def.school];
  const rarityTheme = RARITY_THEMES[def.rarity];
  const keywordEntries = getCardKeywordEntries(def);
  const hasKeywords = keywordEntries.length > 0;

  const cssVars = {
    '--card-school': schoolTheme.primary,
    '--card-school-sec': schoolTheme.secondary,
    '--card-surface': schoolTheme.surface,
    '--card-border': def.rarity === 'Legendary' ? '#d9bc82' : schoolTheme.border,
    '--card-rarity': rarityTheme.gemColor,
    ...style,
  } as CSSProperties;

  const sizeClass = size === 'sm' ? 'g-card-sm' : size === 'lg' ? 'g-card-lg' : '';
  const rarityClass = `rarity-${def.rarity.toLowerCase()}`;

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={`${def.name}${isUpgraded ? ' Upgraded' : ''}, Mana ${manaCost}, ${def.school} ${def.cardType}`}
      aria-disabled={!playable}
      className={[
        'g-card',
        sizeClass,
        rarityClass,
        hasKeywords ? 'has-keywords' : '',
        isMirage ? 'is-mirage' : '',
        selected ? 'is-selected' : '',
        !playable ? 'is-unplayable' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={cssVars}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      {/* Legendary Winged Crest Filigree */}
      {def.rarity === 'Legendary' && (
        <svg className="g-legendary-crown" width="84" height="18" viewBox="0 0 84 18" aria-hidden="true">
          <path
            d="M4 15 L22 7 L34 11 L42 2 L50 11 L62 7 L80 15 L60 15 L42 12 L24 15 Z"
            fill="#d9bc82"
            stroke="#593f14"
            strokeWidth="1.2"
          />
        </svg>
      )}

      {/* Faceted Mana Gem */}
      <div className={`g-card-mana ${isDiscounted ? 'is-discounted' : ''}`} title={`Mana Cost: ${manaCost}`}>
        {manaCost}
      </div>

      {/* Prominent Artwork Frame */}
      <div className="g-card-art">
        <CardArtPlaceholder
          cardId={def.cardId}
          school={def.school}
          cardType={def.cardType}
          upgraded={isUpgraded}
        />

        {/* Static Clear Badges anchored on top-left next to Mana gem so right-overlapping hand cards never obscure Retain */}
        <div
          style={{
            position: 'absolute',
            top: 4,
            left: 26,
            display: 'flex',
            gap: 4,
            zIndex: 5,
          }}
        >
          {isMirage && (
            <span
              style={{
                padding: '1px 5px',
                borderRadius: 2,
                background: 'rgba(104, 24, 62, 0.92)',
                border: '1px solid #f0abfc',
                color: '#fdf2f8',
                fontSize: 9,
                fontWeight: 700,
              }}
            >
              MIRAGE
            </span>
          )}
          {(isRetained || (selected && hasRetainKeyword)) && (
            <span
              style={{
                padding: '1px 6px',
                borderRadius: 2,
                background: 'rgba(72, 54, 22, 0.95)',
                border: '1px solid #f3d796',
                color: '#fef3c7',
                fontSize: 9,
                fontWeight: 700,
              }}
            >
              ⏳ RETAIN
            </span>
          )}
        </div>
      </div>

      {/* Engraved Card Name Banner (Full Name — NO ellipsis!) */}
      <div className="g-card-title-plate">
        <span className={`g-card-name ${isUpgraded ? 'is-upgraded' : ''}`}>
          {def.name}
          {isUpgraded ? ' +' : ''}
        </span>
        <SchoolSigil school={def.school} size={size === 'lg' ? 19 : 15} />
      </div>

      {/* School, Type & Distinct Rarity Gem */}
      <div className="g-card-meta-strip">
        <span style={{ color: schoolTheme.secondary }}>
          {def.cardType} • {def.school}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span className="g-rarity-gem" title={`Rarity: ${def.rarity}`} />
        </span>
      </div>

      {/* Effect Scroll Area + Inline Keyword Reminder Text (TCG Style) */}
      <div className="g-card-desc">
        <div className="g-card-effect-main">
          {isUpgraded ? def.upgradedEffect : def.effect}
        </div>
        {hasKeywords && (
          <>
            <div className="g-card-kw-divider" aria-hidden="true">
              <span />
              <i>◆</i>
              <span />
            </div>
            <div className="g-card-kw-list">
              {keywordEntries.map((kw) => (
                <div key={kw.id} className="g-card-kw-item">
                  <span className="g-card-kw-name" style={{ color: kw.color }}>
                    {kw.icon} {kw.name}
                  </span>
                  <span> — {kw.shortDescription}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="g-card-footer">
        <span style={{ color: rarityTheme.badgeText, fontWeight: 600 }}>{def.rarity}</span>
        <span>{def.cardId}</span>
      </div>

      {/* Unplayable Reason Banner (only on hover/select) */}
      {!playable && showDisabledReason && disabledReason && (
        <div className="g-card-reason">{disabledReason}</div>
      )}
    </div>
  );
}
