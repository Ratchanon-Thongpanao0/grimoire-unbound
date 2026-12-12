import { getCardDef, isCardCopyable } from '../catalog.ts';
import { getSpellContext } from '../combat.ts';
import {
  addDelayEntry,
  applyBurnToEnemy,
  applyChillToEnemy,
  applyVulnerableToEnemy,
  applyWeakToEnemy,
  attackEnemy,
  discardHandCard,
  drawCards,
  echoCardFromHistory,
  gainBonusMana,
  gainPlayerBlock,
  getAliveEnemies,
  getEnemyById,
  getTargetEnemyOrDefault,
  loseEnemyHp,
  pullBurnFromEnemy,
  pullChillFromEnemy,
  purifyPlayer,
  runForesight,
  summonAlly,
  type EffectFn,
} from '../combatPrimitives.ts';

export const ARC_PYR_CRY_EFFECTS: Record<string, EffectFn> = {
  // ================= ARCANE =================
  'ARC-01': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) attackEnemy(state, target, up ? 7 : 5, isReal);
    drawCards(state, 1, false);
  },
  'ARC-02': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 7 : 5);
    runForesight(state, up ? 3 : 2, 'ARC-02', options);
  },
  'ARC-03': (state, _card, up, _isReal, options) => {
    runForesight(state, up ? 5 : 4, 'ARC-03', options, () => {
      drawCards(state, 2, false);
    });
  },
  'ARC-04': (state, _card, up, _isReal, options) => {
    const pick = options.targetHandInstanceId
      ? state.hand.find((c) => c.instanceId === options.targetHandInstanceId && !c.temporary)
      : undefined;
    if (pick) {
      const def = getCardDef(pick.cardId);
      discardHandCard(state, pick.instanceId);
      if (def.cardType === 'Power') {
        runForesight(state, up ? 3 : 2, 'ARC-04', options, () => {
          drawCards(state, 2, false);
        });
      } else {
        drawCards(state, 2, false);
      }
    } else {
      drawCards(state, 1, false);
      if (up) gainPlayerBlock(state, 2);
    }
  },
  'ARC-05': (state, _card, up, _isReal, options) => {
    const drawn = drawCards(state, up ? 2 : 1, false);
    const targetCard =
      (options.targetHandInstanceId &&
        state.hand.find((c) => c.instanceId === options.targetHandInstanceId)) ||
      drawn[0] ||
      state.hand.find((c) => getCardDef(c.cardId).manaCost > 0);
    if (targetCard) {
      targetCard.tempCostDelta -= 1;
    }
  },
  'ARC-06': (state, _card, up, isReal, options) => {
    // Check hand >= 4 at start of resolution (before card moved out, hand had >= 5, so hand.length >= 4 after removing itself)
    const bigHand = state.hand.length >= 4;
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) {
      const base = up ? 14 : 11;
      const bonus = bigHand ? (up ? 6 : 5) : 0;
      attackEnemy(state, target, base + bonus, isReal);
    }
  },
  'ARC-07': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 4 : 3);
    runForesight(state, up ? 2 : 1, 'ARC-07', options);
  },
  'ARC-08': (state, _card, up) => {
    gainPlayerBlock(state, up ? 7 : 5);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'ARC-08',
      upgraded: up,
      effectTag: 'ARC-08',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'ARC-09': (state, _card, up, _isReal, options) => {
    if (up) gainPlayerBlock(state, 3);
    const historyCopyables = state.player.realSpellsPlayedThisTurn.filter((h) => h.copyable);
    const chosen =
      (options.targetHistoryInstanceId &&
        historyCopyables.find((h) => h.instanceId === options.targetHistoryInstanceId)) ||
      historyCopyables[historyCopyables.length - 1];
    if (chosen) {
      echoCardFromHistory(state, chosen, {
        ...options,
        targetEnemyId: options.secondaryEnemyId ?? options.targetEnemyId,
      });
    }
  },
  'ARC-10': (state, _card, up) => {
    const drawn = drawCards(state, 2, false);
    if (drawn.length === 2) {
      const s1 = getCardDef(drawn[0].cardId).school;
      const s2 = getCardDef(drawn[1].cardId).school;
      const cond = up ? s1 !== 'Arcane' || s2 !== 'Arcane' : s1 !== s2;
      if (cond) gainBonusMana(state, 1);
    } else if (up && drawn.length === 1 && getCardDef(drawn[0].cardId).school !== 'Arcane') {
      gainBonusMana(state, 1);
    }
  },
  'ARC-11': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    if (up) drawCards(state, 1, false);
    const pick =
      (options.targetHandInstanceId &&
        state.hand.find((c) => c.instanceId === options.targetHandInstanceId)) ||
      state.hand.find((c) => getCardDef(c.cardId).manaCost >= 2) ||
      state.hand[0];
    if (pick) pick.tempCostDelta -= 2;
  },
  'ARC-12': () => {
    // Power: handled at start of player turn
  },
  'ARC-13': (state, _card, up) => {
    let blk = up ? 8 : 6;
    if (state.player.realSpellsPlayedThisTurn.some((h) => h.cardType === 'Attack')) {
      blk += up ? 5 : 4;
    }
    gainPlayerBlock(state, blk);
  },
  'ARC-14': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) {
      target.block = 0;
      attackEnemy(state, target, up ? 14 : 10, isReal);
    }
  },
  'ARC-15': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    if (up) gainPlayerBlock(state, 5);
    const copyables = state.player.realSpellsPlayedThisTurn.filter((h) => h.copyable);
    const picks: typeof copyables = [];
    const seenCardIds = new Set<string>();
    if (options.targetHistoryInstanceIds) {
      for (const id of options.targetHistoryInstanceIds) {
        const h = copyables.find((c) => c.instanceId === id);
        if (h && !seenCardIds.has(h.cardId)) {
          seenCardIds.add(h.cardId);
          picks.push(h);
          if (picks.length >= 2) break;
        }
      }
    } else {
      for (let i = copyables.length - 1; i >= 0 && picks.length < 2; i--) {
        const h = copyables[i];
        if (!seenCardIds.has(h.cardId)) {
          seenCardIds.add(h.cardId);
          picks.push(h);
        }
      }
    }
    for (let i = 0; i < picks.length; i++) {
      const targetId =
        options.secondaryTargetEnemyIds?.[i] ?? options.secondaryEnemyId ?? options.targetEnemyId;
      echoCardFromHistory(state, picks[i], { ...options, targetEnemyId: targetId });
    }
  },
  'ARC-16': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 6);
  },
  'ARC-17': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    if (up) gainPlayerBlock(state, 4);
    const moveOne = (type: 'Attack' | 'Skill', preferredId?: string) => {
      if (state.hand.length >= 10) return;
      const idx = state.drawPile.findIndex(
        (c) =>
          !c.temporary &&
          getCardDef(c.cardId).cardType === type &&
          (!preferredId || c.instanceId === preferredId),
      );
      const fallbackIdx =
        idx >= 0
          ? idx
          : state.drawPile.findIndex(
              (c) => !c.temporary && getCardDef(c.cardId).cardType === type,
            );
      if (fallbackIdx >= 0) {
        const [moved] = state.drawPile.splice(fallbackIdx, 1);
        state.hand.push(moved);
      }
    };
    moveOne('Attack', options.targetDrawInstanceIds?.[0]);
    moveOne('Skill', options.targetDrawInstanceIds?.[1]);
  },
  'ARC-18': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const schools = new Set(state.player.realSpellsPlayedThisTurn.map((h) => h.school));
    const bonus = Math.min(up ? 16 : 12, schools.size * (up ? 4 : 3));
    attackEnemy(state, target, (up ? 20 : 16) + bonus, isReal);
  },
  'ARC-19': (state, _card, up) => {
    if (up) drawCards(state, 2, false);
  },
  'ARC-20': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const eligible = state.drawPile.filter(
      (c) => !c.temporary && isCardCopyable(getCardDef(c.cardId)),
    );
    const picks: typeof eligible = [];
    const usedIds = new Set<string>();
    if (options.targetDrawInstanceIds) {
      for (const id of options.targetDrawInstanceIds) {
        const c = eligible.find((x) => x.instanceId === id);
        if (c && !usedIds.has(c.cardId)) {
          usedIds.add(c.cardId);
          picks.push(c);
          if (picks.length >= 2) break;
        }
      }
    } else {
      for (const c of eligible) {
        if (!usedIds.has(c.cardId)) {
          usedIds.add(c.cardId);
          picks.push(c);
          if (picks.length >= 2) break;
        }
      }
    }
    for (const p of picks) {
      if (state.hand.length >= 10) break;
      const idx = state.drawPile.findIndex((c) => c.instanceId === p.instanceId);
      if (idx >= 0) {
        const [moved] = state.drawPile.splice(idx, 1);
        moved.tempCostDelta -= up ? 2 : 1;
        state.hand.push(moved);
      }
    }
    if (up) gainPlayerBlock(state, 6);
  },

  // ================= PYROMANCY =================
  'PYR-01': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 5 : 4, isReal);
    if (target.alive) applyBurnToEnemy(state, target, up ? 6 : 4, isReal);
  },
  'PYR-02': (state, _card, up, isReal) => {
    for (const e of [...getAliveEnemies(state)]) {
      attackEnemy(state, e, up ? 4 : 3, isReal);
      if (e.alive) applyBurnToEnemy(state, e, up ? 3 : 2, isReal);
    }
  },
  'PYR-03': (state, _card, up) => {
    let blk = up ? 7 : 5;
    if (getAliveEnemies(state).some((e) => e.burn > 0)) {
      blk += up ? 4 : 3;
    }
    gainPlayerBlock(state, blk);
  },
  'PYR-04': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const amt = target.burn > 0 ? (up ? 3 : 2) : up ? 2 : 1;
    applyBurnToEnemy(state, target, amt, isReal);
  },
  'PYR-05': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 13 : 10, isReal);
    if (target.alive && target.burn > 0) {
      const add = Math.min(up ? 7 : 5, target.burn);
      applyBurnToEnemy(state, target, add, isReal);
    }
  },
  'PYR-06': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const pulled = pullBurnFromEnemy(target, up ? 6 : 5);
    const base = up ? 7 : 5;
    attackEnemy(state, target, base + pulled * 2, isReal);
  },
  'PYR-07': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    applyWeakToEnemy(target, 1);
    applyBurnToEnemy(state, target, up ? 4 : 2, isReal);
  },
  'PYR-08': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) applyBurnToEnemy(state, target, up ? 4 : 3, isReal);
    drawCards(state, up ? 2 : 1, false);
  },
  'PYR-09': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const hasCold = target.chill > 0 || target.freeze;
    const base = up ? 14 : 11;
    const bonus = hasCold ? (up ? 12 : 9) : 0;
    attackEnemy(state, target, base + bonus, isReal);
  },
  'PYR-10': (state, _card, up) => {
    const burningCount = getAliveEnemies(state).filter((e) => e.burn > 0).length;
    const bonus = Math.min(up ? 12 : 9, burningCount * 3);
    gainPlayerBlock(state, (up ? 6 : 4) + bonus);
  },
  'PYR-11': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'PYR-11',
      name: 'Ember Hound',
      atk: up ? 4 : 3,
      hp: up ? 6 : 5,
      postActionTag: 'PYR-11',
      postActionUpgraded: up,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'PYR-12': (state, _card, up, _isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const pulled = pullBurnFromEnemy(target, up ? 5 : 4);
    gainPlayerBlock(state, (up ? 6 : 4) + pulled * 2);
  },
  'PYR-13': (state, _card, up, isReal, options) => {
    const alive = getAliveEnemies(state);
    if (alive.length < 2) return;
    const src = getEnemyById(state, options.targetEnemyId) ?? alive[0];
    const dst =
      getEnemyById(state, options.secondaryEnemyId) ??
      alive.find((e) => e.enemyId !== src.enemyId)!;
    const moved = pullBurnFromEnemy(src, up ? 8 : 5);
    if (moved > 0) applyBurnToEnemy(state, dst, moved, isReal);
    if (up) applyBurnToEnemy(state, dst, 2, isReal);
  },
  'PYR-14': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 5);
  },
  'PYR-15': (state, _card, up, isReal) => {
    const alive = [...getAliveEnemies(state)];
    const hadBurn = new Map(alive.map((e) => [e.enemyId, e.burn > 0]));
    for (const e of alive) {
      const dmg = (up ? 15 : 12) + (hadBurn.get(e.enemyId) ? (up ? 6 : 5) : 0);
      attackEnemy(state, e, dmg, isReal);
      if (e.alive) applyBurnToEnemy(state, e, up ? 5 : 4, isReal);
    }
  },
  'PYR-16': (state, _card, up, isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const pulled = pullBurnFromEnemy(target, up ? 10 : 8);
    if (pulled > 0) {
      const res = loseEnemyHp(state, target, pulled);
      if (res.killed) {
        for (const other of getAliveEnemies(state)) {
          applyBurnToEnemy(state, other, pulled, isReal);
        }
      }
    }
  },
  'PYR-17': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    applyBurnToEnemy(state, target, up ? 5 : 4, isReal);
    applyChillToEnemy(state, target, up ? 3 : 2, isReal);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'PYR-17',
      upgraded: up,
      targetEnemyId: target.enemyId,
      effectTag: 'PYR-17',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'PYR-18': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    let dmg = up ? 24 : 20;
    if (target.burn >= 8) {
      pullBurnFromEnemy(target, 8);
      dmg += up ? 20 : 16;
    }
    attackEnemy(state, target, dmg, isReal);
  },
  'PYR-19': () => {
    // Power handled at start of player turn
  },
  'PYR-20': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerBlock(state, up ? 12 : 9);
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) {
      const entry = addDelayEntry(state, {
        timing: 'start_of_turn',
        turnsRemaining: 1,
        sourceCardId: 'PYR-20',
        upgraded: up,
        targetEnemyId: target.enemyId,
        effectTag: 'PYR-20',
      });
      if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
    }
  },

  // ================= CRYOMANCY =================
  'CRY-01': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 5 : 4, isReal);
    if (target.alive) applyChillToEnemy(state, target, up ? 4 : 3, isReal);
  },
  'CRY-02': (state, _card, up, _isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    let blk = up ? 8 : 6;
    if (target && (target.chill > 0 || target.freeze)) {
      blk += up ? 4 : 3;
    }
    gainPlayerBlock(state, blk);
  },
  'CRY-03': (state, _card, up, isReal, options) => {
    for (const e of getAliveEnemies(state)) {
      applyChillToEnemy(state, e, up ? 2 : 1, isReal);
    }
    runForesight(state, 1, 'CRY-03', options);
  },
  'CRY-04': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const hasAttackIntent = target.currentIntent.steps.some((s) => s.kind === 'attack');
    attackEnemy(state, target, up ? 8 : 6, isReal);
    if (target.alive && hasAttackIntent) {
      applyChillToEnemy(state, target, up ? 3 : 2, isReal);
    }
  },
  'CRY-05': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    let froze = false;
    if (target) {
      froze = applyChillToEnemy(state, target, up ? 3 : 2, isReal).frozeNow;
    }
    drawCards(state, froze ? 2 : 1, false);
    if (up && froze) gainPlayerBlock(state, 3);
  },
  'CRY-06': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const pulled = pullChillFromEnemy(target, up ? 4 : 3);
    attackEnemy(state, target, (up ? 8 : 6) + pulled * 2, isReal);
  },
  'CRY-07': (state, _card, up, isReal) => {
    gainPlayerBlock(state, up ? 7 : 5);
    for (const e of getAliveEnemies(state)) {
      applyChillToEnemy(state, e, up ? 2 : 1, isReal);
    }
  },
  'CRY-08': (state, _card, up, isReal) => {
    for (const e of [...getAliveEnemies(state)]) {
      attackEnemy(state, e, up ? 8 : 6, isReal);
      if (e.alive) applyChillToEnemy(state, e, 2, isReal);
    }
  },
  'CRY-09': (state, _card, up, isReal, options) => {
    gainPlayerBlock(state, up ? 6 : 4);
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) applyChillToEnemy(state, target, up ? 4 : 3, isReal);
  },
  'CRY-10': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const wasFrozen = target.freeze;
    attackEnemy(state, target, up ? 8 : 6, isReal);
    if (target.alive && wasFrozen) {
      applyVulnerableToEnemy(target, up ? 2 : 1);
    }
  },
  'CRY-11': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 4);
  },
  'CRY-12': (state, _card, up, _isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const pulled = pullChillFromEnemy(target, 4);
    drawCards(state, 1, false);
    if (pulled >= 3) drawCards(state, up ? 2 : 1, false);
  },
  'CRY-13': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = target.chill > 0 || target.freeze ? 1 : 0;
    const perHit = (up ? 5 : 4) + bonus;
    for (let i = 0; i < 3; i++) {
      if (!target.alive) break;
      attackEnemy(state, target, perHit, isReal);
    }
  },
  'CRY-14': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'CRY-14',
      name: 'Rime Owl',
      atk: up ? 3 : 2,
      hp: up ? 8 : 6,
      postActionTag: 'CRY-14',
      postActionUpgraded: up,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'CRY-15': (state, _card, up, isReal) => {
    let newFreeze = false;
    for (const e of getAliveEnemies(state)) {
      if (applyChillToEnemy(state, e, 5, isReal).frozeNow) {
        newFreeze = true;
      }
    }
    let blk = up ? 10 : 7;
    if (newFreeze) blk += up ? 6 : 4;
    gainPlayerBlock(state, blk);
  },
  'CRY-16': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const base = up ? 16 : 13;
    const bonus = target.freeze ? (up ? 14 : 11) : 0;
    attackEnemy(state, target, base + bonus, isReal);
  },
  'CRY-17': (state, _card, up, isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    applyChillToEnemy(state, target, up ? 3 : 2, isReal);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'CRY-17',
      upgraded: up,
      targetEnemyId: target.enemyId,
      effectTag: 'CRY-17',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
  'CRY-18': (state, _card, up, _isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    let blk = up ? 16 : 13;
    if (target && target.freeze) blk += up ? 5 : 4;
    gainPlayerBlock(state, blk);
    purifyPlayer(state, up ? 3 : 2, ['Burn', 'Weak', 'Vulnerable', 'Corruption'], options.purifyDistribution);
  },
  'CRY-19': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 5);
  },
  'CRY-20': (state, _card, up, isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    applyChillToEnemy(state, target, 6, isReal);
    const entry = addDelayEntry(state, {
      timing: 'start_of_turn',
      turnsRemaining: 1,
      sourceCardId: 'CRY-20',
      upgraded: up,
      targetEnemyId: target.enemyId,
      effectTag: 'CRY-20',
    });
    if (entry) getSpellContext(state).bookedStartDelayId = entry.delayId;
  },
};
