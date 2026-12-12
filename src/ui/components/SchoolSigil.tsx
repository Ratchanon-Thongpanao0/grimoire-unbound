import type { MagicSchool } from '../../engine/types.ts';
import { SCHOOL_THEMES } from '../theme/schools.ts';

interface SchoolSigilProps {
  school: MagicSchool;
  size?: number;
}

export function SchoolSigil({ school, size = 16 }: SchoolSigilProps) {
  const color = SCHOOL_THEMES[school].primary;
  const sec = SCHOOL_THEMES[school].secondary;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {school === 'Arcane' && (
        <>
          <polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9" stroke={sec} strokeWidth="1.5" fill={color} fillOpacity="0.35" />
          <circle cx="12" cy="12" r="3" fill={sec} />
        </>
      )}
      {school === 'Pyromancy' && (
        <path
          d="M12 2C14.5 6 19 8.5 19 14a7 7 0 1 1-14 0c0-3 1.5-5.5 3.5-7.5 0 2.5 1.5 3.5 2.5 3.5C10.5 7 11 4.5 12 2Z"
          fill={color}
          stroke={sec}
          strokeWidth="1.4"
        />
      )}
      {school === 'Cryomancy' && (
        <>
          <path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19" stroke={sec} strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="12,7 16,12 12,17 8,12" fill={color} fillOpacity="0.6" stroke={sec} strokeWidth="1.2" />
        </>
      )}
      {school === 'Electromancy' && (
        <polygon points="13,2 4,14 11,14 9,22 20,10 13,10" fill={color} stroke={sec} strokeWidth="1.4" strokeLinejoin="round" />
      )}
      {school === 'Necromancy' && (
        <>
          <path d="M6 11a6 6 0 1 1 12 0c0 2.5-1.2 4-2 4.8V19H8v-3.2C7.2 15 6 13.5 6 11Z" fill={color} fillOpacity="0.35" stroke={sec} strokeWidth="1.5" />
          <circle cx="9.5" cy="11" r="1.4" fill={sec} />
          <circle cx="14.5" cy="11" r="1.4" fill={sec} />
          <path d="M10 19v-2M12 19v-2M14 19v-2" stroke={sec} strokeWidth="1.3" />
        </>
      )}
      {school === 'Druidism' && (
        <>
          <path d="M4 20C5 10 11 4 20 4c0 9-6 15-16 16Z" fill={color} fillOpacity="0.4" stroke={sec} strokeWidth="1.5" />
          <path d="M4 20L15 9" stroke={sec} strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {school === 'Chronomancy' && (
        <>
          <path d="M6 3h12M6 21h12M7 3c0 5 5 6.5 5 9s-5 4-5 9M17 3c0 5-5 6.5-5 9s5 4 5 9" stroke={sec} strokeWidth="1.5" strokeLinecap="round" />
          <polygon points="9,6 15,6 12,10" fill={color} />
          <polygon points="9,18 15,18 12,14" fill={sec} />
        </>
      )}
      {school === 'Holy Magic' && (
        <>
          <circle cx="12" cy="12" r="5" fill={color} fillOpacity="0.4" stroke={sec} strokeWidth="1.6" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2.2 2.2M16.8 16.8L19 19M19 5l-2.2 2.2M7.2 16.8L5 19" stroke={sec} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {school === 'Illusion' && (
        <>
          <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" fill={color} fillOpacity="0.3" stroke={sec} strokeWidth="1.5" />
          <polygon points="12,8 15,12 12,16 9,12" fill={sec} />
        </>
      )}
      {school === 'Summoning' && (
        <>
          <circle cx="12" cy="12" r="8.5" stroke={sec} strokeWidth="1.4" strokeDasharray="3 2" />
          <polygon points="12,5 18,16 6,16" fill={color} fillOpacity="0.4" stroke={sec} strokeWidth="1.4" />
        </>
      )}
      {school === 'Blood Magic' && (
        <path
          d="M12 3C12 3 6 10 6 14.5a6 6 0 0 0 12 0C18 10 12 3 12 3Z"
          fill={color}
          stroke={sec}
          strokeWidth="1.5"
        />
      )}
      {school === 'Eldritch' && (
        <>
          <circle cx="12" cy="12" r="8" stroke={color} strokeWidth="1.5" fill="#050b07" />
          <ellipse cx="12" cy="12" rx="6" ry="3" stroke={sec} strokeWidth="1.3" />
          <circle cx="12" cy="12" r="2" fill={color} />
        </>
      )}
      {school === 'Neutral' && (
        <path
          d="M19 4L9 14l-2 6 6-2 10-10-4-4Z"
          fill={color}
          fillOpacity="0.4"
          stroke={sec}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
