import { useState } from 'react';
import { getCardDef } from '../../engine/catalog.ts';
import { canPlayCard, createCombatState, endPlayerTurn, playCard } from '../../engine/combat.ts';
import { computeEnemyAttackHitDamage } from '../../engine/damage.ts';
import { createEnemyInstance } from '../../engine/enemies.ts';
import { createRngState } from '../../engine/rng.ts';
import type { CardInstance, CombatState } from '../../engine/types.ts';
import { GrimoireCard } from '../components/GrimoireCard.tsx';

interface TutorialScreenProps {
  onCompleteStartRun: () => void;
  onCompleteReturnMenu: () => void;
  onSkip: () => void;
}

interface TutorialStepMeta {
  step: number; // 1..14
  title: string;
  body: string;
  actionHint?: string;
  highlight?: 'hp' | 'mana' | 'intent' | 'hand' | 'end_turn' | 'enemy' | 'none';
  interactive: boolean;
}

const TUTORIAL_STEPS: TutorialStepMeta[] = [
  {
    step: 1,
    title: 'ยินดีต้อนรับสู่ Grimoire: Unbound',
    body: 'คุณคือจอมเวทผู้รวบรวมคาถาจาก 12 ศาสตร์เวทมนตร์เพื่อพิชิตหอคัมภีร์ 3 Act สนามฝึกนี้ใช้กติกาและการ์ดจริงของเกมโดยไม่กระทบข้อมูลเซฟของคุณ',
    highlight: 'none',
    interactive: false,
  },
  {
    step: 2,
    title: 'พลังชีวิต (HP) และเงื่อนไขการแพ้',
    body: 'แถบสีแดงใต้ตัวละครคือพลังชีวิต (HP) ของคุณ หาก HP ลดเหลือ 0 ระหว่างการต่อสู้จะแพ้ทันทีและจบ Run',
    highlight: 'hp',
    interactive: false,
  },
  {
    step: 3,
    title: 'มานา (Mana)',
    body: 'คริสตัลสีฟ้าคือ Mana ที่คุณใช้ร่ายการ์ดในแต่ละเทิร์น (เริ่มต้น 3 หน่วย) และจะเติมเต็มใหม่ทุกครั้งที่เริ่มเทิร์นถัดไป',
    highlight: 'mana',
    interactive: false,
  },
  {
    step: 4,
    title: 'เจตนาศัตรู (Enemy Intent)',
    body: 'ป้ายเหนือหัวศัตรูบอกล่วงหน้าว่าศัตรูจะทำอะไรในเฟสถัดไป ตอนนี้ Moss Sentry กำลังจะโจมตี 7 ดาเมจ',
    highlight: 'intent',
    interactive: false,
  },
  {
    step: 5,
    title: 'การอ่านการ์ดและคำอธิบาย Keyword',
    body: 'ตัวเลขมุมซ้ายบนคือค่าร่าย Mana ด้านล่างมีข้อความเอฟเฟกต์หลักและคำอธิบาย Keyword โดยตรงบนตัวการ์ดโดยไม่ต้องเอาเมาส์ชี้',
    highlight: 'hand',
    interactive: false,
  },
  {
    step: 6,
    title: 'ฝึกโจมตีจริง (Attack)',
    body: 'ลองคลิกการ์ดโจมตี "Rune Dart" (โจมตี 6) เพื่อโจมตี Moss Sentry',
    actionHint: 'คลิกการ์ด Rune Dart บนมือเพื่อโจมตีศัตรู',
    highlight: 'hand',
    interactive: true,
  },
  {
    step: 7,
    title: 'ฝึกป้องกัน (Defense / Block)',
    body: 'Moss Sentry กำลังจะโจมตี 7 ดาเมจ! คลิกการ์ด "Ward Sigil" เพื่อรับ Block 5 ช่วยซับความเสียหายก่อนเสีย HP',
    actionHint: 'คลิกการ์ด Ward Sigil บนมือเพื่อรับ Block 5',
    highlight: 'hand',
    interactive: true,
  },
  {
    step: 8,
    title: 'จบเทิร์น (End Turn)',
    body: 'เมื่อใช้ Mana หรือวางแผนครบแล้ว กดปุ่ม "End Turn" เพื่อดูศัตรูโจมตี (Block 5 จะกันไว้ เหลือเสีย HP เพียง 2) และเริ่มเทิร์นใหม่',
    actionHint: 'กดปุ่ม End Turn ด้านขวาล่าง',
    highlight: 'end_turn',
    interactive: true,
  },
  {
    step: 9,
    title: 'ทดลองใช้ Keyword (Burn)',
    body: 'คลิกการ์ด "Ember Stitch" เพื่อทำดาเมจและติดสถานะ Burn 3 ใส่ศัตรู — Burn จะเผา HP ศัตรูทะลุ Block ทุกต้นเฟสของมัน',
    actionHint: 'คลิกการ์ด Ember Stitch บนมือ',
    highlight: 'hand',
    interactive: true,
  },
  {
    step: 10,
    title: 'ทดลองทำ Combo (Copyable + Echo)',
    body: 'การเล่นตามลำดับช่วยเพิ่มพลังมหาศาล! ลองเล่น "Cipher Dart" (มีป้าย Copyable) แล้วตามด้วย "Second Reading" (Echo) เพื่อร่าย Cipher Dart ซ้ำฟรี!',
    actionHint: 'เล่น Cipher Dart ก่อน แล้วตามด้วย Second Reading',
    highlight: 'hand',
    interactive: true,
  },
  {
    step: 11,
    title: 'ปิดฉากศัตรู (Victory)',
    body: 'เยี่ยมมาก! ตอนนี้ใช้การ์ดโจมตีที่เหลือบนมือเพื่อกำจัด Moss Sentry ให้สำเร็จ',
    actionHint: 'เล่นการ์ดโจมตีเพื่อลด HP ของ Moss Sentry ให้เหลือ 0',
    highlight: 'enemy',
    interactive: true,
  },
  {
    step: 12,
    title: 'รางวัลหลังการต่อสู้ (Card Reward)',
    body: 'หลังชนะแต่ละไฟต์ คุณจะได้รับ Gold และข้อเสนอการ์ด 3 ใบ เลือก 1 ใบเข้าเด็ค หรือกด "ข้ามรางวัล (+8 Gold)" เพื่อรักษาความกระชับของเด็ค',
    highlight: 'none',
    interactive: false,
  },
  {
    step: 13,
    title: 'แผนที่หอคัมภีร์ (Adventure Map)',
    body: 'แต่ละ Act มี 8 ด่าน คุณเลือกเส้นทางได้เองระหว่าง Normal Battle, Elite (รับ Relic), Shop, Encounter, Rest Site (ด่าน 7) และ Boss (ด่าน 8)',
    highlight: 'none',
    interactive: false,
  },
  {
    step: 14,
    title: 'จบการฝึกฝนเรียบร้อย!',
    body: 'คุณพร้อมออกผจญภัยในหอคัมภีร์แล้ว สามารถเปิดคู่มือ How to Play (?) ได้ตลอดเวลาระหว่างเล่น หรือกลับมาฝึกซ้ำจากหน้า Main Menu',
    highlight: 'none',
    interactive: false,
  },
];

function makeTutCard(cardId: string, seq: number): CardInstance {
  return {
    instanceId: `tut_${seq}`,
    cardId,
    upgraded: false,
    temporary: false,
    tempCostDelta: 0,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  };
}

function createInitialTutorialCombat(): CombatState {
  const enemy = createEnemyInstance('moss_sentry', 'e_tut_1', 0, 0);
  enemy.hp = 26;
  enemy.maxHp = 26;

  // Create combat state and then set deterministic opening hand & draw pile
  const state = createCombatState({
    act: 1,
    fightIndexInAct: 1,
    roomType: 'Normal',
    seal: 0,
    playerHp: 64,
    playerMaxHp: 64,
    baseMana: 3,
    deck: [
      makeTutCard('NTR-01', 1),
      makeTutCard('NTR-02', 2),
      makeTutCard('NTR-01', 3),
      makeTutCard('NTR-02', 4),
      makeTutCard('NTR-03', 5),
    ],
    enemies: [enemy],
    relics: [],
    rng: createRngState('tutorial-deterministic-v1'),
    nextEntitySeq: 200,
  });

  // Deterministic Turn 1 Hand: Rune Dart, Ward Sigil, Rune Dart
  state.hand = [
    makeTutCard('NTR-01', 10),
    makeTutCard('NTR-02', 11),
    makeTutCard('NTR-01', 12),
  ];
  // Deterministic Turn 2 Draw Pile (drawn in exact order when Turn 2 starts):
  // Ember Stitch (PYR-01), Cipher Dart (ARC-01), Second Reading (ARC-09), Rune Dart x2
  state.drawPile = [
    makeTutCard('PYR-01', 20),
    makeTutCard('ARC-01', 21),
    makeTutCard('ARC-09', 22),
    makeTutCard('NTR-01', 23),
    makeTutCard('NTR-01', 24),
  ];
  state.discardPile = [];
  state.exhaustPile = [];
  state.player.mana = 3;
  state.player.baseMana = 3;
  return state;
}

function cloneCombat(c: CombatState): CombatState {
  return JSON.parse(JSON.stringify(c)) as CombatState;
}

export function TutorialScreen({
  onCompleteStartRun,
  onCompleteReturnMenu,
  onSkip,
}: TutorialScreenProps) {
  const [stepIdx, setStepIdx] = useState(0); // 0..13 -> Step 1..14
  const [combat, setCombat] = useState<CombatState>(() => createInitialTutorialCombat());
  const [snapshots, setSnapshots] = useState<Record<number, CombatState>>(() => ({
    0: createInitialTutorialCombat(),
  }));
  const [comboPlayedCipher, setComboPlayedCipher] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const meta = TUTORIAL_STEPS[stepIdx];
  const enemy = combat.enemies[0];
  const intentStep = enemy?.currentIntent.steps[0];
  const intentDamage =
    enemy && intentStep?.kind === 'attack'
      ? computeEnemyAttackHitDamage(combat, enemy, intentStep.damage, true, enemy.freeze).finalDamage
      : null;

  function goToStep(nextIdx: number, nextCombat?: CombatState) {
    const targetCombat = nextCombat ?? combat;
    setSnapshots((prev) => ({ ...prev, [nextIdx]: cloneCombat(targetCombat) }));
    if (nextCombat) setCombat(nextCombat);
    setStepIdx(nextIdx);
    setFeedback(null);
  }

  function handleBack() {
    if (stepIdx <= 0) return;
    const prevIdx = stepIdx - 1;
    const snap = snapshots[prevIdx];
    if (snap) {
      setCombat(cloneCombat(snap));
    }
    if (prevIdx < 9) setComboPlayedCipher(false);
    setStepIdx(prevIdx);
    setFeedback(null);
  }

  function handleRestart() {
    const fresh = createInitialTutorialCombat();
    setCombat(fresh);
    setSnapshots({ 0: cloneCombat(fresh) });
    setStepIdx(0);
    setComboPlayedCipher(false);
    setFeedback(null);
  }

  function handleTutorialCardClick(inst: CardInstance) {
    if (!meta.interactive) return;
    setFeedback(null);

    // Step 6 (idx 5): Must play Rune Dart (NTR-01)
    if (stepIdx === 5 && inst.cardId !== 'NTR-01') {
      setFeedback('ในขั้นตอนนี้ให้ลองคลิกการ์ด "Rune Dart" เพื่อโจมตีก่อนครับ');
      return;
    }
    // Step 7 (idx 6): Must play Ward Sigil (NTR-02)
    if (stepIdx === 6 && inst.cardId !== 'NTR-02') {
      setFeedback('ในขั้นตอนนี้ให้คลิกการ์ด "Ward Sigil" เพื่อรับ Block 5 ครับ');
      return;
    }
    // Step 9 (idx 8): Must play Ember Stitch (PYR-01)
    if (stepIdx === 8 && inst.cardId !== 'PYR-01') {
      setFeedback('ในขั้นตอนนี้ให้คลิกการ์ด "Ember Stitch" เพื่อทดลองติด Burn ครับ');
      return;
    }
    // Step 10 (idx 9): Play ARC-01 then ARC-09
    if (stepIdx === 9) {
      if (!comboPlayedCipher && inst.cardId !== 'ARC-01') {
        setFeedback('เริ่ม Combo ด้วยการคลิก "Cipher Dart" (Copyable) ก่อนครับ');
        return;
      }
      if (comboPlayedCipher && inst.cardId !== 'ARC-09') {
        setFeedback('เยี่ยม! ต่อไปคลิก "Second Reading" (Echo) เพื่อร่าย Cipher Dart ซ้ำครับ');
        return;
      }
    }

    const working = cloneCombat(combat);
    // Keep tutorial mana generous on Step 10/11 so the learner can never get stuck
    if ((stepIdx === 9 || stepIdx === 10) && working.player.mana < getCardDef(inst.cardId).manaCost) {
      working.player.mana = getCardDef(inst.cardId).manaCost;
    }

    const res = playCard(working, inst.instanceId, {
      targetEnemyId: working.enemies[0]?.enemyId,
    });
    if (!res.ok) {
      setFeedback(res.reason ?? 'ไม่สามารถเล่นการ์ดใบนี้ได้');
      return;
    }

    // Ensure player can never lose in tutorial
    if (working.player.hp < 10) working.player.hp = 10;

    if (stepIdx === 5) {
      goToStep(6, working);
    } else if (stepIdx === 6) {
      goToStep(7, working);
    } else if (stepIdx === 8) {
      // Give Mana 3 so Step 10 Combo (Cipher Dart 1 + Second Reading 1) always has plenty of Mana
      working.player.mana = Math.max(working.player.mana, 3);
      goToStep(9, working);
    } else if (stepIdx === 9) {
      if (!comboPlayedCipher && inst.cardId === 'ARC-01') {
        setComboPlayedCipher(true);
        setCombat(working);
        setFeedback('ดีมาก! ต่อไปคลิก "Second Reading" เพื่อใช้ Echo ร่าย Cipher Dart ซ้ำ!');
      } else if (inst.cardId === 'ARC-09') {
        if (working.phase === 'victory' || !working.enemies[0]?.alive) {
          goToStep(11, working);
        } else {
          // Make sure a finishing Rune Dart + Mana is available for Step 11
          working.player.mana = Math.max(working.player.mana, 2);
          if (!working.hand.some((c) => getCardDef(c.cardId).cardType === 'Attack')) {
            working.hand.push(makeTutCard('NTR-01', 90 + working.hand.length));
          }
          goToStep(10, working);
        }
      }
    } else if (stepIdx === 10) {
      if (working.phase === 'victory' || !working.enemies[0]?.alive) {
        goToStep(11, working);
      } else {
        // Keep supplying Rune Dart & Mana if enemy still has HP
        working.player.mana = Math.max(working.player.mana, 1);
        if (!working.hand.some((c) => getCardDef(c.cardId).cardType === 'Attack')) {
          working.hand.push(makeTutCard('NTR-01', 100 + working.hand.length));
        }
        setCombat(working);
        setFeedback('โจมตีอีกนิด! ศัตรูใกล้จะพ่ายแพ้แล้ว');
      }
    }
  }

  function handleTutorialEndTurn() {
    if (stepIdx !== 7) return;
    const working = cloneCombat(combat);
    endPlayerTurn(working);
    if (working.player.hp < 10) working.player.hp = 10;

    // Guarantee Turn 2 hand has Ember Stitch, Cipher Dart, Second Reading, Rune Dart
    const needed = ['PYR-01', 'ARC-01', 'ARC-09', 'NTR-01'];
    for (let i = 0; i < needed.length; i++) {
      if (!working.hand.some((c) => c.cardId === needed[i])) {
        working.hand.unshift(makeTutCard(needed[i], 50 + i));
      }
    }
    working.player.mana = 4;
    goToStep(8, working);
  }

  const rewardPreviewCards = [getCardDef('PYR-02'), getCardDef('ARC-02'), getCardDef('CHR-01')];
  const isSpecialView = stepIdx >= 11; // Steps 12, 13, 14

  return (
    <div
      className="battle-root"
      style={{ backgroundImage: "url('/art/bg-act1.jpg')" }}
    >
      <div className="battle-scrim" aria-hidden="true" />

      {/* Tutorial Top Bar */}
      <header className="run-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              color: 'var(--gold-burnished)',
              fontSize: 14,
              letterSpacing: '0.06em',
            }}
          >
            Interactive Tutorial • สนามฝึกซ้อม
          </span>
          <span className="hud-pill" style={{ color: '#eadcc0' }}>
            ขั้นตอน {meta.step} / {TUTORIAL_STEPS.length}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="g-btn" style={{ minHeight: 30, fontSize: 12 }} onClick={handleRestart}>
            Restart Tutorial
          </button>
          <button className="g-btn" style={{ minHeight: 30, fontSize: 12 }} onClick={onSkip}>
            Skip Tutorial
          </button>
        </div>
      </header>

      {/* Main Content Area: Steps 1-11 Combat Sandbox, Steps 12-14 Reward/Map/Complete */}
      {!isSpecialView ? (
        <>
          <main className="battle-stage" style={{ paddingTop: 14 }}>
            {/* Player Stand */}
            <section className="combatant-stand hero-stand">
              <div className="hero-figure">
                <img
                  src="/art/hero-mage.jpg"
                  alt="Archivist Mage"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: '50% 50% 42% 42% / 44% 44% 38% 38%',
                    maskImage: 'radial-gradient(ellipse 68% 74% at 50% 48%, black 46%, transparent 96%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 68% 74% at 50% 48%, black 46%, transparent 96%)',
                    display: 'block',
                  }}
                />
                {combat.player.block > 0 && (
                  <div className="hero-block-badge">
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 800, color: '#fff' }}>
                      {combat.player.block}
                    </span>
                  </div>
                )}
              </div>
              <div className="combatant-shadow" />

              <div className="hero-stats">
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 13.5, fontWeight: 700, color: 'var(--gold-burnished)', marginBottom: 4 }}>
                  Archivist Mage
                </div>
                <div className={`hp-track ${meta.highlight === 'hp' ? 'tut-highlight-ring' : ''}`}>
                  <div className="hp-fill" style={{ width: `${(combat.player.hp / combat.player.maxHp) * 100}%` }} />
                  <span className="hp-label">
                    {combat.player.hp} / {combat.player.maxHp}
                  </span>
                </div>
                <div
                  className={meta.highlight === 'mana' ? 'tut-highlight-ring' : ''}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8, padding: '2px 6px', borderRadius: 4 }}
                >
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 800, color: '#93c5fd' }}>
                    Mana {combat.player.mana}/{combat.player.baseMana}
                  </span>
                  <div style={{ display: 'flex', gap: 5 }}>
                    {Array.from({ length: Math.max(combat.player.baseMana, combat.player.mana) }).map((_, i) => (
                      <span
                        key={i}
                        style={{
                          width: 13,
                          height: 13,
                          transform: 'rotate(45deg)',
                          background: i < combat.player.mana ? '#3b82f6' : 'rgba(22,20,27,0.8)',
                          border: '1.5px solid var(--gold-burnished)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Center Coach Callout Card (positioned cleanly in center so it NEVER obscures HP, Intent, or Hand!) */}
            <section className="battle-center-col" style={{ justifyContent: 'center', paddingBottom: 0 }}>
              <div
                className="grimoire-panel grimoire-folio-corners"
                style={{ maxWidth: 420, width: '100%', padding: '16px 18px', textAlign: 'left', zIndex: 35 }}
              >
                <div style={{ fontSize: 10.5, letterSpacing: '0.16em', color: 'var(--gold-antique)', fontFamily: 'var(--font-display)', textTransform: 'uppercase' }}>
                  Step {meta.step} / {TUTORIAL_STEPS.length}
                </div>
                <h3 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)', color: 'var(--parchment-light)', fontSize: 17 }}>
                  {meta.title}
                </h3>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--parchment-mid)' }}>
                  {meta.body}
                </p>

                {meta.actionHint && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '6px 10px',
                      borderRadius: 2,
                      background: 'rgba(39, 50, 74, 0.72)',
                      border: '1px solid var(--gold-antique)',
                      color: '#eadcc0',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    ➜ {meta.actionHint}
                  </div>
                )}

                {feedback && (
                  <div style={{ marginTop: 8, fontSize: 12, color: '#fde68a', fontWeight: 600 }}>
                    {feedback}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 14 }}>
                  <button
                    className="g-btn"
                    style={{ minHeight: 32, padding: '4px 12px', fontSize: 12 }}
                    disabled={stepIdx === 0}
                    onClick={handleBack}
                  >
                    ← ย้อนกลับ
                  </button>
                  {!meta.interactive ? (
                    <button
                      className="g-btn g-btn-gold"
                      style={{ minHeight: 32, padding: '4px 14px', fontSize: 12.5 }}
                      onClick={() => goToStep(stepIdx + 1)}
                    >
                      ถัดไป →
                    </button>
                  ) : (
                    <span style={{ fontSize: 11.5, color: 'var(--gold-burnished)' }}>
                      ทำตามขั้นตอนเพื่อไปต่อ
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Enemy Stand */}
            <section className="enemies-row">
              {enemy && (
                <div className={`combatant-stand enemy-stand ${meta.highlight === 'enemy' ? 'tut-highlight-ring' : ''}`}>
                  {enemy.alive && (
                    <div
                      className={`enemy-intent-crest ${meta.highlight === 'intent' ? 'tut-highlight-ring' : ''}`}
                      style={{
                        background: intentDamage !== null ? 'rgba(98, 22, 22, 0.94)' : 'rgba(24, 42, 78, 0.94)',
                        border: intentDamage !== null ? '1px solid #dc5252' : '1px solid #60a5fa',
                        color: intentDamage !== null ? '#fde8e8' : '#dbeafe',
                      }}
                    >
                      {intentDamage !== null ? `โจมตี ${intentDamage}` : enemy.currentIntent.label}
                    </div>
                  )}
                  <div className="enemy-figure">
                    <img
                      src="/art/enemy-normal.jpg"
                      alt={enemy.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        borderRadius: '48% 48% 42% 42% / 44% 44% 38% 38%',
                        maskImage: 'radial-gradient(ellipse 66% 70% at 50% 48%, black 38%, transparent 94%)',
                        WebkitMaskImage: 'radial-gradient(ellipse 66% 70% at 50% 48%, black 38%, transparent 94%)',
                        display: 'block',
                      }}
                    />
                  </div>
                  <div className="combatant-shadow" />
                  <div style={{ width: '100%', marginTop: 4 }}>
                    <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13.5, color: 'var(--parchment-light)', marginBottom: 4 }}>
                      {enemy.name}
                    </div>
                    <div className="hp-track">
                      <div className="hp-fill" style={{ width: `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%` }} />
                      <span className="hp-label">
                        {enemy.hp} / {enemy.maxHp}
                        {enemy.block > 0 ? ` (+${enemy.block} Blk)` : ''}
                      </span>
                    </div>
                    {enemy.burn > 0 && (
                      <div style={{ textAlign: 'center', marginTop: 5 }}>
                        <span className="hud-pill" style={{ borderColor: '#fb923c', color: '#fdba74', fontSize: 11 }}>
                          🔥 Burn {enemy.burn}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          </main>

          {/* Bottom Dock */}
          <footer className="battle-bottom-dock">
            <div className="battle-piles-left">
              <div className="hud-pill" style={{ justifyContent: 'space-between', padding: '7px 12px' }}>
                <span>Draw</span>
                <strong style={{ color: 'var(--gold-burnished)' }}>{combat.drawPile.length}</strong>
              </div>
              <div className="hud-pill" style={{ justifyContent: 'space-between', padding: '7px 12px' }}>
                <span>Exhaust</span>
                <strong>{combat.exhaustPile.length}</strong>
              </div>
            </div>

            <div className={`hand-fan-wrap ${meta.highlight === 'hand' ? 'tut-highlight-ring' : ''}`}>
              {combat.hand.map((inst, idx) => {
                const check = canPlayCard(combat, inst.instanceId);
                return (
                  <div key={inst.instanceId} className="hand-card-anchor" style={{ zIndex: idx + 1 }}>
                    <div className="hand-card-mover">
                      <GrimoireCard
                        card={inst}
                        playable={meta.interactive ? check.ok || stepIdx >= 9 : true}
                        onClick={() => handleTutorialCardClick(inst)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="battle-piles-right">
              <button
                className={`g-btn g-btn-crimson battle-endturn-btn ${meta.highlight === 'end_turn' ? 'tut-highlight-ring' : ''}`}
                disabled={stepIdx !== 7}
                onClick={handleTutorialEndTurn}
              >
                End Turn
              </button>
              <div className="hud-pill" style={{ justifyContent: 'space-between', padding: '7px 12px' }}>
                <span>Discard</span>
                <strong style={{ color: 'var(--gold-burnished)' }}>{combat.discardPile.length}</strong>
              </div>
            </div>

            <div className="battle-mobile-bar">
              <span className="hud-pill">Draw {combat.drawPile.length}</span>
              <button
                className={`g-btn g-btn-crimson ${meta.highlight === 'end_turn' ? 'tut-highlight-ring' : ''}`}
                style={{ flex: 1, minHeight: 38 }}
                disabled={stepIdx !== 7}
                onClick={handleTutorialEndTurn}
              >
                End Turn
              </button>
              <span className="hud-pill">Disc {combat.discardPile.length}</span>
            </div>
          </footer>
        </>
      ) : (
        /* Steps 12 (Reward), 13 (Adventure Map), 14 (Complete) */
        <main
          style={{
            position: 'relative',
            zIndex: 4,
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px 16px',
            overflowY: 'auto',
          }}
        >
          <div className="grimoire-panel grimoire-folio-corners" style={{ maxWidth: 880, width: '100%', padding: '24px 26px', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: '0.2em', color: 'var(--gold-antique)', textTransform: 'uppercase' }}>
              Step {meta.step} / {TUTORIAL_STEPS.length}
            </div>
            <h2 style={{ margin: '6px 0 8px', fontFamily: 'var(--font-display)', color: 'var(--parchment-light)', fontSize: 26 }}>
              {meta.title}
            </h2>
            <p style={{ color: 'var(--parchment-mid)', fontSize: 14, maxWidth: 640, margin: '0 auto 20px', lineHeight: 1.6 }}>
              {meta.body}
            </p>

            {stepIdx === 11 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'center', marginBottom: 20 }}>
                {rewardPreviewCards.map((def) => (
                  <GrimoireCard key={def.cardId} card={def} size="sm" />
                ))}
              </div>
            )}

            {stepIdx === 12 && (
              <div className="htp-grid-3" style={{ textAlign: 'left', marginBottom: 20 }}>
                <div className="htp-mini-card">
                  <strong style={{ color: '#eadcc0' }}>⚔ Normal Battle</strong>
                  <span>รับ Gold + ข้อเสนอการ์ด 3 ใบ</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#f3d796' }}>♛ Elite Battle</strong>
                  <span>ท้าทายกว่า แต่รับ Standard Relic ถาวร</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#93c5fd' }}>⚖ Shop</strong>
                  <span>ซื้อการ์ด/Relic อัปเกรด หรือถอดการ์ด</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#d8b4fe' }}>👁 Encounter</strong>
                  <span>เหตุการณ์สุ่มพร้อมตัวเลือกแลกเปลี่ยน</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#6ee7b7' }}>🔥 Rest Site</strong>
                  <span>พักฟื้น HP หรืออัปเกรดการ์ดฟรีก่อนบอส</span>
                </div>
                <div className="htp-mini-card">
                  <strong style={{ color: '#fca5a5' }}>❖ Boss (ด่าน 8)</strong>
                  <span>บอสประจำ Act พร้อม Phase II และ Boss Relic</span>
                </div>
              </div>
            )}

            {stepIdx === 13 ? (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
                <button className="g-btn g-btn-gold" style={{ minHeight: 46, fontSize: 15 }} onClick={onCompleteStartRun}>
                  เริ่มการผจญภัยใหม่ (Start New Run) →
                </button>
                <button className="g-btn g-btn-arcane" style={{ minHeight: 46 }} onClick={onCompleteReturnMenu}>
                  กลับสู่หน้าหลัก (Main Menu)
                </button>
                <button className="g-btn" style={{ minHeight: 46 }} onClick={handleRestart}>
                  เล่น Tutorial ซ้ำ
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                <button className="g-btn" onClick={handleBack}>
                  ← ย้อนกลับ
                </button>
                <button className="g-btn g-btn-gold" onClick={() => goToStep(stepIdx + 1)}>
                  ถัดไป →
                </button>
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
