# Grimoire: Unbound — Fantasy Roguelike Deck Building Web Game

เกมการ์ดแนว **Dark High Fantasy Roguelike Deck Building** เล่นได้โดยตรงผ่านเว็บเบราว์เซอร์ พัฒนาตาม `Grimoire_GDD_v0.1.md` พร้อมการ์ดครบทั้ง **260 ใบ** จาก **12 ศาสตร์เวทมนตร์ + Neutral**

- **Live Production:** https://grimoire-unbound.vercel.app/
- **Repository:** https://github.com/Ratchanon-Thongpanao0/grimoire-unbound

## ฟีเจอร์หลัก (Pre-Submission Build)
- **Complete Gameplay Loop:** 3 Act × 8 ด่าน (Normal Battle, Elite Battle, Boss Battle Phase I/II, Shop, Rest Site, 9 Interactive Random Encounters, Card Rewards & Boss Relics)
- **260 Cards & Centralized Keyword Database:** คำอธิบาย Keyword แบบ Inline บนตัวการ์ดทุกใบ (ครบ 34 Card Keywords + 3 Core Mechanics)
- **How to Play (8-Chapter Grimoire Codex):** คู่มือผู้เริ่มต้นพร้อมสารบัญ, เปรียบเทียบการ์ดปกติ/อัปเกรด, คู่มือ 13 ศาสตร์เวท และสารานุกรม Keyword ค้นหาได้
- **14-Step Interactive Tutorial:** สนามฝึกซ้อมแยกจาก Run จริง ให้ทดลองโจมตี ป้องกัน ใช้ Keyword และทำ Combo จริง
- **Gothic Illuminated Grimoire UI:** รองรับ Desktop, Compact (`915×632`) และ Mobile (`390×844`) พร้อมระบบ Auto-save ผ่าน LocalStorage และ Local Test Harness ใต้ Developer Mode

## ความต้องการของระบบ
- Node.js LTS (ทดสอบบน `v24.21.0`) และ npm (`11.19.0`)

## การติดตั้งและคำสั่งใช้งาน

```bash
npm install
npm test
npm run typecheck
npm run build
npm run dev
```

- `npm test` — รันชุดทดสอบ Vitest ทั้งหมด (Catalog Validation, GDD Section 11 Combat Rules, Reward Engine & Run Persistence)
- `npm run typecheck` — ตรวจสอบ TypeScript ทั้งโปรเจกต์
- `npm run build` — Build โปรเจกต์ผ่าน Vite (`dist/`)
- `npm run dev` — เปิด Local Test Harness ในเบราว์เซอร์สำหรับทดสอบ Combat, Reward/Run, และ Card Catalog

## โครงสร้างโมดูล

- `src/data/Grimoire_Card_Database.json` — สำเนาฐานข้อมูลการ์ด 260 ใบโดยคงชื่อฟิลด์และข้อความต้นฉบับ
- `src/engine/types.ts` — Type definitions ของการ์ด, สถานะ, Combat, ศัตรู, รางวัล, แผนที่ และ Run State
- `src/engine/rng.ts` — Seeded PRNG (Mulberry32) แยก 7 streams (`map`, `enemy`, `encounter`, `shop`, `cardReward`, `relic`, `deckShuffle`)
- `src/engine/catalog.ts` — โหลด/ตรวจสอบความถูกต้องของการ์ด 260 ใบ และกลุ่มรางวัล 257 ใบ (ตัด NTR-01..NTR-03)
- `src/engine/enemies.ts` — ศัตรู Normal 9 ตัว, Elite 6 ตัว, Boss 6 ตัว (Phase I/II), ห้องสุ่ม Act I–III, Seal I–V, Pressure
- `src/engine/damage.ts` — สูตรดาเมจตาม GDD 3.3 (Force, Pressure, Weak ×0.75, Vulnerable ×1.5, ปัดลง, Freeze, Curse, Evasion, Block)
- `src/engine/relics.ts` — Relic มาตรฐาน 12 ชิ้น และ Boss Relic 5 ชิ้น
- `src/engine/combatPrimitives.ts` & `src/engine/combat.ts` — ลำดับเทิร์น 3.1, มือเปิด Act I ด่าน 1–2, Summon/Death Record/Focus, Delay/Accelerate, Echo/Mirage/Recall, Reactions
- `src/engine/effects/` — Effect resolver แยกตามศาสตร์ครบทั้ง **260/260** ใบ (`0` pending)
- `src/engine/rewards.ts` — ระบบสุ่มรางวัล 3 ช่อง (Foundation / Build-weighted / Open Random), Pity 4 ไฟต์, Skip +8 Gold, Display Shuffle
- `src/engine/run.ts` — Run State, ตัวสร้างแผนที่ 8 ด่านต่อ Act, Shop, Rest Site, Boss Relic และ Save/Reload Serialization
- `src/App.tsx` — หน้า Local Test Harness (Combat Harness, Reward & Run Harness, Card Catalog Inspector)
- `DESIGN_ISSUES.md` — บันทึกจุดที่แหล่งข้อมูล GDD กับ Card Database มีรายละเอียดต่างกัน

## สถานะสิ่งที่ใช้งานได้ vs Pending (สำหรับเฟสถัดไป)

### ใช้งานได้จริงและมี Unit Test รองรับ
- Card Catalog Import & Validation ครบ 260 ใบ (กลุ่มรางวัล 257 ใบ: Common 101, Uncommon 78, Rare 52, Legendary 26)
- Effect Resolver ครบ 260/260 ใบ พร้อมกติกาเพดานและลำดับปฏิกิริยาตาม GDD หัวข้อ 2–4
- Random Card Acquisition ตาม GDD หัวข้อ 6 (อัตราต่อช่อง, Foundation, Build Weighting, Pity 4 ไฟต์, ห้าม ID ซ้ำ, Skip +8 Gold, Seeded & Reload Persistence)
- Combat Turn Flow, Normal/Elite/Boss Intents, Seal I–V Scaling, Shop, Rest Site, Boss Relics และ Map Generation

### Pending (วางโครงไว้สำหรับเฟสถัดไป)
- **Encounter Interactive UI & Effects (9 เหตุการณ์):** ใน `src/engine/run.ts` มีข้อมูลและ `generateEncounterCardOffer()` เตรียมไว้แล้ว แต่ในหน้า Test Harness ยังแสดงเป็น `Encounter UI Pending Phase 2` พร้อมปุ่มออกโดยไม่เสียทรัพยากร
- **Codex & Meta-progression Persistence:** ยังไม่ได้ทำระบบบันทึกสถิติข้าม Run / ปลดล็อก Seal อัตโนมัติลง Storage ภายนอก (เลือก Seal ทดสอบได้จาก Harness โดยตรง)
- **Playtest & Balance Simulation:** ตัวเลขเป็นต้นแบบ v0.1 ยังไม่ได้รันสถิติอัตราชนะ/ความยาวไฟต์จำนวนมาก
