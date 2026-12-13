import type { MagicSchool } from '../../engine/types.ts';
import { SCHOOL_THEMES } from '../theme/schools.ts';
import type { CombatAnimEvent } from './combatEvents.ts';

interface MagicVfxOverlayProps {
  activeEvent: CombatAnimEvent | null;
}

export function SchoolVfxBurst({ school }: { school: MagicSchool }) {
  const theme = SCHOOL_THEMES[school];

  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: 170,
        height: 170,
        pointerEvents: 'none',
        zIndex: 45,
        animation: 'vfxBurst calc(380ms * var(--anim-scale)) ease-out forwards',
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 160 160" width="100%" height="100%">
        <defs>
          <radialGradient id={`vfx_${theme.vfxType}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={theme.secondary} stopOpacity="0.95" />
            <stop offset="55%" stopColor={theme.primary} stopOpacity="0.55" />
            <stop offset="100%" stopColor={theme.primary} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="80" cy="80" r="62" fill={`url(#vfx_${theme.vfxType})`} />

        {/* School-Specific Signature Shapes */}
        {theme.vfxType === 'pyro' && (
          <>
            <polygon points="80,14 96,56 140,48 106,82 134,126 86,104 54,142 62,92 20,76 64,62" fill={theme.primary} opacity="0.85" />
            <circle cx="48" cy="36" r="4" fill="#fef08a" />
            <circle cx="122" cy="40" r="5" fill="#fdba74" />
            <circle cx="114" cy="128" r="3.5" fill="#fef08a" />
          </>
        )}
        {theme.vfxType === 'cryo' && (
          <>
            <path d="M80 12v136M12 80h136M32 32l96 96M128 32l-96 96" stroke={theme.secondary} strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="80,36 108,80 80,124 52,80" fill={theme.primary} fillOpacity="0.5" stroke="#ffffff" strokeWidth="2" />
          </>
        )}
        {theme.vfxType === 'electro' && (
          <polyline
            points="30,28 74,66 56,78 104,108 86,118 134,142"
            fill="none"
            stroke="#fef08a"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {theme.vfxType === 'necro' && (
          <>
            <circle cx="80" cy="80" r="46" fill="none" stroke={theme.primary} strokeWidth="3" strokeDasharray="10 6" />
            <circle cx="52" cy="54" r="7" fill={theme.secondary} opacity="0.7" />
            <circle cx="110" cy="64" r="5" fill={theme.primary} opacity="0.8" />
            <circle cx="72" cy="112" r="6" fill={theme.secondary} opacity="0.6" />
          </>
        )}
        {theme.vfxType === 'druid' && (
          <>
            <path d="M28 124 C44 64, 88 32, 134 26 C118 82, 84 114, 28 124Z" fill={theme.primary} opacity="0.65" stroke={theme.secondary} strokeWidth="2" />
            <path d="M36 42 Q80 80 124 118" fill="none" stroke={theme.secondary} strokeWidth="3" />
          </>
        )}
        {theme.vfxType === 'chrono' && (
          <>
            <circle cx="80" cy="80" r="54" fill="none" stroke="#e8cf97" strokeWidth="3" strokeDasharray="6 6" />
            <circle cx="80" cy="80" r="34" fill="none" stroke={theme.primary} strokeWidth="2.5" />
            <path d="M80 44v36l24 14" fill="none" stroke="#fef3c7" strokeWidth="4" strokeLinecap="round" />
          </>
        )}
        {theme.vfxType === 'holy' && (
          <>
            <path d="M80 8v144M8 80h144" stroke="#fff8dc" strokeWidth="6" opacity="0.9" />
            <circle cx="80" cy="80" r="30" fill="#fef3c7" opacity="0.85" />
          </>
        )}
        {theme.vfxType === 'illusion' && (
          <>
            <polygon points="80,20 132,80 80,140 28,80" fill="none" stroke={theme.secondary} strokeWidth="3" opacity="0.85" />
            <polygon points="88,28 140,80 88,132 36,80" fill="none" stroke={theme.primary} strokeWidth="2.5" opacity="0.55" />
          </>
        )}
        {theme.vfxType === 'summon' && (
          <>
            <circle cx="80" cy="80" r="56" fill="none" stroke={theme.secondary} strokeWidth="3" strokeDasharray="8 5" />
            <polygon points="80,24 128,110 32,110" fill="none" stroke={theme.primary} strokeWidth="3" />
            <polygon points="80,136 128,50 32,50" fill="none" stroke={theme.secondary} strokeWidth="2" />
          </>
        )}
        {theme.vfxType === 'blood' && (
          <>
            <path d="M80 18 C80 18 36 68 36 98 a44 44 0 0 0 88 0 C124 68 80 18 80 18Z" fill={theme.primary} opacity="0.72" stroke="#fca5a5" strokeWidth="2.5" />
          </>
        )}
        {theme.vfxType === 'eldritch' && (
          <>
            <circle cx="80" cy="80" r="50" fill="#040a06" stroke={theme.primary} strokeWidth="3" />
            <ellipse cx="80" cy="80" rx="44" ry="18" fill="none" stroke={theme.secondary} strokeWidth="2.5" />
            <circle cx="80" cy="80" r="10" fill={theme.primary} />
          </>
        )}
        {(theme.vfxType === 'arcane' || theme.vfxType === 'neutral') && (
          <>
            <circle cx="80" cy="80" r="52" fill="none" stroke={theme.secondary} strokeWidth="2.5" strokeDasharray="5 5" />
            <polygon points="80,18 98,62 142,80 98,98 80,142 62,98 18,80 62,62" fill={theme.primary} fillOpacity="0.55" stroke={theme.secondary} strokeWidth="2" />
          </>
        )}
      </svg>
    </div>
  );
}

export function FloatingEventLabel({ event }: { event: CombatAnimEvent }) {
  const color =
    event.kind === 'heal_player'
      ? '#34d399'
      : event.kind === 'block_gain'
        ? '#38bdf8'
        : event.kind === 'card_draw_fx'
          ? '#f3d796'
          : event.kind === 'evasion_dodge'
            ? '#f472b6'
            : event.kind === 'status_apply'
              ? '#bae6fd'
              : '#f87171';

  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: event.kind === 'card_draw_fx' ? '14%' : '28%',
        fontFamily: 'var(--font-display)',
        fontSize:
          event.kind === 'damage_enemy' || event.kind === 'damage_player'
            ? 28
            : event.kind === 'card_draw_fx'
              ? 15
              : 20,
        fontWeight: 800,
        color,
        textShadow: '0 3px 10px rgba(0,0,0,0.95), 0 0 14px rgba(0,0,0,0.8)',
        pointerEvents: 'none',
        zIndex: 55,
        whiteSpace: 'nowrap',
        animation: 'floatDamage calc(560ms * var(--anim-scale)) ease-out forwards',
      }}
    >
      {event.label}
    </div>
  );
}

export function TurnPhaseBanner({ activeEvent }: MagicVfxOverlayProps) {
  if (!activeEvent || activeEvent.kind !== 'turn_banner') return null;
  const isEnemy = activeEvent.label?.includes('ENEMY');
  return (
    <div
      style={{
        position: 'fixed',
        top: 68,
        left: '50%',
        transform: 'translateX(-50%)',
        pointerEvents: 'none',
        zIndex: 78,
        padding: '7px 32px',
        borderTop: `1.5px solid ${isEnemy ? '#dc5252' : 'var(--gold-burnished)'}`,
        borderBottom: `1.5px solid ${isEnemy ? '#dc5252' : 'var(--gold-burnished)'}`,
        background: isEnemy
          ? 'linear-gradient(90deg, transparent, rgba(72, 14, 18, 0.94), transparent)'
          : 'linear-gradient(90deg, transparent, rgba(18, 16, 28, 0.94), transparent)',
        fontFamily: 'var(--font-display)',
        fontSize: 18,
        fontWeight: 800,
        letterSpacing: '0.14em',
        color: isEnemy ? '#fecaca' : '#f3d796',
        textShadow: '0 2px 8px rgba(0,0,0,0.95)',
        whiteSpace: 'nowrap',
      }}
    >
      {activeEvent.label}
    </div>
  );
}

export function BossPhaseBanner({ activeEvent }: MagicVfxOverlayProps) {
  if (!activeEvent || activeEvent.kind !== 'boss_phase2') return null;
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 80,
        background: 'radial-gradient(circle, rgba(185, 28, 28, 0.28) 0%, transparent 65%)',
        animation: 'bossPhaseFlash calc(850ms * var(--anim-scale)) ease-out forwards',
      }}
    >
      <div
        style={{
          padding: '18px 44px',
          borderTop: '2px solid var(--gold-bright)',
          borderBottom: '2px solid var(--gold-bright)',
          background: 'linear-gradient(90deg, transparent, rgba(12, 6, 16, 0.94), transparent)',
          fontFamily: 'var(--font-display)',
          fontSize: 34,
          fontWeight: 800,
          letterSpacing: '0.12em',
          color: '#fde68a',
          textShadow: '0 0 22px rgba(220, 38, 38, 0.85)',
        }}
      >
        {activeEvent.label}
      </div>
    </div>
  );
}
