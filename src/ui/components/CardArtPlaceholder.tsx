import type { CardType, MagicSchool } from '../../engine/types.ts';
import { SCHOOL_THEMES } from '../theme/schools.ts';

/**
 * Drop-in per-card artwork map keyed by Card ID (e.g. 'ARC-01': '/art/cards/ARC-01.jpg').
 * Supports all 260 cards without changing component code.
 */
export const CARD_ARTWORK_URLS: Partial<Record<string, string>> = {};

interface CardArtPlaceholderProps {
  cardId: string;
  school: MagicSchool;
  cardType: CardType;
  upgraded?: boolean;
}

function hashCardId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) % 997;
  }
  return h;
}

export function CardArtPlaceholder({
  cardId,
  school,
  cardType,
  upgraded,
}: CardArtPlaceholderProps) {
  const customUrl = CARD_ARTWORK_URLS[cardId];
  const theme = SCHOOL_THEMES[school];

  if (customUrl) {
    return (
      <img
        src={customUrl}
        alt={cardId}
        loading="lazy"
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    );
  }

  const seed = hashCardId(cardId);
  const shiftX = ((seed % 17) - 8) * 1.4;
  const flip = seed % 2 === 0 ? 1 : -1;

  return (
    <svg
      viewBox="0 0 220 130"
      preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height: '100%', display: 'block' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky_${cardId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.surface} />
          <stop offset="68%" stopColor="#0d1018" />
          <stop offset="100%" stopColor="#07090e" />
        </linearGradient>
        <radialGradient id={`focus_${cardId}`} cx="50%" cy="42%" r="54%">
          <stop offset="0%" stopColor={theme.primary} stopOpacity="0.42" />
          <stop offset="65%" stopColor={theme.surface} stopOpacity="0.18" />
          <stop offset="100%" stopColor="#07090e" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Atmospheric Painted Sky & Vignette */}
      <rect width="220" height="130" fill={`url(#sky_${cardId})`} />
      <rect width="220" height="130" fill={`url(#focus_${cardId})`} />

      {/* 13 COMPLETELY DISTINCT ILLUSTRATIVE SCHOOL SCENES */}
      <g transform={`translate(${shiftX}, 0)`}>
        {school === 'Arcane' && (
          <>
            {/* Floating Open Grimoire & Brass Astrolabe */}
            <path d="M24 128 L52 84 L168 84 L196 128 Z" fill="#131020" />
            <ellipse cx="110" cy="52" rx="64" ry="22" fill="none" stroke="#b89454" strokeWidth="1.2" opacity="0.55" transform="rotate(-14 110 52)" />
            <ellipse cx="110" cy="52" rx="48" ry="18" fill="none" stroke={theme.secondary} strokeWidth="1" opacity="0.45" transform="rotate(18 110 52)" />
            <path d="M62 76 Q110 56 158 76 L150 96 Q110 80 70 96 Z" fill="#2a2238" stroke="#d9bc82" strokeWidth="1.4" />
            <path d="M110 66 V90" stroke="#d9bc82" strokeWidth="1.4" />
            <circle cx="110" cy="40" r="8" fill={theme.primary} opacity="0.8" />
          </>
        )}

        {school === 'Pyromancy' && (
          <>
            {/* Volcanic Iron Brazier & Layered Flames */}
            <path d="M0 108 Q60 94 110 104 Q160 112 220 96 L220 130 L0 130 Z" fill="#1b0d0a" />
            <path d="M64 116 L76 92 H144 L156 116 Z" fill="#2a1d19" stroke="#7c5230" strokeWidth="1.4" />
            <path d="M78 92 C72 56, 98 34, 110 14 C126 38, 148 54, 142 92 Z" fill="#c2410c" opacity="0.88" />
            <path d="M90 92 C88 64, 102 48, 110 30 C120 48, 132 64, 130 92 Z" fill="#f59e0b" opacity="0.9" />
            <path d="M100 92 C100 72, 106 62, 110 50 C116 62, 120 74, 119 92 Z" fill="#fef3c7" opacity="0.92" />
            <circle cx="72" cy="44" r="2.2" fill="#fdba74" />
            <circle cx="148" cy="36" r="2.5" fill="#fef08a" />
            <circle cx="136" cy="22" r="1.8" fill="#fb923c" />
          </>
        )}

        {school === 'Cryomancy' && (
          <>
            {/* Jagged Glacial Spires & Fractured Ice */}
            <polygon points="10,130 48,46 82,130" fill="#132b3e" stroke="#7dd3fc" strokeWidth="1" opacity="0.85" />
            <polygon points="62,130 110,18 158,130" fill="#1e496b" stroke="#bae6fd" strokeWidth="1.4" />
            <polygon points="110,18 110,130 158,130" fill="#0f293f" opacity="0.65" />
            <polygon points="134,130 174,52 212,130" fill="#132b3e" stroke="#7dd3fc" strokeWidth="1" opacity="0.85" />
            <circle cx="44" cy="28" r="1.8" fill="#e0f2fe" />
            <circle cx="166" cy="24" r="2" fill="#e0f2fe" />
            <circle cx="88" cy="42" r="1.5" fill="#bae6fd" />
          </>
        )}

        {school === 'Electromancy' && (
          <>
            {/* Storm Clouds & Forked Lightning Over Tower */}
            <path d="M0 32 Q55 14 110 28 Q165 10 220 30 L220 0 L0 0 Z" fill="#171622" />
            <polygon points="94,130 104,76 116,76 126,130" fill="#1b1a24" stroke="#6b522a" strokeWidth="1.2" />
            <polyline points="148,8 116,44 132,48 96,86 112,88 84,122" fill="none" stroke="#fef08a" strokeWidth="3.2" strokeLinejoin="round" />
            <polyline points="116,44 82,58 68,78" fill="none" stroke="#eab308" strokeWidth="1.6" strokeLinejoin="round" opacity="0.85" />
          </>
        )}

        {school === 'Necromancy' && (
          <>
            {/* Crypt Archway & Rising Emerald Soul Wisps */}
            <path d="M44 130 V58 Q110 6 176 58 V130" fill="#0a1613" stroke="#365c50" strokeWidth="2.5" />
            <path d="M62 130 V66 Q110 26 158 66 V130" fill="#060f0d" stroke="#10b981" strokeWidth="1" opacity="0.5" />
            <path d="M88 122 C82 94, 102 82, 98 54 C112 72, 114 96, 106 122 Z" fill="#10b981" opacity="0.5" />
            <path d="M122 124 C128 98, 112 86, 126 62 C136 82, 138 102, 130 124 Z" fill="#6ee7b7" opacity="0.45" />
            <circle cx="110" cy="48" r="5" fill="#a7f3d0" opacity="0.8" />
          </>
        )}

        {school === 'Druidism' && (
          <>
            {/* Ancient Gnarled World-Tree & Canopy */}
            <path d="M0 112 Q110 96 220 112 L220 130 L0 130 Z" fill="#0c1c10" />
            <path d="M98 124 C100 94, 96 72, 86 52 M122 124 C120 94, 124 72, 134 52 M110 122 V48" fill="none" stroke="#57412b" strokeWidth="7" strokeLinecap="round" />
            <circle cx="110" cy="42" r="34" fill="#14532d" opacity="0.9" />
            <circle cx="76" cy="54" r="24" fill="#166534" opacity="0.88" />
            <circle cx="144" cy="54" r="24" fill="#166534" opacity="0.88" />
            <circle cx="110" cy="36" r="18" fill="#22c55e" opacity="0.45" />
          </>
        )}

        {school === 'Chronomancy' && (
          <>
            {/* Cathedral Clockwork Gears & Hourglass Silhouette */}
            <circle cx="110" cy="66" r="46" fill="none" stroke="#b89454" strokeWidth="3" strokeDasharray="7 5" opacity="0.65" />
            <circle cx="110" cy="66" r="34" fill="#13162b" stroke="#d9bc82" strokeWidth="1.5" />
            <path d="M110 38 V66 L130 78" fill="none" stroke="#f3d796" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="48" cy="96" r="20" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeDasharray="5 4" opacity="0.55" />
            <circle cx="174" cy="40" r="16" fill="none" stroke="#b89454" strokeWidth="2" strokeDasharray="4 4" opacity="0.55" />
          </>
        )}

        {school === 'Holy Magic' && (
          <>
            {/* Cathedral Stained Glass Rose Window & Sunbeams */}
            <polygon points="110,10 38,130 182,130" fill="#f3e5ab" opacity="0.14" />
            <circle cx="110" cy="54" r="38" fill="#241e12" stroke="#d9bc82" strokeWidth="2" />
            <circle cx="110" cy="54" r="24" fill="#b89454" fillOpacity="0.28" stroke="#fef3c7" strokeWidth="1.2" />
            <path d="M110 16 V92 M72 54 H148 M83 27 L137 81 M137 27 L83 81" stroke="#d9bc82" strokeWidth="1.1" opacity="0.7" />
            <circle cx="110" cy="54" r="7" fill="#fff8dc" />
          </>
        )}

        {school === 'Illusion' && (
          <>
            {/* Shattered Mirror Shards & Phantom Silhouette */}
            <polygon points="54,24 102,16 92,108 42,96" fill="#2b1230" stroke="#f0abfc" strokeWidth="1.2" opacity="0.85" />
            <polygon points="112,18 168,32 154,116 102,102" fill="#1e0d24" stroke="#ec4899" strokeWidth="1.3" opacity="0.9" />
            <polygon points="84,42 132,36 122,120 74,112" fill="#3a1640" stroke="#f5d0fe" strokeWidth="1.4" opacity="0.75" />
            <path d="M104 44 C118 44, 124 66, 114 82 C104 94, 96 76, 104 44Z" fill="#f5d0fe" opacity="0.55" />
          </>
        )}

        {school === 'Summoning' && (
          <>
            {/* Standing Stone Gate & Spirit Familiar Silhouette */}
            <path d="M52 128 V42 L76 26 H144 L168 42 V128" fill="none" stroke="#5c6f70" strokeWidth="6" />
            <ellipse cx="110" cy="78" rx="34" ry="42" fill="#14b8a6" opacity="0.24" />
            <path d="M84 114 C86 82, 96 64, 110 56 C124 64, 134 82, 136 114 Z" fill="#0d2b2e" stroke="#99f6e4" strokeWidth="1.4" />
            <circle cx="103" cy="74" r="2.2" fill="#99f6e4" />
            <circle cx="117" cy="74" r="2.2" fill="#99f6e4" />
          </>
        )}

        {school === 'Blood Magic' && (
          <>
            {/* Gothic Crimson Chalice & Thorns */}
            <path d="M24 98 Q70 76 110 92 Q150 108 196 82" fill="none" stroke="#591c1c" strokeWidth="2.5" />
            <path d="M78 36 H142 L130 74 Q110 86 90 74 Z" fill="#7f1d1d" stroke="#b89454" strokeWidth="1.5" />
            <rect x="105" y="78" width="10" height="32" fill="#6b522a" />
            <ellipse cx="110" cy="112" rx="28" ry="6" fill="#47341a" stroke="#b89454" strokeWidth="1.2" />
            <path d="M110 18 C110 18 100 32 100 38 a10 10 0 0 0 20 0 C120 32 110 18 110 18Z" fill="#dc2626" />
          </>
        )}

        {school === 'Eldritch' && (
          <>
            {/* Abyssal Eclipsed Monolith & Void Tendrils */}
            <circle cx="110" cy="54" r="32" fill="#050806" stroke="#4ade80" strokeWidth="1.8" />
            <polygon points="94,128 104,48 116,48 126,128" fill="#0d1711" stroke="#2f5e40" strokeWidth="1.4" />
            <path d="M26 126 Q54 88 86 96 M194 126 Q166 88 134 96" fill="none" stroke="#166534" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="110" cy="54" r="6" fill="#86efac" opacity="0.8" />
          </>
        )}

        {school === 'Neutral' && (
          <>
            {cardType === 'Attack' ? (
              /* Rune Dart / Arcane Bolt: Streaking Engraved Silver Spear */
              <>
                <line x1="26" y1="108" x2="176" y2="28" stroke="#d9bc82" strokeWidth="2.6" strokeLinecap="round" />
                <polygon points="188,22 162,26 172,44" fill="#f5ead3" stroke="#b89454" strokeWidth="1.2" />
                <line x1="42" y1="114" x2="132" y2="66" stroke="#93c5fd" strokeWidth="1.4" strokeDasharray="6 5" opacity="0.7" />
                <circle cx="152" cy="40" r="14" fill="none" stroke="#b89454" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.65" />
                <circle cx="96" cy="70" r="3" fill="#f3d796" />
                <circle cx="66" cy="86" r="2.2" fill="#93c5fd" />
              </>
            ) : cardId === 'NTR-02' || (cardType === 'Skill' && seed % 2 === 1 && cardId !== 'NTR-03') ? (
              /* Ward Sigil / Protective Shield: Iron-Rimmed Kite Aegis */
              <>
                <path
                  d="M110 18 L156 34 V70 C156 96, 134 112, 110 120 C86 112, 64 96, 64 70 V34 Z"
                  fill="#1c273b"
                  stroke="#d9bc82"
                  strokeWidth="2.2"
                />
                <path
                  d="M110 28 L144 40 V68 C144 88, 128 100, 110 108 C92 100, 76 88, 76 68 V40 Z"
                  fill="none"
                  stroke="#60a5fa"
                  strokeWidth="1.4"
                  opacity="0.75"
                />
                <path d="M110 38 V96 M86 64 H134" stroke="#d9bc82" strokeWidth="1.6" opacity="0.8" />
                <circle cx="110" cy="64" r="9" fill="#2c5da9" stroke="#f3d796" strokeWidth="1.3" />
              </>
            ) : cardType === 'Power' || cardType === 'Summon' ? (
              /* Neutral Power / Summon: Illuminated Pedestal & Compass Crown */
              <>
                <circle cx="110" cy="58" r="36" fill="none" stroke="#d9bc82" strokeWidth="1.8" strokeDasharray="8 4" opacity="0.7" />
                <polygon points="110,20 122,50 152,58 122,66 110,96 98,66 68,58 98,50" fill="#2c241b" stroke="#f3d796" strokeWidth="1.4" />
                <circle cx="110" cy="58" r="7" fill="#f3d796" />
                <path d="M62 118 H158 L146 102 H74 Z" fill="#2a2219" stroke="#b89454" strokeWidth="1.2" />
              </>
            ) : (
              /* Field Notes / Utility Scroll: Wax-Sealed Grimoire Parchment & Quill */
              <>
                <rect x="52" y="28" width="116" height="78" rx="4" fill="#2c241b" stroke="#b89454" strokeWidth="1.4" transform={`rotate(${flip * 4} 110 67)`} />
                <line x1="68" y1="48" x2="150" y2="48" stroke="#8a7f6d" strokeWidth="1.2" opacity="0.55" />
                <line x1="68" y1="62" x2="144" y2="62" stroke="#8a7f6d" strokeWidth="1.2" opacity="0.45" />
                <line x1="68" y1="76" x2="132" y2="76" stroke="#8a7f6d" strokeWidth="1.2" opacity="0.4" />
                <circle cx="144" cy="86" r="11" fill="#8c2323" stroke="#d9bc82" strokeWidth="1.2" />
                <path d="M158 24 C172 32, 166 54, 146 74 L138 78 L142 68 C154 50, 152 34, 158 24 Z" fill="#e5dcc9" opacity="0.8" />
              </>
            )}
          </>
        )}
      </g>

      {/* Distinct Card-Type Corner Emblem Badge (helps differentiate Attack / Skill / Power / Summon within every school) */}
      <g opacity="0.85">
        <rect x="188" y="8" width="24" height="24" rx="4" fill="rgba(10, 12, 18, 0.78)" stroke="#b89454" strokeWidth="1" />
        {cardType === 'Attack' && (
          <path d="M194 26 L206 14 M200 14 H206 V20 M194 20 L200 26" fill="none" stroke="#f87171" strokeWidth="1.8" strokeLinecap="round" />
        )}
        {cardType === 'Skill' && (
          <path d="M200 13 L206 16 V21 C206 24, 203 26, 200 27 C197 26, 194 24, 194 21 V16 Z" fill="none" stroke="#60a5fa" strokeWidth="1.6" />
        )}
        {cardType === 'Power' && (
          <polygon points="200,12 206,20 200,28 194,20" fill="none" stroke="#f3d796" strokeWidth="1.6" />
        )}
        {cardType === 'Summon' && (
          <>
            <circle cx="200" cy="20" r="6" fill="none" stroke="#34d399" strokeWidth="1.5" />
            <circle cx="200" cy="20" r="2" fill="#34d399" />
          </>
        )}
      </g>

      {/* Upgraded Gold Rim Shine */}
      {upgraded && (
        <rect
          x="2"
          y="2"
          width="216"
          height="126"
          fill="none"
          stroke="#f3d796"
          strokeWidth="1.5"
          opacity="0.7"
        />
      )}
    </svg>
  );
}
