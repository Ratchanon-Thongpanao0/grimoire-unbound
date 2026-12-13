import { KEYWORD_DATABASE } from '../../data/keywords.ts';
import type { Keyword, MagicSchool, Rarity } from '../../engine/types.ts';

export interface SchoolVisualTheme {
  school: MagicSchool;
  thaiLabel: string;
  primary: string;
  secondary: string;
  surface: string;
  border: string;
  glow: string;
  vfxType:
    | 'arcane'
    | 'pyro'
    | 'cryo'
    | 'electro'
    | 'necro'
    | 'druid'
    | 'chrono'
    | 'holy'
    | 'illusion'
    | 'summon'
    | 'blood'
    | 'eldritch'
    | 'neutral';
  motto: string;
}

export const SCHOOL_THEMES: Record<MagicSchool, SchoolVisualTheme> = {
  Arcane: {
    school: 'Arcane',
    thaiLabel: 'อาร์เคน',
    primary: '#8B5CF6',
    secondary: '#C4B5FD',
    surface: '#1A1330',
    border: '#7C3AED',
    glow: 'rgba(139, 92, 246, 0.45)',
    vfxType: 'arcane',
    motto: 'Runes & Echoes',
  },
  Pyromancy: {
    school: 'Pyromancy',
    thaiLabel: 'อัคคีเวท',
    primary: '#EA580C',
    secondary: '#FDBA74',
    surface: '#2A120D',
    border: '#DC2626',
    glow: 'rgba(234, 88, 12, 0.45)',
    vfxType: 'pyro',
    motto: 'Embers & Ash',
  },
  Cryomancy: {
    school: 'Cryomancy',
    thaiLabel: 'เหมันต์เวท',
    primary: '#38BDF8',
    secondary: '#BAE6FD',
    surface: '#0D1E2E',
    border: '#0284C7',
    glow: 'rgba(56, 189, 248, 0.42)',
    vfxType: 'cryo',
    motto: 'Frost & Stasis',
  },
  Electromancy: {
    school: 'Electromancy',
    thaiLabel: 'อัสนีเวท',
    primary: '#EAB308',
    secondary: '#FEF08A',
    surface: '#241E0B',
    border: '#CA8A04',
    glow: 'rgba(234, 179, 8, 0.45)',
    vfxType: 'electro',
    motto: 'Sparks & Chains',
  },
  Necromancy: {
    school: 'Necromancy',
    thaiLabel: 'เนโครแมนซี',
    primary: '#10B981',
    secondary: '#6EE7B7',
    surface: '#0B1F1B',
    border: '#047857',
    glow: 'rgba(16, 185, 129, 0.4)',
    vfxType: 'necro',
    motto: 'Bones & Echoed Souls',
  },
  Druidism: {
    school: 'Druidism',
    thaiLabel: 'พฤกษาเวท',
    primary: '#22C55E',
    secondary: '#BBF7D0',
    surface: '#0E2214',
    border: '#15803D',
    glow: 'rgba(34, 197, 94, 0.4)',
    vfxType: 'druid',
    motto: 'Roots & Growth',
  },
  Chronomancy: {
    school: 'Chronomancy',
    thaiLabel: 'กาลเวลา',
    primary: '#6366F1',
    secondary: '#E5C687',
    surface: '#141731',
    border: '#C9A66B',
    glow: 'rgba(99, 102, 241, 0.42)',
    vfxType: 'chrono',
    motto: 'Hourglass & Delay',
  },
  'Holy Magic': {
    school: 'Holy Magic',
    thaiLabel: 'เวทศักดิ์สิทธิ์',
    primary: '#F3E5AB',
    secondary: '#FFF8DC',
    surface: '#262114',
    border: '#D4AF37',
    glow: 'rgba(243, 229, 171, 0.42)',
    vfxType: 'holy',
    motto: 'Sanctuary & Purify',
  },
  Illusion: {
    school: 'Illusion',
    thaiLabel: 'มายาเวท',
    primary: '#EC4899',
    secondary: '#F5D0FE',
    surface: '#261128',
    border: '#A855F7',
    glow: 'rgba(236, 72, 153, 0.42)',
    vfxType: 'illusion',
    motto: 'Mirage & Veil',
  },
  Summoning: {
    school: 'Summoning',
    thaiLabel: 'อัญเชิญ',
    primary: '#14B8A6',
    secondary: '#99F6E4',
    surface: '#0D2224',
    border: '#0F766E',
    glow: 'rgba(20, 184, 166, 0.42)',
    vfxType: 'summon',
    motto: 'Familiars & Pack',
  },
  'Blood Magic': {
    school: 'Blood Magic',
    thaiLabel: 'โลหิตเวท',
    primary: '#B91C1C',
    secondary: '#FCA5A5',
    surface: '#280C10',
    border: '#991B1B',
    glow: 'rgba(185, 28, 28, 0.48)',
    vfxType: 'blood',
    motto: 'Crimson Pact',
  },
  Eldritch: {
    school: 'Eldritch',
    thaiLabel: 'เร้นลับ',
    primary: '#4ADE80',
    secondary: '#A3E635',
    surface: '#0A120E',
    border: '#166534',
    glow: 'rgba(74, 222, 128, 0.35)',
    vfxType: 'eldritch',
    motto: 'Void & Doom',
  },
  Neutral: {
    school: 'Neutral',
    thaiLabel: 'ไร้สังกัด',
    primary: '#B8B0A0',
    secondary: '#EDE4D3',
    surface: '#1D1E26',
    border: '#8E8577',
    glow: 'rgba(237, 228, 211, 0.28)',
    vfxType: 'neutral',
    motto: 'Scribe Foundations',
  },
};

export interface RarityVisualTheme {
  rarity: Rarity;
  label: string;
  gemColor: string;
  gemRim: string;
  badgeBg: string;
  badgeText: string;
  ornate: boolean;
}

export const RARITY_THEMES: Record<Rarity, RarityVisualTheme> = {
  Common: {
    rarity: 'Common',
    label: 'Common',
    gemColor: '#CBD5E1',
    gemRim: '#64748B',
    badgeBg: 'rgba(148, 163, 184, 0.18)',
    badgeText: '#E2E8F0',
    ornate: false,
  },
  Uncommon: {
    rarity: 'Uncommon',
    label: 'Uncommon',
    gemColor: '#10B981',
    gemRim: '#047857',
    badgeBg: 'rgba(16, 185, 129, 0.2)',
    badgeText: '#A7F3D0',
    ornate: false,
  },
  Rare: {
    rarity: 'Rare',
    label: 'Rare',
    gemColor: '#3B82F6',
    gemRim: '#1D4ED8',
    badgeBg: 'rgba(59, 130, 246, 0.22)',
    badgeText: '#BFDBFE',
    ornate: true,
  },
  Legendary: {
    rarity: 'Legendary',
    label: 'Legendary',
    gemColor: '#F5C451',
    gemRim: '#A16207',
    badgeBg: 'rgba(201, 166, 107, 0.26)',
    badgeText: '#FEF3C7',
    ornate: true,
  },
};

export const KEYWORD_DESCRIPTIONS: Record<Keyword, string> = Object.fromEntries(
  (Object.keys(KEYWORD_DATABASE) as Keyword[]).map((k) => [k, KEYWORD_DATABASE[k].fullDescription]),
) as Record<Keyword, string>;
