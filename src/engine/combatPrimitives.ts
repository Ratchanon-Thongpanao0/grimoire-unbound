import { getCardDef, isCardCopyable } from './catalog.ts';
import {
  applyEffectDamageToEnemy,
  applyHitToEnemy,
  applyHpLossToEnemy,
} from './damage.ts';
import { nextInt, shuffleInPlace } from './rng.ts';
import type {
  ActivePower,
  AllyUnit,
  CardInstance,
  CombatState,
  DeathRecord,
  DelayEntry,
  EnemyState,
  MagicSchool,
  PlayCardOptions,
} from './types.ts';

export type EffectFn = (
  state: CombatState,
  card: CardInstance,
  upgraded: boolean,
  isRealCard: boolean,
  options: PlayCardOptions,
) => void;

let cardEffectRegistry: Record<string, EffectFn> = {};
export function registerCardEffects(registry: Record<string, EffectFn>): void {
  cardEffectRegistry = registry;
}
export function getCardEffectHandler(cardId: string): EffectFn | undefined {
  return cardEffectRegistry[cardId];
}

export function nextSeq(state: CombatState): number {
  return state.nextEntitySeq++;
}

export function logCombat(state: CombatState, msg: string): void {
  state.log.push(`[T${state.turn}] ${msg}`);
}

export function hasRelic(state: CombatState, relicId: string): boolean {
  return state.relics.includes(relicId);
}

export function findPower(state: CombatState, cardId: string): ActivePower | undefined {
  return state.player.powerZone.find((p) => p.cardId === cardId);
}

export function getAliveEnemies(state: CombatState): EnemyState[] {
  return state.enemies.filter((e) => e.alive);
}

export function getEnemyById(state: CombatState, enemyId?: string): EnemyState | undefined {
  if (!enemyId) return undefined;
  return state.enemies.find((e) => e.enemyId === enemyId);
}

export function getTargetEnemyOrDefault(state: CombatState, enemyId?: string): EnemyState | undefined {
  const exact = getEnemyById(state, enemyId);
  if (exact && exact.alive) return exact;
  return getAliveEnemies(state)[0];
}

export function getDefaultUnitTarget(state: CombatState): EnemyState | undefined {
  if (state.focusEnemyId) {
    const focused = getEnemyById(state, state.focusEnemyId);
    if (focused && focused.alive) return focused;
  }
  const alive = getAliveEnemies(state);
  if (alive.length === 0) return undefined;
  return alive.reduce((best, cur) => (cur.hp < best.hp ? cur : best), alive[0]);
}

export function getHighestHpEnemy(state: CombatState): EnemyState | undefined {
  const alive = getAliveEnemies(state);
  if (alive.length === 0) return undefined;
  return alive.reduce((best, cur) => (cur.hp > best.hp ? cur : best), alive[0]);
}

export function getLowestHpEnemy(state: CombatState): EnemyState | undefined {
  const alive = getAliveEnemies(state);
  if (alive.length === 0) return undefined;
  return alive.reduce((best, cur) => (cur.hp < best.hp ? cur : best), alive[0]);
}

export function gainPlayerBlock(state: CombatState, amount: number): number {
  if (amount <= 0) return 0;
  const prev = state.player.block;
  state.player.block = Math.min(60, prev + amount);
  return state.player.block - prev;
}

export function gainAllyBlock(unit: AllyUnit, amount: number): number {
  if (amount <= 0 || unit.hp <= 0) return 0;
  const prev = unit.block;
  unit.block = Math.min(20, prev + amount);
  return unit.block - prev;
}

export function gainEnemyBlock(enemy: EnemyState, amount: number): number {
  if (amount <= 0 || !enemy.alive) return 0;
  const prev = enemy.block;
  enemy.block = Math.min(60, prev + amount);
  return enemy.block - prev;
}

export function gainPlayerForce(state: CombatState, amount: number): number {
  if (amount <= 0) return 0;
  const prev = state.player.force;
  state.player.force = Math.min(6, prev + amount);
  return state.player.force - prev;
}

export function gainPlayerEvasion(state: CombatState, amount: number): number {
  if (amount <= 0) return 0;
  const prev = state.player.evasion;
  state.player.evasion = Math.min(2, prev + amount);
  return state.player.evasion - prev;
}

export function gainPlayerGrowth(state: CombatState, amount: number): number {
  if (amount <= 0) return 0;
  const prev = state.player.growth;
  state.player.growth = Math.min(8, prev + amount);
  return state.player.growth - prev;
}

export function spendPlayerGrowth(state: CombatState, amount: number): number {
  const spent = Math.min(state.player.growth, Math.max(0, amount));
  state.player.growth -= spent;
  return spent;
}

export function gainBonusMana(state: CombatState, amount: number): number {
  if (amount <= 0) return 0;
  const roundRoom = Math.max(0, 3 - state.player.bonusManaGainedThisRound);
  const poolRoom = Math.max(0, 8 - state.player.mana);
  const actual = Math.min(amount, roundRoom, poolRoom);
  state.player.bonusManaGainedThisRound += actual;
  state.player.mana += actual;
  return actual;
}

export function bankMana(state: CombatState, amount: number): number {
  if (amount <= 0) return 0;
  const prev = state.player.bankedMana;
  state.player.bankedMana = Math.min(3, prev + amount);
  return state.player.bankedMana - prev;
}

export function attuneMana(state: CombatState, amount: number): number {
  if (amount <= 0) return 0;
  const prev = state.player.baseMana;
  state.player.baseMana = Math.min(5, prev + amount);
  return state.player.baseMana - prev;
}

export function payPlayerHp(state: CombatState, amount: number): boolean {
  if (amount <= 0) return true;
  if (state.player.hp <= amount) return false; // Must leave >= 1 HP
  state.player.hp -= amount;
  state.player.hpPaidThisTurn += amount;
  state.player.paidHpThisTurn = true;
  logCombat(state, `ผู้เล่นจ่าย HP ${amount} (เหลือ ${state.player.hp})`);

  // Reaction: BLD-11 Red Trance (after spell finishes / queued? Wait: GDD says Power triggers; let's check BLD-11 wording: "ครั้งแรกต่อเทิร์นที่จ่าย HP รับ Block 4 หลังคาถาจบ")
  const redTrance = findPower(state, 'BLD-11');
  if (redTrance && !redTrance.usedThisTurn) {
    redTrance.usedThisTurn = true;
    const blk = redTrance.upgraded ? 6 : 4;
    gainPlayerBlock(state, blk);
    logCombat(state, `Red Trance ทำงาน: รับ Block ${blk}`);
  }
  return true;
}

export function healPlayer(state: CombatState, amount: number, bypassCaps = false): number {
  if (amount <= 0 || state.player.hp <= 0) return 0;
  const missing = Math.max(0, state.player.maxHp - state.player.hp);
  if (bypassCaps) {
    const actual = Math.min(amount, missing);
    state.player.hp += actual;
    return actual;
  }
  const turnRoom = Math.max(0, 5 - state.player.healGainedThisTurn);
  const fightRoom = Math.max(0, 12 - state.player.healGainedThisFight);
  const actual = Math.min(amount, missing, turnRoom, fightRoom);
  state.player.hp += actual;
  state.player.healGainedThisTurn += actual;
  state.player.healGainedThisFight += actual;
  return actual;
}

export function healAlly(unit: AllyUnit, amount: number): number {
  if (amount <= 0 || unit.hp <= 0) return 0;
  const prev = unit.hp;
  unit.hp = Math.min(unit.maxHp, prev + amount);
  return unit.hp - prev;
}

export function buffAllyAtk(unit: AllyUnit, delta: number): number {
  if (delta <= 0 || unit.hp <= 0) return 0;
  const prev = unit.atk;
  unit.atk = Math.min(12, prev + delta);
  return unit.atk - prev;
}

export function buffAllyMaxHp(unit: AllyUnit, delta: number): number {
  if (delta <= 0 || unit.hp <= 0) return 0;
  const prevMax = unit.maxHp;
  unit.maxHp = Math.min(20, prevMax + delta);
  const actual = unit.maxHp - prevMax;
  unit.hp = Math.min(unit.maxHp, unit.hp + actual);
  return actual;
}

export function drawCards(state: CombatState, count: number, isBaseDraw = false): CardInstance[] {
  const drawn: CardInstance[] = [];
  for (let i = 0; i < count; i++) {
    if (state.hand.length >= 10) break;
    if (!isBaseDraw && state.player.bonusDrawCountThisTurn >= 12) break;

    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = state.discardPile.splice(0, state.discardPile.length);
      shuffleInPlace(state.rng, 'deckShuffle', state.drawPile);
      logCombat(state, `สับ Discard (${state.drawPile.length} ใบ) กลับเข้า Draw Pile`);
    }

    const top = state.drawPile.shift();
    if (!top) break;
    state.hand.push(top);
    drawn.push(top);
    if (!isBaseDraw) {
      state.player.bonusDrawCountThisTurn += 1;
    }
  }
  if (drawn.length > 0) {
    const names = drawn.map((c) => getCardDef(c.cardId).name).join(', ');
    logCombat(state, `จั่ว ${drawn.length} ใบ (${names})`);
  }
  return drawn;
}

// Note: We track bonusDrawCountThisTurn on player! Let's make sure PlayerCombatState has it or store via helper.
declare module './types.ts' {
  interface PlayerCombatState {
    bonusDrawCountThisTurn: number;
    guardUsedThisPhase: boolean;
  }
}

export function addPlayerCorruption(state: CombatState, amount: number, fromRealCard: boolean): number {
  if (amount <= 0) return 0;
  const prev = state.player.corruption;
  state.player.corruption = Math.min(12, prev + amount);
  const added = state.player.corruption - prev;
  if (added > 0 && fromRealCard) {
    const ink = findPower(state, 'ELD-10');
    if (ink && !ink.usedThisTurn) {
      ink.usedThisTurn = true;
      drawCards(state, 1, false);
      if (ink.upgraded) {
        autoForesightDefault(state, 1);
      }
      logCombat(state, `Ink Under Skin ทำงาน: จั่ว 1 ใบ${ink.upgraded ? ' และ Foresight 1' : ''}`);
    }
  }
  return added;
}

export function applyBurnToEnemy(
  state: CombatState,
  enemy: EnemyState,
  amount: number,
  fromRealCard: boolean,
): number {
  if (!enemy.alive || amount <= 0) return 0;
  const prev = enemy.burn;
  enemy.burn = Math.min(30, prev + amount);
  const added = enemy.burn - prev;

  if (fromRealCard && amount > 0) {
    // Reactions order: Relics -> Powers
    if (hasRelic(state, 'ash_ribbon') && !state.player.relicFlags.ashRibbonUsed) {
      state.player.relicFlags.ashRibbonUsed = true;
      enemy.burn = Math.min(30, enemy.burn + 2);
      logCombat(state, `Ash Ribbon ทำงาน: เพิ่ม Burn 2 ให้ ${enemy.name}`);
    }
    const furnace = findPower(state, 'PYR-14');
    if (furnace && !furnace.usedThisTurn) {
      furnace.usedThisTurn = true;
      const bonus = furnace.upgraded ? 3 : 2;
      enemy.burn = Math.min(30, enemy.burn + bonus);
      logCombat(state, `Furnace Accord ทำงาน: เพิ่ม Burn ${bonus} ให้ ${enemy.name}`);
    }
  }
  return added;
}

export function applyBurnToPlayer(state: CombatState, amount: number): number {
  if (amount <= 0) return 0;
  const prev = state.player.burn;
  state.player.burn = Math.min(30, prev + amount);
  return state.player.burn - prev;
}

export function pullBurnFromEnemy(enemy: EnemyState, maxStacks: number): number {
  const pulled = Math.min(enemy.burn, Math.max(0, maxStacks));
  enemy.burn -= pulled;
  return pulled;
}

export function applyChillToEnemy(
  state: CombatState,
  enemy: EnemyState,
  amount: number,
  fromRealCard: boolean,
): { frozeNow: boolean } {
  if (!enemy.alive || amount <= 0) return { frozeNow: false };
  let frozeNow = false;

  if (enemy.freeze || enemy.freezeRestNextTurn) {
    enemy.chill = Math.min(5, enemy.chill + amount);
  } else {
    const total = enemy.chill + amount;
    if (total >= 6) {
      enemy.chill = Math.min(5, total - 6);
      enemy.freeze = true;
      frozeNow = true;
      logCombat(state, `${enemy.name} ติด Freeze! (เหลือ Chill ${enemy.chill})`);
    } else {
      enemy.chill = total;
    }
  }

  // Reactions: Memory of Winter (CRY-19) triggers on real card applying Chill
  if (fromRealCard) {
    const mem = findPower(state, 'CRY-19');
    if (mem && !mem.usedThisTurn) {
      mem.usedThisTurn = true;
      const burnAmt = mem.upgraded ? 4 : 3;
      applyBurnToEnemy(state, enemy, burnAmt, false);
      logCombat(state, `Memory of Winter ทำงาน: ใส่ Burn ${burnAmt} ให้ ${enemy.name}`);
    }
  }

  if (frozeNow) {
    if (hasRelic(state, 'frosted_compass') && !state.player.relicFlags.frostedCompassUsed) {
      state.player.relicFlags.frostedCompassUsed = true;
      bankMana(state, 1);
      logCombat(state, `Frosted Compass ทำงาน: Bank 1`);
    }
    const perma = findPower(state, 'CRY-11');
    if (perma && !perma.usedThisTurn) {
      perma.usedThisTurn = true;
      const blk = perma.upgraded ? 7 : 5;
      gainPlayerBlock(state, blk);
      logCombat(state, `Permafrost Glyph ทำงาน: รับ Block ${blk}`);
    }
  }

  return { frozeNow };
}

export function pullChillFromEnemy(enemy: EnemyState, maxStacks: number): number {
  const pulled = Math.min(enemy.chill, Math.max(0, maxStacks));
  enemy.chill -= pulled;
  return pulled;
}

export function applyWeakToEnemy(enemy: EnemyState, amount: number): void {
  if (!enemy.alive || amount <= 0) return;
  enemy.weak = Math.min(3, enemy.weak + amount);
}

export function applyVulnerableToEnemy(enemy: EnemyState, amount: number): void {
  if (!enemy.alive || amount <= 0) return;
  enemy.vulnerable = Math.min(3, enemy.vulnerable + amount);
}

export function applyCurseToEnemy(enemy: EnemyState, amount: number): void {
  if (!enemy.alive || amount <= 0) return;
  enemy.curse = Math.min(8, enemy.curse + amount);
}

export function applyDoomToEnemy(enemy: EnemyState, amount: number): void {
  if (!enemy.alive || amount <= 0) return;
  enemy.doom = Math.min(24, enemy.doom + amount);
}

export function applyWeakToPlayer(state: CombatState, amount: number): void {
  if (amount <= 0) return;
  state.player.weak = Math.min(3, state.player.weak + amount);
}

export function applyVulnerableToPlayer(state: CombatState, amount: number): void {
  if (amount <= 0) return;
  state.player.vulnerable = Math.min(3, state.player.vulnerable + amount);
}

export function purifyPlayer(
  state: CombatState,
  maxStacks: number,
  allowed: Array<'Burn' | 'Weak' | 'Vulnerable' | 'Corruption'> = ['Burn', 'Weak', 'Vulnerable', 'Corruption'],
  distribution?: Partial<Record<'Burn' | 'Weak' | 'Vulnerable' | 'Corruption', number>>,
): number {
  let remaining = maxStacks;
  let removed = 0;

  const removeStatus = (status: 'Burn' | 'Weak' | 'Vulnerable' | 'Corruption', cap: number) => {
    if (!allowed.includes(status) || remaining <= 0 || cap <= 0) return;
    const take = Math.min(remaining, cap);
    if (status === 'Burn') {
      const actual = Math.min(state.player.burn, take);
      state.player.burn -= actual;
      remaining -= actual;
      removed += actual;
    } else if (status === 'Weak') {
      const actual = Math.min(state.player.weak, take);
      state.player.weak -= actual;
      remaining -= actual;
      removed += actual;
    } else if (status === 'Vulnerable') {
      const actual = Math.min(state.player.vulnerable, take);
      state.player.vulnerable -= actual;
      remaining -= actual;
      removed += actual;
    } else if (status === 'Corruption') {
      const actual = Math.min(state.player.corruption, take);
      state.player.corruption -= actual;
      remaining -= actual;
      removed += actual;
    }
  };

  if (distribution) {
    for (const s of allowed) {
      removeStatus(s, distribution[s] ?? 0);
    }
  }

  // Auto-fill remaining greedily in priority order: Corruption, Burn, Vulnerable, Weak
  const defaultOrder: Array<'Corruption' | 'Burn' | 'Vulnerable' | 'Weak'> = [
    'Corruption',
    'Burn',
    'Vulnerable',
    'Weak',
  ];
  for (const s of defaultOrder) {
    if (remaining <= 0) break;
    removeStatus(s, remaining);
  }

  if (removed > 0) {
    const rite = findPower(state, 'HOL-11');
    if (rite && !rite.usedThisTurn) {
      rite.usedThisTurn = true;
      const blk = rite.upgraded ? 6 : 4;
      gainPlayerBlock(state, blk);
      logCombat(state, `Cleansing Rite ทำงาน: รับ Block ${blk}`);
    }
  }
  return removed;
}

export function onEnemyKilled(state: CombatState, enemy: EnemyState): void {
  // GDD 7: When Elite or Boss main enemy dies, its summoned minions leave the field
  for (const other of state.enemies) {
    if (other.alive && other.summonedByEnemyId === enemy.enemyId) {
      other.alive = false;
      other.hp = 0;
      logCombat(state, `${other.name} ออกจากสนามเพราะตัวหลักถูกกำจัด`);
    }
  }
  if (state.focusEnemyId === enemy.enemyId) {
    state.focusEnemyId = null;
  }
}

export function checkBossPhaseTransition(state: CombatState, enemy: EnemyState): void {
  if (!enemy.alive || enemy.tier !== 'Boss' || enemy.phase === 2) return;
  if (enemy.hp <= Math.floor(enemy.maxHp / 2)) {
    enemy.phase = 2;
    logCombat(state, `${enemy.name} เข้าสู่ Phase II!`);
    // GDD 7: If boss hasn't acted in enemy phase yet (i.e. during player turn or before boss's intent), update intent to Phase II first intent immediately
    if (state.phase !== 'enemy_phase') {
      // Phase II intents are retrieved from enemy template in combat.ts when advancing or immediately:
      // We store phase2 switch via a helper callback or import:
      updateBossIntentToPhase2(enemy);
    }
  }
}

import { ENEMY_TEMPLATES } from './enemies.ts';

export function updateBossIntentToPhase2(enemy: EnemyState): void {
  const tpl = ENEMY_TEMPLATES[enemy.templateId];
  if (tpl?.phase2Intents && tpl.phase2Intents.length > 0) {
    enemy.intentIndex = 0;
    enemy.currentIntent = tpl.phase2Intents[0];
  }
}

export function attackEnemy(
  state: CombatState,
  enemy: EnemyState,
  baseDamage: number,
  isRealCard: boolean,
): { actualHpLost: number; killed: boolean } {
  const res = applyHitToEnemy(state, enemy, baseDamage, isRealCard);
  if (res.killed) {
    onEnemyKilled(state, enemy);
  } else {
    checkBossPhaseTransition(state, enemy);
  }
  return { actualHpLost: res.actualHpLost, killed: res.killed };
}

export function dealEffectDamage(
  state: CombatState,
  enemy: EnemyState,
  amount: number,
): { actualHpLost: number; killed: boolean } {
  const res = applyEffectDamageToEnemy(enemy, amount);
  if (res.killed) {
    onEnemyKilled(state, enemy);
  } else {
    checkBossPhaseTransition(state, enemy);
  }
  return res;
}

export function loseEnemyHp(
  state: CombatState,
  enemy: EnemyState,
  amount: number,
): { actualHpLost: number; killed: boolean } {
  const res = applyHpLossToEnemy(enemy, amount);
  if (res.killed) {
    onEnemyKilled(state, enemy);
  } else {
    checkBossPhaseTransition(state, enemy);
  }
  return res;
}

export function findChainTarget(state: CombatState, originEnemy: EnemyState): EnemyState | undefined {
  const idx = state.enemies.findIndex((e) => e.enemyId === originEnemy.enemyId);
  if (idx < 0 || state.enemies.length <= 1) return undefined;
  for (let offset = 1; offset < state.enemies.length; offset++) {
    const candidate = state.enemies[(idx + offset) % state.enemies.length];
    if (candidate.alive) return candidate;
  }
  return undefined;
}

export function triggerChain(
  state: CombatState,
  originEnemy: EnemyState,
  amount: number,
  isRealCard: boolean,
): EnemyState | undefined {
  const target = findChainTarget(state, originEnemy);
  if (!target) return undefined;
  let dmg = amount;
  if (isRealCard) {
    const gov = findPower(state, 'ELC-09');
    if (gov && !gov.usedThisTurn) {
      gov.usedThisTurn = true;
      dmg += gov.upgraded ? 4 : 3;
    }
  }
  dealEffectDamage(state, target, dmg);
  logCombat(state, `Chain ทำดาเมจ ${dmg} แก่ ${target.name}`);
  return target;
}

export interface SummonSpec {
  sourceCardId: string;
  name: string;
  atk: number;
  hp: number;
  hasInnateGuard?: boolean;
  noDeathRecord?: boolean;
  postActionTag?: string;
  postActionUpgraded?: boolean;
}

export function summonAlly(state: CombatState, spec: SummonSpec): AllyUnit | null {
  if (state.allies.length >= 3) return null;
  const clampedAtk = Math.min(12, Math.max(0, spec.atk));
  const clampedHp = Math.min(20, Math.max(1, spec.hp));
  const unit: AllyUnit = {
    unitId: `u_${nextSeq(state)}`,
    sourceCardId: spec.sourceCardId,
    name: spec.name,
    atk: clampedAtk,
    hp: clampedHp,
    maxHp: clampedHp,
    block: 0,
    baseAtk: clampedAtk,
    baseMaxHp: clampedHp,
    hasInnateGuard: !!spec.hasInnateGuard,
    tempGuardThisRound: false,
    resurrected: false,
    noDeathRecord: !!spec.noDeathRecord,
    attackedImmediatelyThisTurn: false,
    postActionTag: spec.postActionTag,
    postActionUpgraded: spec.postActionUpgraded,
    createdOrder: state.nextUnitOrder++,
  };
  state.allies.push(unit);

  if (hasRelic(state, 'friendly_button') && !state.player.relicFlags.friendlyButtonUsed) {
    state.player.relicFlags.friendlyButtonUsed = true;
    gainAllyBlock(unit, 4);
    gainPlayerBlock(state, 4);
    logCombat(state, `Friendly Button ทำงาน: ${unit.name} และผู้เล่นรับ Block 4`);
  }

  logCombat(state, `เรียกยูนิต ${unit.name} (ATK ${unit.atk}, HP ${unit.hp})`);
  return unit;
}

export function killAlly(state: CombatState, unit: AllyUnit): void {
  const idx = state.allies.findIndex((u) => u.unitId === unit.unitId);
  if (idx < 0) return;
  state.allies.splice(idx, 1);
  state.player.unitDiedThisTurn = true;

  if (!unit.noDeathRecord && !unit.resurrected) {
    const rec: DeathRecord = {
      recordId: `dr_${nextSeq(state)}`,
      sourceCardId: unit.sourceCardId,
      name: unit.name,
      baseAtk: unit.baseAtk,
      baseMaxHp: unit.baseMaxHp,
      hasInnateGuard: unit.hasInnateGuard,
      postActionTag: unit.postActionTag,
      postActionUpgraded: unit.postActionUpgraded,
    };
    state.deathRecords.push(rec);
    if (state.deathRecords.length > 6) {
      state.deathRecords.shift();
    }
  }

  const choir = findPower(state, 'NCR-12');
  if (choir && !choir.usedThisRound) {
    choir.usedThisRound = true;
    const blk = choir.upgraded ? 6 : 4;
    gainPlayerBlock(state, blk);
    logCombat(state, `Mourning Choir ทำงาน: รับ Block ${blk}`);
  }
}

export function resurrectFromRecord(state: CombatState, recordId?: string): AllyUnit | null {
  if (state.player.resurrectCountThisTurn >= state.player.resurrectCapThisTurn) return null;
  if (state.allies.length >= 3) return null;
  if (state.deathRecords.length === 0) return null;

  const idx = recordId
    ? state.deathRecords.findIndex((r) => r.recordId === recordId)
    : state.deathRecords.length - 1;
  if (idx < 0) return null;

  const [rec] = state.deathRecords.splice(idx, 1);
  const startHp = Math.ceil(rec.baseMaxHp / 2);
  const unit: AllyUnit = {
    unitId: `u_${nextSeq(state)}`,
    sourceCardId: rec.sourceCardId,
    name: rec.name,
    atk: rec.baseAtk,
    hp: startHp,
    maxHp: rec.baseMaxHp,
    block: 0,
    baseAtk: rec.baseAtk,
    baseMaxHp: rec.baseMaxHp,
    hasInnateGuard: rec.hasInnateGuard,
    tempGuardThisRound: false,
    resurrected: true,
    noDeathRecord: true,
    attackedImmediatelyThisTurn: false,
    postActionTag: rec.postActionTag,
    postActionUpgraded: rec.postActionUpgraded,
    createdOrder: state.nextUnitOrder++,
  };
  state.allies.push(unit);
  state.player.resurrectCountThisTurn += 1;

  if (hasRelic(state, 'friendly_button') && !state.player.relicFlags.friendlyButtonUsed) {
    state.player.relicFlags.friendlyButtonUsed = true;
    gainAllyBlock(unit, 4);
    gainPlayerBlock(state, 4);
    logCombat(state, `Friendly Button ทำงาน: ${unit.name} และผู้เล่นรับ Block 4`);
  }

  logCombat(state, `Resurrect ${unit.name} (ATK ${unit.atk}, HP ${unit.hp}/${unit.maxHp})`);
  return unit;
}

export function allyImmediateAttack(state: CombatState, unit: AllyUnit, preferredEnemy?: EnemyState): boolean {
  if (unit.hp <= 0 || unit.attackedImmediatelyThisTurn) return false;
  const target = preferredEnemy && preferredEnemy.alive ? preferredEnemy : getDefaultUnitTarget(state);
  if (!target) return false;
  unit.attackedImmediatelyThisTurn = true;
  if (unit.atk > 0) {
    dealEffectDamage(state, target, unit.atk);
    unit.lastTargetEnemyId = target.enemyId;
    logCombat(state, `${unit.name} โจมตีทันที ${unit.atk} แก่ ${target.name}`);
  }
  return true;
}

export function runAllyTurnAction(state: CombatState, unit: AllyUnit): void {
  if (unit.hp <= 0) return;
  const target = getDefaultUnitTarget(state);
  if (unit.atk > 0 && target) {
    dealEffectDamage(state, target, unit.atk);
    unit.lastTargetEnemyId = target.enemyId;
    logCombat(state, `${unit.name} โจมตีประจำเทิร์น ${unit.atk} แก่ ${target.name}`);
  } else if (target) {
    unit.lastTargetEnemyId = target.enemyId;
  }

  if (unit.postActionTag) {
    const up = !!unit.postActionUpgraded;
    const prevTarget = getEnemyById(state, unit.lastTargetEnemyId);
    switch (unit.postActionTag) {
      case 'PYR-11':
        if (prevTarget && prevTarget.alive) {
          applyBurnToEnemy(state, prevTarget, up ? 2 : 1, false);
        }
        break;
      case 'CRY-14':
        if (prevTarget && prevTarget.alive) {
          applyChillToEnemy(state, prevTarget, 1, false);
        }
        break;
      case 'DRU-04':
        gainPlayerGrowth(state, 1);
        break;
      case 'HOL-06':
        gainPlayerBlock(state, up ? 4 : 3);
        break;
      case 'SUM-15':
        if (prevTarget) {
          triggerChain(state, prevTarget, up ? 5 : 4, false);
        }
        break;
      case 'SUM-19':
        for (const other of state.allies) {
          if (other.unitId !== unit.unitId) {
            gainAllyBlock(other, up ? 6 : 4);
          }
        }
        break;
      case 'ELD-13':
        if (prevTarget && prevTarget.alive) {
          applyDoomToEnemy(prevTarget, up ? 3 : 2);
        }
        break;
    }
  }
}

export function getEligibleRecallCards(
  state: CombatState,
  allowedTypes: Array<'Attack' | 'Skill'>,
  maxPrintedCost?: number,
): CardInstance[] {
  return state.discardPile.filter((inst) => {
    if (inst.temporary || inst.recalledThisFight) return false;
    const def = getCardDef(inst.cardId);
    if (!allowedTypes.includes(def.cardType as 'Attack' | 'Skill')) return false;
    if (maxPrintedCost !== undefined && def.manaCost > maxPrintedCost) return false;
    return true;
  });
}

export function recallCard(
  state: CombatState,
  discardInstanceId: string,
  tempCostDelta = 0,
): CardInstance | null {
  if (state.player.recallCountThisTurn >= 2) return null;
  if (state.hand.length >= 10) return null;
  const idx = state.discardPile.findIndex((c) => c.instanceId === discardInstanceId);
  if (idx < 0) return null;
  const card = state.discardPile[idx];
  if (card.temporary || card.recalledThisFight) return null;
  const def = getCardDef(card.cardId);
  if (def.cardType !== 'Attack' && def.cardType !== 'Skill') return null;

  state.discardPile.splice(idx, 1);
  card.recalledThisFight = true;
  card.tempCostDelta += tempCostDelta;
  state.hand.push(card);
  state.player.recallCountThisTurn += 1;

  if (hasRelic(state, 'salvaged_spine') && !state.player.relicFlags.salvagedSpineUsed) {
    state.player.relicFlags.salvagedSpineUsed = true;
    gainPlayerBlock(state, 7);
    bankMana(state, 1);
    logCombat(state, `Salvaged Spine ทำงาน: รับ Block 7 และ Bank 1`);
  }

  logCombat(state, `Recall ${def.name} ขึ้นมือ`);
  return card;
}

export function addDelayEntry(
  state: CombatState,
  entry: Omit<DelayEntry, 'delayId'>,
): DelayEntry | null {
  if (state.delayQueue.length >= 4) return null;
  const created: DelayEntry = { ...entry, delayId: `dl_${nextSeq(state)}` };
  state.delayQueue.push(created);
  return created;
}

export function executeDelayEntry(state: CombatState, entry: DelayEntry): boolean {
  let hadValidTarget = true;
  const up = entry.upgraded;
  const enemy = getEnemyById(state, entry.targetEnemyId);

  switch (entry.effectTag) {
    case 'ARC-08':
      drawCards(state, 1, false);
      break;
    case 'PYR-17':
      if (enemy && enemy.alive) {
        applyBurnToEnemy(state, enemy, up ? 5 : 4, false);
      } else {
        hadValidTarget = false;
      }
      break;
    case 'PYR-20':
      if (enemy && enemy.alive) {
        const cap = up ? 22 : 16;
        const loss = Math.min(cap, enemy.burn);
        if (loss > 0) loseEnemyHp(state, enemy, loss);
      } else {
        hadValidTarget = false;
      }
      break;
    case 'CRY-17':
      if (enemy && enemy.alive) {
        applyChillToEnemy(state, enemy, up ? 5 : 4, false);
      } else {
        hadValidTarget = false;
      }
      break;
    case 'CRY-20':
      gainPlayerBlock(state, up ? 10 : 7);
      if (enemy && enemy.alive) {
        applyChillToEnemy(state, enemy, up ? 4 : 3, false);
      }
      break;
    case 'ELC-14': {
      // End of turn: 3/5 + 2 per real spell played AFTER this card (stored in payload.spellIndexAtCast)
      const castIdx = Number(entry.payload?.spellIndexAtCast ?? state.player.realSpellsPlayedThisTurn.length);
      const afterCount = Math.max(0, state.player.realSpellsPlayedThisTurn.length - castIdx);
      const bonus = Math.min(up ? 10 : 8, afterCount * 2);
      const dmg = (up ? 5 : 3) + bonus;
      if (enemy && enemy.alive) {
        dealEffectDamage(state, enemy, dmg);
      } else {
        hadValidTarget = false;
      }
      break;
    }
    case 'ELC-20': {
      const schools = new Set<MagicSchool>(
        state.player.realSpellsPlayedThisTurn.map((s) => s.school),
      );
      const perSchool = up ? 6 : 5;
      const cap = up ? 30 : 25;
      const dmg = Math.min(cap, schools.size * perSchool);
      if (enemy && enemy.alive) {
        dealEffectDamage(state, enemy, dmg);
      } else {
        hadValidTarget = false;
      }
      break;
    }
    case 'DRU-14':
      healPlayer(state, up ? 4 : 3);
      break;
    case 'CHR-02':
      if (enemy && enemy.alive) {
        dealEffectDamage(state, enemy, up ? 6 : 5);
      } else {
        hadValidTarget = false;
      }
      break;
    case 'CHR-04':
      gainPlayerBlock(state, up ? 6 : 5);
      break;
    case 'CHR-09':
      if (up) gainPlayerBlock(state, 4);
      if (enemy && enemy.alive) {
        applyWeakToEnemy(enemy, 1);
      } else if (!up) {
        hadValidTarget = false;
      }
      break;
    case 'CHR-12_1':
      if (enemy && enemy.alive) {
        dealEffectDamage(state, enemy, up ? 8 : 6);
      } else {
        hadValidTarget = false;
      }
      break;
    case 'CHR-12_2':
      if (enemy && enemy.alive) {
        dealEffectDamage(state, enemy, up ? 10 : 8);
      } else {
        hadValidTarget = false;
      }
      break;
    case 'CHR-13':
      gainPlayerBlock(state, up ? 5 : 4);
      break;
    case 'CHR-16':
      drawCards(state, 2, false);
      break;
    case 'CHR-17': {
      const target = enemy && enemy.alive ? enemy : getLowestHpEnemy(state);
      if (target && target.alive) {
        dealEffectDamage(state, target, up ? 18 : 14);
      } else {
        hadValidTarget = false;
      }
      break;
    }
    case 'HOL-19':
      gainPlayerEvasion(state, 1);
      if (up) gainPlayerBlock(state, 4);
      break;
    case 'HOL-20':
      drawCards(state, 1, false);
      break;
    case 'ILL-14':
      if (state.player.evasionDodgedLastEnemyPhase) {
        drawCards(state, up ? 3 : 2, false);
      }
      break;
    default:
      hadValidTarget = false;
  }

  return hadValidTarget;
}

export function onStartTurnDelayProcessed(state: CombatState): void {
  state.player.delayProcessedThisTurn = true;
  const ledger = findPower(state, 'CHR-10');
  if (ledger && !ledger.usedThisTurn) {
    ledger.usedThisTurn = true;
    drawCards(state, 1, false);
    if (ledger.upgraded) {
      gainPlayerBlock(state, 3);
    }
    logCombat(state, `Tomorrow's Ledger ทำงาน: จั่ว 1 ใบ${ledger.upgraded ? ' และ Block 3' : ''}`);
  }
}

export function accelerateDelays(
  state: CombatState,
  delayIds: string[],
  amount = 1,
): number {
  const selectedIds = new Set(delayIds);
  const targets = state.delayQueue.filter(
    (d) => d.timing === 'start_of_turn' && selectedIds.has(d.delayId),
  );
  if (targets.length === 0) return 0;

  // GDD 4: Reduce time on ALL selected items first, then execute those <= 0 in booking order
  for (const item of targets) {
    item.turnsRemaining -= amount;
  }

  const ready = state.delayQueue.filter(
    (d) => d.timing === 'start_of_turn' && selectedIds.has(d.delayId) && d.turnsRemaining <= 0,
  );
  state.delayQueue = state.delayQueue.filter(
    (d) => !(d.timing === 'start_of_turn' && selectedIds.has(d.delayId) && d.turnsRemaining <= 0),
  );

  for (const entry of ready) {
    const valid = executeDelayEntry(state, entry);
    if (valid) {
      onStartTurnDelayProcessed(state);
    }
  }
  return ready.length;
}

export function autoForesightDefault(state: CombatState, n: number): void {
  // Leaves top N cards in place if no interactive choice supplied
  void state;
  void n;
}

export function applyForesightOrder(
  state: CombatState,
  viewCount: number,
  topIds?: string[],
  bottomIds?: string[],
): void {
  const actualCount = Math.min(viewCount, state.drawPile.length);
  if (actualCount <= 0) return;
  const viewed = state.drawPile.splice(0, actualCount);
  const byId = new Map(viewed.map((c) => [c.instanceId, c]));
  const used = new Set<string>();

  const top: CardInstance[] = [];
  if (topIds) {
    for (const id of topIds) {
      const c = byId.get(id);
      if (c && !used.has(id)) {
        top.push(c);
        used.add(id);
      }
    }
  }

  const bottom: CardInstance[] = [];
  if (bottomIds) {
    for (const id of bottomIds) {
      const c = byId.get(id);
      if (c && !used.has(id)) {
        bottom.push(c);
        used.add(id);
      }
    }
  }

  const middle = viewed.filter((c) => !used.has(c.instanceId));
  // Put top + middle at top of drawPile, and bottom at bottom of drawPile
  state.drawPile.unshift(...top, ...middle);
  state.drawPile.push(...bottom);
}

export function runForesight(
  state: CombatState,
  n: number,
  sourceCardId: string,
  options: PlayCardOptions,
  afterForesight?: () => void,
): void {
  const count = Math.min(n, state.drawPile.length);
  if (count <= 0) {
    afterForesight?.();
    return;
  }
  if (options.foresightTopIds || options.foresightBottomIds) {
    applyForesightOrder(state, count, options.foresightTopIds, options.foresightBottomIds);
    afterForesight?.();
    return;
  }
  if (options.interactive) {
    state.phase = 'awaiting_choice';
    state.pendingChoice = {
      kind: 'foresight',
      sourceCardId,
      cards: state.drawPile.slice(0, count),
    };
    state.pendingContinuation = afterForesight ?? (() => {});
    return;
  }
  afterForesight?.();
}

export function createMirageCopy(
  state: CombatState,
  sourceCard: CardInstance,
  tempCostDelta = 0,
): CardInstance | null {
  if (state.player.echoMirageCountThisTurn >= 3) return null;
  if (state.hand.length >= 10) return null;
  if (sourceCard.temporary) return null;
  const def = getCardDef(sourceCard.cardId);
  if (!isCardCopyable(def)) return null;

  const copy: CardInstance = {
    instanceId: `mir_${nextSeq(state)}`,
    cardId: sourceCard.cardId,
    upgraded: sourceCard.upgraded,
    temporary: true,
    tempCostDelta,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  };
  state.hand.push(copy);
  state.player.echoMirageCountThisTurn += 1;
  logCombat(state, `สร้างสำเนา Mirage ของ ${def.name}`);
  return copy;
}

export function echoCardFromHistory(
  state: CombatState,
  historyEntry: { cardId: string; upgraded: boolean; copyable: boolean },
  options: PlayCardOptions,
): boolean {
  if (state.player.echoMirageCountThisTurn >= 3) return false;
  if (!historyEntry.copyable) return false;
  const handler = getCardEffectHandler(historyEntry.cardId);
  if (!handler) return false;

  state.player.echoMirageCountThisTurn += 1;
  const tempInst: CardInstance = {
    instanceId: `echo_${nextSeq(state)}`,
    cardId: historyEntry.cardId,
    upgraded: historyEntry.upgraded,
    temporary: true,
    tempCostDelta: 0,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  };
  logCombat(state, `Echo ${getCardDef(historyEntry.cardId).name}`);
  handler(state, tempInst, historyEntry.upgraded, false, options);
  return true;
}

export function discardHandCard(state: CombatState, instanceId: string): CardInstance | null {
  const idx = state.hand.findIndex((c) => c.instanceId === instanceId);
  if (idx < 0) return null;
  const [card] = state.hand.splice(idx, 1);
  card.retainedLastTurn = false;
  card.retainedThisTurn = false;
  if (!card.temporary) {
    state.discardPile.push(card);
  }
  logCombat(state, `ทิ้ง ${getCardDef(card.cardId).name} ลง Discard`);
  return card;
}

export function exhaustHandCard(state: CombatState, instanceId: string): CardInstance | null {
  const idx = state.hand.findIndex((c) => c.instanceId === instanceId);
  if (idx < 0) return null;
  const [card] = state.hand.splice(idx, 1);
  card.retainedLastTurn = false;
  card.retainedThisTurn = false;
  if (!card.temporary) {
    state.exhaustPile.push(card);
  }
  logCombat(state, `Exhaust ${getCardDef(card.cardId).name}`);
  return card;
}

export function getRandomIntInCombat(state: CombatState, min: number, max: number): number {
  return nextInt(state.rng, 'deckShuffle', min, max);
}
