import type { CardDefinition, Keyword } from '../engine/types.ts';

export type KeywordCategory =
  | 'buff'
  | 'debuff'
  | 'status'
  | 'resource'
  | 'mechanic'
  | 'special';

export interface KeywordEntry {
  id: string;
  name: string;
  keyword?: Keyword;
  icon: string;
  category: KeywordCategory;
  color: string;
  shortDescription: string;
  fullDescription: string;
  example: string;
  stackLimit: string | null;
  duration: string | null;
  triggerTiming: string | null;
  decayRule: string | null;
}

export const KEYWORD_CATEGORY_LABELS: Record<KeywordCategory, string> = {
  buff: 'Buff',
  debuff: 'Debuff',
  status: 'Status Effect',
  resource: 'Resource',
  mechanic: 'Card Mechanic',
  special: 'Special Mechanic',
};

/**
 * Single Source of Truth for all 34 Keyword values in Grimoire_Card_Database.json.
 * Every description matches the verified TypeScript Combat Engine behavior & GDD v0.1.
 */
export const KEYWORD_DATABASE: Record<Keyword, KeywordEntry> = {
  Block: {
    id: 'block',
    name: 'Block',
    keyword: 'Block',
    icon: '🛡',
    category: 'buff',
    color: '#60a5fa',
    shortDescription: 'กันดาเมจก่อนเสีย HP (สูงสุด 60, ยูนิต 20) และล้างต้นเฟสเจ้าของ',
    fullDescription:
      'เกราะป้องกันที่รับความเสียหายจากการโจมตีและ Effect Damage แทน HP (ไม่กัน HP Loss เช่น Burn, Doom, Pay HP) สูงสุด 60 (ยูนิต 20) และจะล้างเป็น 0 ต้นเฟสของเจ้าของ',
    example: 'ศัตรูโจมตี 10 และคุณมี Block 6 → Block รับ 6 และคุณเสีย HP เพียง 4',
    stackLimit: '60 (ยูนิต 20)',
    duration: 'จนถึงต้นเฟสเจ้าของ',
    triggerTiming: 'เมื่อรับความเสียหาย',
    decayRule: 'ล้างทั้งหมดต้นเฟสเจ้าของ',
  },
  Burn: {
    id: 'burn',
    name: 'Burn',
    keyword: 'Burn',
    icon: '🔥',
    category: 'debuff',
    color: '#fb923c',
    shortDescription: 'เริ่มเฟสเสีย HP เท่าจำนวนสแต็ก (ทะลุ Block) แล้วลดครึ่งปัดลง',
    fullDescription:
      'สถานะเผาไหม้ ทำงานตอนเริ่มเฟสของยูนิตที่ติด ทำให้เสีย HP โดยตรงเท่ากับจำนวนสแต็ก (ทะลุ Block) จากนั้นลดจำนวนสแต็กลงครึ่งหนึ่งโดยปัดเศษลง',
    example: 'Burn 4 → เฟส 1 เสีย 4 HP (เหลือ 2) → เฟส 2 เสีย 2 HP (เหลือ 1) → เฟส 3 เสีย 1 HP (เหลือ 0) รวมเสีย 7 HP',
    stackLimit: '30',
    duration: 'จนกว่าสแต็กจะเหลือ 0',
    triggerTiming: 'เริ่มเฟสของยูนิตที่ติด',
    decayRule: 'ลดลงครึ่งหนึ่ง (ปัดลง) หลังทำงานแต่ละครั้ง',
  },
  Chill: {
    id: 'chill',
    name: 'Chill',
    keyword: 'Chill',
    icon: '❄',
    category: 'debuff',
    color: '#38bdf8',
    shortDescription: 'สะสมครบ 6 กองจะดึง 6 เพื่อติด Freeze ทันที (เหลือส่วนเกินสูงสุด 5)',
    fullDescription:
      'สถานะหนาวเหน็บ เมื่อศัตรูสะสม Chill ครบ 6 กอง จะดึง 6 กองเปลี่ยนเป็น Freeze ทันที (หากไม่ได้ติด Freeze Rest) และเก็บส่วนเกินได้สูงสุด 5 กอง',
    example: 'ใส่ Chill 4 แล้วใส่เพิ่มอีก 3 → ครบ 6 ติด Freeze ทันที และเหลือ Chill 1',
    stackLimit: '6 (เปลี่ยนเป็น Freeze, เหลือส่วนเกินได้สูงสุด 5)',
    duration: 'จนกว่าครบ 6',
    triggerTiming: 'ทันทีเมื่อครบ 6 กอง',
    decayRule: 'ดึง 6 กองเมื่อเปลี่ยนเป็น Freeze',
  },
  Freeze: {
    id: 'freeze',
    name: 'Freeze',
    keyword: 'Freeze',
    icon: '🧊',
    category: 'status',
    color: '#7dd3fc',
    shortDescription: 'ลดดาเมจโจมตีฮิตแรกของศัตรู (Normal 0%, Elite 50%, Boss 70%)',
    fullDescription:
      'แช่แข็งศัตรู ลดความเสียหายการโจมตีฮิตแรกของศัตรูในเฟสถัดไป (Normal เหลือ 0%, Elite เหลือ 50%, Boss เหลือ 70%) จากนั้นศัตรูจะติด Freeze Rest 1 เทิร์น',
    example: 'Normal Enemy ตั้งใจโจมตี 10 เมื่อติด Freeze → ดาเมจฮิตแรกลดเหลือ 0',
    stackLimit: '1 (เปิด/ปิด)',
    duration: '1 เฟสศัตรู',
    triggerTiming: 'การโจมตีฮิตแรกของศัตรู',
    decayRule: 'หายหลังทำงานและให้ Freeze Rest 1 เทิร์น',
  },
  Weak: {
    id: 'weak',
    name: 'Weak',
    keyword: 'Weak',
    icon: '⬇',
    category: 'debuff',
    color: '#a78bfa',
    shortDescription: 'ลดดาเมจโจมตี 25% (×0.75 ปัดลง, สูงสุด 3 กอง) ลด 1 ท้ายเฟสเจ้าของ',
    fullDescription:
      'ทำให้การโจมตีของผู้ที่ติดทำดาเมจลดลง 25% (คูณ 0.75 ปัดลง) สะสมได้สูงสุด 3 กอง ลดลง 1 กองเมื่อจบเฟสของเจ้าของ',
    example: 'โจมตีพื้นฐาน 10 ขณะติด Weak → floor(10 × 0.75) = 7 ดาเมจ',
    stackLimit: '3',
    duration: 'ตามจำนวนกอง (เทิร์น)',
    triggerTiming: 'เมื่อคำนวณดาเมจโจมตี',
    decayRule: 'ลดลง 1 กองเมื่อจบเฟสเจ้าของ',
  },
  Vulnerable: {
    id: 'vulnerable',
    name: 'Vulnerable',
    keyword: 'Vulnerable',
    icon: '🎯',
    category: 'debuff',
    color: '#f87171',
    shortDescription: 'รับดาเมจโจมตีเพิ่ม 50% (×1.5 ปัดลง, สูงสุด 3 กอง) ลด 1 หลังถูกตี',
    fullDescription:
      'ทำให้ผู้ที่ติดรับความเสียหายจากการโจมตีเพิ่มขึ้น 50% (คูณ 1.5 ปัดลง) สะสมได้สูงสุด 3 กอง ลดลง 1 กองเมื่อจบเฟสที่มีฮิตใช้ตัวคูณนี้',
    example: 'โจมตีพื้นฐาน 8 ใส่ศัตรูที่ติด Vulnerable → floor(8 × 1.5) = 12 ดาเมจ',
    stackLimit: '3',
    duration: 'ตามจำนวนกอง',
    triggerTiming: 'เมื่อรับความเสียหายโจมตี',
    decayRule: 'ลดลง 1 กองท้ายเฟสที่มีฮิตใช้ตัวคูณ',
  },
  Force: {
    id: 'force',
    name: 'Force',
    keyword: 'Force',
    icon: '⚔',
    category: 'buff',
    color: '#fbbf24',
    shortDescription: 'เพิ่มดาเมจโจมตี +1 ต่อสแต็กให้ทุกฮิต (ผู้เล่นสูงสุด 6)',
    fullDescription:
      'พลังโจมตีถาวรตลอดการต่อสู้นี้ เพิ่มความเสียหายพื้นฐาน +1 ต่อสแต็กให้กับทุกฮิตของการ์ด Attack',
    example: 'มี Force 2 แล้วใช้การ์ดโจมตี 4 ×2 ฮิต → ทำดาเมจ (4+2) ×2 = 12',
    stackLimit: '6 (ผู้เล่น)',
    duration: 'ตลอดการต่อสู้',
    triggerTiming: 'ทุกฮิตของการโจมตี',
    decayRule: 'ไม่ลดเองระหว่างการต่อสู้',
  },
  Chain: {
    id: 'chain',
    name: 'Chain',
    keyword: 'Chain',
    icon: '⚡',
    category: 'mechanic',
    color: '#fde047',
    shortDescription: 'ชิ่งดาเมจสายฟ้าไปยังศัตรูอื่น (หรือตีซ้ำเป้าหมายเดิมถ้าเหลือตัวเดียว)',
    fullDescription:
      'สร้างความเสียหายแบบ Effect Damage กระโดดไปยังศัตรูตัวอื่นที่รอดชีวิต หากเหลือศัตรูเพียงตัวเดียวจะฟาดซ้ำเป้าหมายเดิมตามกติกาการ์ด',
    example: 'ศัตรู A และ B ยืนอยู่ — Chain 4 จาก A จะชิ่งไปทำดาเมจ 4 ใส่ B',
    stackLimit: null,
    duration: 'ทันที',
    triggerTiming: 'เมื่อร่ายการ์ด',
    decayRule: null,
  },
  Foresight: {
    id: 'foresight',
    name: 'Foresight',
    keyword: 'Foresight',
    icon: '👁',
    category: 'mechanic',
    color: '#c084fc',
    shortDescription: 'ดูการ์ดใบบนสุดของ Draw Pile แล้วเลือกส่งใบที่ไม่ต้องการไปใต้กอง',
    fullDescription:
      'เปิดดูการ์ดจำนวน N ใบบนสุดของ Draw Pile เลือกส่งใบที่ไม่ต้องการไปไว้ใต้กอง ส่วนที่เหลือจะอยู่ด้านบนตามลำดับเดิมเพื่อรอจั่ว',
    example: 'Foresight 2 → ดู 2 ใบบนสุด ส่ง Ward Sigil ลงใต้กองเพื่อจั่วการ์ดโจมตีแทน',
    stackLimit: null,
    duration: 'ทันที',
    triggerTiming: 'เมื่อร่ายการ์ด',
    decayRule: null,
  },
  Retain: {
    id: 'retain',
    name: 'Retain',
    keyword: 'Retain',
    icon: '⏳',
    category: 'mechanic',
    color: '#e8cf97',
    shortDescription: 'เก็บการ์ดใบนี้ไว้บนมือข้ามเทิร์นได้โดยไม่ถูกทิ้ง (สูงสุด 4 ใบ)',
    fullDescription:
      'การ์ดที่มี Retain จะไม่ถูกทิ้งลง Discard Pile ตอนจบเทิร์น (หากมีการ์ด Retain เกิน 4 ใบ ผู้เล่นเลือกเก็บได้สูงสุด 4 ใบ)',
    example: 'เก็บ Closed Hour ไว้ในมือจบเทิร์น 1 → เทิร์น 2 ยังอยู่ในมือพร้อมใช้ทันที',
    stackLimit: 'เก็บข้ามเทิร์นสูงสุด 4 ใบ',
    duration: 'จบเทิร์นของผู้เล่น',
    triggerTiming: 'ตอนจบเทิร์นก่อนทิ้งมือ',
    decayRule: 'การ์ด Retain ชั่วคราวจะหมดเมื่อถูกเล่นหรือจบเทิร์นถัดไป',
  },
  Bank: {
    id: 'bank',
    name: 'Bank',
    keyword: 'Bank',
    icon: '💎',
    category: 'resource',
    color: '#818cf8',
    shortDescription: 'สะสม Mana ไว้ใช้เพิ่มในเทิร์นถัดไป (สูงสุด 3)',
    fullDescription:
      'เก็บสะสม Mana พิเศษที่จะถูกเพิ่มให้ทันทีตอนเริ่มเทิร์นถัดไปของคุณ สามารถสะสมรวมได้สูงสุด 3 หน่วย',
    example: 'Bank 1 ในเทิร์น 1 → เริ่มเทิร์น 2 คุณจะมี Mana 3 + 1 = 4 หน่วย',
    stackLimit: '3',
    duration: 'ใช้ในเทิร์นถัดไป',
    triggerTiming: 'เริ่มเทิร์นถัดไปของผู้เล่น',
    decayRule: 'ถูกแปลงเป็น Mana และรีเซ็ตเป็น 0 เมื่อเริ่มเทิร์นถัดไป',
  },
  Attune: {
    id: 'attune',
    name: 'Attune',
    keyword: 'Attune',
    icon: '✦',
    category: 'resource',
    color: '#93c5fd',
    shortDescription: 'เพิ่ม Max Mana พื้นฐานต่อเทิร์นในการต่อสู้นี้ (สูงสุด 5)',
    fullDescription:
      'ยกระดับ Base Mana ถาวรตลอดการต่อสู้ปัจจุบัน ทำให้เริ่มแต่ละเทิร์นได้ Mana มากขึ้น (เพดานสูงสุด 5)',
    example: 'Attune 1 จากฐาน 3 → ตั้งแต่เทิร์นถัดไปเริ่มเทิร์นด้วย Mana 4',
    stackLimit: 'Max Base Mana 5',
    duration: 'ตลอดการต่อสู้',
    triggerTiming: 'เริ่มเทิร์นทุกเทิร์น',
    decayRule: 'รีเซ็ตกลับเป็นค่าเริ่มต้นเมื่อจบการต่อสู้',
  },
  Accelerate: {
    id: 'accelerate',
    name: 'Accelerate',
    keyword: 'Accelerate',
    icon: '⏩',
    category: 'mechanic',
    color: '#a5b4fc',
    shortDescription: 'เร่งคิว Delay ให้ทำงานเร็วขึ้น 1 เทิร์น (ทำงานทันทีหากเหลือ 0)',
    fullDescription:
      'ลดตัวนับเทิร์นของการ์ดในคิว Delay ลง 1 เทิร์น หากตัวนับลดเหลือ 0 เอฟเฟกต์ Delay นั้นจะทำงานทันที',
    example: 'มี Delay เหลือ T-1 → ใช้ Accelerate ทำให้เอฟเฟกต์นั้นระเบิดผลทันทีในเทิร์นนี้',
    stackLimit: null,
    duration: 'ทันที',
    triggerTiming: 'เมื่อร่ายการ์ด',
    decayRule: null,
  },
  Delay: {
    id: 'delay',
    name: 'Delay',
    keyword: 'Delay',
    icon: '⌛',
    category: 'mechanic',
    color: '#d5b87e',
    shortDescription: 'ตั้งเวลาให้เอฟเฟกต์ทำงานเมื่อเริ่มเทิร์นหน้าหรือจบเทิร์น (คิวสูงสุด 4)',
    fullDescription:
      'วางอักขระตั้งเวลาไว้ใน Delay Queue (สูงสุด 4 ช่อง) เมื่อครบกำหนดเวลา เอฟเฟกต์จะทำงานอัตโนมัติโดยไม่เสีย Mana เพิ่ม',
    example: 'วาง Delay 1 เทิร์น → เริ่มเทิร์นหน้าเอฟเฟกต์จะทำงานเองทันที',
    stackLimit: '4 ช่องพร้อมกัน',
    duration: 'ตามจำนวนเทิร์นที่ระบุ',
    triggerTiming: 'เริ่มเทิร์นถัดไป / จบเทิร์น',
    decayRule: 'ออกจากคิวหลังทำงานเสร็จ',
  },
  Combo: {
    id: 'combo',
    name: 'Combo',
    keyword: 'Combo',
    icon: '🔗',
    category: 'mechanic',
    color: '#f59e0b',
    shortDescription: 'รับผลโบนัสเมื่อเล่นคาถาจริงครบเงื่อนไขก่อนหน้าในเทิร์นนี้',
    fullDescription:
      'เงื่อนไขต่อเนื่องที่จะเปิดใช้งานโบนัสเมื่อคุณเล่นการ์ดจริงในเทิร์นนี้มาก่อนครบตามที่ระบุ (Mirage ไม่นับเป็นคาถาจริง)',
    example: 'เล่น Rune Dart ก่อน แล้วตามด้วยการ์ด Combo → ได้รับโบนัสดาเมจหรือจั่วเพิ่ม',
    stackLimit: null,
    duration: 'ภายในเทิร์นปัจจุบัน',
    triggerTiming: 'ขณะร่ายการ์ด',
    decayRule: 'รีเซ็ตตัวนับคาถาทุกเทิร์นใหม่',
  },
  Copyable: {
    id: 'copyable',
    name: 'Copyable',
    keyword: 'Copyable',
    icon: '🪞',
    category: 'special',
    color: '#f0abfc',
    shortDescription: 'การ์ดใบนี้สามารถถูกคัดลอกด้วย Echo หรือ Mirage ได้',
    fullDescription:
      'ระบุว่าการ์ดนี้ปลอดภัยและอนุญาตให้ถูกคัดลอกซ้ำโดยเอฟเฟกต์ Echo หรือสร้างร่างจำลอง Mirage ได้ (การ์ดที่ไม่มีป้ายนี้จะไม่ถูกคัดลอก)',
    example: 'เล่น Cipher Dart (Copyable) แล้วใช้การ์ด Echo → ยิง Cipher Dart ซ้ำอีกครั้ง',
    stackLimit: 'Echo + Mirage รวมสูงสุด 3 ครั้ง/เทิร์น',
    duration: 'คุณสมบัติถาวรของการ์ด',
    triggerTiming: 'เมื่อถูกอ้างอิงโดย Echo/Mirage',
    decayRule: null,
  },
  Echo: {
    id: 'echo',
    name: 'Echo',
    keyword: 'Echo',
    icon: '🔊',
    category: 'special',
    color: '#d8b4fe',
    shortDescription: 'ร่ายซ้ำเอฟเฟกต์ของการ์ด Copyable ใบล่าสุด (แชร์เพดาน Echo/Mirage 3/เทิร์น)',
    fullDescription:
      'สั่งทำงานเอฟเฟกต์ของการ์ดจริงที่มีป้าย Copyable ซ้ำอีกครั้งโดยไม่เสีย Mana เพิ่ม (ไม่นับเป็นคาถาจริง และแชร์เพดานรวมกับ Mirage สูงสุด 3 ครั้งต่อเทิร์น)',
    example: 'เล่นการ์ด Copyable โจมตี 5 แล้วกด Echo → ทำดาเมจ 5 ซ้ำทันที',
    stackLimit: '3 ครั้ง/เทิร์น (รวมกับ Mirage)',
    duration: 'ทันที',
    triggerTiming: 'ขณะร่ายการ์ด',
    decayRule: 'ตัวนับรีเซ็ตทุกเทิร์นใหม่',
  },
  Mirage: {
    id: 'mirage',
    name: 'Mirage',
    keyword: 'Mirage',
    icon: '✨',
    category: 'special',
    color: '#ec4899',
    shortDescription: 'สร้างสำเนาชั่วคราวบนมือ หายไปเมื่อเล่นหรือจบเทิร์น (ไม่นับเป็นคาถาจริง)',
    fullDescription:
      'สร้างการ์ดจำลองชั่วคราวจากการ์ด Copyable ลงในมือ การ์ด Mirage จะสลายหายไปเมื่อถูกเล่นหรือจบเทิร์น ไม่ลง Discard และไม่นับเป็นคาถาจริง (แชร์เพดาน 3/เทิร์นกับ Echo)',
    example: 'สร้าง Mirage ของ Ward Sigil → ใช้รับ Block เพิ่มได้แล้วสำเนาจะสลายไปเอง',
    stackLimit: '3 ครั้ง/เทิร์น (รวมกับ Echo)',
    duration: 'จนถึงจบเทิร์น',
    triggerTiming: 'เมื่อสร้างสำเนา / จบเทิร์น',
    decayRule: 'สลายหายเมื่อถูกเล่นหรือจบเทิร์น',
  },
  Evasion: {
    id: 'evasion',
    name: 'Evasion',
    keyword: 'Evasion',
    icon: '💨',
    category: 'buff',
    color: '#f472b6',
    shortDescription: 'หลบการโจมตี 1 ฮิตต่อกอง (สูงสุด 2 กอง) และล้างต้นเทิร์นผู้เล่น',
    fullDescription:
      'หลบหลีกฮิตโจมตีค่าบวกถัดไปของศัตรูให้ดาเมจเป็น 0 โดยใช้ 1 กองต่อฮิต (สูงสุด 2 กอง) และล้างออกตอนต้นเทิร์นผู้เล่น',
    example: 'มี Evasion 1 ศัตรูโจมตี 14 → หลบได้สมบูรณ์ เสีย 0 HP',
    stackLimit: '2',
    duration: 'จนกว่าถูกใช้หรือถึงต้นเทิร์นผู้เล่น',
    triggerTiming: 'เมื่อศัตรูโจมตีโดนผู้เล่น',
    decayRule: 'ลด 1 ต่อฮิตที่หลบได้ และล้างต้นเทิร์นผู้เล่น',
  },
  Exhaust: {
    id: 'exhaust',
    name: 'Exhaust',
    keyword: 'Exhaust',
    icon: '🔥',
    category: 'mechanic',
    color: '#9ca3af',
    shortDescription: 'ย้ายการ์ดเข้า Exhaust Pile ไม่กลับมาจั่วอีกจนจบการต่อสู้นี้',
    fullDescription:
      'นำการ์ดออกจากวงจร Draw/Discard ตลอดการต่อสู้ปัจจุบันไปเก็บใน Exhaust Pile (เมื่อจบไฟต์การ์ดจะกลับเข้าเด็คปกติ)',
    example: 'ใช้การ์ดพลังสูงที่มี Exhaust → ใช้ได้ครั้งเดียวในไฟต์นี้เพื่อให้เด็คหมุนไวขึ้น',
    stackLimit: null,
    duration: 'ตลอดการต่อสู้ปัจจุบัน',
    triggerTiming: 'หลังการ์ดทำงานเสร็จ',
    decayRule: 'กลับเข้าเด็คเมื่อจบการต่อสู้',
  },
  Summon: {
    id: 'summon',
    name: 'Summon',
    keyword: 'Summon',
    icon: '🕯',
    category: 'special',
    color: '#2dd4bf',
    shortDescription: 'อัญเชิญพันธมิตรลงสนาม (สูงสุด 3 ช่อง) โจมตีศัตรูทุกจบเทิร์น',
    fullDescription:
      'เรียกยูนิตพันธมิตรลงใน Summon Slot (สูงสุด 3 ตัว) ยูนิตจะโจมตีศัตรูที่ Focus ไว้ตอนจบเทิร์นของคุณ และสามารถรับการโจมตีแทนได้หากมี Guard',
    example: 'อัญเชิญ Bone Runner (ATK 3, HP 4) → จบเทิร์นมันจะโจมตีศัตรูเป้าหมายทันที 3 ดาเมจ',
    stackLimit: '3 ช่องพร้อมกัน (ATK สูงสุด 12, Max HP สูงสุด 20)',
    duration: 'จนกว่า HP เหลือ 0',
    triggerTiming: 'จบเทิร์นของผู้เล่น',
    decayRule: 'เมื่อตายจะถูกบันทึกใน Death Record (สูงสุด 6)',
  },
  Guard: {
    id: 'guard',
    name: 'Guard',
    keyword: 'Guard',
    icon: '🛡',
    category: 'buff',
    color: '#34d399',
    shortDescription: 'พันธมิตรที่มี Guard จะรับการโจมตีเดี่ยวฮิตแรกของศัตรูแทนผู้เล่น',
    fullDescription:
      'ยูนิต Summon ที่มี Guard จะเข้าขวางการโจมตีเป้าหมายเดี่ยวฮิตแรกของศัตรูในเฟสนั้นแทนผู้เล่น (ไม่กันการโจมตี AoE)',
    example: 'Summon มี Guard และ HP 8 ศัตรูตีเดี่ยว 7 → Summon รับ 7 แทน ผู้เล่นไม่เสีย HP',
    stackLimit: null,
    duration: 'ถาวร (Innate) หรือ 1 รอบ',
    triggerTiming: 'เมื่อศัตรูโจมตีเดี่ยวใส่ผู้เล่น',
    decayRule: 'Guard ชั่วคราวหมดเมื่อจบรอบ',
  },
  Sacrifice: {
    id: 'sacrifice',
    name: 'Sacrifice',
    keyword: 'Sacrifice',
    icon: '🩸',
    category: 'mechanic',
    color: '#10b981',
    shortDescription: 'สังเวยพันธมิตรบนสนามเพื่อรับพลังพิเศษและสร้าง Death Record',
    fullDescription:
      'ทำลายยูนิต Summon ของคุณ 1 ตัวเพื่อเปิดใช้งานผลลัพธ์พลังสูง ยูนิตที่ถูกสังเวยจะนับเป็นการตายและเข้า Death Record',
    example: 'สังเวย Bone Runner เพื่อทำดาเมจหนักและเก็บไว้รอ Resurrect ในเทิร์นถัดไป',
    stackLimit: null,
    duration: 'ทันที',
    triggerTiming: 'ขณะร่ายการ์ด',
    decayRule: null,
  },
  Resurrect: {
    id: 'resurrect',
    name: 'Resurrect',
    keyword: 'Resurrect',
    icon: '💀',
    category: 'special',
    color: '#34d399',
    shortDescription: 'ชุบพันธมิตรจาก Death Record ด้วย HP ครึ่งหนึ่งปัดขึ้น (1 ตัว/เทิร์น)',
    fullDescription:
      'นำยูนิตที่ตายแล้วจาก Death Record กลับลงสนามด้วย HP ครึ่งหนึ่ง (ปัดขึ้น) จำกัดพื้นฐาน 1 ตัวต่อเทิร์น และยูนิตที่ถูกชุบแล้วจะไม่บันทึก Death Record ซ้ำ',
    example: 'Bone Runner (Max HP 4) ตาย → Resurrect กลับลงสนามด้วย HP 2',
    stackLimit: '1 ตัว/เทิร์น (Death Record สูงสุด 6)',
    duration: 'จนกว่ายูนิตจะตาย',
    triggerTiming: 'ขณะร่ายการ์ด',
    decayRule: 'รีเซ็ตเพดานชุบทุกเทิร์นใหม่',
  },
  Recall: {
    id: 'recall',
    name: 'Recall',
    keyword: 'Recall',
    icon: '↩',
    category: 'mechanic',
    color: '#6ee7b7',
    shortDescription: 'ดึงการ์ด Attack/Skill จริงจาก Discard กลับขึ้นมือ (1 ครั้ง/ใบ/ไฟต์, สูงสุด 2/เทิร์น)',
    fullDescription:
      'นำการ์ดจริงประเภท Attack หรือ Skill ที่ยังไม่เคยถูก Recall ในไฟต์นี้จาก Discard Pile กลับขึ้นมือ (จำกัด 2 ครั้งต่อเทิร์น)',
    example: 'Recall การ์ดโจมตีที่ใช้ไปแล้วจาก Discard กลับมาเล่นซ้ำในเทิร์นเดียวกัน',
    stackLimit: '2 ครั้ง/เทิร์น (ใบละ 1 ครั้งต่อไฟต์)',
    duration: 'ทันที',
    triggerTiming: 'ขณะร่ายการ์ด',
    decayRule: 'รีเซ็ตตัวนับเทิร์นทุกเทิร์นใหม่',
  },
  Growth: {
    id: 'growth',
    name: 'Growth',
    keyword: 'Growth',
    icon: '🌿',
    category: 'buff',
    color: '#4ade80',
    shortDescription: 'พลังธรรมชาติสะสม (สูงสุด 8) เสริมผลการ์ด Druidism และพันธมิตร',
    fullDescription:
      'แต้มสะสมของศาสตร์ Druidism ที่ช่วยเพิ่มโบนัส Block, ดาเมจ, Heal หรือพลังให้ยูนิตตามข้อความของการ์ดแต่ละใบ',
    example: 'สะสม Growth 4 → การ์ด Druidism ที่อ้างอิง Growth จะได้โบนัสตามจำนวนสแต็ก',
    stackLimit: '8',
    duration: 'ตลอดการต่อสู้',
    triggerTiming: 'เมื่อร่ายการ์ดที่อ้างอิง Growth',
    decayRule: 'ไม่ลดเองเว้นแต่ถูกใช้โดยเอฟเฟกต์การ์ด',
  },
  Heal: {
    id: 'heal',
    name: 'Heal',
    keyword: 'Heal',
    icon: '✚',
    category: 'resource',
    color: '#34d399',
    shortDescription: 'ฟื้นฟู HP ในการต่อสู้ (เพดาน 5 HP/เทิร์น และ 12 HP/ไฟต์)',
    fullDescription:
      'ฟื้นฟูพลังชีวิตไม่เกิน Max HP โดยในระหว่างการต่อสู้มีเพดานฟื้นฟูรวมสูงสุด 5 HP ต่อเทิร์น และ 12 HP ต่อการต่อสู้',
    example: 'มี HP 50/64 ใช้การ์ด Heal 4 → HP เพิ่มเป็น 54/64',
    stackLimit: '5 HP/เทิร์น, 12 HP/ไฟต์',
    duration: 'ถาวร',
    triggerTiming: 'เมื่อร่ายการ์ดหรือ Lifesteal',
    decayRule: 'เพดานเทิร์นรีเซ็ตทุกเทิร์น',
  },
  Lifesteal: {
    id: 'lifesteal',
    name: 'Lifesteal',
    keyword: 'Lifesteal',
    icon: '🩸',
    category: 'mechanic',
    color: '#f87171',
    shortDescription: 'ฟื้นฟู HP เท่าความเสียหาย HP จริงที่ทำได้ (ไม่เกินค่าที่ระบุและเพดาน Heal)',
    fullDescription:
      'เมื่อโจมตีลด HP จริงของศัตรู (หลังหัก Block) จะฟื้นฟู HP ให้ผู้เล่นตามค่าที่ทำได้จริง สูงสุดไม่เกินค่า Lifesteal และเพดาน Heal',
    example: 'Lifesteal 3 โจมตีลด HP ศัตรูได้ 4 → ฟื้นฟู 3 HP (แม้มอนสเตอร์จะตายในฮิตนั้น)',
    stackLimit: 'อยู่ใต้เพดาน Heal (5/เทิร์น, 12/ไฟต์)',
    duration: 'ทันที',
    triggerTiming: 'หลังคำนวณความเสียหาย HP ศัตรู',
    decayRule: null,
  },
  'Pay HP': {
    id: 'pay_hp',
    name: 'Pay HP',
    keyword: 'Pay HP',
    icon: '💔',
    category: 'resource',
    color: '#ef4444',
    shortDescription: 'จ่าย HP ตัวเองเพื่อรับพลังเสริม (ต้องเหลืออย่างน้อย 1 HP เสมอ)',
    fullDescription:
      'ลด HP ของผู้เล่นโดยตรง (ทะลุ Block) เพื่อปลดล็อกพลังพิเศษของศาสตร์ Blood Magic ไม่สามารถจ่ายจน HP เหลือ 0 ได้',
    example: 'จ่าย 2 HP เพื่อจั่วการ์ดเพิ่ม 2 ใบ หรือเพิ่มดาเมจของคาถา',
    stackLimit: 'ต้องเหลือ HP ≥ 1',
    duration: 'ทันที',
    triggerTiming: 'ขณะร่ายการ์ด',
    decayRule: null,
  },
  Purify: {
    id: 'purify',
    name: 'Purify',
    keyword: 'Purify',
    icon: '☀',
    category: 'buff',
    color: '#fef08a',
    shortDescription: 'ล้างสถานะผิดปกติออกจากผู้เล่น (Burn, Weak, Vulnerable, Corruption)',
    fullDescription:
      'ชำระล้างสแต็กของ Debuff/Status ด้านลบออกจากตัวผู้เล่นตามจำนวนที่ระบุ การ์ด Holy Magic หลายใบมีโบนัสเพิ่มเมื่อล้างสถานะสำเร็จ',
    example: 'มี Burn 3 → Purify 2 ล้าง Burn ออก 2 สแต็ก เหลือ Burn 1',
    stackLimit: null,
    duration: 'ทันที',
    triggerTiming: 'ขณะร่ายการ์ด',
    decayRule: null,
  },
  Curse: {
    id: 'curse',
    name: 'Curse',
    keyword: 'Curse',
    icon: '👁‍🗨',
    category: 'debuff',
    color: '#4ade80',
    shortDescription: 'เพิ่มดาเมจให้ฮิตโจมตีแรกจากการ์ดจริงในรอบเท่ากอง Curse (สูงสุด 8)',
    fullDescription:
      'คำสาปบนศัตรู (สูงสุด 8 กอง) ทำให้ฮิตโจมตีค่าบวกครั้งแรกในแต่ละรอบจากการ์ดจริงบวกดาเมจก่อนหัก Block เท่าจำนวนกอง Curse',
    example: 'ศัตรูมี Curse 3 → การ์ดจริงโจมตี 6 จะทำดาเมจ 6 + 3 = 9 ในฮิตแรกของรอบ',
    stackLimit: '8',
    duration: 'ตลอดการต่อสู้ (ทำงาน 1 ครั้ง/รอบ)',
    triggerTiming: 'ฮิตโจมตีแรกจากการ์ดจริงในรอบ',
    decayRule: 'ไม่หายหลังทำงาน รีเซ็ตสิทธิ์ทำงานทุกเทิร์นใหม่',
  },
  Doom: {
    id: 'doom',
    name: 'Doom',
    keyword: 'Doom',
    icon: '☠',
    category: 'debuff',
    color: '#22c55e',
    shortDescription: 'ท้ายเฟสศัตรูหากมี ≥12 กอง เสีย HP เท่ากอง ×2 ทะลุ Block แล้วล้างกอง',
    fullDescription:
      'คำพิพากษาต้องห้าม (สูงสุด 24 กอง) ท้ายเฟสศัตรูหลัง Burn หากศัตรูมี Doom ≥12 กองจะเสีย HP เท่าจำนวนกอง ×2 ทะลุ Block แล้วล้าง Doom เป็น 0',
    example: 'ศัตรูติด Doom 12 → ท้ายเฟสศัตรูระเบิดเสีย 24 HP ทันทีแล้วล้างเป็น 0',
    stackLimit: '24 (ระเบิดที่ ≥12)',
    duration: 'จนกว่าระเบิด',
    triggerTiming: 'ท้ายเฟสศัตรู (หลัง Burn)',
    decayRule: 'รีเซ็ตเป็น 0 หลังระเบิด',
  },
  Corruption: {
    id: 'corruption',
    name: 'Corruption',
    keyword: 'Corruption',
    icon: '🕳',
    category: 'status',
    color: '#86efac',
    shortDescription: 'จบเทิร์นผู้เล่นหากมี ≥6 กอง เสีย HP ⌈กอง÷2⌉ แล้วลด 3 (สูงสุด 12)',
    fullDescription:
      'มลทินบนผู้เล่น (สูงสุด 12 กอง) ตอนจบเทิร์นผู้เล่นหลังยูนิตโจมตี หากมี ≥6 กอง จะเสีย HP เท่า ⌈กอง ÷ 2⌉ (ทะลุ Block) แล้วลด Corruption ลง 3 กอง',
    example: 'มี Corruption 6 จบเทิร์น → เสีย HP 3 แล้วเหลือ Corruption 3',
    stackLimit: '12',
    duration: 'จนกว่าจะลดลงหรือ Purify',
    triggerTiming: 'จบเทิร์นผู้เล่น (หลังยูนิตโจมตี)',
    decayRule: 'ลดลง 3 กองเมื่อทำงานที่ ≥6 หรือใช้ Purify',
  },
  Forbidden: {
    id: 'forbidden',
    name: 'Forbidden',
    keyword: 'Forbidden',
    icon: '🜏',
    category: 'special',
    color: '#4ade80',
    shortDescription: 'คาถาต้องห้ามพลังสูง มักแลกด้วย Corruption หรือเงื่อนไขพิเศษ',
    fullDescription:
      'หมวดคาถาต้องห้ามของศาสตร์ Eldritch ที่ทรงพลังกว่าปกติโดยแลกกับ Corruption หรือความเสี่ยงเฉพาะตัว และทำงานร่วมกับการ์ดที่อ้างอิง Forbidden',
    example: 'ใช้การ์ด Forbidden เพื่อสร้าง Doom มหาศาลพร้อมกระตุ้น Power ของ Eldritch',
    stackLimit: null,
    duration: 'คุณสมบัติถาวรของการ์ด',
    triggerTiming: 'ขณะร่ายการ์ด',
    decayRule: null,
  },
};

export const EXTRA_GLOSSARY_ENTRIES: KeywordEntry[] = [
  {
    id: 'draw',
    name: 'Draw',
    icon: '🃏',
    category: 'mechanic',
    color: '#eadcc0',
    shortDescription: 'จั่วการ์ดจาก Draw Pile ขึ้นมือ (มือสูงสุด 10 ใบ, จั่วเสริมสูงสุด 12/เทิร์น)',
    fullDescription:
      'นำการ์ดใบบนสุดของ Draw Pile เข้าสู่มือ หาก Draw Pile หมด ระบบจะสับ Discard Pile กลับเข้า Draw Pile อัตโนมัติ (ถือได้สูงสุด 10 ใบในมือ)',
    example: 'Field Notes จั่ว 2 ใบแล้วทิ้ง 1 ใบ ช่วยหมุนหาการ์ดสำคัญได้เร็วขึ้น',
    stackLimit: 'มือสูงสุด 10 ใบ / จั่วเสริม 12 ใบ/เทิร์น',
    duration: 'ทันที',
    triggerTiming: 'เริ่มเทิร์น (5 ใบ) หรือจากเอฟเฟกต์การ์ด',
    decayRule: null,
  },
  {
    id: 'discard',
    name: 'Discard',
    icon: '📥',
    category: 'mechanic',
    color: '#94a3b8',
    shortDescription: 'ส่งการ์ดจากมือลง Discard Pile (จะถูกสับกลับเมื่อ Draw Pile หมด)',
    fullDescription:
      'ย้ายการ์ดจากมือลงกองทิ้ง ตอนจบเทิร์นการ์ดทั้งหมดที่ไม่มี Retain จะถูกทิ้งลง Discard Pile อัตโนมัติ',
    example: 'Margin Note ทิ้งการ์ดจริง 1 ใบเพื่อจั่ว 2 ใบ',
    stackLimit: null,
    duration: 'จนกว่าจะสับกองใหม่',
    triggerTiming: 'จบเทิร์น หรือจากเอฟเฟกต์การ์ด',
    decayRule: null,
  },
  {
    id: 'power',
    name: 'Power',
    icon: '✦',
    category: 'special',
    color: '#d5b87e',
    shortDescription: 'การ์ดพลังถาวร ติดตั้งใน Power Zone ตลอดไฟต์ (สูงสุด 5 ช่อง)',
    fullDescription:
      'เมื่อร่ายการ์ดประเภท Power การ์ดจะย้ายไปติดตั้งใน Power Zone เพื่อให้ผลต่อเนื่องตลอดการต่อสู้นี้ โดยไม่ลง Discard Pile (สูงสุด 5 Power พร้อมกัน)',
    example: 'ติดตั้ง Furnace Accord → เพิ่ม Burn ทุกครั้งที่ใส่ Burn จากการ์ดจริง',
    stackLimit: '5 Power พร้อมกัน',
    duration: 'ตลอดการต่อสู้ปัจจุบัน',
    triggerTiming: 'ต่อเนื่องตามเงื่อนไขของแต่ละ Power',
    decayRule: 'หายเมื่อจบการต่อสู้',
  },
];

export const ALL_GLOSSARY_ENTRIES: KeywordEntry[] = [
  ...Object.values(KEYWORD_DATABASE),
  ...EXTRA_GLOSSARY_ENTRIES,
];

export function getKeywordEntry(keyword: Keyword): KeywordEntry {
  return KEYWORD_DATABASE[keyword];
}

/**
 * Returns unique KeywordEntry objects directly from card.keywords (no fragile text scraping).
 */
export function getCardKeywordEntries(card: CardDefinition): KeywordEntry[] {
  const seen = new Set<Keyword>();
  const list: KeywordEntry[] = [];
  for (const kw of card.keywords) {
    if (seen.has(kw)) continue;
    seen.add(kw);
    const entry = KEYWORD_DATABASE[kw];
    if (entry) list.push(entry);
  }
  return list;
}

/**
 * Automated coverage validator: ensures every keyword referenced by every card in the database
 * has a complete entry in KEYWORD_DATABASE.
 */
export function validateKeywordCoverage(cards: readonly CardDefinition[]): {
  valid: boolean;
  missingKeywords: string[];
  unmappedCards: string[];
  totalKeywordsSupported: number;
} {
  const missing = new Set<string>();
  const unmappedCards: string[] = [];

  for (const card of cards) {
    for (const kw of card.keywords) {
      const entry = KEYWORD_DATABASE[kw];
      if (!entry || !entry.shortDescription.trim() || !entry.fullDescription.trim()) {
        missing.add(kw);
        unmappedCards.push(`${card.cardId}:${kw}`);
      }
    }
  }

  return {
    valid: missing.size === 0,
    missingKeywords: Array.from(missing),
    unmappedCards,
    totalKeywordsSupported: Object.keys(KEYWORD_DATABASE).length,
  };
}
