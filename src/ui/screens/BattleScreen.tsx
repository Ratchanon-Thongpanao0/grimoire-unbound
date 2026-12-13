import { useEffect, useRef, useState } from 'react';
import { getCardDef } from '../../engine/catalog.ts';
import {
  canPlayCard,
  endPlayerTurn,
  playCard,
  resolvePendingChoice,
  setFocusEnemy,
} from '../../engine/combat.ts';
import { computeEnemyAttackHitDamage } from '../../engine/damage.ts';
import { ENEMY_TEMPLATES } from '../../engine/enemies.ts';
import { getRelicDef } from '../../engine/relics.ts';
import type {
  CardInstance,
  CombatState,
  EnemyState,
  Keyword,
  PlayCardOptions,
  RunState,
} from '../../engine/types.ts';
import {
  buildCombatAnimationQueue,
  scaleDuration,
  type CombatAnimEvent,
} from '../animation/combatEvents.ts';
import {
  BossPhaseBanner,
  FloatingEventLabel,
  SchoolVfxBurst,
  TurnPhaseBanner,
} from '../animation/MagicVfx.tsx';
import { DeckViewerModal } from '../components/DeckViewerModal.tsx';
import { GrimoireCard } from '../components/GrimoireCard.tsx';
import { InfoTooltip, ModalFrame } from '../components/KeywordTooltip.tsx';
import type { GameSettings } from '../storage/runStorage.ts';
import { KEYWORD_DESCRIPTIONS } from '../theme/schools.ts';

interface BattleScreenProps {
  run: RunState;
  combat: CombatState;
  settings: GameSettings;
  onCombatChange: (nextCombat: CombatState) => void;
  onCombatComplete: (finalCombat: CombatState) => void;
  onOpenDeckViewer: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onReturnMenu: () => void;
}

function cloneCombat(c: CombatState): CombatState {
  return {
    ...c,
    player: {
      ...c.player,
      powerZone: [...c.player.powerZone],
      relicFlags: { ...c.player.relicFlags },
      realSpellsPlayedThisTurn: [...c.player.realSpellsPlayedThisTurn],
    },
    hand: [...c.hand],
    drawPile: [...c.drawPile],
    discardPile: [...c.discardPile],
    exhaustPile: [...c.exhaustPile],
    enemies: c.enemies.map((e) => ({ ...e })),
    allies: c.allies.map((u) => ({ ...u })),
    deathRecords: [...c.deathRecords],
    delayQueue: [...c.delayQueue],
    log: [...c.log],
  };
}

function cardNeedsEnemyTarget(cardId: string): boolean {
  const t = getCardDef(cardId).targetText;
  return (t.includes('ศัตรู 1') || t.includes('ศัตรู 2')) && cardId !== 'PYR-19';
}

function cardTargetsAnyEnemy(cardId: string): boolean {
  const def = getCardDef(cardId);
  const t = def.targetText;
  return (
    def.cardType === 'Attack' ||
    t.includes('ศัตรู')
  );
}

interface HandChoiceSpec {
  title: string;
  subtitle: string;
  optional: boolean;
  skipLabel?: string;
  realOnly: boolean;
}

function getHandChoiceSpec(cardId: string): HandChoiceSpec | null {
  switch (cardId) {
    case 'NTR-18':
      return {
        title: 'Emergency Lesson — เลือกการ์ดจริงเพื่อ Exhaust',
        subtitle: 'เลือกการ์ดจริงในมือ 1 ใบเพื่อ Exhaust แล้วจั่วการ์ดเพิ่ม หรือกดข้ามเพื่อรับเฉพาะ Block',
        optional: true,
        skipLabel: 'ข้าม (ไม่ Exhaust • รับเฉพาะ Block)',
        realOnly: true,
      };
    case 'ARC-04':
      return {
        title: 'Margin Note — เลือกทิ้งการ์ดจริงในมือ หรือข้ามเพื่อจั่ว 1 ใบ',
        subtitle: 'ทิ้งการ์ดจริง 1 ใบเพื่อจั่ว 2 ใบ (ถ้าเป็น Power ได้ Foresight ก่อนจั่ว) หรือไม่ทิ้งเพื่อจั่ว 1 ใบ',
        optional: true,
        skipLabel: 'ไม่ทิ้งการ์ด (จั่ว 1 ใบ)',
        realOnly: true,
      };
    case 'ARC-07':
    case 'ARC-11':
    case 'CHR-06':
    case 'CHR-10':
    case 'ILL-04':
    case 'ILL-07':
    case 'ILL-15':
    case 'NTR-16': {
      const def = getCardDef(cardId);
      return {
        title: `${def.name} — เลือกการ์ดเป้าหมายในมือ`,
        subtitle: def.effect,
        optional: false,
        realOnly: cardId === 'CHR-06' || cardId === 'CHR-10' || cardId === 'ILL-04' || cardId === 'ILL-07' || cardId === 'ILL-15',
      };
    }
    default:
      return null;
  }
}

function getEnemyPortrait(enemy: EnemyState): string {
  if (enemy.tier === 'Boss') return '/art/enemy-boss.jpg';
  if (enemy.tier === 'Elite') return '/art/enemy-elite.jpg';
  const id = enemy.templateId.toLowerCase();
  if (id.includes('wisp') || id.includes('wraith') || id.includes('phantom') || id.includes('specter')) {
    return '/art/enemy-wisp.jpg';
  }
  if (id.includes('cinder') || id.includes('mite') || id.includes('ember') || id.includes('hound')) {
    return '/art/enemy-mite.jpg';
  }
  if (id.includes('salt') || id.includes('blade') || id.includes('scribe') || id.includes('acolyte') || id.includes('raider')) {
    return '/art/enemy-raider.jpg';
  }
  return '/art/enemy-normal.jpg';
}

function formatIntent(combat: CombatState, enemy: EnemyState): { text: string; isAttack: boolean } {
  const parts: string[] = [];
  let freezeLeft = enemy.freeze;
  let isAttack = false;
  for (const step of enemy.currentIntent.steps) {
    if (step.kind === 'attack') {
      isAttack = true;
      const { finalDamage } = computeEnemyAttackHitDamage(combat, enemy, step.damage, true, freezeLeft);
      freezeLeft = false;
      parts.push(`${step.area ? 'AoE' : 'โจมตี'} ${finalDamage}${step.hits > 1 ? ` ×${step.hits}` : ''}`);
    } else if (step.kind === 'block') {
      parts.push(`Block ${step.amount}`);
    } else if (step.kind === 'force') {
      parts.push(`Force +${step.amount}`);
    } else if (step.kind === 'status') {
      parts.push(`${step.status} ${step.amount}`);
    } else if (step.kind === 'summon') {
      parts.push(`เรียก ${ENEMY_TEMPLATES[step.templateId]?.name ?? step.templateId}`);
    }
  }
  return { text: parts.join(' + '), isAttack };
}

function StatusTag({
  keyword,
  value,
  tone = 'neutral',
}: {
  keyword: Keyword;
  value: string | number;
  tone?: 'good' | 'bad' | 'warn' | 'neutral';
}) {
  const bg =
    tone === 'good'
      ? 'rgba(22, 78, 56, 0.85)'
      : tone === 'bad'
        ? 'rgba(110, 25, 25, 0.88)'
        : tone === 'warn'
          ? 'rgba(116, 74, 18, 0.88)'
          : 'rgba(26, 32, 46, 0.88)';
  const border =
    tone === 'good'
      ? '#34d399'
      : tone === 'bad'
        ? '#dc5252'
        : tone === 'warn'
          ? '#d9a441'
          : 'rgba(184, 148, 84, 0.45)';

  return (
    <InfoTooltip title={keyword} description={KEYWORD_DESCRIPTIONS[keyword]}>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          padding: '2px 6px',
          borderRadius: 2,
          background: bg,
          border: `1px solid ${border}`,
          fontSize: 10.5,
          fontWeight: 700,
          cursor: 'help',
        }}
      >
        {keyword} {value}
      </span>
    </InfoTooltip>
  );
}

export function BattleScreen({
  run,
  combat,
  settings,
  onCombatChange,
  onCombatComplete,
  onOpenDeckViewer,
  onOpenHowToPlay,
  onOpenSettings,
  onReturnMenu,
}: BattleScreenProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [mobilePreviewCard, setMobilePreviewCard] = useState<CardInstance | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [hoveredEnemyId, setHoveredEnemyId] = useState<string | null>(null);
  const [selectedAllyId, setSelectedAllyId] = useState<string | undefined>(undefined);
  const [payHpOpt, setPayHpOpt] = useState(true);
  const [showLog, setShowLog] = useState(false);
  const [inspectPile, setInspectPile] = useState<'draw' | 'discard' | 'exhaust' | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Smooth cursor-following card drag state
  const [dragState, setDragState] = useState<{
    cardId: string;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    active: boolean;
  } | null>(null);

  // Foresight / Retain / Hand-Choice interactive modals
  const [foresightBottom, setForesightBottom] = useState<string[]>([]);
  const [retainSelection, setRetainSelection] = useState<string[]>([]);
  const [handChoicePending, setHandChoicePending] = useState<{
    inst: CardInstance;
    targetEnemyId?: string;
    spec: HandChoiceSpec;
    eligibleCards: CardInstance[];
  } | null>(null);

  // Sequential Animation Queue & Pile Motion Cues
  const [isAnimating, setIsAnimating] = useState(false);
  const [activeAnim, setActiveAnim] = useState<CombatAnimEvent | null>(null);
  const [screenShaking, setScreenShaking] = useState(false);
  const [pilePulse, setPilePulse] = useState<'draw' | 'discard' | 'exhaust' | null>(null);

  function triggerPilePulse(before: CombatState, after: CombatState) {
    if (settings.reducedMotion || settings.animationSpeed === 'instant') return;
    if (after.exhaustPile.length > before.exhaustPile.length) {
      setPilePulse('exhaust');
    } else if (after.hand.length > before.hand.length || after.turn > before.turn) {
      setPilePulse('draw');
    } else if (after.discardPile.length > before.discardPile.length) {
      setPilePulse('discard');
    } else {
      return;
    }
    setTimeout(() => setPilePulse(null), 460);
  }

  const enemyRectsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const aliveEnemies = combat.enemies.filter((e) => e.alive);
  const selectedCard = selectedCardId
    ? combat.hand.find((c) => c.instanceId === selectedCardId) ?? null
    : null;
  const draggedCard =
    dragState?.active ? combat.hand.find((c) => c.instanceId === dragState.cardId) ?? null : null;

  async function playAnimationSequence(queue: CombatAnimEvent[], onDone: () => void) {
    if (queue.length === 0 || settings.animationSpeed === 'instant' || settings.reducedMotion) {
      onDone();
      return;
    }
    setIsAnimating(true);
    for (const ev of queue) {
      setActiveAnim(ev);
      if (ev.shake && settings.screenShake && !settings.reducedMotion) {
        setScreenShaking(true);
        setTimeout(() => setScreenShaking(false), 240);
      }
      const ms = scaleDuration(ev.durationMs, settings.animationSpeed, settings.reducedMotion);
      if (ms > 0) {
        await new Promise((r) => setTimeout(r, ms));
      }
    }
    setActiveAnim(null);
    setIsAnimating(false);
    onDone();
  }

  function executeCardPlay(
    inst: CardInstance,
    targetEnemyId?: string,
    overrideHandInstanceId?: string,
  ) {
    if (isAnimating || combat.phase !== 'player_turn') return;
    setErrorBanner(null);

    // If card requires/allows choosing another card in hand and none was chosen yet, open picker modal
    if (overrideHandInstanceId === undefined) {
      const spec = getHandChoiceSpec(inst.cardId);
      if (spec) {
        const eligibleCards = combat.hand.filter(
          (c) => c.instanceId !== inst.instanceId && (!spec.realOnly || !c.temporary),
        );
        if (eligibleCards.length > 0) {
          setSelectedCardId(null);
          setHandChoicePending({ inst, targetEnemyId, spec, eligibleCards });
          return;
        }
      }
    }

    const before = cloneCombat(combat);
    const working = cloneCombat(combat);
    const def = getCardDef(inst.cardId);

    const primaryEnemy =
      working.enemies.find((e) => e.enemyId === targetEnemyId && e.alive) ??
      working.enemies.find((e) => e.alive);
    const secondaryEnemy = working.enemies.find(
      (e) => e.alive && e.enemyId !== primaryEnemy?.enemyId,
    );

    const opts: PlayCardOptions = {
      targetEnemyId: primaryEnemy?.enemyId,
      secondaryEnemyId: secondaryEnemy?.enemyId,
      targetAllyId: selectedAllyId ?? working.allies[0]?.unitId,
      targetHandInstanceId: overrideHandInstanceId,
      payHp: payHpOpt,
      interactive: true,
    };

    const res = playCard(working, inst.instanceId, opts);
    if (!res.ok) {
      setErrorBanner(res.reason ?? 'ไม่สามารถเล่นการ์ดใบนี้ได้');
      setSelectedCardId(null);
      return;
    }

    setSelectedCardId(null);
    const isEnemyTargeted = cardTargetsAnyEnemy(inst.cardId);
    const queue = buildCombatAnimationQueue(before, working, {
      school: def.school,
      targetEnemyId: isEnemyTargeted ? primaryEnemy?.enemyId : undefined,
      cardName: def.name,
      isEnemyTargeted,
    });

    const finalState = cloneCombat(working);
    triggerPilePulse(before, finalState);
    onCombatChange(finalState);

    void playAnimationSequence(queue, () => {
      if (finalState.phase === 'victory' || finalState.phase === 'defeat') {
        onCombatComplete(finalState);
      }
    });
  }

  function handleEndTurnClick() {
    if (isAnimating || combat.phase !== 'player_turn') return;
    setErrorBanner(null);
    setSelectedCardId(null);

    const before = cloneCombat(combat);
    const working = cloneCombat(combat);
    endPlayerTurn(working);

    const queue = buildCombatAnimationQueue(before, working);
    const finalState = cloneCombat(working);
    triggerPilePulse(before, finalState);
    onCombatChange(finalState);

    void playAnimationSequence(queue, () => {
      if (finalState.phase === 'victory' || finalState.phase === 'defeat') {
        onCombatComplete(finalState);
      }
    });
  }

  // Escape cancels card targeting mode
  useEffect(() => {
    if (!selectedCardId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCardId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCardId]);

  // Smooth cursor-following pointer drag listeners
  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              curX: e.clientX,
              curY: e.clientY,
              active: prev.active || dist > 12,
            }
          : null,
      );

      let hitId: string | null = null;
      for (const [id, el] of enemyRectsRef.current.entries()) {
        const rect = el.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          hitId = id;
          break;
        }
      }
      setHoveredEnemyId(hitId);
    };

    const onUp = (e: PointerEvent) => {
      const card = combat.hand.find((c) => c.instanceId === dragState.cardId);
      if (dragState.active && card) {
        const needsTarget = cardNeedsEnemyTarget(card.cardId);
        let droppedEnemyId: string | undefined;
        for (const [id, el] of enemyRectsRef.current.entries()) {
          const rect = el.getBoundingClientRect();
          if (
            e.clientX >= rect.left &&
            e.clientX <= rect.right &&
            e.clientY >= rect.top &&
            e.clientY <= rect.bottom
          ) {
            droppedEnemyId = id;
            break;
          }
        }
        if (needsTarget && droppedEnemyId) {
          executeCardPlay(card, droppedEnemyId);
        } else if (!needsTarget && e.clientY < window.innerHeight - 250) {
          executeCardPlay(card, aliveEnemies[0]?.enemyId);
        }
      }
      setDragState(null);
      setHoveredEnemyId(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  // Painted Background per Act & Boss
  const bgUrl =
    combat.roomType === 'Boss'
      ? '/art/bg-boss.jpg'
      : combat.act === 1
        ? '/art/bg-act1.jpg'
        : combat.act === 2
          ? '/art/bg-act2.jpg'
          : '/art/bg-act3.jpg';

  const arenaTitle =
    combat.roomType === 'Boss'
      ? 'The Sealed Sanctum'
      : combat.act === 1
        ? 'Act I • Mossbound Cloister'
        : combat.act === 2
          ? 'Act II • Sunken Scriptorium'
          : 'Act III • Astral Sanctum';

  const hasOptionalPayHpInHand = combat.hand.some((c) =>
    getCardDef(c.cardId).keywords.includes('Pay HP'),
  );

  return (
    <div
      className={`battle-root ${screenShaking ? 'anim-screen-shake' : ''}`}
      style={{ backgroundImage: `url('${bgUrl}')` }}
    >
      <div className="battle-scrim" aria-hidden="true" />

      {/* ==================== TOP BAR (SLIM BRASS & TIMBER RAIL) ==================== */}
      <header className="run-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              color: 'var(--gold-burnished)',
              fontSize: 13.5,
              letterSpacing: '0.06em',
            }}
          >
            {arenaTitle}
          </span>
          <span className="hud-pill">Turn {combat.turn}</span>
          <span className="hud-pill" style={{ color: '#f3d796' }}>
            Gold {run.gold}
          </span>
          <span style={{ fontSize: 11.5, color: 'var(--parchment-mid)' }}>
            Spells {combat.player.realSpellsPlayedThisTurn.length} • Plays {combat.player.playedCardCountThisTurn}/16
          </span>
        </div>

        {/* Relic Strip */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {combat.relics.map((rid) => {
            const rel = getRelicDef(rid);
            return (
              <InfoTooltip key={rid} title={rel?.name ?? rid} description={rel?.effect ?? ''}>
                <span className="hud-pill" style={{ color: 'var(--gold-burnished)', cursor: 'help' }}>
                  ◆ {rel?.name ?? rid}
                </span>
              </InfoTooltip>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button className="g-btn" style={{ minHeight: 30, padding: '3px 10px', fontSize: 12 }} onClick={onOpenDeckViewer}>
            Deck ({run.deck.length})
          </button>
          <button
            className={`g-btn ${showLog ? 'g-btn-gold' : ''}`}
            style={{ minHeight: 30, padding: '3px 10px', fontSize: 12 }}
            onClick={() => setShowLog((v) => !v)}
          >
            Log ({combat.log.length})
          </button>
          <button
            className="g-btn g-btn-arcane"
            style={{ minHeight: 30, padding: '3px 9px', fontSize: 12 }}
            onClick={onOpenHowToPlay}
            title="คู่มือการเล่น (How to Play)"
            aria-label="Help: How to Play"
          >
            ?
          </button>
          <button className="g-btn" style={{ minHeight: 30, padding: '3px 10px', fontSize: 12 }} onClick={onOpenSettings}>
            Settings
          </button>
          <button className="g-btn" style={{ minHeight: 30, padding: '3px 10px', fontSize: 12 }} onClick={onReturnMenu}>
            Menu
          </button>
        </div>
      </header>

      {/* ==================== RPG BATTLEFIELD STAGE (NO DASHBOARD BOXES) ==================== */}
      <main className="battle-stage">
        {/* LEFT: PLAYER CHARACTER STANDING IN SCENE */}
        <section
          className={`combatant-stand hero-stand ${activeAnim?.kind === 'damage_player' ? 'anim-hit-shake' : ''}`}
        >
          {activeAnim &&
            activeAnim.targetId === 'player' &&
            activeAnim.school &&
            (activeAnim.kind === 'spell_cast' || activeAnim.kind === 'heal_player' || activeAnim.kind === 'block_gain') && (
              <SchoolVfxBurst school={activeAnim.school} />
            )}
          {activeAnim &&
            activeAnim.targetId === 'player' &&
            activeAnim.label &&
            activeAnim.kind !== 'spell_cast' && <FloatingEventLabel event={activeAnim} />}

          {/* Painted Archivist Mage Figure */}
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

            {/* Floating Block Shield Medallion */}
            {combat.player.block > 0 && (
              <InfoTooltip title="Block" description={KEYWORD_DESCRIPTIONS.Block}>
                <div className="hero-block-badge">
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 800, color: '#fff' }}>
                    {combat.player.block}
                  </span>
                </div>
              </InfoTooltip>
            )}
          </div>
          <div className="combatant-shadow" />

          {/* Grounded Name + HP Bar */}
          <div className="hero-stats">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: 4,
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: 'var(--gold-burnished)',
                  textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                }}
              >
                Archivist Mage
              </span>
              {combat.player.bankedMana > 0 && (
                <span style={{ fontSize: 11, color: '#93c5fd', fontWeight: 700 }}>
                  Bank +{combat.player.bankedMana}
                </span>
              )}
            </div>

            <div className="hp-track">
              <div
                className="hp-fill"
                style={{ width: `${Math.max(0, (combat.player.hp / combat.player.maxHp) * 100)}%` }}
              />
              <span className="hp-label">
                {combat.player.hp} / {combat.player.maxHp}
              </span>
            </div>

            {/* Mana Crystals Strip */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 13,
                  fontWeight: 800,
                  color: '#93c5fd',
                  textShadow: '0 2px 5px rgba(0,0,0,0.95)',
                }}
              >
                {combat.player.mana}/{combat.player.baseMana}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                {Array.from({ length: Math.max(combat.player.baseMana, combat.player.mana) }).map(
                  (_, idx) => {
                    const filled = idx < combat.player.mana;
                    return (
                      <span
                        key={idx}
                        style={{
                          width: 14,
                          height: 14,
                          transform: 'rotate(45deg)',
                          background: filled
                            ? 'linear-gradient(135deg, #8ec5fc 0%, #265196 100%)'
                            : 'rgba(18, 22, 34, 0.8)',
                          border: filled
                            ? '1.5px solid var(--gold-burnished)'
                            : '1px solid rgba(148, 163, 184, 0.35)',
                        }}
                      />
                    );
                  },
                )}
              </div>
            </div>

            {/* Player Statuses & Active Powers */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
              {combat.player.force > 0 && <StatusTag keyword="Force" value={combat.player.force} tone="good" />}
              {combat.player.evasion > 0 && <StatusTag keyword="Evasion" value={combat.player.evasion} tone="good" />}
              {combat.player.growth > 0 && <StatusTag keyword="Growth" value={combat.player.growth} tone="good" />}
              {combat.player.weak > 0 && <StatusTag keyword="Weak" value={combat.player.weak} tone="bad" />}
              {combat.player.vulnerable > 0 && (
                <StatusTag keyword="Vulnerable" value={combat.player.vulnerable} tone="bad" />
              )}
              {combat.player.burn > 0 && <StatusTag keyword="Burn" value={combat.player.burn} tone="bad" />}
              {combat.player.corruption > 0 && (
                <StatusTag keyword="Corruption" value={`${combat.player.corruption}/12`} tone="warn" />
              )}
              {combat.player.powerZone.map((pw) => (
                <InfoTooltip
                  key={pw.powerId}
                  title={`${pw.name}${pw.upgraded ? '+' : ''}`}
                  description={
                    pw.upgraded ? getCardDef(pw.cardId).upgradedEffect : getCardDef(pw.cardId).effect
                  }
                >
                  <span className="hud-pill" style={{ fontSize: 10, padding: '1px 6px', color: '#d8b4fe' }}>
                    ✦ {pw.name}
                    {pw.upgraded ? '+' : ''}
                  </span>
                </InfoTooltip>
              ))}
            </div>

            {hasOptionalPayHpInHand && (
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 6,
                  fontSize: 11,
                  color: '#fca5a5',
                  cursor: 'pointer',
                  textShadow: '0 1px 4px #000',
                }}
              >
                <input
                  type="checkbox"
                  checked={payHpOpt}
                  onChange={(e) => setPayHpOpt(e.target.checked)}
                />
                จ่าย HP ทางเลือก (Blood Magic)
              </label>
            )}
          </div>
        </section>

        {/* CENTER: SUMMON FAMILIARS, DELAYS & CONTEXT PROMPTS */}
        <section className="battle-center-col">
          {errorBanner && (
            <div
              style={{
                padding: '6px 14px',
                borderRadius: 3,
                background: 'rgba(110, 22, 22, 0.94)',
                border: '1px solid #dc5252',
                color: '#fde8e8',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {errorBanner}
            </div>
          )}

          {selectedCard && cardNeedsEnemyTarget(selectedCard.cardId) && (
            <div
              style={{
                padding: '5px 14px',
                borderRadius: 3,
                background: 'rgba(22, 18, 12, 0.92)',
                border: '1px solid var(--gold-burnished)',
                color: '#f3d796',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              คลิกเลือกศัตรูเพื่อร่าย {getCardDef(selectedCard.cardId).name} • กด Esc เพื่อยกเลิก
            </div>
          )}

          {/* Active Delay Runes */}
          {combat.delayQueue.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
              {combat.delayQueue.map((d) => (
                <InfoTooltip
                  key={d.delayId}
                  title={`Delay: ${getCardDef(d.sourceCardId).name}`}
                  description={getCardDef(d.sourceCardId).effect}
                >
                  <span className="hud-pill" style={{ fontSize: 11, color: '#e8cf97' }}>
                    ⏳ {getCardDef(d.sourceCardId).name} (
                    {d.timing === 'start_of_turn' ? `T-${d.turnsRemaining}` : 'จบเทิร์น'})
                  </span>
                </InfoTooltip>
              ))}
            </div>
          )}

          {/* Grounded Summon Floor Runestones (3 Slots — subtle when empty) */}
          {(combat.allies.length > 0 || combat.deathRecords.length > 0) && (
            <div style={{ fontSize: 10.5, color: 'var(--parchment-mid)', textShadow: '0 1px 4px #000' }}>
              Allies {combat.allies.length}/3 • Death Records {combat.deathRecords.length}/6
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            {[0, 1, 2].map((slotIdx) => {
              const unit = combat.allies[slotIdx];
              if (!unit) {
                return (
                  <div
                    key={slotIdx}
                    style={{
                      width: 82,
                      height: 22,
                      borderRadius: '50%',
                      border: '1px dashed rgba(184, 148, 84, 0.25)',
                      background: 'rgba(8, 10, 16, 0.3)',
                    }}
                    title={`Summon Slot ${slotIdx + 1} (ว่าง)`}
                  />
                );
              }
              const isSelectedAlly = selectedAllyId === unit.unitId;
              return (
                <div
                  key={unit.unitId}
                  className="anim-summon-rise"
                  onClick={() => setSelectedAllyId(unit.unitId)}
                  style={{
                    width: 112,
                    padding: '7px 8px',
                    borderRadius: 4,
                    background: 'rgba(13, 28, 28, 0.92)',
                    border: isSelectedAlly
                      ? '1.5px solid var(--gold-burnished)'
                      : '1px solid rgba(45, 160, 145, 0.65)',
                    boxShadow: '0 8px 18px rgba(0,0,0,0.7)',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#99f6e4' }}>{unit.name}</div>
                  <div style={{ fontSize: 11, marginTop: 2 }}>
                    ATK <strong>{unit.atk}</strong> • HP{' '}
                    <strong>
                      {unit.hp}/{unit.maxHp}
                    </strong>
                  </div>
                  {(unit.block > 0 || unit.hasInnateGuard || unit.tempGuardThisRound) && (
                    <div style={{ fontSize: 10, marginTop: 2, color: '#f3d796' }}>
                      {unit.block > 0 ? `Blk ${unit.block} ` : ''}
                      {unit.hasInnateGuard || unit.tempGuardThisRound ? 'GUARD' : ''}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* RIGHT: ENEMIES / BOSS STANDING IN SCENE */}
        <section className="enemies-row">
          {combat.enemies.map((enemy) => {
            const intent = formatIntent(combat, enemy);
            const isTargetingActive =
              enemy.alive &&
              ((selectedCard && cardNeedsEnemyTarget(selectedCard.cardId)) ||
                (draggedCard && cardNeedsEnemyTarget(draggedCard.cardId)));
            const isHoveredTarget = isTargetingActive && hoveredEnemyId === enemy.enemyId;
            const isFocused = combat.focusEnemyId === enemy.enemyId;
            const isHitNow =
              activeAnim &&
              activeAnim.targetId === enemy.enemyId &&
              (activeAnim.kind === 'damage_enemy' || activeAnim.kind === 'chain_hit');

            const enemyImg = getEnemyPortrait(enemy);

            return (
              <div
                key={enemy.enemyId}
                ref={(el) => {
                  if (el) enemyRectsRef.current.set(enemy.enemyId, el);
                  else enemyRectsRef.current.delete(enemy.enemyId);
                }}
                onMouseEnter={() => enemy.alive && setHoveredEnemyId(enemy.enemyId)}
                onMouseLeave={() => setHoveredEnemyId((cur) => (cur === enemy.enemyId ? null : cur))}
                onClick={() => {
                  if (!enemy.alive) return;
                  if (selectedCard) {
                    executeCardPlay(selectedCard, enemy.enemyId);
                  }
                }}
                className={`combatant-stand ${enemy.tier === 'Boss' ? 'enemy-stand-boss' : 'enemy-stand'} ${isHitNow ? 'anim-hit-shake' : ''}`}
                style={{
                  opacity: enemy.alive ? 1 : 0.25,
                  cursor: enemy.alive && isTargetingActive ? 'crosshair' : 'default',
                  transition: 'opacity 280ms ease',
                }}
              >
                {/* Floating Enemy Intent Crest */}
                {enemy.alive && (
                  <div
                    className="enemy-intent-crest"
                    style={{
                      background: intent.isAttack
                        ? 'rgba(98, 22, 22, 0.94)'
                        : 'rgba(24, 42, 78, 0.94)',
                      border: intent.isAttack
                        ? '1px solid #dc5252'
                        : '1px solid #60a5fa',
                      color: intent.isAttack ? '#fde8e8' : '#dbeafe',
                    }}
                  >
                    {intent.text}
                    {enemy.tier === 'Boss' ? ` • P${enemy.phase}` : ''}
                  </div>
                )}

                {/* Painted Enemy / Boss Figure (soft feathered blend, no rectangular edge) */}
                <div className={enemy.tier === 'Boss' ? 'enemy-figure-boss' : 'enemy-figure'}>
                  <img
                    src={enemyImg}
                    alt={enemy.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: '48% 48% 42% 42% / 44% 44% 38% 38%',
                      maskImage: 'radial-gradient(ellipse 66% 70% at 50% 48%, black 38%, transparent 94%)',
                      WebkitMaskImage: 'radial-gradient(ellipse 66% 70% at 50% 48%, black 38%, transparent 94%)',
                      display: 'block',
                      filter: isHoveredTarget ? 'brightness(1.22)' : 'none',
                    }}
                  />

                  {/* Crisp Target Lock Reticle when Aimed */}
                  {isHoveredTarget && (
                    <svg
                      viewBox="0 0 160 160"
                      style={{
                        position: 'absolute',
                        inset: 10,
                        width: 'calc(100% - 20px)',
                        height: 'calc(100% - 20px)',
                        pointerEvents: 'none',
                      }}
                      aria-hidden="true"
                    >
                      <circle cx="80" cy="80" r="64" fill="none" stroke="#f3d796" strokeWidth="2.5" strokeDasharray="12 8" />
                      <path d="M80 4 V24 M80 136 V156 M4 80 H24 M136 80 H156" stroke="#f3d796" strokeWidth="2.5" />
                    </svg>
                  )}

                  {/* VFX & Damage Popups */}
                  {activeAnim &&
                    activeAnim.targetId === enemy.enemyId &&
                    activeAnim.school &&
                    (activeAnim.kind === 'spell_cast' || activeAnim.kind === 'chain_hit') && (
                      <SchoolVfxBurst school={activeAnim.school} />
                    )}
                  {activeAnim &&
                    activeAnim.targetId === enemy.enemyId &&
                    activeAnim.label &&
                    activeAnim.kind !== 'spell_cast' && <FloatingEventLabel event={activeAnim} />}
                </div>
                <div className="combatant-shadow" />

                {/* Enemy Name, HP Bar & Statuses */}
                <div style={{ width: '100%', marginTop: 4 }}>
                  <div
                    style={{
                      textAlign: 'center',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: enemy.tier === 'Boss' ? 15 : 13,
                      color: 'var(--parchment-light)',
                      textShadow: '0 2px 6px #000',
                      marginBottom: 4,
                    }}
                  >
                    {enemy.name}
                  </div>
                  <div className="hp-track">
                    <div
                      className="hp-fill"
                      style={{ width: `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%` }}
                    />
                    <span className="hp-label">
                      {enemy.hp} / {enemy.maxHp}
                      {enemy.block > 0 ? ` (+${enemy.block} Blk)` : ''}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'center', marginTop: 6, minHeight: 20 }}>
                    {enemy.burn > 0 && <StatusTag keyword="Burn" value={enemy.burn} tone="bad" />}
                    {enemy.chill > 0 && <StatusTag keyword="Chill" value={enemy.chill} tone="neutral" />}
                    {enemy.freeze && <StatusTag keyword="Freeze" value="!" tone="good" />}
                    {enemy.freezeRestNextTurn && (
                      <span className="hud-pill" style={{ fontSize: 10, padding: '1px 5px' }}>
                        Freeze Rest
                      </span>
                    )}
                    {enemy.weak > 0 && <StatusTag keyword="Weak" value={enemy.weak} tone="good" />}
                    {enemy.vulnerable > 0 && (
                      <StatusTag keyword="Vulnerable" value={enemy.vulnerable} tone="warn" />
                    )}
                    {enemy.curse > 0 && <StatusTag keyword="Curse" value={enemy.curse} tone="bad" />}
                    {enemy.doom > 0 && <StatusTag keyword="Doom" value={`${enemy.doom}/12`} tone="bad" />}
                    {enemy.force > 0 && <StatusTag keyword="Force" value={`+${enemy.force}`} tone="bad" />}
                  </div>

                  {enemy.alive && aliveEnemies.length > 1 && (
                    <div style={{ textAlign: 'center', marginTop: 4 }}>
                      <InfoTooltip
                        title="Focus Target (Summon)"
                        description="กำหนดเป้าหมายหลักให้ Summon ทุกตัวโจมตีศัตรูนี้ก่อนเมื่อจบเทิร์น"
                      >
                        <button
                          className={`g-btn ${isFocused ? 'g-btn-gold' : ''}`}
                          style={{ minHeight: 24, padding: '2px 9px', fontSize: 10.5 }}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            const w = cloneCombat(combat);
                            setFocusEnemy(w, enemy.enemyId);
                            onCombatChange(w);
                          }}
                        >
                          {isFocused ? '★ Focused' : 'Focus'}
                        </button>
                      </InfoTooltip>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </main>

      {/* ==================== BOTTOM DOCK: PILES + STABLE CURVED HAND FAN + END TURN ==================== */}
      <footer className="battle-bottom-dock">
        {/* Left: Draw & Exhaust Stacks (Desktop / Tablet) */}
        <div className="battle-piles-left">
          <button
            className={`g-btn ${pilePulse === 'draw' ? 'anim-pile-draw' : ''}`}
            style={{ justifyContent: 'space-between', padding: '7px 12px' }}
            onClick={() => setInspectPile('draw')}
          >
            <span>Draw</span>
            <strong style={{ color: 'var(--gold-burnished)' }}>{combat.drawPile.length}</strong>
          </button>
          <button
            className={`g-btn ${pilePulse === 'exhaust' ? 'anim-pile-discard' : ''}`}
            style={{ justifyContent: 'space-between', padding: '7px 12px', fontSize: 12 }}
            onClick={() => setInspectPile('exhaust')}
          >
            <span>Exhaust</span>
            <strong>{combat.exhaustPile.length}</strong>
          </button>
        </div>

        {/* Center: Stable Curved Hand Fan (Stationary Anchor + Smooth Mover = Zero Flicker/Shake!) */}
        <div className="hand-fan-wrap">
          {combat.hand.map((inst, idx) => {
            const total = combat.hand.length;
            const mid = (total - 1) / 2;
            const offset = idx - mid;
            const angle = total > 1 ? offset * Math.min(3.8, 20 / total) : 0;
            const archY = Math.abs(offset) * Math.abs(offset) * 3.2;

            const playableCheck = canPlayCard(combat, inst.instanceId);
            const isSelected = selectedCardId === inst.instanceId;
            const isHovered = hoveredCardId === inst.instanceId && !dragState?.active;
            const isDraggingThis = dragState?.cardId === inst.instanceId && dragState.active;

            return (
              <div
                key={inst.instanceId}
                className={`hand-card-anchor ${isSelected || isHovered ? 'is-active' : ''}`}
                style={{ zIndex: idx + 1 }}
                onMouseEnter={() => !dragState?.active && setHoveredCardId(inst.instanceId)}
                onMouseLeave={() => setHoveredCardId((cur) => (cur === inst.instanceId ? null : cur))}
              >
                <div
                  className="hand-card-mover"
                  style={{
                    opacity: isDraggingThis ? 0.22 : 1,
                    transform: isSelected
                      ? 'translateY(-30px) scale(1.08) rotate(0deg)'
                      : isHovered
                        ? 'translateY(-24px) scale(1.07) rotate(0deg)'
                        : `translateY(${archY}px) rotate(${angle}deg)`,
                  }}
                >
                  <GrimoireCard
                    card={inst}
                    selected={isSelected}
                    playable={playableCheck.ok && !isAnimating}
                    disabledReason={playableCheck.reason}
                    showDisabledReason={isHovered || isSelected}
                    onPointerDown={(e) => {
                      if (!playableCheck.ok || isAnimating) return;
                      setDragState({
                        cardId: inst.instanceId,
                        startX: e.clientX,
                        startY: e.clientY,
                        curX: e.clientX,
                        curY: e.clientY,
                        active: false,
                      });
                    }}
                    onClick={() => {
                      // On narrow mobile screens, tap opens Card Preview first to prevent accidental casts
                      if (typeof window !== 'undefined' && window.innerWidth <= 639) {
                        setMobilePreviewCard(inst);
                        return;
                      }
                      if (!playableCheck.ok || isAnimating) {
                        if (playableCheck.reason) setErrorBanner(playableCheck.reason);
                        return;
                      }
                      const needsTarget = cardNeedsEnemyTarget(inst.cardId);
                      if (needsTarget && aliveEnemies.length > 1) {
                        setSelectedCardId((cur) => (cur === inst.instanceId ? null : inst.instanceId));
                      } else {
                        executeCardPlay(inst, aliveEnemies[0]?.enemyId);
                      }
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: End Turn Wax-Seal Button & Discard (Desktop / Tablet) */}
        <div className="battle-piles-right">
          <button
            className="g-btn g-btn-crimson battle-endturn-btn"
            disabled={combat.phase !== 'player_turn' || isAnimating}
            onClick={handleEndTurnClick}
          >
            End Turn
          </button>
          <button
            className={`g-btn ${pilePulse === 'discard' ? 'anim-pile-discard' : ''}`}
            style={{ justifyContent: 'space-between', padding: '7px 12px' }}
            onClick={() => setInspectPile('discard')}
          >
            <span>Discard</span>
            <strong style={{ color: 'var(--gold-burnished)' }}>{combat.discardPile.length}</strong>
          </button>
        </div>

        {/* Mobile Compact Action Bar (Pinned under hand on <= 639px) */}
        <div className="battle-mobile-bar">
          <button
            className="g-btn"
            style={{ minHeight: 38, padding: '4px 8px', fontSize: 11.5 }}
            onClick={() => setInspectPile('draw')}
          >
            Draw <strong style={{ color: 'var(--gold-burnished)' }}>{combat.drawPile.length}</strong>
          </button>
          <button
            className="g-btn"
            style={{ minHeight: 38, padding: '4px 8px', fontSize: 11.5 }}
            onClick={() => setInspectPile('exhaust')}
          >
            Exh <strong>{combat.exhaustPile.length}</strong>
          </button>
          <button
            className="g-btn g-btn-crimson"
            style={{
              flex: 1,
              minHeight: 38,
              fontFamily: 'var(--font-display)',
              fontSize: 13.5,
              letterSpacing: '0.07em',
            }}
            disabled={combat.phase !== 'player_turn' || isAnimating}
            onClick={handleEndTurnClick}
          >
            End Turn
          </button>
          <button
            className="g-btn"
            style={{ minHeight: 38, padding: '4px 8px', fontSize: 11.5 }}
            onClick={() => setInspectPile('discard')}
          >
            Disc <strong style={{ color: 'var(--gold-burnished)' }}>{combat.discardPile.length}</strong>
          </button>
        </div>
      </footer>

      {/* ==================== SMOOTH CURSOR-FOLLOWING DRAGGED CARD + AIMING BEAM ==================== */}
      {draggedCard && dragState && (
        <>
          {cardNeedsEnemyTarget(draggedCard.cardId) ? (
            <svg
              style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 72 }}
              aria-hidden="true"
            >
              <defs>
                <marker id="aimArrow" markerWidth="10" markerHeight="10" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L9,3 z" fill="#f3d796" />
                </marker>
              </defs>
              <path
                d={`M ${dragState.startX} ${dragState.startY} Q ${(dragState.startX + dragState.curX) / 2} ${Math.min(dragState.startY, dragState.curY) - 90} ${dragState.curX} ${dragState.curY}`}
                fill="none"
                stroke="#f3d796"
                strokeWidth="3"
                strokeDasharray="8 6"
                markerEnd="url(#aimArrow)"
              />
            </svg>
          ) : null}

          <div
            style={{
              position: 'fixed',
              left: dragState.curX,
              top: dragState.curY,
              transform: 'translate(-50%, -50%) scale(0.92)',
              pointerEvents: 'none',
              zIndex: 68,
            }}
          >
            <GrimoireCard card={draggedCard} selected />
          </div>
        </>
      )}

      {/* ==================== BOSS PHASE II & TURN PHASE BANNERS ==================== */}
      <BossPhaseBanner activeEvent={activeAnim} />
      <TurnPhaseBanner activeEvent={activeAnim} />

      {/* ==================== COLLAPSIBLE COMBAT LOG ==================== */}
      {showLog && (
        <aside
          className="grimoire-panel"
          style={{
            position: 'fixed',
            top: 56,
            right: 16,
            width: 310,
            maxHeight: '58vh',
            padding: 12,
            zIndex: 65,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontFamily: 'var(--font-display)', color: 'var(--gold-burnished)' }}>
              Combat Log
            </strong>
            <button className="g-btn" style={{ minHeight: 26, padding: '2px 8px', fontSize: 11 }} onClick={() => setShowLog(false)}>
              ซ่อน
            </button>
          </div>
          <div
            style={{
              overflowY: 'auto',
              fontSize: 12,
              lineHeight: 1.5,
              color: 'var(--parchment-mid)',
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
            }}
          >
            {combat.log.slice(-50).map((line, idx) => (
              <div key={idx}>{line}</div>
            ))}
          </div>
        </aside>
      )}

      {/* ==================== FORESIGHT & RETAIN MODALS (STATIC, ZERO SHAKE) ==================== */}
      {combat.phase === 'awaiting_choice' && combat.pendingChoice?.kind === 'foresight' && (
        <ModalFrame
          title={`Foresight — ${getCardDef(combat.pendingChoice.sourceCardId).name}`}
          subtitle="คลิกการ์ดที่ต้องการส่งไปใต้กอง (ส่วนที่เหลือจะอยู่บนกองตามลำดับ)"
          maxWidth={760}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center', marginBottom: 18 }}>
            {combat.pendingChoice.cards.map((c) => {
              const isBottom = foresightBottom.includes(c.instanceId);
              return (
                <div key={c.instanceId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <GrimoireCard
                    card={c}
                    size="sm"
                    selected={isBottom}
                    onClick={() =>
                      setForesightBottom((prev) =>
                        prev.includes(c.instanceId)
                          ? prev.filter((x) => x !== c.instanceId)
                          : [...prev, c.instanceId],
                      )
                    }
                  />
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: isBottom ? '#fca5a5' : '#a7f3d0' }}>
                    {isBottom ? '↓ ส่งใต้กอง' : '↑ คงไว้บนกอง'}
                  </span>
                </div>
              );
            })}
          </div>
          <div style={{ textAlign: 'center' }}>
            <button
              className="g-btn g-btn-gold"
              onClick={() => {
                const working = cloneCombat(combat);
                const allIds =
                  combat.pendingChoice?.kind === 'foresight'
                    ? combat.pendingChoice.cards.map((c) => c.instanceId)
                    : [];
                const topIds = allIds.filter((id) => !foresightBottom.includes(id));
                resolvePendingChoice(working, { topIds, bottomIds: foresightBottom });
                setForesightBottom([]);
                onCombatChange(cloneCombat(working));
              }}
            >
              ยืนยัน Foresight
            </button>
          </div>
        </ModalFrame>
      )}

      {combat.phase === 'awaiting_choice' &&
        combat.pendingChoice?.kind === 'choose_hand_cards' && (
          <ModalFrame
            title="เลือกการ์ด Retain (สูงสุด 4 ใบ)"
            subtitle="การ์ดที่เลือกจะคงอยู่ในมือสำหรับเทิร์นถัดไป"
            maxWidth={780}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center', marginBottom: 18 }}>
              {combat.pendingChoice.eligibleInstanceIds.map((id) => {
                const card = combat.hand.find((c) => c.instanceId === id);
                if (!card) return null;
                const picked = retainSelection.includes(id);
                return (
                  <div
                    key={id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      transform: picked ? 'translateY(-6px)' : 'none',
                      transition: 'transform 140ms ease',
                    }}
                  >
                    <GrimoireCard
                      card={card}
                      size="sm"
                      selected={picked}
                      onClick={() =>
                        setRetainSelection((prev) =>
                          prev.includes(id)
                            ? prev.filter((x) => x !== id)
                            : prev.length < 4
                              ? [...prev, id]
                              : prev,
                        )
                      }
                    />
                    <span style={{ fontSize: 11, fontWeight: 700, color: picked ? '#f3d796' : 'var(--parchment-dim)' }}>
                      {picked ? '⏳ RETAIN SELECTED' : 'คลิกเพื่อเลือก'}
                    </span>
                  </div>
                );
              })}
            </div>
            <div style={{ textAlign: 'center' }}>
              <button
                className="g-btn g-btn-gold"
                onClick={() => {
                  const working = cloneCombat(combat);
                  resolvePendingChoice(working, { selectedInstanceIds: retainSelection.slice(0, 4) });
                  setRetainSelection([]);
                  onCombatChange(cloneCombat(working));
                }}
              >
                ยืนยัน Retain ({retainSelection.length}/4) &amp; จบเทิร์น
              </button>
            </div>
          </ModalFrame>
        )}

      {/* ==================== OPTIONAL / REQUIRED HAND PICKER MODAL (e.g. Emergency Lesson) ==================== */}
      {handChoicePending && (
        <ModalFrame
          title={handChoicePending.spec.title}
          subtitle={handChoicePending.spec.subtitle}
          maxWidth={780}
          onClose={() => setHandChoicePending(null)}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center', marginBottom: 18 }}>
            {handChoicePending.eligibleCards.map((c) => (
              <div key={c.instanceId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <GrimoireCard
                  card={c}
                  size="sm"
                  onClick={() => {
                    const { inst, targetEnemyId } = handChoicePending;
                    setHandChoicePending(null);
                    executeCardPlay(inst, targetEnemyId, c.instanceId);
                  }}
                />
                <button
                  className="g-btn g-btn-gold"
                  style={{ minHeight: 28, padding: '2px 12px', fontSize: 11.5 }}
                  onClick={() => {
                    const { inst, targetEnemyId } = handChoicePending;
                    setHandChoicePending(null);
                    executeCardPlay(inst, targetEnemyId, c.instanceId);
                  }}
                >
                  เลือกใบนี้
                </button>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            {handChoicePending.spec.optional && (
              <button
                className="g-btn g-btn-arcane"
                onClick={() => {
                  const { inst, targetEnemyId } = handChoicePending;
                  setHandChoicePending(null);
                  executeCardPlay(inst, targetEnemyId, '');
                }}
              >
                {handChoicePending.spec.skipLabel ?? 'ข้าม (ไม่เลือกการ์ด)'}
              </button>
            )}
            <button className="g-btn" onClick={() => setHandChoicePending(null)}>
              ยกเลิกการร่าย
            </button>
          </div>
        </ModalFrame>
      )}

      {/* ==================== MOBILE CARD PREVIEW (SEPARATES INSPECT FROM PLAY) ==================== */}
      {mobilePreviewCard && (() => {
        const previewPlayable = canPlayCard(combat, mobilePreviewCard.instanceId);
        const needsTarget = cardNeedsEnemyTarget(mobilePreviewCard.cardId);
        return (
          <ModalFrame
            title={getCardDef(mobilePreviewCard.cardId).name}
            subtitle="ตรวจสอบความสามารถและคำอธิบาย Keyword ก่อนยืนยันร่าย"
            onClose={() => setMobilePreviewCard(null)}
            maxWidth={420}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
              <GrimoireCard card={mobilePreviewCard} size="lg" playable={previewPlayable.ok} />
              {!previewPlayable.ok && previewPlayable.reason && (
                <div style={{ fontSize: 12, color: '#fca5a5', textAlign: 'center' }}>
                  {previewPlayable.reason}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, width: '100%', justifyContent: 'center' }}>
                <button
                  className="g-btn g-btn-gold"
                  style={{ flex: 1 }}
                  disabled={!previewPlayable.ok || isAnimating}
                  onClick={() => {
                    const inst = mobilePreviewCard;
                    setMobilePreviewCard(null);
                    if (needsTarget && aliveEnemies.length > 1) {
                      setSelectedCardId(inst.instanceId);
                    } else {
                      executeCardPlay(inst, aliveEnemies[0]?.enemyId);
                    }
                  }}
                >
                  {needsTarget && aliveEnemies.length > 1 ? 'เลือกเป้าหมาย' : 'ร่ายการ์ดนี้'}
                </button>
                <button className="g-btn" onClick={() => setMobilePreviewCard(null)}>
                  ปิด
                </button>
              </div>
            </div>
          </ModalFrame>
        );
      })()}

      {/* ==================== PILE INSPECTOR ==================== */}
      {inspectPile && (
        <DeckViewerModal
          title={
            inspectPile === 'draw'
              ? 'Draw Pile'
              : inspectPile === 'discard'
                ? 'Discard Pile'
                : 'Exhaust Pile'
          }
          cards={
            inspectPile === 'draw'
              ? combat.drawPile
              : inspectPile === 'discard'
                ? combat.discardPile
                : combat.exhaustPile
          }
          onClose={() => setInspectPile(null)}
        />
      )}
    </div>
  );
}
