import { useMemo, useState } from 'react';
import {
  ALL_GLOSSARY_ENTRIES,
  KEYWORD_CATEGORY_LABELS,
  type KeywordCategory,
} from '../../data/keywords.ts';
import { getCardDef } from '../../engine/catalog.ts';
import type { MagicSchool } from '../../engine/types.ts';
import { SCHOOL_THEMES } from '../theme/schools.ts';
import { GrimoireCard } from './GrimoireCard.tsx';
import { ModalFrame } from './KeywordTooltip.tsx';
import { SchoolSigil } from './SchoolSigil.tsx';

interface HowToPlayModalProps {
  onClose: () => void;
  initialChapter?: number;
}

interface SchoolGuide {
  school: MagicSchool;
  playstyle: string;
  strengths: string;
  weaknesses: string;
  keyKeywords: string[];
  exampleCardId: string;
  comboExample: string;
  synergySchools: MagicSchool[];
}

const SCHOOL_GUIDES: SchoolGuide[] = [
  {
    school: 'Arcane',
    playstyle: 'ควบคุมกองจั่วด้วย Foresight หมุนการ์ดไว และต่อยอดด้วย Echo / Combo',
    strengths: 'ความเสถียรสูง จั่วการ์ดเร็ว เลือกการ์ดบนกองได้แม่นยำ',
    weaknesses: 'ดาเมจเดี่ยวต่อใบไม่สูง ต้องพึ่งการจัดลำดับ Combo',
    keyKeywords: ['Foresight', 'Echo', 'Combo', 'Copyable'],
    exampleCardId: 'ARC-02',
    comboExample: 'ใช้ Index Search (Foresight + จั่ว) จัดกองแล้วปิดด้วย Second Reading เพื่อ Echo คาถา Copyable',
    synergySchools: ['Chronomancy', 'Illusion', 'Electromancy'],
  },
  {
    school: 'Pyromancy',
    playstyle: 'สะสม Burn เผา HP ทะลุ Block พร้อมเร่งความเสียหายแบบต่อเนื่อง',
    strengths: 'เจาะเกราะศัตรูที่มี Block สูงได้ดี ดาเมจสะสมแรงมาก',
    weaknesses: 'ดาเมจ Burn ทำงานต้นเฟสศัตรู ต้องคุม HP และ Block ระหว่างรอ',
    keyKeywords: ['Burn', 'Combo', 'Delay'],
    exampleCardId: 'PYR-01',
    comboExample: 'ติดตั้ง Furnace Accord แล้วร่าย Ember Stitch ใส่ Burn หลายชั้นเพื่อเผาทะลุ Block',
    synergySchools: ['Eldritch', 'Blood Magic', 'Chronomancy'],
  },
  {
    school: 'Cryomancy',
    playstyle: 'สะสม Chill ครบ 6 เพื่อ Freeze หยุดการโจมตีหนักของศัตรู',
    strengths: 'ลดความเสี่ยงจากศัตรูตีแรงและบอสได้ดีเยี่ยม ป้องกันเหนียวแน่น',
    weaknesses: 'ศัตรูติด Freeze Rest 1 รอบหลังโดนแช่แข็ง ต้องวางจังหวะแช่ให้ถูกเทิร์น',
    keyKeywords: ['Chill', 'Freeze', 'Block', 'Delay'],
    exampleCardId: 'CRY-01',
    comboExample: 'สะสม Chill ด้วย Frost Pin จนครบ 6 ในเทิร์นที่ศัตรูตั้งใจโจมตีหนัก เพื่อลดดาเมจลงทันที',
    synergySchools: ['Holy Magic', 'Chronomancy', 'Arcane'],
  },
  {
    school: 'Electromancy',
    playstyle: 'ยิง Chain สายฟ้าชิ่งข้ามศัตรูหลายตัวและสะสม Combo รัว ๆ',
    strengths: 'จัดการห้องที่มีศัตรู 2–3 ตัวได้เร็วมาก ควบคุมจังหวะ Mana ดี',
    weaknesses: 'บางใบต้องวางตำแหน่งเป้าหมายหลักให้เหมาะกับการชิ่ง',
    keyKeywords: ['Chain', 'Combo', 'Bank', 'Copyable'],
    exampleCardId: 'ELC-01',
    comboExample: 'เก็บ Bank Mana แล้วร่ายการ์ด Chain ต่อเนื่องในเทิร์นเดียวเพื่อกวาดศัตรูทั้งสนาม',
    synergySchools: ['Arcane', 'Chronomancy', 'Illusion'],
  },
  {
    school: 'Necromancy',
    playstyle: 'อัญเชิญยูนิต สังเวยเพื่อพลังเสริม แล้ว Resurrect กลับจาก Death Record',
    strengths: 'สร้างคุณค่าซ้ำได้ตลอดไฟต์ ใช้ Recall ดึงการ์ดจาก Discard ได้',
    weaknesses: 'ต้องบริหารช่อง Summon (สูงสุด 3) และลำดับการตาย',
    keyKeywords: ['Summon', 'Sacrifice', 'Resurrect', 'Recall'],
    exampleCardId: 'NCR-05',
    comboExample: 'อัญเชิญ Bone Runner → สังเวยรับโบนัส → ใช้ Resurrect ชุบกลับมาช่วยโจมตีต่อ',
    synergySchools: ['Summoning', 'Blood Magic', 'Eldritch'],
  },
  {
    school: 'Druidism',
    playstyle: 'สะสม Growth เสริมพลังป้องกัน ฟื้นฟู HP และเสริมความแกร่งให้พันธมิตร',
    strengths: 'ยืนระยะยาวได้ดีมาก มีทั้ง Heal, Block และเสริมพลัง Summon',
    weaknesses: 'ต้องใช้เวลาตั้งต้นสะสม Growth ในช่วง 1–2 เทิร์นแรก',
    keyKeywords: ['Growth', 'Heal', 'Block', 'Summon'],
    exampleCardId: 'DRU-01',
    comboExample: 'สะสม Growth ตั้งแต่เทิร์นแรกแล้วใช้การ์ดจ่าย Growth เพื่อรับ Block และดาเมจก้อนใหญ่',
    synergySchools: ['Summoning', 'Holy Magic', 'Blood Magic'],
  },
  {
    school: 'Chronomancy',
    playstyle: 'ควบคุมเวลาด้วย Retain, Bank Mana, Attune และเร่งคิว Delay ด้วย Accelerate',
    strengths: 'วางแผนเทิร์นล่วงหน้าได้ยืดหยุ่น เก็บการ์ดสำคัญข้ามเทิร์นไว้ใช้จังหวะเหมาะ',
    weaknesses: 'ต้องคิดล่วงหน้า 1–2 เทิร์นและระวังคิว Delay เต็ม (สูงสุด 4)',
    keyKeywords: ['Retain', 'Bank', 'Attune', 'Delay', 'Accelerate'],
    exampleCardId: 'CHR-01',
    comboExample: 'เก็บ Closed Hour (Retain) ไว้กันเทิร์นที่ศัตรูตีหนัก หรือวาง Delay แล้วกด Accelerate ให้ระเบิดทันที',
    synergySchools: ['Arcane', 'Pyromancy', 'Cryomancy'],
  },
  {
    school: 'Holy Magic',
    playstyle: 'สร้าง Block แข็งแกร่ง ล้าง Debuff ด้วย Purify และฟื้นฟู HP อย่างมั่นคง',
    strengths: 'แก้ทางศัตรูสาย Burn/Weak/Corruption ได้ดีมาก ตายยาก',
    weaknesses: 'ปิดไฟต์ช้ากว่าสายโจมตีล้วนหากไม่มีการ์ดทำดาเมจเสริม',
    keyKeywords: ['Block', 'Purify', 'Heal', 'Force'],
    exampleCardId: 'HOL-01',
    comboExample: 'ล้าง Burn หรือ Corruption ด้วย Purify เพื่อรับโบนัส Block/ดาเมจเสริมทันที',
    synergySchools: ['Eldritch', 'Cryomancy', 'Druidism'],
  },
  {
    school: 'Illusion',
    playstyle: 'สร้างร่างจำลอง Mirage หลบการโจมตีด้วย Evasion และปั่นจังหวะด้วยการ์ดชั่วคราว',
    strengths: 'หลบฮิตโจมตีรุนแรงของบอสได้สมบูรณ์ (0 ดาเมจ) และเพิ่มจำนวนการ์ดใช้ฟรี',
    weaknesses: 'Mirage ไม่นับเป็นคาถาจริง (ไม่กระตุ้น Combo) และหายเมื่อจบเทิร์น',
    keyKeywords: ['Mirage', 'Evasion', 'Copyable', 'Retain'],
    exampleCardId: 'ILL-01',
    comboExample: 'คัดลอกการ์ด Copyable เป็น Mirage เพื่อเสริมเกราะ/ดาเมจ พร้อมเปิด Evasion หลบฮิตบอส',
    synergySchools: ['Arcane', 'Electromancy', 'Chronomancy'],
  },
  {
    school: 'Summoning',
    playstyle: 'ครองสนามด้วยยูนิตพันธมิตร ใช้ Guard ปกป้องผู้เล่นและ Focus รวมดาเมจ',
    strengths: 'สร้างดาเมจอัตโนมัติทุกจบเทิร์น และมี Guard ช่วยรับฮิตเดี่ยวแทน',
    weaknesses: 'แพ้การโจมตีแบบ AoE หากไม่ดูแล HP หรือ Block ของยูนิต',
    keyKeywords: ['Summon', 'Guard', 'Block', 'Force'],
    exampleCardId: 'SUM-01',
    comboExample: 'เรียกยูนิต Guard ยืนหน้าแล้วกด Focus ศัตรูเป้าหมายให้พันธมิตรทุกตัวรุมโจมตี',
    synergySchools: ['Necromancy', 'Druidism', 'Holy Magic'],
  },
  {
    school: 'Blood Magic',
    playstyle: 'แลก HP ตัวเองด้วย Pay HP เพื่อจั่วการ์ด/ทำดาเมจหนัก แล้วดูดคืนด้วย Lifesteal',
    strengths: 'ระเบิดพลังและจั่วการ์ดได้เหนือกว่า Mana ปกติมาก',
    weaknesses: 'เสี่ยง HP ต่ำหากไม่มี Lifesteal หรือ Block รองรับ (จ่ายจน HP เหลือ 0 ไม่ได้)',
    keyKeywords: ['Pay HP', 'Lifesteal', 'Vulnerable', 'Force'],
    exampleCardId: 'BLD-02',
    comboExample: 'จ่าย HP กระตุ้นโบนัสการ์ด Blood Magic แล้วใช้ Lifesteal ฟื้น HP กลับคืนในเทิร์นเดียวกัน',
    synergySchools: ['Holy Magic', 'Druidism', 'Necromancy'],
  },
  {
    school: 'Eldritch',
    playstyle: 'สาปศัตรูด้วย Curse และสะสม Doom ครบ 12 เพื่อระเบิด 24 HP ทะลุเกราะ แลกกับ Corruption',
    strengths: 'ปิดศัตรูเลือดเยอะและบอสได้รุนแรงมากด้วย Doom และ Curse',
    weaknesses: 'Corruption ≥6 จะกัด HP ตัวเองตอนจบเทิร์น ต้องคุมระดับหรือใช้ Purify ช่วย',
    keyKeywords: ['Doom', 'Curse', 'Corruption', 'Forbidden'],
    exampleCardId: 'ELD-02',
    comboExample: 'ติด Curse เพิ่มดาเมจฮิตแรกทุกเทิร์น พร้อมเร่ง Doom ให้ครบ 12 เพื่อระเบิด 24 HP ทะลุ Block',
    synergySchools: ['Holy Magic', 'Pyromancy', 'Necromancy'],
  },
  {
    school: 'Neutral',
    playstyle: 'การ์ดพื้นฐานและเครื่องมืออเนกประสงค์ที่เข้าได้กับทุกเด็ค (จั่ว, Exhaust, Recall, Block)',
    strengths: 'ยืดหยุ่น เติมจุดอ่อนของเด็คได้ทันทีโดยไม่ติดเงื่อนไขศาสตร์',
    weaknesses: 'พลังสูงสุดต่อใบไม่หวือหวาเท่าสายเฉพาะทางที่ทำ Synergy ครบ',
    keyKeywords: ['Block', 'Exhaust', 'Recall', 'Retain'],
    exampleCardId: 'NTR-18',
    comboExample: 'ใช้ Emergency Lesson รับ Block และ Exhaust การ์ดเริ่มต้นออกเพื่อเร่งจั่วการ์ดหลัก 2 ใบ',
    synergySchools: ['Arcane', 'Chronomancy', 'Holy Magic'],
  },
];

const CHAPTERS = [
  { id: 0, short: '1. บทนำ', title: 'Chapter 1 — Introduction' },
  { id: 1, short: '2. การต่อสู้', title: 'Chapter 2 — Combat Basics' },
  { id: 2, short: '3. อ่านการ์ด', title: 'Chapter 3 — Understanding Cards' },
  { id: 3, short: '4. กองการ์ด', title: 'Chapter 4 — Deck & Card Zones' },
  { id: 4, short: '5. 13 ศาสตร์เวท', title: 'Chapter 5 — Magic Schools' },
  { id: 5, short: '6. สารานุกรม Keyword', title: 'Chapter 6 — Keywords & Status Effects' },
  { id: 6, short: '7. การผจญภัย', title: 'Chapter 7 — Adventure & Map' },
  { id: 7, short: '8. รางวัลและจัดเด็ค', title: 'Chapter 8 — Rewards & Deck Building' },
] as const;

export function HowToPlayModal({ onClose, initialChapter = 0 }: HowToPlayModalProps) {
  const [chapter, setChapter] = useState(Math.max(0, Math.min(CHAPTERS.length - 1, initialChapter)));
  const [selectedSchool, setSelectedSchool] = useState<MagicSchool>('Arcane');
  const [kwSearch, setKwSearch] = useState('');
  const [kwCategory, setKwCategory] = useState<'all' | KeywordCategory>('all');

  const activeSchoolGuide =
    SCHOOL_GUIDES.find((g) => g.school === selectedSchool) ?? SCHOOL_GUIDES[0];

  const filteredGlossary = useMemo(() => {
    const q = kwSearch.trim().toLowerCase();
    return ALL_GLOSSARY_ENTRIES.filter((entry) => {
      if (kwCategory !== 'all' && entry.category !== kwCategory) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.shortDescription.toLowerCase().includes(q) ||
        entry.fullDescription.toLowerCase().includes(q)
      );
    });
  }, [kwSearch, kwCategory]);

  const sampleCardDef = getCardDef('PYR-01');
  const schoolExampleCard = getCardDef(activeSchoolGuide.exampleCardId);

  return (
    <ModalFrame
      title="Grimoire Codex — คู่มือผู้เริ่มต้น"
      subtitle={`หน้า ${chapter + 1} / ${CHAPTERS.length} • ${CHAPTERS[chapter].title} (กด Esc เพื่อปิด)`}
      onClose={onClose}
      maxWidth={1020}
    >
      <div className="htp-shell">
        {/* Table of Contents */}
        <nav className="htp-toc" aria-label="สารบัญคู่มือ">
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              className={`htp-toc-btn ${chapter === ch.id ? 'is-active' : ''}`}
              onClick={() => setChapter(ch.id)}
            >
              {ch.short}
            </button>
          ))}
        </nav>

        {/* Illuminated Chapter Body */}
        <div className="htp-content">
          {chapter === 0 && (
            <div className="htp-section">
              <div className="htp-lead-card">
                <h4 className="htp-h4">Grimoire: Unbound คือเกมอะไร?</h4>
                <p className="htp-p">
                  เกมการ์ดแนว <strong>Fantasy Roguelike Deck Building</strong> แบบเล่นคนเดียว คุณรับบทเป็นจอมเวทผู้รวบรวมคาถาจาก{' '}
                  <strong>12 ศาสตร์เวทมนตร์ + Neutral (รวม 260 ใบ)</strong> เพื่อพิชิตหอคัมภีร์ทั้ง <strong>3 Act</strong>
                </p>
              </div>

              <div className="htp-grid-2">
                <div className="htp-box">
                  <div className="htp-box-title">🎯 เป้าหมายและเงื่อนไขแพ้–ชนะ</div>
                  <ul className="htp-list">
                    <li><strong>ชนะ (Victory):</strong> ฝ่าฟัน 3 Act (Act ละ 8 ด่าน) และเอาชนะบอสประจำ Act III</li>
                    <li><strong>แพ้ (Defeat):</strong> เมื่อ HP ของคุณลดเหลือ 0 ระหว่างการต่อสู้</li>
                    <li><strong>เริ่ม Run ใหม่:</strong> ทุก Run เริ่มด้วย HP 64/64, Mana 3, Gold 35 และเด็คเริ่มต้น 10 ใบ</li>
                  </ul>
                </div>

                <div className="htp-box">
                  <div className="htp-box-title">♻ วงจร Roguelike Deck Building</div>
                  <ul className="htp-list">
                    <li>1. เลือกเส้นทางบนแผนที่หอคัมภีร์ (ต่อสู้, ร้านค้า, เหตุการณ์สุ่ม, จุดพัก)</li>
                    <li>2. ชนะการต่อสู้เพื่อรับ Gold และเลือกการ์ดใหม่เข้าเด็ค (หรือข้ามเพื่อรับ Gold เพิ่ม)</li>
                    <li>3. เมื่อจบ Run (ชนะหรือแพ้) สามารถเล่น Seed เดิมซ้ำหรือสุ่ม Seed ใหม่ได้ทันที</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {chapter === 1 && (
            <div className="htp-section">
              <div className="htp-grid-2">
                <div className="htp-box">
                  <div className="htp-box-title">💠 ทรัพยากรหลักในการต่อสู้</div>
                  <ul className="htp-list">
                    <li><strong>HP / Max HP:</strong> พลังชีวิตของคุณ หากเหลือ 0 จะแพ้ทันที</li>
                    <li><strong>Mana (คริสตัลสีฟ้า):</strong> รีเฟรชเต็มทุกต้นเทิร์น (ฐาน 3) ใช้จ่ายตามตัวเลขมุมซ้ายบนของการ์ด</li>
                    <li><strong>Block (โล่สีน้ำเงิน):</strong> ดูดซับดาเมจก่อนเสีย HP และจะล้างเป็น 0 ตอนเริ่มเทิร์นถัดไป</li>
                    <li><strong>Enemy Intent (ป้ายเหนือศัตรู):</strong> แสดงสิ่งที่ศัตรูจะทำในเฟสถัดไป เช่น โจมตี, สร้าง Block หรือใส่สถานะ</li>
                  </ul>
                </div>

                <div className="htp-box">
                  <div className="htp-box-title">⏱ ลำดับการทำงานใน 1 รอบ</div>
                  <ol className="htp-list">
                    <li><strong>ต้นเทิร์นผู้เล่น:</strong> ล้าง Block เก่า → Burn ทำงาน (ถ้ามี) → เติม Mana → Delay ต้นเทิร์นทำงาน → จั่ว 5 ใบ</li>
                    <li><strong>ช่วงผู้เล่น:</strong> คลิกหรือลากการ์ดไปใส่เป้าหมาย (กด <code>Esc</code> เพื่อยกเลิกการเล็ง) จนกว่าจะกด <strong>End Turn</strong></li>
                    <li><strong>จบเทิร์นผู้เล่น:</strong> พันธมิตร (Summon) โจมตี → ทิ้งมือที่ไม่มี Retain ลง Discard</li>
                    <li><strong>เฟสศัตรู:</strong> ศัตรูทำตาม Intent → ทำงานสถานะ Burn/Doom → เริ่มเทิร์นใหม่</li>
                  </ol>
                </div>
              </div>

              {/* Concrete Damage Calculation Example */}
              <div className="htp-example-banner">
                <div className="htp-box-title" style={{ marginBottom: 8 }}>
                  ⚔ ตัวอย่างการคำนวณ Block vs Damage
                </div>
                <div className="htp-flow-row">
                  <span className="htp-chip htp-chip-red">ศัตรูโจมตี 10 Damage</span>
                  <span className="htp-arrow">−</span>
                  <span className="htp-chip htp-chip-blue">ผู้เล่นมี 6 Block</span>
                  <span className="htp-arrow">=</span>
                  <span className="htp-chip htp-chip-gold">เสีย HP จริง 4 หน่วย</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--parchment-muted)', marginTop: 6 }}>
                  * ในกรณีที่ไม่มีสถานะอื่น (เช่น Weak, Vulnerable หรือ Evasion) และสถานะประเภท <strong>เสีย HP โดยตรง</strong> (Burn, Doom, Pay HP) จะทะลุ Block
                </div>
              </div>
            </div>
          )}

          {chapter === 2 && (
            <div className="htp-section">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start', justifyContent: 'center' }}>
                {/* Large Real Card Example */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--gold-burnished)', fontWeight: 700 }}>
                    ตัวอย่างการ์ดจริง (รุ่นปกติ)
                  </div>
                  <GrimoireCard card={sampleCardDef} size="md" />
                </div>

                {/* Callout Legend */}
                <div className="htp-box" style={{ flex: 1, minWidth: 260 }}>
                  <div className="htp-box-title">🔍 องค์ประกอบบนตัวการ์ด</div>
                  <ul className="htp-list">
                    <li><strong>1. Mana Cost (อัญมณีมุมซ้ายบน):</strong> ค่าร่ายที่ต้องจ่าย (สีเขียวเมื่อถูกลดค่าร่าย)</li>
                    <li><strong>2. Artwork &amp; ป้ายสถานะ:</strong> ภาพประจำศาสตร์ มุมขวาบนบอกประเภทการ์ด</li>
                    <li><strong>3. Card Name &amp; School Icon:</strong> ชื่อคาถาเต็ม (มีเครื่องหมาย <strong>+</strong> เมื่ออัปเกรด) และตราประจำศาสตร์</li>
                    <li><strong>4. Card Type &amp; Rarity Gem:</strong> ประเภทการ์ดและอัญมณีระดับความหายาก (Common เงิน / Uncommon เขียว / Rare ฟ้า / Legendary ทอง)</li>
                    <li><strong>5. Main Effect &amp; Inline Keyword:</strong> ความสามารถหลัก คั่นด้วยเส้นทอง ตามด้วยคำอธิบาย Keyword ทันทีบนการ์ด</li>
                  </ul>
                </div>

                {/* Upgraded Comparison */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 11.5, color: '#f3d796', fontWeight: 700 }}>
                    รุ่นอัปเกรด (+) เปรียบเทียบ
                  </div>
                  <GrimoireCard card={sampleCardDef} upgraded size="md" />
                </div>
              </div>

              <div className="htp-grid-4" style={{ marginTop: 12 }}>
                <div className="htp-mini-card">
                  <strong style={{ color: '#f87171' }}>Attack</strong>
                  <span>ทำดาเมจใส่ศัตรู รับผลจาก Force, Weak และ Vulnerable</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#60a5fa' }}>Skill</strong>
                  <span>สร้าง Block, จั่วการ์ด, ใส่สถานะ หรือควบคุมจังหวะ</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#f3d796' }}>Power</strong>
                  <span>ติดตั้งถาวรใน Power Zone ตลอดไฟต์ (สูงสุด 5 ช่อง)</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#34d399' }}>Summon</strong>
                  <span>อัญเชิญพันธมิตรลงสนาม (สูงสุด 3 ตัว) ช่วยตีทุกจบเทิร์น</span>
                </div>
              </div>
            </div>
          )}

          {chapter === 3 && (
            <div className="htp-section">
              {/* Visual SVG Card Zone Flow Diagram */}
              <div className="htp-box" style={{ textAlign: 'center', padding: '14px 12px' }}>
                <div className="htp-box-title" style={{ marginBottom: 10 }}>
                  🔄 การเคลื่อนที่ของการ์ดระหว่างโซนต่าง ๆ
                </div>
                <svg viewBox="0 0 760 175" style={{ width: '100%', maxWidth: 740, height: 'auto' }} aria-label="Card Zones Flow Diagram">
                  <defs>
                    <marker id="htpArr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                      <path d="M0,0 L0,6 L7,3 z" fill="#b69357" />
                    </marker>
                  </defs>
                  {/* Draw Pile */}
                  <rect x="18" y="24" width="136" height="62" rx="4" fill="#1b1822" stroke="#b69357" strokeWidth="1.6" />
                  <text x="86" y="50" textAnchor="middle" fill="#eadcc0" fontSize="13" fontWeight="700">Draw Pile</text>
                  <text x="86" y="70" textAnchor="middle" fill="#a79c87" fontSize="10.5">กองจั่ว</text>

                  {/* Hand */}
                  <rect x="220" y="24" width="150" height="62" rx="4" fill="#27324a" stroke="#eadcc0" strokeWidth="1.8" />
                  <text x="295" y="50" textAnchor="middle" fill="#fff8ea" fontSize="13" fontWeight="700">Hand (สูงสุด 10)</text>
                  <text x="295" y="70" textAnchor="middle" fill="#cbbda2" fontSize="10.5">Retain เก็บข้ามได้ 4 ใบ</text>

                  {/* Discard Pile */}
                  <rect x="436" y="24" width="136" height="62" rx="4" fill="#1b1822" stroke="#b69357" strokeWidth="1.6" />
                  <text x="504" y="50" textAnchor="middle" fill="#eadcc0" fontSize="13" fontWeight="700">Discard Pile</text>
                  <text x="504" y="70" textAnchor="middle" fill="#a79c87" fontSize="10.5">กองทิ้งหลังเล่น/จบเทิร์น</text>

                  {/* Exhaust Pile */}
                  <rect x="614" y="24" width="128" height="62" rx="4" fill="#261519" stroke="#a82e39" strokeWidth="1.5" />
                  <text x="678" y="50" textAnchor="middle" fill="#fca5a5" fontSize="13" fontWeight="700">Exhaust Pile</text>
                  <text x="678" y="70" textAnchor="middle" fill="#cbbda2" fontSize="10.5">ออกจนจบไฟต์นี้</text>

                  {/* Arrows */}
                  <line x1="154" y1="55" x2="212" y2="55" stroke="#b69357" strokeWidth="2" markerEnd="url(#htpArr)" />
                  <text x="183" y="45" textAnchor="middle" fill="#d5b87e" fontSize="10">จั่ว 5/เทิร์น</text>

                  <line x1="370" y1="55" x2="428" y2="55" stroke="#b69357" strokeWidth="2" markerEnd="url(#htpArr)" />
                  <text x="399" y="45" textAnchor="middle" fill="#d5b87e" fontSize="10">เล่น / ทิ้ง</text>

                  <path d="M 355 24 Q 515 -4 648 20" fill="none" stroke="#c96868" strokeWidth="1.5" strokeDasharray="4 4" markerEnd="url(#htpArr)" />
                  <text x="515" y="13" textAnchor="middle" fill="#fca5a5" fontSize="10">การ์ดที่มี Exhaust</text>

                  {/* Reshuffle loop */}
                  <path d="M 504 86 L 504 142 L 86 142 L 86 94" fill="none" stroke="#b69357" strokeWidth="1.8" strokeDasharray="6 4" markerEnd="url(#htpArr)" />
                  <text x="295" y="160" textAnchor="middle" fill="#d5b87e" fontSize="11">
                    เมื่อ Draw Pile หมด → สับ Discard Pile ทั้งหมดกลับเป็น Draw Pile ใหม่อัตโนมัติ
                  </text>
                </svg>
              </div>

              <div className="htp-grid-2">
                <div className="htp-box">
                  <div className="htp-box-title">📚 Run Deck vs กองระหว่างต่อสู้</div>
                  <p className="htp-p">
                    <strong>Run Deck</strong> คือเด็คถาวรทั้งการผจญภัย เมื่อเริ่มการต่อสู้ใหม่ การ์ดทั้งหมดใน Run Deck จะถูกสับเข้า Draw Pile (การ์ดที่ถูก Exhaust ในไฟต์ก่อนจะกลับมาครบในไฟต์ถัดไป)
                  </p>
                </div>
                <div className="htp-box">
                  <div className="htp-box-title">✋ ข้อจำกัดของมือและ Retain</div>
                  <p className="htp-p">
                    ถือการ์ดในมือได้สูงสุด <strong>10 ใบ</strong> และจั่วเสริมจากเอฟเฟกต์ได้สูงสุด 12 ใบ/เทิร์น การ์ดที่มี <strong>Retain</strong> จะคงอยู่ในมือข้ามเทิร์นได้สูงสุด <strong>4 ใบ</strong>
                  </p>
                </div>
              </div>
            </div>
          )}

          {chapter === 4 && (
            <div className="htp-section">
              <div className="school-tab-bar" style={{ marginBottom: 8 }}>
                {SCHOOL_GUIDES.map((g) => (
                  <button
                    key={g.school}
                    className={`school-tab-btn ${selectedSchool === g.school ? 'is-active' : ''}`}
                    onClick={() => setSelectedSchool(g.school)}
                  >
                    <SchoolSigil school={g.school} size={14} />
                    <span>{g.school}</span>
                  </button>
                ))}
              </div>

              <div
                className="htp-box"
                style={{
                  borderColor: SCHOOL_THEMES[activeSchoolGuide.school].border,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 18,
                  alignItems: 'flex-start',
                }}
              >
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <SchoolSigil school={activeSchoolGuide.school} size={28} />
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, color: SCHOOL_THEMES[activeSchoolGuide.school].secondary, fontWeight: 700 }}>
                        {activeSchoolGuide.school} ({SCHOOL_THEMES[activeSchoolGuide.school].thaiLabel})
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--parchment-muted)' }}>
                        {SCHOOL_THEMES[activeSchoolGuide.school].motto} • 20 การ์ดในฐานข้อมูล
                      </div>
                    </div>
                  </div>

                  <ul className="htp-list">
                    <li><strong>แนวทางการเล่น:</strong> {activeSchoolGuide.playstyle}</li>
                    <li><strong>จุดเด่น:</strong> {activeSchoolGuide.strengths}</li>
                    <li><strong>จุดอ่อน:</strong> {activeSchoolGuide.weaknesses}</li>
                    <li><strong>Keyword สำคัญ:</strong> {activeSchoolGuide.keyKeywords.join(', ')}</li>
                    <li><strong>ตัวอย่าง Combo:</strong> {activeSchoolGuide.comboExample}</li>
                    <li><strong>ศาสตร์ที่เล่นร่วมกันได้ดี:</strong> {activeSchoolGuide.synergySchools.join(' • ')}</li>
                  </ul>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <div style={{ fontSize: 11, color: 'var(--gold-burnished)', fontWeight: 700 }}>
                    ตัวอย่างการ์ดจริงในศาสตร์
                  </div>
                  <GrimoireCard card={schoolExampleCard} size="sm" />
                </div>
              </div>
            </div>
          )}

          {chapter === 5 && (
            <div className="htp-section">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                <input
                  className="g-input"
                  value={kwSearch}
                  onChange={(e) => setKwSearch(e.target.value)}
                  placeholder="ค้นหา Keyword หรือสถานะ (เช่น Burn, Freeze, Retain)..."
                  style={{ flex: 1, minWidth: 210 }}
                />
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <button
                    className={`g-btn ${kwCategory === 'all' ? 'g-btn-gold' : ''}`}
                    style={{ minHeight: 32, padding: '2px 10px', fontSize: 11.5 }}
                    onClick={() => setKwCategory('all')}
                  >
                    ทั้งหมด ({ALL_GLOSSARY_ENTRIES.length})
                  </button>
                  {(Object.keys(KEYWORD_CATEGORY_LABELS) as KeywordCategory[]).map((cat) => (
                    <button
                      key={cat}
                      className={`g-btn ${kwCategory === cat ? 'g-btn-gold' : ''}`}
                      style={{ minHeight: 32, padding: '2px 10px', fontSize: 11.5 }}
                      onClick={() => setKwCategory(cat)}
                    >
                      {KEYWORD_CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="htp-glossary-grid">
                {filteredGlossary.map((entry) => (
                  <div key={entry.id} className="htp-glossary-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <strong style={{ color: entry.color, fontSize: 13.5 }}>
                        {entry.icon} {entry.name}
                      </strong>
                      <span className="hud-pill" style={{ fontSize: 10, padding: '1px 6px' }}>
                        {KEYWORD_CATEGORY_LABELS[entry.category]}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--parchment-light)', lineHeight: 1.48 }}>
                      {entry.fullDescription}
                    </div>
                    <div style={{ fontSize: 11, color: '#d5b87e', marginTop: 5 }}>
                      <strong>ตัวอย่าง:</strong> {entry.example}
                    </div>
                    {(entry.stackLimit || entry.duration || entry.decayRule) && (
                      <div style={{ fontSize: 10.5, color: 'var(--parchment-muted)', marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {entry.stackLimit && <span>เพดาน: {entry.stackLimit}</span>}
                        {entry.duration && <span>ระยะเวลา: {entry.duration}</span>}
                        {entry.decayRule && <span>การลดลง: {entry.decayRule}</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {chapter === 6 && (
            <div className="htp-section">
              <div className="htp-lead-card">
                <h4 className="htp-h4">เส้นทางหอคัมภีร์ (3 Act × 8 ด่าน)</h4>
                <p className="htp-p">
                  ในแต่ละ Act คุณต้องเลือกเดินจากด่าน 1 ไปจนถึงด่าน 8 (Boss ประจำ Act) เส้นทางสีงาช้างคือโหนดที่เลือกเดินได้ในขั้นถัดไป ด่าน 7 ก่อนถึงบอสจะเป็น <strong>Rest Site</strong> เสมอ
                </p>
              </div>

              <div className="htp-grid-3">
                <div className="htp-mini-card">
                  <strong style={{ color: '#eadcc0' }}>⚔ Normal Battle</strong>
                  <span>การต่อสู้มาตรฐาน ชนะเพื่อรับ Gold และเลือกการ์ด 1 จาก 3 ใบ</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#f3d796' }}>♛ Elite Battle</strong>
                  <span>ศัตรูระดับสูง เสี่ยงกว่าปกติ แต่ชนะแล้วได้รับ Standard Relic ถาวรและโอกาสการ์ดหายากสูงขึ้น</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#fca5a5' }}>❖ Boss Battle (ด่าน 8)</strong>
                  <span>บอสประจำ Act มี Phase II เมื่อ HP ลดต่ำกว่าครึ่ง ชนะ Act I/II เพื่อเลือก Boss Relic</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#93c5fd' }}>⚖ Shop (Arcane Merchant)</strong>
                  <span>ใช้ Gold ซื้อการ์ด ซื้อ Relic อัปเกรดการ์ด (+) หรือถอดการ์ดออกจากเด็ค</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#6ee7b7' }}>🔥 Rest Site (ด่าน 7)</strong>
                  <span>เลือกฟื้นฟู HP (+30% Max HP) หรืออัปเกรดการ์ดฟรี 1 ใบก่อนพบบอส</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#d8b4fe' }}>👁 Encounter (เหตุการณ์สุ่ม)</strong>
                  <span>เหตุการณ์เฉพาะทางพร้อมตัวเลือกแลกเปลี่ยนทรัพยากร รับการ์ด หรือรับ Gold และมีทางออกปลอดภัยเสมอ</span>
                </div>
              </div>
            </div>
          )}

          {chapter === 7 && (
            <div className="htp-section">
              <div className="htp-grid-2">
                <div className="htp-box">
                  <div className="htp-box-title">🎁 รางวัลหลังการต่อสู้และการข้าม (Skip)</div>
                  <ul className="htp-list">
                    <li>หลังชนะทุกไฟต์ คุณจะเห็นการ์ดสุ่ม 3 ใบ เลือกรับ 1 ใบ หรือกด <strong>ข้ามรางวัล (+8 Gold)</strong></li>
                    <li><strong>เคล็ดลับสำคัญ:</strong> การหยิบการ์ดทุกใบที่เจอจะทำให้เด็คหนาและจั่วการ์ดสำคัญช้าลง — การกด <em>Skip</em> เมื่อไม่มีใบที่เข้ากับเด็คคือกลยุทธ์ที่สำคัญมาก!</li>
                    <li>มีระบบ Pity รับประกันการ์ด Rare+ หากไม่ได้เจอติดกัน 4 ไฟต์</li>
                  </ul>
                </div>

                <div className="htp-box">
                  <div className="htp-box-title">⚒ การปรับแต่งเด็คและ Relic</div>
                  <ul className="htp-list">
                    <li><strong>Card Upgrade (+):</strong> อัปเกรดการ์ดที่ Rest Site หรือ Shop เพื่อเพิ่มค่าพลังหรือลดข้อจำกัด</li>
                    <li><strong>Card Removal:</strong> ถอดการ์ดเริ่มต้นที่ไม่จำเป็นออกใน Shop (เด็คต้องเหลืออย่างน้อย 8 ใบ) เพื่อให้หมุนเด็คไวขึ้น</li>
                    <li><strong>Relics &amp; Synergy:</strong> จับคู่ 1–2 ศาสตร์หลักที่มี Keyword ส่งเสริมกัน (เช่น Burn + Delay หรือ Foresight + Echo)</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Book Navigation */}
        <div className="htp-footer">
          <button
            className="g-btn"
            disabled={chapter === 0}
            onClick={() => setChapter((c) => Math.max(0, c - 1))}
          >
            ← หน้าก่อนหน้า
          </button>
          <span style={{ fontSize: 12.5, color: 'var(--parchment-muted)', fontFamily: 'var(--font-display)' }}>
            Page {chapter + 1} / {CHAPTERS.length}
          </span>
          {chapter < CHAPTERS.length - 1 ? (
            <button
              className="g-btn g-btn-gold"
              onClick={() => setChapter((c) => Math.min(CHAPTERS.length - 1, c + 1))}
            >
              หน้าถัดไป →
            </button>
          ) : (
            <button className="g-btn g-btn-gold" onClick={onClose}>
              เริ่มผจญภัย ✓
            </button>
          )}
        </div>
      </div>
    </ModalFrame>
  );
}
