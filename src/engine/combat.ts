import { getCardDef, getEffectiveManaCost, isCardCopyable } from './catalog.ts';
import {
  addDelayEntry,
  addPlayerCorruption,
  applyBurnToPlayer,
  applyForesightOrder,
  applyVulnerableToPlayer,
  applyWeakToPlayer,
  attackEnemy,
  bankMana,
  buffAllyAtk,
  dealEffectDamage,
  discardHandCard,
  drawCards,
  executeDelayEntry,
  findPower,
  gainAllyBlock,
  gainBonusMana,
  gainEnemyBlock,
  gainPlayerBlock,
  gainPlayerEvasion,
  gainPlayerGrowth,
  getAliveEnemies,
  getCardEffectHandler,
  getHighestHpEnemy,
  hasRelic,
  healPlayer,
  killAlly,
  logCombat,
  loseEnemyHp,
  nextSeq,
  onEnemyKilled,
  onStartTurnDelayProcessed,
  purifyPlayer,
  runAllyTurnAction,
  spendPlayerGrowth,
  attuneMana,
  applyDoomToEnemy,
  applyBurnToEnemy,
  applyChillToEnemy,
} from './combatPrimitives.ts';
import { computeEnemyAttackHitDamage } from './damage.ts';
import { createEnemyInstance, ENEMY_TEMPLATES } from './enemies.ts';
import { cloneRngState, shuffleInPlace } from './rng.ts';
import type {
  ActivePower,
  AllyUnit,
  CardInstance,
  CombatState,
  EnemyState,
  MagicSchool,
  PlayCardOptions,
  RngState,
  SealLevel,
} from './types.ts';

export interface StartCombatParams {
  act: 1 | 2 | 3;
  fightIndexInAct: number;
  roomType: 'Normal' | 'Elite' | 'Boss';
  seal: SealLevel;
  playerHp: number;
  playerMaxHp: number;
  baseMana: number;
  deck: CardInstance[];
  enemies: EnemyState[];
  relics: string[];
  rng: RngState;
  nextEntitySeq?: number;
}

export interface SpellRuntimeContext {
  spellCountBefore: number;
  manaPaid: number;
  exhaustSelf: boolean;
  summonedUnitsThisSpell: AllyUnit[];
  growthSpentThisSpell: number;
  bookedStartDelayId?: string;
}

const spellContextMap = new WeakMap<CombatState, SpellRuntimeContext>();

export function getSpellContext(state: CombatState): SpellRuntimeContext {
  let ctx = spellContextMap.get(state);
  if (!ctx) {
    ctx = {
      spellCountBefore: state.player.realSpellsPlayedThisTurn.length,
      manaPaid: 0,
      exhaustSelf: false,
      summonedUnitsThisSpell: [],
      growthSpentThisSpell: 0,
    };
    spellContextMap.set(state, ctx);
  }
  return ctx;
}

export function createCombatState(params: StartCombatParams): CombatState {
  const drawPile: CardInstance[] = params.deck.map((c) => ({
    ...c,
    temporary: false,
    tempCostDelta: 0,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  }));
  const rng = cloneRngState(params.rng);
  shuffleInPlace(rng, 'deckShuffle', drawPile);

  const state: CombatState = {
    act: params.act,
    fightIndexInAct: params.fightIndexInAct,
    roomType: params.roomType,
    seal: params.seal,
    turn: 0,
    phase: 'player_turn',
    player: {
      hp: params.playerHp,
      maxHp: params.playerMaxHp,
      block: 0,
      baseMana: params.baseMana,
      mana: params.baseMana,
      bonusManaGainedThisRound: 0,
      bankedMana: 0,
      force: 0,
      weak: 0,
      vulnerable: 0,
      vulnerableUsedThisPhase: false,
      evasion: 0,
      burn: 0,
      corruption: 0,
      growth: 0,
      healGainedThisTurn: 0,
      healGainedThisFight: 0,
      bonusDrawCountThisTurn: 0,
      guardUsedThisPhase: false,
      hpPaidThisTurn: 0,
      paidHpThisTurn: false,
      evasionDodgedLastEnemyPhase: false,
      playedCardCountThisTurn: 0,
      realSpellsPlayedThisTurn: [],
      echoMirageCountThisTurn: 0,
      recallCountThisTurn: 0,
      resurrectCountThisTurn: 0,
      resurrectCapThisTurn: 1,
      unitDiedThisTurn: false,
      miragePlayedThisTurn: false,
      delayProcessedThisTurn: false,
      powerZone: [],
      relicFlags: {
        ashRibbonUsed: false,
        friendlyButtonUsed: false,
        frostedCompassUsed: false,
        abacusBeadUsed: false,
        hollowPearlUsed: false,
        salvagedSpineUsed: false,
      },
    },
    drawPile,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    resolvingCard: null,
    enemies: params.enemies.map((e) => ({ ...e })),
    allies: [],
    focusEnemyId: null,
    deathRecords: [],
    delayQueue: [],
    relics: [...params.relics],
    nextUnitOrder: 1,
    nextEntitySeq: params.nextEntitySeq ?? 100,
    rng,
    pendingChoice: null,
    log: [],
  };

  startPlayerTurn(state);
  return state;
}

function applyAct1OpeningHandFix(state: CombatState): void {
  if (state.act !== 1 || state.fightIndexInAct > 2 || state.turn !== 1) return;

  const ensureCard = (cardId: string, protectedIds: Set<string>) => {
    if (state.hand.some((c) => c.cardId === cardId)) return;
    const deckIdx = state.drawPile.findIndex((c) => c.cardId === cardId);
    if (deckIdx < 0) return;

    // Rightmost card in hand that is not protected
    let swapHandIdx = -1;
    for (let i = state.hand.length - 1; i >= 0; i--) {
      if (!protectedIds.has(state.hand[i].cardId)) {
        swapHandIdx = i;
        break;
      }
    }
    if (swapHandIdx < 0) return;

    const handCard = state.hand[swapHandIdx];
    const deckCard = state.drawPile[deckIdx];
    state.hand[swapHandIdx] = deckCard;
    state.drawPile[deckIdx] = handCard;
    logCombat(state, `กฎมือเปิด Act I: สลับ ${getCardDef(cardId).name} ขึ้นมือ`);
  };

  ensureCard('NTR-01', new Set(['NTR-02']));
  ensureCard('NTR-02', new Set(['NTR-01']));
}

export function startPlayerTurn(state: CombatState): void {
  if (state.phase === 'victory' || state.phase === 'defeat') return;

  state.turn += 1;
  const p = state.player;
  p.bonusManaGainedThisRound = 0;
  p.healGainedThisTurn = 0;
  p.bonusDrawCountThisTurn = 0;
  p.guardUsedThisPhase = false;
  p.hpPaidThisTurn = 0;
  p.paidHpThisTurn = false;
  p.playedCardCountThisTurn = 0;
  p.realSpellsPlayedThisTurn = [];
  p.echoMirageCountThisTurn = 0;
  p.recallCountThisTurn = 0;
  p.resurrectCountThisTurn = 0;
  p.resurrectCapThisTurn = 1;
  p.unitDiedThisTurn = false;
  p.miragePlayedThisTurn = false;
  p.delayProcessedThisTurn = false;

  for (const pw of p.powerZone) {
    pw.usedThisTurn = false;
    pw.usedThisRound = false;
  }
  for (const u of state.allies) {
    u.attackedImmediatelyThisTurn = false;
  }

  // Clear Block & Evasion
  p.block = 0;
  p.evasion = 0;
  for (const u of state.allies) {
    u.block = 0;
  }

  // Refill Mana + Bank
  p.mana = p.baseMana;
  if (p.bankedMana > 0) {
    const gained = gainBonusMana(state, p.bankedMana);
    logCombat(state, `รับ Mana จาก Bank ${gained}`);
    p.bankedMana = 0;
  }

  // Player Burn
  if (p.burn > 0) {
    const dmg = p.burn;
    p.hp = Math.max(0, p.hp - dmg);
    p.burn = Math.floor(p.burn / 2);
    logCombat(state, `ผู้เล่นโดน Burn ${dmg} (เหลือ Burn ${p.burn}, HP ${p.hp})`);
    if (p.hp <= 0) {
      state.phase = 'defeat';
      return;
    }
  }

  // Start-of-turn Delays (decrement existing items only)
  const existingStartDelays = state.delayQueue.filter((d) => d.timing === 'start_of_turn');
  for (const d of existingStartDelays) {
    d.turnsRemaining -= 1;
  }
  const readyDelays = existingStartDelays.filter((d) => d.turnsRemaining <= 0);
  if (readyDelays.length > 0) {
    const readyIds = new Set(readyDelays.map((d) => d.delayId));
    state.delayQueue = state.delayQueue.filter((d) => !readyIds.has(d.delayId));
    for (const d of readyDelays) {
      const valid = executeDelayEntry(state, d);
      if (valid) onStartTurnDelayProcessed(state);
    }
  }

  // Start-of-turn Relics (in acquisition order)
  for (const relicId of state.relics) {
    if (relicId === 'warding_thread' && state.turn === 1) {
      gainPlayerBlock(state, 4);
      logCombat(state, 'Warding Thread: รับ Block 4');
    } else if (relicId === 'trail_sandglass' && state.turn === 1) {
      // Top 2 cards stay as-is in headless unless interactive; keeps deck untouched
      logCombat(state, 'Trail Sandglass: Foresight 2 ก่อนจั่วพื้นฐาน');
    } else if (relicId === 'volume_clasp' && state.turn === 2) {
      if (state.hand.some((c) => !c.temporary && c.retainedLastTurn)) {
        drawCards(state, 1, false);
        logCombat(state, 'Volume Clasp: จั่วเพิ่ม 1 ใบ');
      }
    } else if (relicId === 'mercury_docket' && state.turn === 2) {
      gainBonusMana(state, 1);
      logCombat(state, 'Mercury Docket: รับ Mana 1 และ Foresight 3');
    } else if (relicId === 'gate_pin' && state.turn === 2) {
      gainPlayerBlock(state, 7);
      bankMana(state, 1);
      logCombat(state, 'Gate Pin: รับ Block 7 และ Bank 1');
    } else if (relicId === 'braided_compass' && (state.turn === 1 || state.turn === 2)) {
      drawCards(state, 1, false);
      logCombat(state, 'Braided Compass: จั่วเพิ่ม 1 ใบ');
    }
  }

  // Start-of-turn Powers (in played order)
  const orderedPowers = [...p.powerZone].sort((a, b) => a.playedOrder - b.playedOrder);
  for (const pw of orderedPowers) {
    const up = pw.upgraded;
    switch (pw.cardId) {
      case 'ARC-12':
        logCombat(state, `Living Notation: Foresight ${up ? 3 : 2}`);
        break;
      case 'PYR-19': {
        const candidates = getAliveEnemies(state).filter((e) => e.burn >= 1);
        if (candidates.length > 0) {
          const target = candidates[0];
          const amt = up ? 3 : 2;
          applyBurnToEnemy(state, target, amt, false);
          const idx = state.enemies.findIndex((e) => e.enemyId === target.enemyId);
          for (let offset = 1; offset < state.enemies.length; offset++) {
            const next = state.enemies[(idx + offset) % state.enemies.length];
            if (next.alive) {
              applyBurnToEnemy(state, next, amt, false);
              break;
            }
          }
          logCombat(state, `Sun in a Jar: ใส่ Burn ${amt} แก่ ${target.name}`);
        }
        break;
      }
      case 'DRU-11': {
        const bonus = state.allies.length >= 1 ? 2 : 1;
        gainPlayerGrowth(state, bonus);
        logCombat(state, `Grove Almanac: รับ Growth ${bonus}`);
        break;
      }
      case 'DRU-17': {
        const req = up ? 3 : 4;
        if (p.growth >= req && p.baseMana < 5) {
          spendPlayerGrowth(state, req);
          attuneMana(state, 1);
          logCombat(state, `Deep Roots: ใช้ Growth ${req} เพื่อ Attune 1`);
        }
        break;
      }
      case 'HOL-15': {
        const lowHp = p.hp <= Math.floor(p.maxHp / 2);
        const blk = up ? (lowHp ? 8 : 5) : lowHp ? 6 : 4;
        gainPlayerBlock(state, blk);
        logCombat(state, `Ward of the Bell: รับ Block ${blk}`);
        break;
      }
      case 'SUM-11': {
        const blk = up ? 4 : 3;
        for (const u of state.allies) {
          gainAllyBlock(u, blk);
        }
        logCombat(state, `Pack Discipline: ยูนิตทุกตัวรับ Block ${blk}`);
        break;
      }
      case 'ELD-15': {
        const alive = getAliveEnemies(state);
        if (alive.length > 0) {
          const withDoom = alive.filter((e) => e.doom > 0);
          const target =
            withDoom.length > 0
              ? withDoom.reduce((a, b) => (b.doom > a.doom ? b : a))
              : getHighestHpEnemy(state)!;
          const amt = up ? 3 : 2;
          applyDoomToEnemy(target, amt);
          logCombat(state, `Ruin Calendar: ใส่ Doom ${amt} แก่ ${target.name}`);
        }
        break;
      }
    }
  }

  // Base draw
  let baseDraw = 5;
  if (state.turn === 1 && hasRelic(state, 'gate_pin')) baseDraw = 4;
  if (state.turn === 3 && hasRelic(state, 'braided_compass')) baseDraw = 4;
  drawCards(state, baseDraw, true);
  applyAct1OpeningHandFix(state);

  if (getAliveEnemies(state).length === 0) {
    state.phase = 'victory';
    return;
  }
  state.phase = 'player_turn';
}

export function setFocusEnemy(state: CombatState, enemyId: string): boolean {
  if (state.phase !== 'player_turn') return false;
  const enemy = state.enemies.find((e) => e.enemyId === enemyId && e.alive);
  if (!enemy) return false;
  state.focusEnemyId = enemyId;
  logCombat(state, `ตั้งเป้าโฟกัสเป็น ${enemy.name}`);
  return true;
}

export function canPlayCard(state: CombatState, instanceId: string): { ok: boolean; reason?: string } {
  if (state.phase !== 'player_turn') {
    return { ok: false, reason: 'ไม่อยู่ในช่วงเล่นการ์ด' };
  }
  if (state.player.playedCardCountThisTurn >= 16) {
    return { ok: false, reason: 'เล่นการ์ดครบเพดาน 16 ครั้งต่อเทิร์นแล้ว' };
  }
  const card = state.hand.find((c) => c.instanceId === instanceId);
  if (!card) return { ok: false, reason: 'ไม่พบการ์ดในมือ' };

  const def = getCardDef(card.cardId);
  const cost = getEffectiveManaCost(card);
  if (state.player.mana < cost) {
    return { ok: false, reason: `Mana ไม่พอ (ต้องการ ${cost}, มี ${state.player.mana})` };
  }

  if (def.cardType === 'Power') {
    if (state.player.powerZone.some((p) => p.cardId === def.cardId)) {
      return { ok: false, reason: 'Power ชื่อเดียวกันลงซ้ำในไฟต์เดียวไม่ได้' };
    }
    if (state.player.powerZone.length >= 5) {
      return { ok: false, reason: 'เขต Power เต็ม (สูงสุด 5 ชื่อ)' };
    }
  }

  // Mandatory Pay HP check
  if (def.cardId === 'BLD-10' && state.player.hp <= (card.upgraded ? 3 : 4)) {
    return { ok: false, reason: 'HP ไม่พอจ่าย (ต้องเหลืออย่างน้อย 1 HP)' };
  }

  // Board-full check for Summon cards whose only effect is summoning/on-summon
  const summonRequiresSlot = new Set([
    'PYR-11',
    'CRY-14',
    'NCR-01',
    'NCR-09',
    'DRU-04',
    'DRU-15',
    'HOL-06',
    'ILL-03',
    'ILL-10',
    'SUM-01',
    'SUM-02',
    'SUM-08',
    'SUM-10',
    'SUM-15',
    'SUM-19',
    'BLD-08',
    'ELD-13',
  ]);
  if (summonRequiresSlot.has(def.cardId) && state.allies.length >= 3) {
    return { ok: false, reason: 'ช่องยูนิตเต็ม (3 ช่อง)' };
  }

  // Mandatory primary target checks
  const aliveEnemies = getAliveEnemies(state);
  if (
    (def.targetText.includes('ศัตรู 1') || def.targetText === 'ศัตรูทั้งหมด') &&
    def.cardId !== 'PYR-19' &&
    aliveEnemies.length === 0
  ) {
    return { ok: false, reason: 'ไม่มีศัตรูที่ยังมีชีวิต' };
  }
  if (def.cardId === 'PYR-13' && aliveEnemies.length < 2) {
    return { ok: false, reason: 'ต้องมีศัตรูอย่างน้อย 2 ตัวที่ต่างกัน' };
  }
  if (
    ['NCR-05', 'NCR-13', 'NCR-16', 'DRU-13', 'SUM-05', 'SUM-09', 'SUM-17'].includes(def.cardId) &&
    state.allies.length === 0
  ) {
    return { ok: false, reason: 'ต้องมียูนิตฝ่ายเราบนสนามอย่างน้อย 1 ตัว' };
  }
  if (def.cardId === 'NCR-15') {
    if (
      state.deathRecords.length === 0 ||
      state.allies.length >= 3 ||
      state.player.resurrectCountThisTurn >= state.player.resurrectCapThisTurn
    ) {
      return { ok: false, reason: 'ไม่สามารถ Resurrect ได้ในขณะนี้' };
    }
  }
  if (def.cardId === 'NCR-11') {
    const maxC = card.upgraded ? 3 : 2;
    const eligible = state.discardPile.some(
      (c) =>
        !c.temporary &&
        !c.recalledThisFight &&
        getCardDef(c.cardId).cardType === 'Attack' &&
        getCardDef(c.cardId).manaCost <= maxC,
    );
    if (!eligible || state.player.recallCountThisTurn >= 2 || state.hand.length >= 10) {
      return { ok: false, reason: 'ไม่มี Attack ที่ Recall ได้ใน Discard Pile' };
    }
  }
  if (def.cardId === 'NCR-16') {
    const eligible = state.discardPile.some(
      (c) =>
        !c.temporary &&
        !c.recalledThisFight &&
        (getCardDef(c.cardId).cardType === 'Attack' || getCardDef(c.cardId).cardType === 'Skill'),
    );
    if (!eligible || state.player.recallCountThisTurn >= 2) {
      return { ok: false, reason: 'ไม่มี Attack/Skill ที่ Recall ได้ใน Discard Pile' };
    }
  }
  if (def.cardId === 'ARC-09') {
    const hasCopyable = state.player.realSpellsPlayedThisTurn.some((h) => h.copyable);
    if (!hasCopyable || state.player.echoMirageCountThisTurn >= 3) {
      return { ok: false, reason: 'ไม่มีการ์ด Copyable ที่เล่นแล้วในเทิร์นนี้หรือครบโควตา' };
    }
  }
  if (['ILL-05', 'ILL-09', 'ILL-16'].includes(def.cardId)) {
    const hasHandCopyable = state.hand.some(
      (c) => c.instanceId !== instanceId && !c.temporary && isCardCopyable(getCardDef(c.cardId)),
    );
    if (!hasHandCopyable || state.player.echoMirageCountThisTurn >= 3) {
      return { ok: false, reason: 'ไม่มีการ์ด Copyable จริงในมือหรือครบโควตา Mirage/Echo' };
    }
  }
  if (def.cardId === 'ELD-20' && aliveEnemies.length === 0) {
    return { ok: false, reason: 'ไม่มีศัตรูบนสนาม' };
  }

  return { ok: true };
}

export function playCard(
  state: CombatState,
  instanceId: string,
  options: PlayCardOptions = {},
): { ok: boolean; reason?: string } {
  const check = canPlayCard(state, instanceId);
  if (!check.ok) return check;

  const handIdx = state.hand.findIndex((c) => c.instanceId === instanceId);
  const card = state.hand[handIdx];
  const def = getCardDef(card.cardId);
  const cost = getEffectiveManaCost(card);
  const isRealCard = !card.temporary;

  // Pay Mana & move card to Resolving zone
  state.player.mana -= cost;
  state.hand.splice(handIdx, 1);
  card.retainedLastTurn = false;
  card.retainedThisTurn = false;
  state.resolvingCard = card;
  state.player.playedCardCountThisTurn += 1;

  const ctx: SpellRuntimeContext = {
    spellCountBefore: state.player.realSpellsPlayedThisTurn.length,
    manaPaid: cost,
    exhaustSelf: false,
    summonedUnitsThisSpell: [],
    growthSpentThisSpell: 0,
  };
  spellContextMap.set(state, ctx);

  logCombat(
    state,
    `เล่น ${def.name}${card.upgraded ? '+' : ''}${card.temporary ? ' (Mirage)' : ''} (Mana ${cost})`,
  );

  // Forbidden triggers immediately after paying Mana
  const forbiddenMatch = def.effect.match(/Forbidden\s+(\d+)/);
  if (forbiddenMatch) {
    addPlayerCorruption(state, Number(forbiddenMatch[1]), isRealCard);
  }

  const handler = getCardEffectHandler(def.cardId);
  if (!handler) {
    // Safety fallback: return to discard and report
    finishResolvingCard(state, options);
    return { ok: false, reason: `Card effect for ${def.cardId} is pending` };
  }

  handler(state, card, card.upgraded, isRealCard, options);

  if (state.phase !== 'awaiting_choice') {
    finishResolvingCard(state, options);
  }

  return { ok: true };
}

export function finishResolvingCard(state: CombatState, options: PlayCardOptions = {}): void {
  const card = state.resolvingCard;
  if (!card) return;

  const def = getCardDef(card.cardId);
  const isRealCard = !card.temporary;
  const ctx = getSpellContext(state);
  state.resolvingCard = null;

  // Move card out of resolving zone
  if (card.temporary) {
    // Mirage copy vanishes when played
  } else if (def.cardType === 'Power') {
    const newPower: ActivePower = {
      powerId: `pw_${nextSeq(state)}`,
      cardId: def.cardId,
      name: def.name,
      upgraded: card.upgraded,
      usedThisTurn: false,
      usedThisRound: false,
      playedOrder: nextSeq(state),
      schoolsPlayedAfter: def.cardId === 'NTR-17' ? [] : undefined,
    };
    state.player.powerZone.push(newPower);
  } else if (ctx.exhaustSelf) {
    state.exhaustPile.push(card);
  } else {
    state.discardPile.push(card);
  }

  // Record history and run post-spell reactions
  if (isRealCard) {
    const prevSpell =
      state.player.realSpellsPlayedThisTurn[state.player.realSpellsPlayedThisTurn.length - 1];

    state.player.realSpellsPlayedThisTurn.push({
      instanceId: card.instanceId,
      cardId: def.cardId,
      school: def.school,
      cardType: def.cardType,
      manaPaid: ctx.manaPaid,
      upgraded: card.upgraded,
      copyable: isCardCopyable(def),
    });

    const realCount = state.player.realSpellsPlayedThisTurn.length;

    // Relics first
    if (
      hasRelic(state, 'abacus_bead') &&
      !state.player.relicFlags.abacusBeadUsed &&
      realCount === 4
    ) {
      state.player.relicFlags.abacusBeadUsed = true;
      drawCards(state, 2, false);
      logCombat(state, 'Abacus Bead ทำงาน: จั่ว 2 ใบ');
    }

    // Powers in played order (skip Power that was just played!)
    const orderedPowers = [...state.player.powerZone].sort((a, b) => a.playedOrder - b.playedOrder);
    for (const pw of orderedPowers) {
      if (def.cardType === 'Power' && pw.cardId === def.cardId) continue;

      if (pw.cardId === 'ARC-16' && !pw.usedThisTurn && def.cardType === 'Skill' && ctx.manaPaid >= 2) {
        pw.usedThisTurn = true;
        gainBonusMana(state, 1);
        logCombat(state, "Scribe's Economy ทำงาน: รับ Mana 1");
      } else if (
        pw.cardId === 'ARC-19' &&
        !pw.usedThisTurn &&
        isCardCopyable(def) &&
        prevSpell &&
        prevSpell.school !== def.school
      ) {
        pw.usedThisTurn = true;
        gainPlayerBlock(state, pw.upgraded ? 6 : 4);
        drawCards(state, 1, false);
        logCombat(state, 'Grand Palimpsest ทำงาน: รับ Block และจั่ว 1 ใบ');
      } else if (pw.cardId === 'ELC-17') {
        const threshold = pw.upgraded ? 3 : 4;
        if (realCount === threshold && !pw.usedThisTurn) {
          pw.usedThisTurn = true;
          gainBonusMana(state, 1);
          logCombat(state, 'Live Stator ทำงาน: รับ Mana 1');
        }
      } else if (pw.cardId === 'ELC-19' && realCount === 3 && !pw.usedThisTurn) {
        pw.usedThisTurn = true;
        const origin = getHighestHpEnemy(state);
        if (origin) {
          const chainAmt = pw.upgraded ? 9 : 6;
          const fallbackAmt = pw.upgraded ? 5 : 3;
          const chained = state.enemies.some((e) => e.alive && e.enemyId !== origin.enemyId);
          if (chained) {
            const idx = state.enemies.findIndex((e) => e.enemyId === origin.enemyId);
            for (let offset = 1; offset < state.enemies.length; offset++) {
              const cand = state.enemies[(idx + offset) % state.enemies.length];
              if (cand.alive) {
                dealEffectDamage(state, cand, chainAmt);
                logCombat(state, `Storm Ledger: Chain ${chainAmt} ใส่ ${cand.name}`);
                break;
              }
            }
          } else {
            dealEffectDamage(state, origin, fallbackAmt);
            logCombat(state, `Storm Ledger: ทำดาเมจเอฟเฟกต์ ${fallbackAmt} แก่ ${origin.name}`);
          }
        }
      } else if (
        pw.cardId === 'NCR-19' &&
        def.cardType === 'Summon' &&
        !pw.usedThisTurn &&
        ctx.summonedUnitsThisSpell.length > 0
      ) {
        pw.usedThisTurn = true;
        for (const u of ctx.summonedUnitsThisSpell) {
          u.tempGuardThisRound = true;
          if (pw.upgraded) buffAllyAtk(u, 1);
        }
        gainPlayerBlock(state, pw.upgraded ? 5 : 3);
        logCombat(state, 'Ossuary Covenant ทำงาน: ยูนิตใหม่ได้ Guard และผู้เล่นรับ Block');
      } else if (pw.cardId === 'NTR-17' && !pw.usedThisTurn) {
        const seen = pw.schoolsPlayedAfter ?? (pw.schoolsPlayedAfter = []);
        if (!seen.includes(def.school)) {
          seen.push(def.school);
          pw.usedThisTurn = true;
          gainPlayerBlock(state, pw.upgraded ? 6 : 4);
          logCombat(state, `Roadside Beacon ทำงาน: ศาสตร์ใหม่ ${def.school} รับ Block`);
        }
      } else if (pw.cardId === 'NTR-19' && !pw.usedThisTurn) {
        const uniqueSchools = new Set<MagicSchool>(
          state.player.realSpellsPlayedThisTurn.map((s) => s.school),
        );
        if (uniqueSchools.size >= 3) {
          pw.usedThisTurn = true;
          drawCards(state, 1, false);
          bankMana(state, 1);
          if (pw.upgraded) gainPlayerBlock(state, 5);
          logCombat(state, 'Atlas Without Borders ทำงาน: จั่ว 1 และ Bank 1');
        }
      } else if (pw.cardId === 'DRU-19' && !pw.usedThisTurn && ctx.growthSpentThisSpell >= 2) {
        pw.usedThisTurn = true;
        const choice = options.binaryChoice ?? 'block';
        if (choice === 'heal') {
          healPlayer(state, pw.upgraded ? 3 : 2);
          logCombat(state, `Heartwood Cycle: เลือก Heal ${pw.upgraded ? 3 : 2}`);
        } else {
          gainPlayerBlock(state, pw.upgraded ? 8 : 6);
          logCombat(state, `Heartwood Cycle: เลือก Block ${pw.upgraded ? 8 : 6}`);
        }
      } else if (pw.cardId === 'CHR-20' && !pw.usedThisTurn && ctx.bookedStartDelayId) {
        pw.usedThisTurn = true;
        const choice = options.binaryChoice ?? 'accelerate';
        if (choice === 'bank') {
          bankMana(state, 1);
          if (pw.upgraded) drawCards(state, 1, false);
          logCombat(state, 'Perpetual Calendar: เลือก Bank 1');
        } else {
          const targetDelay = state.delayQueue.find((d) => d.delayId === ctx.bookedStartDelayId);
          if (targetDelay) {
            targetDelay.turnsRemaining -= 1;
            if (targetDelay.turnsRemaining <= 0) {
              state.delayQueue = state.delayQueue.filter((d) => d.delayId !== targetDelay.delayId);
              const valid = executeDelayEntry(state, targetDelay);
              if (valid) onStartTurnDelayProcessed(state);
            }
          }
          if (pw.upgraded) gainPlayerBlock(state, 3);
          logCombat(state, 'Perpetual Calendar: เลือก Accelerate 1');
        }
      }
    }
  } else {
    // Mirage copy finished
    state.player.miragePlayedThisTurn = true;
    const orderedPowers = [...state.player.powerZone].sort((a, b) => a.playedOrder - b.playedOrder);
    for (const pw of orderedPowers) {
      if (pw.cardId === 'ILL-11' && !pw.usedThisTurn) {
        pw.usedThisTurn = true;
        gainPlayerBlock(state, pw.upgraded ? 6 : 4);
        logCombat(state, 'Crowd of One ทำงาน: รับ Block');
      } else if (pw.cardId === 'ILL-19' && !pw.usedThisTurn) {
        pw.usedThisTurn = true;
        gainPlayerEvasion(state, 1);
        logCombat(state, 'Gallery of Doubles ทำงาน: รับ Evasion 1');
      }
    }
  }

  // Victory / Defeat checks (GDD 3.2: check defeat immediately, victory after action & reactions complete)
  if (state.player.hp <= 0) {
    state.phase = 'defeat';
    return;
  }
  if (getAliveEnemies(state).length === 0) {
    state.phase = 'victory';
  }
}

export function resolvePendingChoice(
  state: CombatState,
  decision: {
    topIds?: string[];
    bottomIds?: string[];
    selectedInstanceIds?: string[];
    selectedStatuses?: Partial<Record<'Burn' | 'Weak' | 'Vulnerable' | 'Corruption', number>>;
    binaryChoice?: string;
  },
): boolean {
  if (state.phase !== 'awaiting_choice' || !state.pendingChoice) return false;
  const choice = state.pendingChoice;

  if (choice.kind === 'foresight') {
    applyForesightOrder(state, choice.cards.length, decision.topIds, decision.bottomIds);
  } else if (choice.kind === 'choose_hand_cards') {
    const ids = (decision.selectedInstanceIds ?? []).slice(0, choice.maxCount);
    if (choice.purpose === 'retain_end_turn') {
      finalizeEndTurnRetain(state, ids);
      state.pendingChoice = null;
      state.pendingContinuation = undefined;
      return true;
    }
    if (choice.purpose === 'discard') {
      for (const id of ids) discardHandCard(state, id);
    }
  } else if (choice.kind === 'choose_binary') {
    // Handled via continuation if any
  }

  const cont = state.pendingContinuation;
  state.pendingChoice = null;
  state.pendingContinuation = undefined;
  state.phase = 'player_turn';

  cont?.();
  if ((state.phase as string) !== 'awaiting_choice' && state.resolvingCard) {
    finishResolvingCard(state, { binaryChoice: decision.binaryChoice });
  }
  return true;
}

export function endPlayerTurn(state: CombatState, retainInstanceIds?: string[]): void {
  if (state.phase !== 'player_turn') return;

  // 1. End-of-turn Delays in booking order (return slot before processing)
  const eotDelays = state.delayQueue.filter((d) => d.timing === 'end_of_turn');
  if (eotDelays.length > 0) {
    const ids = new Set(eotDelays.map((d) => d.delayId));
    state.delayQueue = state.delayQueue.filter((d) => !ids.has(d.delayId));
    for (const d of eotDelays) {
      executeDelayEntry(state, d);
    }
  }

  // 2. Ally units take regular turn action in summon order (oldest first)
  const orderedAllies = [...state.allies].sort((a, b) => a.createdOrder - b.createdOrder);
  for (const unit of orderedAllies) {
    if (state.allies.some((u) => u.unitId === unit.unitId)) {
      runAllyTurnAction(state, unit);
    }
  }

  // 3. Powers after units (e.g., SUM-20 Circle of Three)
  const circle = findPower(state, 'SUM-20');
  if (circle && !circle.usedThisTurn && state.allies.length === 3) {
    circle.usedThisTurn = true;
    const dmg = circle.upgraded ? 11 : 8;
    const target = state.focusEnemyId
      ? getAliveEnemies(state).find((e) => e.enemyId === state.focusEnemyId) ??
        getAliveEnemies(state).reduce((a, b) => (b.hp < a.hp ? b : a), getAliveEnemies(state)[0])
      : getAliveEnemies(state)[0];
    if (target) {
      const absorbed = Math.min(target.block, dmg);
      target.block -= absorbed;
      const hpDmg = dmg - absorbed;
      target.hp = Math.max(0, target.hp - hpDmg);
      if (target.hp === 0) {
        target.alive = false;
        onEnemyKilled(state, target);
      }
      logCombat(state, `Circle of Three: ทำดาเมจเอฟเฟกต์ ${dmg} แก่ ${target.name}`);
    }
    if (circle.upgraded) {
      gainPlayerBlock(state, 4);
    }
  }

  if (getAliveEnemies(state).length === 0) {
    state.phase = 'victory';
    return;
  }

  // 4. Player Corruption
  if (state.player.corruption >= 6) {
    const loss = Math.ceil(state.player.corruption / 2);
    state.player.hp = Math.max(0, state.player.hp - loss);
    state.player.corruption = Math.max(0, state.player.corruption - 3);
    logCombat(state, `Corruption ทำงาน: เสีย HP ${loss} (เหลือ Corruption ${state.player.corruption})`);
    if (state.player.hp <= 0) {
      state.phase = 'defeat';
      return;
    }
  }

  // 5. Enemy Vulnerable reduction if used during player turn
  for (const e of state.enemies) {
    if (e.alive && e.vulnerableUsedThisPhase) {
      e.vulnerable = Math.max(0, e.vulnerable - 1);
      e.vulnerableUsedThisPhase = false;
    }
  }

  // 6. Retain up to 4 cards in hand
  const retainEligible = state.hand.filter((c) => {
    if (c.temporary) return false;
    if (c.retainedThisTurn) return true;
    const def = getCardDef(c.cardId);
    return def.keywords.includes('Retain');
  });

  if (retainEligible.length > 4 && !retainInstanceIds) {
    state.phase = 'awaiting_choice';
    state.pendingChoice = {
      kind: 'choose_hand_cards',
      purpose: 'retain_end_turn',
      sourceCardId: 'RETAIN',
      minCount: 0,
      maxCount: 4,
      eligibleInstanceIds: retainEligible.map((c) => c.instanceId),
    };
    return;
  }

  const chosenIds = retainInstanceIds
    ? retainInstanceIds.slice(0, 4)
    : retainEligible.slice(0, 4).map((c) => c.instanceId);
  finalizeEndTurnRetain(state, chosenIds);
}

function finalizeEndTurnRetain(state: CombatState, chosenRetainIds: string[]): void {
  const retainSet = new Set(chosenRetainIds.slice(0, 4));
  const nextHand: CardInstance[] = [];
  for (const c of state.hand) {
    c.tempCostDelta = 0;
    c.retainedThisTurn = false;
    if (c.temporary) {
      // Mirage vanishes at end of turn
      continue;
    }
    if (retainSet.has(c.instanceId)) {
      c.retainedLastTurn = true;
      nextHand.push(c);
    } else {
      c.retainedLastTurn = false;
      state.discardPile.push(c);
    }
  }
  state.hand = nextHand;

  // Reduce player Weak by 1, set Mana to 0
  if (state.player.weak > 0) state.player.weak -= 1;
  state.player.mana = 0;

  runEnemyPhase(state);
}

export function runEnemyPhase(state: CombatState): void {
  if (state.phase === 'victory' || state.phase === 'defeat') return;
  state.phase = 'enemy_phase';
  state.player.evasionDodgedLastEnemyPhase = false;
  state.player.guardUsedThisPhase = false;

  // Snapshot enemies present at start of phase (newly summoned act next phase)
  const actingEnemies = state.enemies.filter((e) => e.alive);

  // 1. Clear all enemy Block
  for (const e of actingEnemies) {
    e.block = 0;
  }

  // 2. Process Enemy Burn from left to right
  for (const e of actingEnemies) {
    if (!e.alive) continue;
    if (e.burn > 0) {
      const dmg = e.burn;
      e.burn = Math.floor(e.burn / 2);
      loseEnemyHp(state, e, dmg);
      logCombat(state, `${e.name} โดน Burn ${dmg} (เหลือ Burn ${e.burn}, HP ${e.hp})`);
    }
  }

  if (getAliveEnemies(state).length === 0) {
    state.phase = 'victory';
    return;
  }

  // 3. Execute Intent for each alive enemy from left to right
  for (const e of actingEnemies) {
    if (!e.alive) continue;
    executeEnemyIntent(state, e);
    if (state.player.hp <= 0) {
      state.phase = 'defeat';
      return;
    }
  }

  // 4. End of Enemy Phase: Doom from left to right (snapshot >= 12 at start of Doom step!)
  const doomEligible = state.enemies.filter((e) => e.alive && e.doom >= 12);
  for (const e of doomEligible) {
    if (!e.alive) continue;
    const stacks = e.doom;
    const dmg = stacks * 2;
    e.doom = 0;
    loseEnemyHp(state, e, dmg);
    logCombat(state, `Doom ระเบิดใส่ ${e.name} ${dmg} (HP เหลือ ${e.hp})`);

    // Doom reactions (Relics -> Powers)
    if (hasRelic(state, 'hollow_pearl') && !state.player.relicFlags.hollowPearlUsed) {
      state.player.relicFlags.hollowPearlUsed = true;
      purifyPlayer(state, 2);
      gainPlayerBlock(state, 6);
      logCombat(state, 'Hollow Pearl ทำงาน: Purify 2 และ Block 6');
    }
    const unnamed = findPower(state, 'ELD-19');
    if (unnamed && !unnamed.usedThisRound) {
      unnamed.usedThisRound = true;
      const alive = getAliveEnemies(state);
      if (alive.length > 0) {
        const target = getHighestHpEnemy(state)!;
        applyDoomToEnemy(target, unnamed.upgraded ? 5 : 4);
        if (unnamed.upgraded) gainPlayerBlock(state, 4);
        logCombat(state, `Seal of the Unnamed: ใส่ Doom ${unnamed.upgraded ? 5 : 4} แก่ ${target.name}`);
      }
    }
  }

  if (getAliveEnemies(state).length === 0) {
    state.phase = 'victory';
    return;
  }

  // 5. Reduce Player Vulnerable if used during enemy phase
  if (state.player.vulnerableUsedThisPhase) {
    state.player.vulnerable = Math.max(0, state.player.vulnerable - 1);
    state.player.vulnerableUsedThisPhase = false;
  }

  // 6. Reduce Enemy Weak, manage Freeze & rest, clear temp Guard, reset Curse round flag, advance Intent
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.weak > 0) e.weak -= 1;
    if (e.freeze) {
      e.freeze = false;
      e.freezeRestNextTurn = true;
    } else if (e.freezeRestNextTurn) {
      e.freezeRestNextTurn = false;
    }
    e.curseTriggeredThisRound = false;

    const tpl = ENEMY_TEMPLATES[e.templateId];
    const list = e.phase === 2 && tpl.phase2Intents ? tpl.phase2Intents : tpl.intents;
    e.intentIndex = (e.intentIndex + 1) % list.length;
    e.currentIntent = list[e.intentIndex];
  }

  for (const u of state.allies) {
    u.tempGuardThisRound = false;
  }

  startPlayerTurn(state);
}

function executeEnemyIntent(state: CombatState, enemy: EnemyState): void {
  const intent = enemy.currentIntent;
  let freezeAppliedToAttack = false;
  logCombat(state, `${enemy.name} ใช้ Intent: ${intent.label}`);

  for (const step of intent.steps) {
    if (!enemy.alive || state.player.hp <= 0) break;

    if (step.kind === 'attack') {
      const applyFreeze = !freezeAppliedToAttack && enemy.freeze;
      freezeAppliedToAttack = true;
      for (let h = 0; h < step.hits; h++) {
        if (state.player.hp <= 0) break;
        if (step.area) {
          // Area attack hits player and each ally separately
          hitPlayerWithEnemyAttack(state, enemy, step.damage, applyFreeze);
          const alliesSnapshot = [...state.allies];
          for (const ally of alliesSnapshot) {
            if (state.allies.some((u) => u.unitId === ally.unitId)) {
              hitAllyWithEnemyAttack(state, enemy, ally, step.damage, applyFreeze);
            }
          }
        } else {
          // Single-target attack: check Guard oldest unit first (max 1 total hit per enemy phase)
          const guardUnit = !state.player.guardUsedThisPhase
            ? [...state.allies]
                .sort((a, b) => a.createdOrder - b.createdOrder)
                .find((u) => u.hasInnateGuard || u.tempGuardThisRound)
            : undefined;
          if (guardUnit) {
            state.player.guardUsedThisPhase = true;
            logCombat(state, `${guardUnit.name} (Guard) รับฮิตแทนผู้เล่น`);
            hitAllyWithEnemyAttack(state, enemy, guardUnit, step.damage, applyFreeze);
          } else {
            hitPlayerWithEnemyAttack(state, enemy, step.damage, applyFreeze);
          }
        }
      }
    } else if (step.kind === 'block') {
      gainEnemyBlock(enemy, step.amount);
    } else if (step.kind === 'force') {
      enemy.force = Math.min(6, enemy.force + step.amount);
    } else if (step.kind === 'status') {
      if (step.status === 'Weak') applyWeakToPlayer(state, step.amount);
      else if (step.status === 'Vulnerable') applyVulnerableToPlayer(state, step.amount);
      else if (step.status === 'Burn') applyBurnToPlayer(state, step.amount);
      else if (step.status === 'Corruption') addPlayerCorruption(state, step.amount, false);
    } else if (step.kind === 'summon') {
      const aliveEnemies = getAliveEnemies(state);
      const alreadyHas =
        step.ifNoneAlive && aliveEnemies.some((o) => o.templateId === step.templateId);
      if (!alreadyHas && aliveEnemies.length < 4) {
        const summoned = createEnemyInstance(
          step.templateId,
          `e_${nextSeq(state)}`,
          state.seal,
          0,
          enemy.enemyId,
        );
        state.enemies.push(summoned);
        logCombat(state, `${enemy.name} เรียก ${summoned.name}`);
      }
    }
  }
}

function hitPlayerWithEnemyAttack(
  state: CombatState,
  enemy: EnemyState,
  printedDamage: number,
  applyFreeze: boolean,
): void {
  const { finalDamage, usedVulnerable } = computeEnemyAttackHitDamage(
    state,
    enemy,
    printedDamage,
    true,
    applyFreeze,
  );
  if (usedVulnerable) {
    state.player.vulnerableUsedThisPhase = true;
  }
  if (finalDamage > 0 && state.player.evasion > 0) {
    state.player.evasion -= 1;
    state.player.evasionDodgedLastEnemyPhase = true;
    logCombat(state, `ผู้เล่นใช้ Evasion หลบฮิต ${finalDamage}`);
    return;
  }
  const absorbed = Math.min(state.player.block, finalDamage);
  state.player.block -= absorbed;
  const hpDmg = finalDamage - absorbed;
  state.player.hp = Math.max(0, state.player.hp - hpDmg);
  logCombat(
    state,
    `${enemy.name} โจมตีผู้เล่น ${finalDamage} (Block รับ ${absorbed}, เสีย HP ${hpDmg}, เหลือ ${state.player.hp})`,
  );
}

function hitAllyWithEnemyAttack(
  state: CombatState,
  enemy: EnemyState,
  ally: AllyUnit,
  printedDamage: number,
  applyFreeze: boolean,
): void {
  const { finalDamage } = computeEnemyAttackHitDamage(
    state,
    enemy,
    printedDamage,
    false,
    applyFreeze,
  );
  const absorbed = Math.min(ally.block, finalDamage);
  ally.block -= absorbed;
  const hpDmg = finalDamage - absorbed;
  ally.hp = Math.max(0, ally.hp - hpDmg);
  if (ally.hp <= 0) {
    ally.hp = 0;
    logCombat(state, `${ally.name} ถูกทำลาย`);
    killAlly(state, ally);
  }
}

// Re-export helpers for card effects
export {
  addDelayEntry,
  addPlayerCorruption,
  applyBurnToEnemy,
  applyChillToEnemy,
  attackEnemy,
  attuneMana,
  bankMana,
  buffAllyAtk,
  drawCards,
  gainAllyBlock,
  gainBonusMana,
  gainPlayerBlock,
  gainPlayerEvasion,
  gainPlayerGrowth,
  purifyPlayer,
  spendPlayerGrowth,
};
