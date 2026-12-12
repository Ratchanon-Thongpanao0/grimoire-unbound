export interface RelicDefinition {
  relicId: string;
  name: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Boss';
  effect: string;
}

export const STANDARD_RELICS: readonly RelicDefinition[] = [
  {
    relicId: 'copper_purse',
    name: 'Copper Purse',
    rarity: 'Common',
    effect: 'รับ 5 Gold เพิ่มเมื่อข้ามรางวัลการ์ดหลังสู้',
  },
  {
    relicId: 'warding_thread',
    name: 'Warding Thread',
    rarity: 'Common',
    effect: 'ตอนเริ่มเทิร์นแรก รับ Block 4 หลังล้าง Block',
  },
  {
    relicId: 'trail_sandglass',
    name: 'Trail Sandglass',
    rarity: 'Common',
    effect: 'ต้นเทิร์นแรก Foresight 2 ก่อนจั่วพื้นฐาน',
  },
  {
    relicId: 'ash_ribbon',
    name: 'Ash Ribbon',
    rarity: 'Common',
    effect: 'ครั้งแรกในไฟต์ที่การ์ดจริงของผู้เล่นใส่ Burn ให้เป้า เพิ่ม Burn 2 บนเป้านั้น',
  },
  {
    relicId: 'friendly_button',
    name: 'Friendly Button',
    rarity: 'Uncommon',
    effect: 'ครั้งแรกในไฟต์ที่ยูนิตฝ่ายเราลงสำเร็จ ให้ยูนิตแรกที่ลงรับ Block 4 และผู้เล่นรับ Block 4',
  },
  {
    relicId: 'frosted_compass',
    name: 'Frosted Compass',
    rarity: 'Uncommon',
    effect: 'ครั้งแรกในไฟต์ที่ศัตรูติด Freeze ให้ Bank 1',
  },
  {
    relicId: 'abacus_bead',
    name: 'Abacus Bead',
    rarity: 'Uncommon',
    effect: 'เมื่อเล่น Spell จริงครบ 4 ใบในเทิร์นเดียวครั้งแรกของไฟต์ จั่ว 2 ใบ',
  },
  {
    relicId: 'apothecary_knot',
    name: 'Apothecary Knot',
    rarity: 'Uncommon',
    effect: 'เมื่อชนะ Elite ให้ Heal 6 หลังออกจากระบบเพดาน Heal ระหว่างสู้',
  },
  {
    relicId: 'volume_clasp',
    name: 'Volume Clasp',
    rarity: 'Uncommon',
    effect: 'ต้นเทิร์นที่สอง จั่วเพิ่ม 1 ถ้ามีการ์ดจริงที่ Retain จากเทิร์นก่อน',
  },
  {
    relicId: 'mercury_docket',
    name: 'Mercury Docket',
    rarity: 'Rare',
    effect: 'ต้นเทิร์นที่สอง รับ Mana 1 และ Foresight 3',
  },
  {
    relicId: 'hollow_pearl',
    name: 'Hollow Pearl',
    rarity: 'Rare',
    effect: 'ครั้งแรกในไฟต์ที่ Doom ของศัตรูระเบิด ให้ Purify 2 และผู้เล่นรับ Block 6',
  },
  {
    relicId: 'salvaged_spine',
    name: 'Salvaged Spine',
    rarity: 'Rare',
    effect: 'ครั้งแรกในไฟต์ที่ผู้เล่น Recall สำเร็จ รับ Block 7 และ Bank 1',
  },
] as const;

export const BOSS_RELICS: readonly RelicDefinition[] = [
  {
    relicId: 'silver_route',
    name: 'Silver Route',
    rarity: 'Boss',
    effect: 'ได้ Gold 40 ทันที',
  },
  {
    relicId: 'restorative_seal',
    name: 'Restorative Seal',
    rarity: 'Boss',
    effect: 'ได้ Heal 10 ทันทีและเพิ่ม Max HP 4 ก่อน Heal',
  },
  {
    relicId: 'scribe_medal',
    name: 'Scribe Medal',
    rarity: 'Boss',
    effect: 'อัปเกรดการ์ดจริงใน Run Deck 1 ใบทันที ถ้าไม่มีการ์ดที่อัปเกรดได้ รับ 20 Gold',
  },
  {
    relicId: 'gate_pin',
    name: 'Gate Pin',
    rarity: 'Boss',
    effect: 'ต้นเทิร์น 2 ของไฟต์ รับ Block 7 และ Bank 1 ส่วนต้นเทิร์นแรกจั่วพื้นฐาน 4 ใบแทน 5',
  },
  {
    relicId: 'braided_compass',
    name: 'Braided Compass',
    rarity: 'Boss',
    effect: 'ต้นเทิร์น 1 และ 2 ของไฟต์จั่วเพิ่ม 1 ส่วนต้นเทิร์น 3 จั่วพื้นฐาน 4 ใบแทน 5',
  },
] as const;

export const ALL_RELICS_MAP: ReadonlyMap<string, RelicDefinition> = new Map(
  [...STANDARD_RELICS, ...BOSS_RELICS].map((r) => [r.relicId, r]),
);

export function getRelicDef(relicId: string): RelicDefinition | undefined {
  return ALL_RELICS_MAP.get(relicId);
}
