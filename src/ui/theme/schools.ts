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

export const KEYWORD_DESCRIPTIONS: Record<Keyword, string> = {
  Block: 'กันดาเมจที่ไม่ใช่ Lose HP สูงสุด 60 (ยูนิต 20) ล้างต้นเฟสของเจ้าของ',
  Force: 'เพิ่มดาเมจฮิตโจมตี +1 ต่อกองต่อฮิต (สูงสุด 6 กอง) อยู่จนจบไฟต์',
  Weak: 'ฮิตโจมตีคูณ ×0.75 (สูงสุด 3 กอง) ลด 1 กองท้ายเฟสเจ้าของ',
  Vulnerable: 'รับฮิตโจมตีคูณ ×1.5 (สูงสุด 3 กอง) ลด 1 ท้ายเฟสที่มีฮิตใช้ตัวคูณนี้',
  Evasion: 'หลบฮิตโจมตีค่าบวกถัดไป 1 ฮิตต่อกอง (สูงสุด 2 กอง) ล้างต้นเทิร์นผู้เล่น',
  Burn: 'ต้นเฟสเจ้าของเสีย HP เท่ากองแล้วเหลือ ⌊กอง ÷ 2⌋ (สูงสุด 30 กอง)',
  Chill: 'สะสมบนศัตรูครบ 6 กองจะดึง 6 เพื่อติด Freeze ทันที เหลือส่วนเกินได้สูงสุด 5',
  Freeze: 'ลด Attack Intent แรกของศัตรู: Normal 100%, Elite 50%, Boss 30% แล้วพักรับ Freeze 1 รอบ',
  Curse: 'ฮิตโจมตีค่าบวกครั้งแรกในรอบจากการ์ดจริงบวกดาเมจก่อน Block เท่ากอง Curse (สูงสุด 8)',
  Doom: 'ท้ายเฟสศัตรู หากมี ≥12 กองเสีย HP เท่ากอง ×2 แล้วล้างกอง (สูงสุด 24)',
  Corruption: 'จบเทิร์นผู้เล่นหลังยูนิต หากมี ≥6 กองเสีย HP ⌈กอง ÷ 2⌉ แล้วลด 3 (สูงสุด 12)',
  Growth: 'ทรัพยากรผู้เล่นสูงสุด 8 กอง ใช้จ่ายตามเงื่อนไขของการ์ด Druidism',
  Guard: 'ยูนิตที่มี Guard เก่าสุดรับฮิตโจมตีเดี่ยวแทนผู้เล่นได้ 1 ฮิตต่อเฟสศัตรู',
  Exhaust: 'นำการ์ดไป Exhaust Pile จนจบไฟต์ ออกจากวงจรจั่วของไฟต์นั้น',
  Retain: 'เก็บการ์ดไว้ในมือข้ามเทิร์นได้สูงสุด 4 ใบรวมทุกแหล่ง',
  Foresight: 'ดูการ์ดบน Draw Pile จัดลำดับใหม่และส่งใบที่เลือกไปใต้กองได้โดยไม่สับ Discard',
  Combo: 'ทำงานเมื่อเล่น Spell จริงไปก่อนหน้าอย่างน้อย N ใบในเทิร์นนี้',
  Chain: 'ทำดาเมจเอฟเฟกต์แก่ศัตรูที่ยังรอดตัวถัดจากช่องเป้าต้นทาง (วนขวาไปซ้าย)',
  Summon: 'เรียกยูนิตฝ่ายเราลงสนาม (สูงสุด 3 ช่อง) โจมตีประจำเทิร์นตอนจบเทิร์นผู้เล่น',
  Sacrifice: 'สละยูนิตฝ่ายเราที่เลือกให้ตายทันทีและสร้าง Death Record ตามกติกา',
  Resurrect: 'ชุบยูนิตจาก Death Record ด้วย HP ครึ่งหนึ่งปัดขึ้น (จำกัด 1 ตัวต่อเทิร์น)',
  Recall: 'ดึง Attack/Skill จริงจาก Discard ขึ้นมือ (ใบเดิม 1 ครั้งต่อไฟต์, รวม 2 ใบต่อเทิร์น)',
  Bank: 'กัน Mana ไว้เทิร์นถัดไปสูงสุด 3 หน่วย (อยู่ภายใต้เพดาน Mana เพิ่ม 3 ต่อรอบ)',
  Attune: 'เพิ่ม Mana ฐานถาวรสำหรับไฟต์นี้สูงสุด 5 (ไม่มี Mana เข้าในเทิร์นที่เพิ่ม)',
  Delay: 'จองเอฟเฟกต์ไว้ในคิวร่วม (สูงสุด 4 รายการ) เพื่อทำงานต้นเทิร์นถัดไปหรือจบเทิร์น',
  Accelerate: 'ลดเวลาที่เหลือของ Delay ต้นเทิร์นที่เลือก เมื่อถึง 0 จะทำงานทันที',
  Copyable: 'อนุญาตให้คัดลอกผ่าน Echo หรือ Mirage ได้ (Attack/Skill จริงค่าร่ายพิมพ์ 1–2)',
  Echo: 'ร่ายซ้ำเอฟเฟกต์การ์ด Copyable จริงที่เล่นแล้วในเทิร์นนี้ (โควตาร่วม Echo/Mirage 3/เทิร์น)',
  Mirage: 'สร้างสำเนาชั่วคราวในมือจากใบ Copyable จริง หายเมื่อเล่น/ทิ้ง/จบเทิร์น',
  'Pay HP': 'จ่าย HP ข้าม Block เพื่อแลกเอฟเฟกต์ โดยต้องเหลืออย่างน้อย 1 HP หลังจ่าย',
  Heal: 'ฟื้น HP ผู้เล่น (สูงสุด 5 ต่อรอบ และ 12 ต่อไฟต์รวมทุกแหล่ง)',
  Lifesteal: 'ฟื้น HP เท่าค่าน้อยกว่าระหว่างค่าที่ระบุกับ HP ที่ฮิตโจมตีหักศัตรูได้จริง',
  Purify: 'เลือกลด Debuff ของผู้เล่น (Burn, Weak, Vulnerable, Corruption) รวมไม่เกิน N กอง',
  Forbidden: 'เพิ่ม Corruption N ทันทีหลังจ่าย Mana ก่อนทำเอฟเฟกต์ส่วนถัดไป',
};
