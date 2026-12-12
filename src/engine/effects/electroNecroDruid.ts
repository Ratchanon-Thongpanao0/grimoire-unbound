import { getCardDef } from '../catalog.ts';
import { getSpellContext } from '../combat.ts';
import {
  addDelayEntry,
  applyCurseToEnemy,
  applyDoomToEnemy,
  applyVulnerableToEnemy,
  applyWeakToEnemy,
  attackEnemy,
  attuneMana,
  bankMana,
  buffAllyAtk,
  buffAllyMaxHp,
  drawCards,
  gainAllyBlock,
  gainBonusMana,
  gainPlayerBlock,
  gainPlayerEvasion,
  gainPlayerGrowth,
  getAliveEnemies,
  getEligibleRecallCards,
  getTargetEnemyOrDefault,
  healAlly,
  healPlayer,
  killAlly,
  recallCard,
  resurrectFromRecord,
  runForesight,
  spendPlayerGrowth,
  summonAlly,
  triggerChain,
  type EffectFn,
} from '../combatPrimitives.ts';

export const ELC_NCR_DRU_EFFECTS: Record<string, EffectFn> = {
  // ================= ELECTROMANCY =================
  'ELC-01': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const spellCount = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    const isFirst = isReal && spellCount === 0;
    const dmg = (up ? 4 : 3) + (isFirst ? (up ? 2 : 1) : 0);
    attackEnemy(state, target, dmg, isReal);
  },
  'ELC-02': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 3 : 2);
    runForesight(state, up ? 2 : 1, 'ELC-02', options);
  },
  'ELC-03': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 8 : 6, isReal);
    triggerChain(state, target, up ? 4 : 3, isReal);
  },
  'ELC-04': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    const bonus = spells >= 2 ? (up ? 6 : 5) : 0;
    attackEnemy(state, target, (up ? 8 : 6) + bonus, isReal);
  },
  'ELC-05': (state, _card, up, isReal) => {
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    const bonus = spells >= 2 ? (up ? 5 : 4) : 0;
    gainPlayerBlock(state, (up ? 8 : 6) + bonus);
  },
  'ELC-06': (state, _card, up, isReal) => {
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    drawCards(state, 1 + (spells >= 2 ? (up ? 2 : 1) : 0), false);
  },
  'ELC-07': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    const hits = spells >= 3 ? 3 : 2;
    const perHit = up ? 4 : 3;
    for (let i = 0; i < hits; i++) {
      if (!target.alive) break;
      attackEnemy(state, target, perHit, isReal);
    }
  },
  'ELC-08': (state, _card, up, isReal) => {
    gainPlayerBlock(state, up ? 6 : 4);
    bankMana(state, 1);
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    if (spells >= (up ? 2 : 3)) bankMana(state, 1);
  },
  'ELC-09': (state, _card, up) => {
    if (up) drawCards(state, 1, false);
  },
  'ELC-10': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 7 : 5, isReal);
    const chained = triggerChain(state, target, up ? 5 : 4, isReal);
    if (!chained) {
      gainPlayerBlock(state, up ? 6 : 4);
    }
  },
  'ELC-11': (state, _card, up, isReal) => {
    getSpellContext(state).exhaustSelf = true;
    if (up) gainPlayerBlock(state, 3);
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    if (spells >= 3) {
      gainBonusMana(state, 1);
      drawCards(state, 1, false);
    }
  },
  'ELC-12': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    if (spells >= 2) applyVulnerableToEnemy(target, 1);
    attackEnemy(state, target, up ? 16 : 13, isReal);
  },
  'ELC-13': (state, _card, up, isReal) => {
    gainPlayerBlock(state, up ? 7 : 5);
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    if (spells >= (up ? 2 : 3)) {
      gainPlayerEvasion(state, 1);
    }
  },
  'ELC-14': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const ctx = getSpellContext(state);
    const spellIndexAtCast = ctx.spellCountBefore + (isReal ? 1 : 0);
    // End of turn delay (does NOT go through start_of_turn Perpetual Calendar)
    state.delayQueue.length < 4 &&
      state.delayQueue.push({
        delayId: `dl_${state.nextEntitySeq++}`,
        timing: 'end_of_turn',
        turnsRemaining: 0,
        sourceCardId: 'ELC-14',
        upgraded: up,
        targetEnemyId: target.enemyId,
        effectTag: 'ELC-14',
        payload: { spellIndexAtCast },
      });
  },
  'ELC-15': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    const bonus = Math.min(up ? 18 : 15, spells * 3);
    attackEnemy(state, target, (up ? 13 : 10) + bonus, isReal);
  },
  'ELC-16': (state, _card, up, isReal) => {
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    const comboMet = spells >= 3;
    for (const e of [...getAliveEnemies(state)]) {
      attackEnemy(state, e, up ? 11 : 8, isReal);
      if (e.alive && comboMet) applyWeakToEnemy(e, 1);
    }
  },
  'ELC-17': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 4);
  },
  'ELC-18': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const spells = isReal
      ? getSpellContext(state).spellCountBefore
      : state.player.realSpellsPlayedThisTurn.length;
    const comboMet = spells >= 3;
    attackEnemy(state, target, up ? 9 : 7, isReal);
    const chained = triggerChain(state, target, up ? 6 : 5, isReal);
    if (comboMet) {
      if (chained && chained.alive) {
        applyVulnerableToEnemy(chained, 2);
      } else if (!chained && target.alive) {
        applyVulnerableToEnemy(target, up ? 2 : 1);
      }
    }
  },
  'ELC-19': () => {
    // Power handled after 3rd real spell
  },
  'ELC-20': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerBlock(state, up ? 8 : 5);
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target && state.delayQueue.length < 4) {
      state.delayQueue.push({
        delayId: `dl_${state.nextEntitySeq++}`,
        timing: 'end_of_turn',
        turnsRemaining: 0,
        sourceCardId: 'ELC-20',
        upgraded: up,
        targetEnemyId: target.enemyId,
        effectTag: 'ELC-20',
      });
    }
  },

  // ================= NECROMANCY =================
  'NCR-01': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'NCR-01',
      name: 'Bone Runner',
      atk: up ? 4 : 3,
      hp: up ? 5 : 4,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'NCR-02': (state, _card, up) => {
    let blk = up ? 8 : 6;
    if (state.allies.length > 0) blk += up ? 3 : 2;
    gainPlayerBlock(state, blk);
  },
  'NCR-03': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 6 : 4);
    const eligible = getEligibleRecallCards(state, ['Skill'], 1);
    const pick =
      (options.targetDiscardInstanceId &&
        eligible.find((c) => c.instanceId === options.targetDiscardInstanceId)) ||
      eligible[0];
    if (pick) recallCard(state, pick.instanceId);
  },
  'NCR-04': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = state.player.unitDiedThisTurn ? (up ? 5 : 3) : 0;
    attackEnemy(state, target, (up ? 9 : 7) + bonus, isReal);
  },
  'NCR-05': (state, _card, up, _isReal, options) => {
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) {
      killAlly(state, ally);
      gainPlayerBlock(state, up ? 8 : 6);
      if (up) drawCards(state, 1, false);
    }
  },
  'NCR-06': (state, _card, up, _isReal, options) => {
    const u = summonAlly(state, {
      sourceCardId: 'NCR-06',
      name: 'Wick Skeleton',
      atk: up ? 3 : 2,
      hp: up ? 6 : 5,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
    runForesight(state, up ? 2 : 1, 'NCR-06', options);
  },
  'NCR-07': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 7 : 5, isReal);
    if (target.alive) applyCurseToEnemy(target, up ? 3 : 2);
  },
  'NCR-08': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 6 : 4);
    if (state.deathRecords.length > 0) {
      resurrectFromRecord(state, options.targetDeathRecordId);
    }
  },
  'NCR-09': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'NCR-09',
      name: 'Bone Warden',
      atk: up ? 3 : 2,
      hp: up ? 12 : 10,
      hasInnateGuard: true,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'NCR-10': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 9 : 7, isReal);
    if (target.alive && state.allies.length > 0) {
      const ally =
        (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
        (options.targetAllyId === '' ? undefined : state.allies[0]);
      if (ally) {
        killAlly(state, ally);
        attackEnemy(state, target, up ? 11 : 8, isReal);
      }
    }
  },
  'NCR-11': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    if (up) gainPlayerBlock(state, 4);
    const eligible = getEligibleRecallCards(state, ['Attack'], up ? 3 : 2);
    const pick =
      (options.targetDiscardInstanceId &&
        eligible.find((c) => c.instanceId === options.targetDiscardInstanceId)) ||
      eligible[0];
    if (pick) recallCard(state, pick.instanceId, -1);
  },
  'NCR-12': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 4);
  },
  'NCR-13': (state, _card, up, _isReal, options) => {
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) {
      killAlly(state, ally);
      drawCards(state, up ? 3 : 2, false);
      bankMana(state, 1);
    }
  },
  'NCR-14': (state, _card, up, isReal) => {
    const bonus = Math.min(up ? 9 : 6, state.deathRecords.length * (up ? 3 : 2));
    const dmg = (up ? 10 : 8) + bonus;
    for (const e of [...getAliveEnemies(state)]) {
      attackEnemy(state, e, dmg, isReal);
    }
  },
  'NCR-15': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const revived = resurrectFromRecord(state, options.targetDeathRecordId);
    if (revived) {
      buffAllyAtk(revived, up ? 3 : 2);
      revived.tempGuardThisRound = true;
    }
    if (up) gainPlayerBlock(state, 5);
  },
  'NCR-16': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (!ally) return;
    killAlly(state, ally);
    const eligible = getEligibleRecallCards(state, ['Attack', 'Skill']);
    const pick =
      (options.targetDiscardInstanceId &&
        eligible.find((c) => c.instanceId === options.targetDiscardInstanceId)) ||
      eligible[0];
    if (pick) recallCard(state, pick.instanceId, up ? -1 : 0);
  },
  'NCR-17': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const perHit = up ? 15 : 12;
    const hits = state.player.unitDiedThisTurn ? 2 : 1;
    for (let i = 0; i < hits; i++) {
      if (!target.alive) break;
      attackEnemy(state, target, perHit, isReal);
    }
  },
  'NCR-18': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 9 : 7);
    if (state.deathRecords.length >= 2) {
      const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
      if (target) applyDoomToEnemy(target, up ? 7 : 5);
    }
  },
  'NCR-19': () => {
    // Power handled on first real Summon spell
  },
  'NCR-20': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    state.player.resurrectCapThisTurn = 2;
    for (let i = 0; i < 2; i++) {
      const recId = options.targetDeathRecordIds?.[i];
      if (!resurrectFromRecord(state, recId)) break;
    }
    for (const u of state.allies) {
      buffAllyAtk(u, up ? 3 : 2);
    }
    if (up) gainPlayerBlock(state, 7);
  },

  // ================= DRUIDISM =================
  'DRU-01': (state, _card, up) => {
    gainPlayerBlock(state, up ? 8 : 6);
    gainPlayerGrowth(state, 1);
  },
  'DRU-02': (state, _card, up) => {
    gainPlayerGrowth(state, up ? 3 : 2);
    bankMana(state, 1);
  },
  'DRU-03': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    let dmg = up ? 9 : 7;
    if (state.player.growth >= 2) {
      spendPlayerGrowth(state, 2);
      getSpellContext(state).growthSpentThisSpell += 2;
      dmg += up ? 8 : 6;
    }
    attackEnemy(state, target, dmg, isReal);
  },
  'DRU-04': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'DRU-04',
      name: 'Root Sprout',
      atk: up ? 3 : 2,
      hp: up ? 6 : 5,
      postActionTag: 'DRU-04',
      postActionUpgraded: up,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'DRU-05': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerBlock(state, up ? 6 : 4);
    const wantSpend = options.spendGrowth !== 0 && state.player.growth >= 2;
    if (wantSpend) {
      spendPlayerGrowth(state, 2);
      getSpellContext(state).growthSpentThisSpell += 2;
      healPlayer(state, up ? 5 : 4);
    } else {
      healPlayer(state, up ? 3 : 2);
    }
  },
  'DRU-06': (state, _card, up, isReal) => {
    const alive = [...getAliveEnemies(state)];
    for (const e of alive) {
      attackEnemy(state, e, up ? 5 : 4, isReal);
    }
    gainPlayerGrowth(state, alive.length >= 2 ? (up ? 3 : 2) : 1);
  },
  'DRU-07': (state, _card, up, _isReal, options) => {
    runForesight(state, up ? 3 : 2, 'DRU-07', options);
    if (state.player.growth >= 3) {
      gainPlayerBlock(state, up ? 4 : 3);
    }
  },
  'DRU-08': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 8 : 6);
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) gainAllyBlock(ally, up ? 6 : 4);
  },
  'DRU-09': (state, _card, up) => {
    getSpellContext(state).exhaustSelf = true;
    attuneMana(state, 1);
    gainPlayerBlock(state, up ? 8 : 5);
  },
  'DRU-10': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 16 : 13, isReal);
    if (state.player.growth >= 3 && options.spendGrowth !== 0) {
      spendPlayerGrowth(state, 3);
      getSpellContext(state).growthSpentThisSpell += 3;
      gainPlayerBlock(state, up ? 9 : 7);
    }
  },
  'DRU-11': (state, _card, up) => {
    if (up) gainPlayerGrowth(state, 2);
  },
  'DRU-12': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    healPlayer(state, up ? 3 : 2);
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) healAlly(ally, up ? 7 : 5);
  },
  'DRU-13': (state, _card, up, _isReal, options) => {
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (!ally) return;
    const maxSpend = Math.min(3, options.spendGrowth ?? 3, state.player.growth);
    const spent = spendPlayerGrowth(state, maxSpend);
    getSpellContext(state).growthSpentThisSpell += spent;
    if (spent > 0) {
      buffAllyAtk(ally, spent);
      if (up) buffAllyMaxHp(ally, spent);
    }
    gainPlayerBlock(state, up ? 5 : 4);
  },
  'DRU-14': (state, _card, up) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerGrowth(state, up ? 3 : 2);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'DRU-14',
      upgraded: up,
      effectTag: 'DRU-14',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'DRU-15': (state, _card, up, _isReal, options) => {
    const u = summonAlly(state, {
      sourceCardId: 'DRU-15',
      name: 'Cedar Colossus',
      atk: up ? 7 : 6,
      hp: up ? 15 : 12,
    });
    if (u) {
      getSpellContext(state).summonedUnitsThisSpell.push(u);
      if (state.player.growth >= 4 && options.spendGrowth !== 0) {
        spendPlayerGrowth(state, 4);
        getSpellContext(state).growthSpentThisSpell += 4;
        buffAllyAtk(u, up ? 4 : 3);
      }
    }
  },
  'DRU-16': (state, _card, up, isReal, options) => {
    const cap = up ? 7 : 6;
    const req = options.spendGrowth ?? cap;
    const spent = spendPlayerGrowth(state, Math.min(cap, req));
    getSpellContext(state).growthSpentThisSpell += spent;
    const dmg = (up ? 12 : 9) + spent * 2;
    for (const e of [...getAliveEnemies(state)]) {
      attackEnemy(state, e, dmg, isReal);
    }
  },
  'DRU-17': (state, _card, up) => {
    if (up) gainPlayerGrowth(state, 2);
  },
  'DRU-18': (state, _card, up, _isReal, options) => {
    const req = options.spendGrowth ?? 4;
    const spent = spendPlayerGrowth(state, Math.min(4, req));
    getSpellContext(state).growthSpentThisSpell += spent;
    gainPlayerBlock(state, (up ? 7 : 5) + spent * 2);
    if (spent === 4) bankMana(state, 2);
  },
  'DRU-19': () => {
    // Power handled when Growth >= 2 spent in one go
  },
  'DRU-20': (state, _card, up) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerGrowth(state, up ? 5 : 4);
    if (state.allies.length > 0) {
      for (const u of state.allies) {
        buffAllyAtk(u, up ? 3 : 2);
      }
    } else if (state.allies.length < 3) {
      const u = summonAlly(state, {
        sourceCardId: 'DRU-20',
        name: 'Grove Stag',
        atk: up ? 7 : 6,
        hp: up ? 12 : 10,
      });
      if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
    }
  },
};

export { getCardDef };
