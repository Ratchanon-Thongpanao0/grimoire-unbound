import { getCardDef, isCardCopyable } from '../catalog.ts';
import { getSpellContext } from '../combat.ts';
import {
  accelerateDelays,
  addDelayEntry,
  applyVulnerableToEnemy,
  applyWeakToEnemy,
  attackEnemy,
  bankMana,
  createMirageCopy,
  drawCards,
  gainAllyBlock,
  gainBonusMana,
  gainPlayerBlock,
  gainPlayerEvasion,
  getTargetEnemyOrDefault,
  healPlayer,
  purifyPlayer,
  runForesight,
  summonAlly,
  type EffectFn,
} from '../combatPrimitives.ts';

export const CHR_HOL_ILL_EFFECTS: Record<string, EffectFn> = {
  // ================= CHRONOMANCY =================
  'CHR-01': (state, _card, up) => {
    gainPlayerBlock(state, up ? 11 : 8);
  },
  'CHR-02': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 9 : 7, isReal);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'CHR-02',
      upgraded: up,
      targetEnemyId: target.enemyId,
      effectTag: 'CHR-02',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'CHR-03': (state, _card, up, _isReal, options) => {
    runForesight(state, up ? 3 : 2, 'CHR-03', options);
  },
  'CHR-04': (state, _card, up) => {
    gainPlayerBlock(state, up ? 7 : 5);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'CHR-04',
      upgraded: up,
      effectTag: 'CHR-04',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'CHR-05': (state, _card, up, _isReal, options) => {
    const startDelays = state.delayQueue.filter((d) => d.timing === 'start_of_turn');
    if (startDelays.length === 0) {
      gainPlayerBlock(state, up ? 4 : 2);
    } else {
      const targetId =
        (options.targetDelayId &&
          startDelays.find((d) => d.delayId === options.targetDelayId)?.delayId) ||
        startDelays[0].delayId;
      accelerateDelays(state, [targetId], 1);
    }
  },
  'CHR-06': (state, _card, up, _isReal, options) => {
    const drawn = drawCards(state, up ? 2 : 1, false);
    const pick =
      (options.targetHandInstanceId &&
        state.hand.find((c) => c.instanceId === options.targetHandInstanceId && !c.temporary)) ||
      drawn.find((c) => !c.temporary) ||
      state.hand.find((c) => !c.temporary);
    if (pick) pick.retainedThisTurn = true;
  },
  'CHR-07': (state, _card, up) => {
    gainPlayerBlock(state, up ? 5 : 4);
    bankMana(state, 1);
    if (up && state.delayQueue.some((d) => d.timing === 'start_of_turn')) {
      bankMana(state, 1);
    }
  },
  'CHR-08': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) attackEnemy(state, target, up ? 18 : 15, isReal);
    if (state.player.delayProcessedThisTurn) {
      drawCards(state, up ? 2 : 1, false);
    }
  },
  'CHR-09': (state, _card, up, _isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    applyWeakToEnemy(target, 1);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'CHR-09',
      upgraded: up,
      targetEnemyId: target.enemyId,
      effectTag: 'CHR-09',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'CHR-10': (state, _card, up, _isReal, options) => {
    if (up) runForesight(state, 3, 'CHR-10', options);
  },
  'CHR-11': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const pick =
      (options.targetHandInstanceId &&
        state.hand.find((c) => c.instanceId === options.targetHandInstanceId && !c.temporary)) ||
      state.hand.find((c) => !c.temporary);
    if (pick) {
      pick.tempCostDelta -= up ? 2 : 1;
      pick.retainedThisTurn = true;
    }
  },
  'CHR-12': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 11 : 9, isReal);
    const first = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'CHR-12',
      upgraded: up,
      targetEnemyId: target.enemyId,
      effectTag: 'CHR-12_1',
    });
    if (first) getSpellContext(state).bookedStartDelayId = first.delayId;
    addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 2,
      sourceCardId: 'CHR-12',
      upgraded: up,
      targetEnemyId: target.enemyId,
      effectTag: 'CHR-12_2',
    });
  },
  'CHR-13': (state, _card, up) => {
    gainPlayerBlock(state, up ? 9 : 7);
    if (!state.delayQueue.some((d) => d.timing === 'start_of_turn')) {
      const entry = addDelayEntry(state, {
        timing: 'start_of_turn',
        turnsRemaining: 1,
        sourceCardId: 'CHR-13',
        upgraded: up,
        effectTag: 'CHR-13',
      });
      if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
    }
  },
  'CHR-14': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const retainedCount = state.hand.filter((c) => !c.temporary && c.retainedLastTurn).length;
    const bonus = Math.min(up ? 9 : 6, retainedCount * (up ? 3 : 2));
    attackEnemy(state, target, (up ? 8 : 6) + bonus, isReal);
  },
  'CHR-15': (state, _card, up, _isReal, options) => {
    const startDelays = state.delayQueue.filter((d) => d.timing === 'start_of_turn');
    const chosenIds = options.targetDelayIds
      ? options.targetDelayIds.slice(0, 2)
      : startDelays.slice(0, 2).map((d) => d.delayId);
    if (chosenIds.length > 0) {
      accelerateDelays(state, chosenIds, 1);
    }
    gainPlayerBlock(state, up ? 7 : 4);
  },
  'CHR-16': (state, _card, up) => {
    gainPlayerBlock(state, up ? 15 : 12);
    bankMana(state, 1);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'CHR-16',
      upgraded: up,
      effectTag: 'CHR-16',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'CHR-17': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 13 : 10, isReal);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'CHR-17',
      upgraded: up,
      targetEnemyId: target.enemyId,
      effectTag: 'CHR-17',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'CHR-18': (state, _card, up) => {
    gainPlayerBlock(state, up ? 7 : 5);
    const retainedCount = state.hand.filter((c) => !c.temporary && c.retainedLastTurn).length;
    bankMana(state, Math.min(up ? 3 : 2, retainedCount));
  },
  'CHR-19': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    gainBonusMana(state, 2);
    drawCards(state, 3, false);
    if (up) gainPlayerBlock(state, 5);
    const startDelays = state.delayQueue.filter((d) => d.timing === 'start_of_turn');
    if (startDelays.length > 0) {
      const targetId =
        (options.targetDelayId &&
          startDelays.find((d) => d.delayId === options.targetDelayId)?.delayId) ||
        startDelays[0].delayId;
      accelerateDelays(state, [targetId], 1);
    }
  },
  'CHR-20': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 6);
  },

  // ================= HOLY MAGIC =================
  'HOL-01': (state, _card, up) => {
    gainPlayerBlock(state, up ? 11 : 8);
  },
  'HOL-02': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 7 : 5);
    purifyPlayer(state, up ? 3 : 2, ['Burn', 'Weak', 'Vulnerable', 'Corruption'], options.purifyDistribution);
  },
  'HOL-03': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = state.player.block >= 6 ? (up ? 6 : 4) : 0;
    attackEnemy(state, target, (up ? 9 : 7) + bonus, isReal);
  },
  'HOL-04': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerBlock(state, up ? 4 : 2);
    purifyPlayer(state, up ? 2 : 1, ['Burn', 'Weak', 'Vulnerable', 'Corruption'], options.purifyDistribution);
  },
  'HOL-05': (state, _card, up) => {
    gainPlayerBlock(state, up ? 6 : 4);
    drawCards(state, 1, false);
  },
  'HOL-06': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'HOL-06',
      name: 'Lantern Wisp',
      atk: up ? 2 : 1,
      hp: up ? 6 : 5,
      postActionTag: 'HOL-06',
      postActionUpgraded: up,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'HOL-07': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 8 : 5, isReal);
    if (target.alive) applyWeakToEnemy(target, 1);
  },
  'HOL-08': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    healPlayer(state, up ? 3 : 2);
    purifyPlayer(state, up ? 3 : 2, ['Burn', 'Weak', 'Vulnerable', 'Corruption'], options.purifyDistribution);
  },
  'HOL-09': (state, _card, up, _isReal, options) => {
    const hasDebuff =
      state.player.burn > 0 ||
      state.player.weak > 0 ||
      state.player.vulnerable > 0 ||
      state.player.corruption > 0;
    gainPlayerBlock(state, up ? 16 : 13);
    if (hasDebuff) {
      purifyPlayer(state, up ? 3 : 2, ['Burn', 'Weak', 'Vulnerable', 'Corruption'], options.purifyDistribution);
      gainPlayerBlock(state, up ? 4 : 3);
    }
  },
  'HOL-10': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = Math.min(up ? 12 : 9, state.player.block);
    attackEnemy(state, target, (up ? 8 : 6) + bonus, isReal);
  },
  'HOL-11': (state, _card, up, _isReal, options) => {
    if (up) {
      purifyPlayer(state, 1, ['Burn', 'Weak', 'Vulnerable', 'Corruption'], options.purifyDistribution);
    }
  },
  'HOL-12': (state, _card, up) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerBlock(state, up ? 6 : 4);
    gainPlayerEvasion(state, 1);
  },
  'HOL-13': (state, _card, up) => {
    gainPlayerBlock(state, up ? 8 : 6);
    for (const u of state.allies) {
      gainAllyBlock(u, up ? 6 : 4);
    }
  },
  'HOL-14': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const hasAttack = target.currentIntent.steps.some((s) => s.kind === 'attack');
    attackEnemy(state, target, up ? 16 : 12, isReal);
    if (hasAttack) gainPlayerBlock(state, up ? 7 : 6);
  },
  'HOL-15': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 5);
  },
  'HOL-16': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = Math.min(up ? 20 : 16, state.player.block);
    attackEnemy(state, target, (up ? 16 : 12) + bonus, isReal);
    state.player.block = Math.max(0, state.player.block - 6);
  },
  'HOL-17': (state, _card, up, _isReal, options) => {
    const removed = purifyPlayer(
      state,
      up ? 5 : 4,
      ['Burn', 'Weak', 'Vulnerable', 'Corruption'],
      options.purifyDistribution,
    );
    gainPlayerBlock(state, up ? 15 : 12);
    if (removed >= 2) drawCards(state, up ? 2 : 1, false);
  },
  'HOL-18': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    healPlayer(state, up ? 4 : 2);
    purifyPlayer(state, up ? 3 : 2, ['Burn', 'Weak', 'Vulnerable', 'Corruption'], options.purifyDistribution);
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) ally.tempGuardThisRound = true;
  },
  'HOL-19': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerBlock(state, up ? 23 : 18);
    purifyPlayer(state, up ? 6 : 5, ['Burn', 'Weak', 'Vulnerable', 'Corruption'], options.purifyDistribution);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'HOL-19',
      upgraded: up,
      effectTag: 'HOL-19',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'HOL-20': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 6);
  },

  // ================= ILLUSION =================
  'ILL-01': (state, _card, up, _isReal, options) => {
    gainPlayerEvasion(state, 1);
    runForesight(state, up ? 2 : 1, 'ILL-01', options, () => {
      if (up) gainPlayerBlock(state, 2);
    });
  },
  'ILL-02': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = state.player.evasionDodgedLastEnemyPhase ? (up ? 7 : 5) : 0;
    attackEnemy(state, target, (up ? 8 : 6) + bonus, isReal);
  },
  'ILL-03': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'ILL-03',
      name: 'Paper Double',
      atk: 0,
      hp: up ? 4 : 2,
      hasInnateGuard: true,
      noDeathRecord: true,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'ILL-04': (state, _card, up, _isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) applyWeakToEnemy(target, 1);
    gainPlayerBlock(state, up ? 6 : 4);
  },
  'ILL-05': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const eligible = state.hand.filter(
      (c) => !c.temporary && isCardCopyable(getCardDef(c.cardId)),
    );
    const pick =
      (options.targetHandInstanceId &&
        eligible.find((c) => c.instanceId === options.targetHandInstanceId)) ||
      eligible[0];
    if (pick) createMirageCopy(state, pick, up ? -1 : 0);
  },
  'ILL-06': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    drawCards(state, 1, false);
    if (state.player.evasionDodgedLastEnemyPhase) {
      gainPlayerBlock(state, up ? 5 : 3);
      if (up) runForesight(state, 2, 'ILL-06', options);
    }
  },
  'ILL-07': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const dmg = up ? 7 : 5;
    const hits = state.player.miragePlayedThisTurn ? 2 : 1;
    for (let i = 0; i < hits; i++) {
      if (!target.alive) break;
      attackEnemy(state, target, dmg, isReal);
    }
  },
  'ILL-08': (state, _card, up) => {
    let blk = up ? 8 : 6;
    if (state.player.evasion > 0) blk += up ? 4 : 3;
    gainPlayerBlock(state, blk);
  },
  'ILL-09': (state, _card, up, _isReal, options) => {
    const eligible = state.hand.filter(
      (c) => !c.temporary && isCardCopyable(getCardDef(c.cardId)),
    );
    const pick =
      (options.targetHandInstanceId &&
        eligible.find((c) => c.instanceId === options.targetHandInstanceId)) ||
      eligible[0];
    if (pick) createMirageCopy(state, pick, -1);
    gainPlayerBlock(state, up ? 6 : 3);
  },
  'ILL-10': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'ILL-10',
      name: 'Veiled Duelist',
      atk: up ? 5 : 4,
      hp: up ? 10 : 8,
    });
    if (u) {
      getSpellContext(state).summonedUnitsThisSpell.push(u);
      gainPlayerEvasion(state, 1);
    }
  },
  'ILL-11': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 4);
  },
  'ILL-12': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const hasAttack = target.currentIntent.steps.some((s) => s.kind === 'attack');
    const bonus = !hasAttack ? (up ? 9 : 6) : 0;
    attackEnemy(state, target, (up ? 16 : 13) + bonus, isReal);
  },
  'ILL-13': (state, _card, up, _isReal, options) => {
    gainPlayerEvasion(state, 1);
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) {
      const multiHit = target.currentIntent.steps.some((s) => s.kind === 'attack' && s.hits >= 2);
      if (multiHit) gainPlayerBlock(state, up ? 7 : 4);
    }
  },
  'ILL-14': (state, _card, up, _isReal, options) => {
    if (up) gainPlayerBlock(state, 3);
    runForesight(state, 3, 'ILL-14', options, () => {
      const entry = addDelayEntry(state, {
        timing: 'start_of_turn',
        turnsRemaining: 1,
        sourceCardId: 'ILL-14',
        upgraded: up,
        effectTag: 'ILL-14',
      });
      if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
    });
  },
  'ILL-15': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 17 : 14, isReal);
    if (state.player.miragePlayedThisTurn) {
      if (target.alive) applyVulnerableToEnemy(target, 2);
      if (up) gainPlayerBlock(state, 4);
    }
  },
  'ILL-16': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const eligible = state.hand.filter(
      (c) => !c.temporary && isCardCopyable(getCardDef(c.cardId)),
    );
    const pick =
      (options.targetHandInstanceId &&
        eligible.find((c) => c.instanceId === options.targetHandInstanceId)) ||
      eligible[0];
    if (pick) {
      const created = createMirageCopy(state, pick, -1);
      if (created && getCardDef(created.cardId).cardType === 'Skill') {
        gainPlayerEvasion(state, 1);
        if (up) gainPlayerBlock(state, 4);
      }
    }
  },
  'ILL-17': (state, _card, up) => {
    for (let i = 0; i < 2; i++) {
      if (state.allies.length >= 3) break;
      const u = summonAlly(state, {
        sourceCardId: 'ILL-17',
        name: 'Paper Double',
        atk: 0,
        hp: up ? 7 : 5,
        hasInnateGuard: true,
        noDeathRecord: true,
      });
      if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
    }
    gainPlayerBlock(state, up ? 8 : 6);
  },
  'ILL-18': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    let dmg = up ? 11 : 8;
    if (state.player.evasion > 0 && options.binaryChoice !== 'keep_evasion') {
      state.player.evasion -= 1;
      dmg += up ? 14 : 11;
    }
    attackEnemy(state, target, dmg, isReal);
  },
  'ILL-19': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 6);
  },
  'ILL-20': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const eligible = state.hand.filter(
      (c) => !c.temporary && isCardCopyable(getCardDef(c.cardId)),
    );
    const picks: typeof eligible = [];
    const seenCardIds = new Set<string>();
    if (options.targetHandInstanceIds) {
      for (const id of options.targetHandInstanceIds) {
        const c = eligible.find((x) => x.instanceId === id);
        if (c && !seenCardIds.has(c.cardId)) {
          seenCardIds.add(c.cardId);
          picks.push(c);
          if (picks.length >= 2) break;
        }
      }
    } else {
      for (const c of eligible) {
        if (!seenCardIds.has(c.cardId)) {
          seenCardIds.add(c.cardId);
          picks.push(c);
          if (picks.length >= 2) break;
        }
      }
    }
    for (const p of picks) {
      createMirageCopy(state, p, -1);
    }
    gainPlayerEvasion(state, 1);
    if (up) gainPlayerBlock(state, 6);
  },
};
