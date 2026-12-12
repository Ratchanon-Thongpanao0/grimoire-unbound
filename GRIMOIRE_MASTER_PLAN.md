# Grimoire — Master Implementation Plan

แผนแม่บทการพัฒนาเกม **Grimoire** (Single-player Fantasy Roguelike Deck Building บนเว็บไซต์) อ้างอิงจาก `Grimoire_GDD_v0.1.md`, `Grimoire_Card_Database.json` / `.xlsx` (260 ใบ จาก 12 ศาสตร์ + Neutral), `README.md`, `DESIGN_ISSUES.md` และสถานะโค้ดจริงใน `d:\Grimoire`

---

## 1. ภาพรวมสถานะปัจจุบันของโปรเจกต์ (Current Audit)

| โมดูล / ไฟล์หลัก | สถานะปัจจุบัน | รายละเอียดตามโค้ดจริง |
|---|---|---|
| Card Catalog & Validator ([catalog.ts](file:///d:/Grimoire/src/engine/catalog.ts)) | **Completed** | Import ครบ 260 ใบ (กลุ่มรางวัล 257 ใบ, ไม่รวม `NTR-01..03`), ตรวจ ID/Keywords/Copyable ผ่าน 100% |
| Seeded RNG ([rng.ts](file:///d:/Grimoire/src/engine/rng.ts)) | **Completed** | Mulberry32 แยก 7 streams (`map`, `enemy`, `encounter`, `shop`, `cardReward`, `relic`, `deckShuffle`) |
| Combat Core & Turn Flow ([combat.ts](file:///d:/Grimoire/src/engine/combat.ts), [combatPrimitives.ts](file:///d:/Grimoire/src/engine/combatPrimitives.ts), [damage.ts](file:///d:/Grimoire/src/engine/damage.ts)) | **In Progress** | ลำดับเทิร์น 3.1, สูตรดาเมจ 3.3, Status/Caps, Summon/Death Record, Delay/Accelerate, Echo/Mirage/Recall ทำงานแล้ว; ยังขาด interactive picker สำหรับเป้ารองบางชนิดใน UI และปฏิกิริยา `HOL-20 Litany of Mercy` ตอน Block กันฮิตศัตรูครบ |
| Card Effects 260 ใบ ([src/engine/effects/](file:///d:/Grimoire/src/engine/effects/index.ts)) | **In Progress** | ลงทะเบียนครบ **260/260 ใบ** (`0 pending`) แต่ยังต้องทดสอบรายใบครบทุกใบ + รุ่นอัปเกรด |
| Enemies, Bosses & Seals ([enemies.ts](file:///d:/Grimoire/src/engine/enemies.ts)) | **Completed** | Normal 9, Elite 6, Boss 6 (Phase I/II), ห้องสุ่ม Act I–III, Seal I–V, Pressure |
| Relics ([relics.ts](file:///d:/Grimoire/src/engine/relics.ts)) | **Completed** | Standard Relics 12 ชิ้น + Boss Relics 5 ชิ้น พร้อม hook ใน Combat/Run |
| Reward Engine ([rewards.ts](file:///d:/Grimoire/src/engine/rewards.ts)) | **Completed** | 3 ช่อง (Foundation / Build-weighted / Open Random), Pity 4 ไฟต์, Skip +8 Gold, Display Shuffle |
| Run, Map, Shop, Rest ([run.ts](file:///d:/Grimoire/src/engine/run.ts)) | **In Progress** | Map Generator 8 ด่าน, Shop, Rest Site, Boss Relic, JSON Serialization ทำงานแล้ว; **Encounter 9 เหตุการณ์** ยังมีเฉพาะข้อมูล metadata (ยังไม่มี resolver/UI) |
| Local Test Harness ([App.tsx](file:///d:/Grimoire/src/App.tsx)) | **In Progress** | มีหน้า Developer Sandbox 3 แท็บ (Combat / Reward & Run / Catalog) แต่ยังไม่ใช่ Game UI จริง |
| Automated Tests ([tests/](file:///d:/Grimoire/tests/combat.test.ts)) | **In Progress** | มี 3 ไฟล์ 21 tests ผ่านทั้งหมด (`npm test`, `tsc --noEmit`, `vite build` ผ่าน) |
| UI/UX Dark Fantasy, LocalStorage Save, Codex, Stats, Seal Unlock, Vercel Deploy | **Pending** | ยังไม่ได้เริ่มพัฒนา |

---

## 2. ลำดับความสำคัญและ Dependencies ระหว่าง Phase

```mermaid
flowchart LR
    P1["Phase 1: Core Game Engine<br/>(In Progress)"] --> P2["Phase 2: Complete Gameplay<br/>(In Progress)"]
    P2 --> P3["Phase 3: UI/UX Design<br/>(Pending)"]
    P2 --> P4["Phase 4: Save & Progression<br/>(Pending)"]
    P3 --> P5["Phase 5: Testing & Balance<br/>(Pending)"]
    P4 --> P5
    P5 --> P6["Phase 6: Deployment<br/>(Pending)"]
```

- **Phase 1 → Phase 2:** ต้องปิดจุด interactive choice ของการ์ดและปฏิกิริยาที่ตกหล่น (`HOL-20`, start-of-turn Foresight) ก่อนเชื่อมหน้าจอเกมจริง
- **Phase 2 → Phase 3 & Phase 4 (ทำคู่ขนานได้หลัง Game Flow ครบ):** เมื่อหน้าจอหลักทั้ง 7 หน้ามี state flow ครบแล้ว จึงใส่ระบบธีม Dark Fantasy + Responsive (Phase 3) และเชื่อม LocalStorage/Codex/Stats/Seal Unlock (Phase 4)
- **Phase 3 & 4 → Phase 5:** ทดสอบครบวงจรทั้งกฎการ์ด 260 ใบ, คอมโบ/สมดุล, E2E Desktop/Mobile และแยก bundle ก่อนปล่อยจริง
- **Phase 5 → Phase 6:** Production build ที่ผ่านทุกเกณฑ์จึง Deploy บน Vercel และตรวจ live environment

---

## 3. แผนการพัฒนาราย Phase

### Phase 1 — Core Game Engine
**เป้าหมาย:** ทำให้ Game Engine แม่นยำตาม GDD หัวข้อ 1–8 และ 11 แบบ 100% ทั้งโหมด Headless และโหมด Interactive UI

| ฟีเจอร์ / งานย่อย | สถานะ | ลำดับความสำคัญ | รายละเอียดงานที่ต้องทำ |
|---|---|---|---|
| 1.1 Card Catalog & Validation (260 ใบ) | **Completed** | P0 | ยืนยันความถูกต้อง 260 ใบ / 257 reward pool, ติดตามข้อสังเกตใน `DESIGN_ISSUES.md` |
| 1.2 Mana, HP, Keywords, Buff/Debuff & Caps | **Completed** | P0 | ครบทุกเพดาน (Mana 3–5/3/8, Hand 10, Bonus Draw 12, Retain 4, Power 5, Summon 3, Delay 4, Echo/Mirage 3, Recall 2, Heal 5/12) |
| 1.3 Random Card Acquisition & Seeded RNG | **Completed** | P0 | Foundation, Build-weighted (+0.25/ศาสตร์ max +1.25, +0.50 keyword ≥2), Open Random, Pity 4 ไฟต์, Reload stability |
| 1.4 ปิดช่องโหว่ปฏิกิริยา & กติกาขอบเขต | **In Progress** | P0 | เพิ่ม reaction hook ให้ `HOL-20 Litany of Mercy` (ตรวจฮิตศัตรูที่ Block ดูดอย่างน้อย 1 และกันได้ทั้งหมด → Bank 1 + Delay จั่ว 1 เมื่ออัปเกรด); ตรวจการทำงานของ `Trail Sandglass`, `Mercury Docket`, `ARC-12` ในโหมด interactive Foresight |
| 1.5 ระบบ Interactive Choice Engine | **In Progress** | P0 | ขยาย `pendingChoice` ให้รองรับการเลือกเป้ารองแบบ interactive สำหรับการ์ดที่เลือกใบในมือ (ทิ้ง/Exhaust/ลด Mana/Mirage), เลือกใบใน Discard (Recall), เลือก Death Record (Resurrect), เลือก Delay (Accelerate), เลือกประวัติเทิร์น (Echo), เลือกกระจาย Purify และเลือก 1 ใน 2 (`DRU-19`, `CHR-20`) |
| 1.6 Engine Verification Suite (Phase 1 Sign-off) | **In Progress** | P1 | เพิ่ม unit test ครอบคลุม Relic ทั้ง 17 ชิ้น, Power ทุกใบ (31 ใบ), และ edge cases ของทุก Keyword |

**Dependencies:** ไม่มี (เป็นฐานของทุก Phase)  
**เกณฑ์การทดสอบ (Exit Criteria):**
- `npm test` และ `npm run typecheck` ผ่าน 100%
- ทุกกรณีใน GDD หัวข้อ 11, ทุก Keyword (34 คำ), ทุก Relic (17 ชิ้น) และ `HOL-20` มี unit test ยืนยันผลตรงตาม GDD
- การ์ดที่ต้องเลือกเป้ารองสามารถหยุดเข้า `awaiting_choice` และ resume ผ่าน `resolvePendingChoice` ได้ครบโดยไม่พึ่ง auto-pick ในโหมดเล่นจริง

---

### Phase 2 — Complete Gameplay
**เป้าหมาย:** เปลี่ยนจาก Developer Test Harness เป็นเกมที่เล่นจบได้ตั้งแต่เริ่ม Run จนถึงชนะบอส Act III หรือแพ้ ครบทุกประเภทห้องตาม GDD

| ฟีเจอร์ / งานย่อย | สถานะ | ลำดับความสำคัญ | รายละเอียดงานที่ต้องทำ |
|---|---|---|---|
| 2.1 Main Menu | **Pending** | P0 | หน้าหลัก: New Run, Continue Run (เมื่อมีเซฟ), กรอก Custom Seed, เลือกระดับความยาก (Expedition / Seal I–V), ปุ่มเข้า Codex และ Stats |
| 2.2 Adventure Map (3 Act × 8 ด่าน) | **In Progress** | P0 | Engine สร้างแผนที่เสร็จแล้ว; สร้างหน้า Map UI แสดงโหนดและเส้นเชื่อม 8 ด่าน, ชื่อ Boss ประจำ Act, ชื่อ Elite ล่วงหน้า, แถบสถานะ Top Bar (HP, Gold, Deck Viewer, Relics, Act/Stage, Seed) |
| 2.3 Battle System Screen | **In Progress** | P0 | พัฒนา Battle UI จริงแทน Sandbox: กระดานศัตรูพร้อม Intent Preview + Status Tooltip, ช่อง Ally 3 ช่อง + ปุ่ม Focus, แผง Power/Delay/Death Record, มือการ์ด + ตัวเลือกเป้าหมาย (ลากหรือคลิกเลือกเป้า), Modal เลือกเป้ารอง (Foresight, Recall, Mirage, Echo, Discard, Retain, Purify, Binary Choice) |
| 2.4 Card Reward & Boss/Elite Relic Screen | **In Progress** | P0 | หน้าเลือกการ์ด 3 ใบหลังชนะ (เปิดดู Run Deck ประกอบการตัดสินใจได้), ปุ่มข้ามรับ 8 Gold (+5 Copper Purse), หน้าแจ้งรับ Elite Relic, หน้าเลือก Boss Relic 3 ชิ้นหลังบอส Act I–II |
| 2.5 Shop & Rest Site UI | **In Progress** | P0 | เชื่อม Shop UI จริงให้เลือกซื้อการ์ด/Relic, **เลือกการ์ดจาก Run Deck เพื่อถอด** (ปิดตัวเลือกเมื่อเด็คเหลือ 8 ใบ) และ**เลือกการ์ดจาก Run Deck เพื่ออัปเกรด** (แสดงเทียบ Effect ก่อน/หลังอัปเกรด); Rest Site ให้เลือก Heal (30%/25%) หรือเลือกการ์ดอัปเกรดฟรี |
| 2.6 Random Encounter Engine & UI (9 เหตุการณ์) | **Pending** | P0 | Implement logic และ UI ครบทั้ง 9 เหตุการณ์ตาม GDD หัวข้อ 8 (`Tallow Scribe`, `Lost Satchel`, `Broken Writ`, `Wellspring of Echoes`, `Blank Reliquary`, `Oath of Embers`, `Wayside Spring`, `Folded Letter`, `Broken Sigil`) พร้อมกฎ HP คงเหลือ ≥ 1, ปิดตัวเลือกเมื่อทรัพยากรไม่พอ และทางออกฟรีทุกเหตุการณ์ |
| 2.7 Boss Battle Flow & Run Result Screen | **In Progress** | P1 | แสดงแจ้งเตือนเปลี่ยน Phase II ของ Boss, หน้าเปลี่ยนผ่าน Act I→II→III, การ์ดปิดฉากหลังชนะบอส Act III และหน้า Run Result สรุปผล (Victory/Defeat, Act/Stage, Deck สุดท้าย, Relics, Seed, ปุ่มเล่น Seed เดิมซ้ำ / กลับ Main Menu) |

**Dependencies:** Phase 1 (ข้อ 1.4, 1.5)  
**เกณฑ์การทดสอบ (Exit Criteria):**
- ผู้เล่นสามารถเล่น Run เต็มตั้งแต่ Main Menu → Act I–III → ชนะบอส Act III หรือแพ้ที่ HP 0 ได้โดยไม่เจอปุ่มที่ใช้งานไม่ได้หรือค้างสถานะ
- ทุกห้อง 6 ประเภท (Normal, Elite, Boss, Shop, Rest, Encounter) ทำงานครบตามกติกา GDD และบันทึกผลลง RunState อย่างถูกต้อง
- ทดสอบกรณีพิเศษครบ: ถอดการ์ดจนเหลือ 8 ใบ (ปุ่มปิด), เงิน/HP ไม่พอใน Shop/Encounter (ปุ่มปิด), อัปเกรดการ์ดซ้ำไม่ได้, เปลี่ยน Act ไม่มี Heal อัตโนมัติ

---

### Phase 3 — UI/UX Design
**เป้าหมาย:** ยกระดับหน้าจอทั้งหมดเป็นธีม **Dark Fantasy** ที่ผสม **Skeuomorphic + Modern + Illustrative** มีเอกลักษณ์ครบ 13 ศาสตร์ และเล่นได้ลื่นทั้ง Desktop และ Mobile

| ฟีเจอร์ / งานย่อย | สถานะ | ลำดับความสำคัญ | รายละเอียดงานที่ต้องทำ |
|---|---|---|---|
| 3.1 Design System & Dark Fantasy Tokens | **Pending** | P0 | กำหนด CSS Variables / Tokens: โทนสีพื้นหลังหอคัมภีร์ (Obsidian/Slate/Aged Parchment/Antique Brass), Typography (Serif สำหรับหัวข้อ/ชื่อการ์ด + Sans-serif ภาษาไทยที่อ่านง่ายสำหรับ Effect), พื้นผิว Skeuomorphic (กรอบหนัง/โลหะ/ตราครั่ง) ผสม layout Modern ที่สะอาด |
| 3.2 Card Frame & 13 School Identities | **Pending** | P0 | ออกแบบกรอบการ์ดและสัญลักษณ์ประจำศาสตร์ทั้ง 12 ศาสตร์ + Neutral (สีหลัก, ลวดลายมุมกรอบ, ไอคอนศาสตร์แบบ SVG Illustrative), แยกความต่างของ Card Type (`Attack`/`Skill`/`Power`/`Summon`), อัญมณี Rarity (`Common`/`Uncommon`/`Rare`/`Legendary`), ป้ายอัปเกรด `+` สีทอง และกรอบโปร่งแสงสำหรับสำเนา `Mirage` |
| 3.3 Keyword Tooltips & Combat Readability | **Pending** | P1 | Hover/Tap Tooltip อธิบาย Keyword ทั้ง 34 คำและสถานะบนตัวผู้เล่น/ศัตรู/ยูนิต, แสดงตัวเลขดาเมจสุทธิหลังคำนวณ Force/Weak/Vulnerable/Freeze/Pressure แบบ real-time |
| 3.4 Responsive Desktop & Mobile Layout | **Pending** | P0 | รองรับ Desktop (`≥1024px`: กระดานกว้าง มือการ์ดเรียงพัด) และ Mobile (`375px–767px`: เลย์เอาต์แนวตั้ง/แนวนอนที่กดง่าย, แตะดูรายละเอียดการ์ดก่อนยืนยันเล่น, Bottom Sheet สำหรับดู Pile/Deck/Choice Modal) |
| 3.5 Micro-animations & Accessibility | **Pending** | P2 | แอนิเมชันเบา ๆ (เล่นการ์ด, ตัวเลขดาเมจ/Block ลอย, สั่นเมื่อโดนโจมตี, แสงเปลี่ยน Phase II บอส) พร้อมตัวเลือก `prefers-reduced-motion` |

**Dependencies:** Phase 2 (โครงสร้างหน้าจอครบทุก screen)  
**เกณฑ์การทดสอบ (Exit Criteria):**
- ข้อความภาษาไทยในทุกการ์ด (รวมการ์ดข้อความยาว เช่น `ARC-04`, `ELC-18`, `CHR-20`) อ่านชัดเจนไม่ล้นกรอบทั้งบน Desktop (1440×900) และ Mobile (390×844)
- แยกความต่างของทั้ง 13 ศาสตร์, 4 Rarity, การ์ดอัปเกรด `+` และสำเนา `Mirage` ได้ทันทีด้วยสายตา
- ผ่านการตรวจ contrast และ touch target (`≥44px`) บนหน้าจอมือถือ

---

### Phase 4 — Save & Progression
**เป้าหมาย:** เพิ่มความต่อเนื่องข้ามเซสชันด้วย LocalStorage ตามกติกา GDD หัวข้อ 5 (ไม่มีการปลดล็อกการ์ดเพิ่มพลังข้าม Run)

| ฟีเจอร์ / งานย่อย | สถานะ | ลำดับความสำคัญ | รายละเอียดงานที่ต้องทำ |
|---|---|---|---|
| 4.1 LocalStorage Run Auto-Save & Resume | **In Progress** | P0 | ต่อยอด `serializeRunState`/`deserializeRunState` ลง `localStorage` พร้อม schema version (`grimoire_active_run_v1`), auto-save ทุกจุดตัดสินใจ (เริ่มไฟต์, จบไฟต์, เปิดรางวัล, เข้าร้าน/เหตุการณ์) เพื่อป้องกัน Reload แล้วสุ่มใหม่ และจัดการ fallback หากข้อมูลเสียหาย |
| 4.2 Codex System | **Pending** | P1 | บันทึกประวัติใน `localStorage` (`grimoire_profile_v1`): การ์ดที่เคยพบ/เก็บ (260 ใบ), Relic ที่เคยพบ (17 ชิ้น), ศัตรูและบอสที่เคยชนะ (21 ชนิด) พร้อมหน้า Codex ค้นหา/กรองตามศาสตร์และสถานะการค้นพบ |
| 4.3 Play Statistics & Run History | **Pending** | P1 | บันทึกสถิติรวม (จำนวน Run, ชนะ/แพ้, อัตราชนะต่อ Seal, ศาสตร์ที่ใช้บ่อย, รอบเฉลี่ย) และประวัติ 20 Run ล่าสุด (Seed, Seal, ผลลัพธ์, เด็คสุดท้าย, ปุ่มคัดลอก/เล่น Seed ซ้ำ) |
| 4.4 Difficulty Unlock System (Seal I–V) | **Pending** | P0 | ระบบปลดล็อกทีละระดับ: ชนะ `Expedition` → ปลด `Seal I` → ... → `Seal V` (ปลดได้ทั้ง Seed สุ่มและ Seed ที่กรอกตาม GDD หัวข้อ 5) พร้อมแสดงคำอธิบายผลสะสมของแต่ละ Seal ใน Main Menu |

**Dependencies:** Phase 2 (Run State & Run Result), Phase 3 (สำหรับหน้าตา Codex/Stats)  
**เกณฑ์การทดสอบ (Exit Criteria):**
- รีเฟรชเบราว์เซอร์กลาง Reward/Shop/Map แล้วกด Continue ต้องได้ข้อเสนอการ์ด, สินค้าในร้าน, เด็ค, HP, Gold และ RNG state เดิม 100%
- ชนะบอส Act III ที่ Expedition แล้ว Seal I ปลดล็อกทันทีและคงอยู่หลังปิด-เปิดเบราว์เซอร์
- การ์ดทั้ง 257 ใบในกลุ่มรางวัลยังคงมีสิทธิ์ออกตั้งแต่ Run แรกโดยไม่ติดล็อกข้าม Run

---

### Phase 5 — Testing & Balance
**เป้าหมาย:** ยืนยันความถูกต้องของการ์ดทั้ง 260 ใบ, ทดสอบ Synergy/Combo, ตรวจ Balance จากข้อมูลจำลอง และปรับประสิทธิภาพก่อน Deploy

| ฟีเจอร์ / งานย่อย | สถานะ | ลำดับความสำคัญ | รายละเอียดงานที่ต้องทำ |
|---|---|---|---|
| 5.1 Full 260-Card Automated Test Matrix | **Pending** | P0 | เขียนชุดทดสอบครอบคลุมการ์ดครบ 260 ใบ (ทั้งรุ่นปกติและรุ่นอัปเกรด) เพื่อยืนยันว่าไม่มี runtime error, ค่าพลังตรงฐานข้อมูล, และเงื่อนไขเฉพาะใบทำงานถูกต้อง |
| 5.2 Combo, Synergy & Loop-Guardrail Verification | **Pending** | P1 | ทดสอบ Build ตัวอย่างจาก GDD หัวข้อ 10 (12 สายเดียว, 8 สองศาสตร์, 4 สามศาสตร์) และยืนยันขอบเขตป้องกันลูปทั้ง 9 ข้อใน GDD หัวข้อ 11 (Infinite Draw/Mana/Turns/Healing, Permanent CC, Summon Scaling, OTK, Copy/Recall Loop) |
| 5.3 Headless Balance Simulation & Tuning Report | **Pending** | P1 | สร้างสคริปต์จำลองไฟต์/Run เพื่อวัดค่าตามเป้าหมาย GDD หัวข้อ 11: จำนวนรอบ Normal (2–5), Elite (4–7), Boss (5–9), ขนาดเด็คจบ Run (14–22 ใบ), HP ที่เสียในห้องกลุ่มเทียบห้องเดี่ยว และสรุปรายงานก่อนปรับเลขใด ๆ |
| 5.4 Bug Fixing, E2E & Performance Optimization | **Pending** | P0 | แก้บั๊กจาก QA, แยก code-splitting ใน Vite (ลดขนาด main chunk ปัจจุบันที่ ~536 kB ให้ต่ำกว่า 500 kB โดยแยกข้อมูลการ์ด 260 ใบและหน้าจอ Codex/Run Result แบบ lazy load), ตรวจ responsiveness บน Desktop/Mobile |

**Dependencies:** Phase 1–4  
**เกณฑ์การทดสอบ (Exit Criteria):**
- ผ่าน 100% ของชุดทดสอบทั้งหมด (260 การ์ด, 17 Relics, 9 Encounters, GDD Section 11, Reward & Save Persistence)
- ไม่มี Critical/High bug ค้างในลูปการเล่นหลัก
- `npm run build` ไม่มี chunk warning เกินเกณฑ์ และใช้งานลื่นไหลบนทั้ง Desktop และ Mobile

---

### Phase 6 — Deployment
**เป้าหมาย:** นำ Grimoire ขึ้น Production บน Vercel อย่างเสถียรและตรวจสอบการใช้งานจริง

| ฟีเจอร์ / งานย่อย | สถานะ | ลำดับความสำคัญ | รายละเอียดงานที่ต้องทำ |
|---|---|---|---|
| 6.1 Production Build Preparation | **Pending** | P0 | ตรวจสอบ `package.json`, `vite.config.ts`, `index.html` (meta tags, title, viewport, favicon), ตั้งค่า `vercel.json` (หากใช้ client routing/headers), ตรวจ `npm run build` และ `npm run preview` |
| 6.2 Vercel Deployment | **Pending** | P0 | เชื่อมโปรเจกต์และ Deploy Preview บน Vercel ก่อน แล้ว Promote ขึ้น Production |
| 6.3 Live Smoke Test & Verification | **Pending** | P0 | ทดสอบบน URL จริงทั้ง Desktop และ Mobile: เริ่ม Run, สู้ไฟต์, รับรางวัล, รีเฟรชตรวจ LocalStorage, ตรวจ console/network errors และวัด Core Web Vitals / Lighthouse |

**Dependencies:** Phase 5  
**เกณฑ์การทดสอบ (Exit Criteria):**
- URL Production บน Vercel โหลดสำเร็จ (`HTTP 200`), ไม่มี console error หรือ broken asset
- เล่นจบได้อย่างน้อย 1 ไฟต์ + 1 รางวัล + ทดสอบ Reload Save บน Production จริงผ่านทั้ง Desktop และ Mobile

---

## 4. การแยกขอบเขต MVP vs Post-MVP (Future Enhancements)

### ขอบเขต MVP (v1.0 Launch — เป้าหมายหลักของแผน 6 Phase นี้)
- **Gameplay ครบวงจร:** Main Menu, Adventure Map 3 Act × 8 ด่าน, Battle System ครบทุกกติกา GDD และการ์ด 260 ใบ, Interactive Choice Modals, Card Reward (3 ช่อง + Pity + Build Weight), Shop, Rest Site, Random Encounter ครบ 9 เหตุการณ์, Boss Phase I/II & Boss Relics, Run Result
- **UI/UX:** ธีม Dark Fantasy (Skeuomorphic + Modern + Illustrative SVG motifs), เอกลักษณ์ 13 ศาสตร์, Keyword Tooltips, Responsive Desktop & Mobile
- **Save & Progression:** LocalStorage Auto-Save/Resume (กัน Reload รีสุ่ม), Codex, สถิติการเล่น, ปลดล็อกระดับความยาก Expedition → Seal V
- **Quality & Release:** ชุดทดสอบครบ 260 ใบ + Balance report เบื้องต้น + Production Deploy บน Vercel

### ฟีเจอร์ Post-MVP (พัฒนาภายหลังหลังเปิดตัว v1.0)
- **Custom Card Artwork (260 ภาพ):** ภาพประกอบเฉพาะใบเต็มรูปแบบสำหรับการ์ดทั้ง 260 ใบ และภาพศัตรู/บอสแบบวาดมือ
- **Audio & Full VFX:** เสียงประกอบการร่ายคาถาแยกตาม 12 ศาสตร์, ดนตรีประกอบแยกตาม Act/Boss และ particle effects
- **Interactive Tutorial / Guided First Fight:** โหมดสอนเล่นแบบ step-by-step สำหรับผู้เล่นใหม่
- **Cloud Save & Authentication:** ซิงค์ Codex/Run ข้ามอุปกรณ์ (เช่น Supabase)
- **Daily Seed Challenge & Leaderboard:** โหมด Seed ประจำวันและตารางคะแนน
- **Multi-language Toggle (TH / EN):** ระบบสลับภาษาไทย-อังกฤษทั้ง UI และฐานข้อมูลการ์ด

---

## 5. ข้อควรตัดสินใจก่อนเริ่มลงมือพัฒนา (Review Checklist)

1. **ความไม่สอดคล้องใน [DESIGN_ISSUES.md](file:///d:/Grimoire/DESIGN_ISSUES.md):** ยืนยันว่าจะยึดค่า `PYR-09 Thermal Fracture` จาก `Grimoire_Card_Database` (20 / อัปเกรด 26) ตามเดิมหรือไม่
2. **แนวทาง Phase 3 (Illustrative Assets ใน MVP):** ใช้ชุด SVG Crest/Sigil + CSS Texture สำหรับ 13 ศาสตร์และศัตรูใน MVP ก่อน แล้วค่อยเพิ่มภาพประกอบเต็มรูปแบบ 260 ใบใน Post-MVP หรือไม่
3. **ลำดับการเริ่มงานถัดไป:** หากอนุมัติแผนนี้ จะเริ่มลงมือจาก **Phase 1 (ข้อ 1.4–1.6: ปิด `HOL-20` + Interactive Choice Engine)** ต่อเนื่องไปยัง **Phase 2 (Encounter Engine & Complete Gameplay UI)** ทันที
