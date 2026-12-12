import { getCardDef } from '../catalog.ts';
import { getSpellContext } from '../combat.ts';
import {
  addPlayerCorruption,
  allyImmediateAttack,
  applyCurseToEnemy,
  applyDoomToEnemy,
  applyVulnerableToEnemy,
  attackEnemy,
  bankMana,
  buffAllyAtk,
  buffAllyMaxHp,
  discardHandCard,
  drawCards,
  exhaustHandCard,
  gainAllyBlock,
  gainBonusMana,
  gainPlayerBlock,
  gainPlayerForce,
  getAliveEnemies,
  getHighestHpEnemy,
  getLowestHpEnemy,
  getTargetEnemyOrDefault,
  healAlly,
  healPlayer,
  loseEnemyHp,
  payPlayerHp,
  purifyPlayer,
  recallCard,
  runForesight,
  summonAlly,
  type EffectFn,
} from '../combatPrimitives.ts';

export const SUM_BLD_ELD_NTR_EFFECTS: Record<string, EffectFn> = {
  // ================= SUMMONING =================
  'SUM-01': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'SUM-01',
      name: 'Lantern Fox',
      atk: up ? 4 : 3,
      hp: up ? 6 : 5,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'SUM-02': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'SUM-02',
      name: 'Pebble Tortoise',
      atk: up ? 2 : 1,
      hp: up ? 10 : 8,
      hasInnateGuard: true,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'SUM-03': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 6 : 4);
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) allyImmediateAttack(state, ally);
  },
  'SUM-04': (state, _card, up) => {
    gainPlayerBlock(state, (up ? 7 : 5) + state.allies.length * 2);
  },
  'SUM-05': (state, _card, up, _isReal, options) => {
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) {
      gainAllyBlock(ally, up ? 5 : 4);
      healAlly(ally, up ? 3 : 2);
    }
  },
  'SUM-06': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = state.allies.length >= 1 ? (up ? 4 : 3) : 0;
    attackEnemy(state, target, (up ? 8 : 6) + bonus, isReal);
  },
  'SUM-07': (state, _card, up) => {
    drawCards(state, 1, false);
    if (state.allies.length < 3) drawCards(state, up ? 2 : 1, false);
  },
  'SUM-08': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'SUM-08',
      name: 'Briar Falcon',
      atk: up ? 6 : 5,
      hp: up ? 9 : 7,
    });
    if (u) {
      getSpellContext(state).summonedUnitsThisSpell.push(u);
      gainPlayerBlock(state, up ? 5 : 3);
    }
  },
  'SUM-09': (state, _card, up, _isReal, options) => {
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) {
      buffAllyAtk(ally, up ? 2 : 1);
      ally.tempGuardThisRound = true;
    }
  },
  'SUM-10': (state, _card, up) => {
    for (let i = 0; i < 2; i++) {
      if (state.allies.length >= 3) break;
      const u = summonAlly(state, {
        sourceCardId: 'SUM-10',
        name: 'Sky Hatchling',
        atk: up ? 3 : 2,
        hp: up ? 6 : 5,
      });
      if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
    }
  },
  'SUM-11': (state, _card, up) => {
    if (up) {
      for (const u of state.allies) gainAllyBlock(u, 4);
    }
  },
  'SUM-12': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 9 : 7, isReal);
    state.focusEnemyId = target.enemyId;
    if (target.alive && state.allies.length > 0) {
      const ally =
        (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
        state.allies[0];
      if (ally) allyImmediateAttack(state, ally, target);
    }
  },
  'SUM-13': (state, _card, up) => {
    gainPlayerBlock(state, up ? 9 : 7);
    if (state.allies.length === 3) {
      const lowest = state.allies.reduce((a, b) => (b.hp < a.hp ? b : a), state.allies[0]);
      gainAllyBlock(lowest, up ? 8 : 6);
    }
  },
  'SUM-14': (state, _card, up) => {
    for (const u of state.allies) {
      healAlly(u, up ? 5 : 3);
    }
    if (state.allies.length >= 2) bankMana(state, 1);
  },
  'SUM-15': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'SUM-15',
      name: 'Stormrook',
      atk: up ? 8 : 7,
      hp: up ? 13 : 11,
      postActionTag: 'SUM-15',
      postActionUpgraded: up,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'SUM-16': (state, _card, up) => {
    const ordered = [...state.allies].sort((a, b) => a.createdOrder - b.createdOrder);
    for (const u of ordered) {
      allyImmediateAttack(state, u);
    }
    gainPlayerBlock(state, up ? 7 : 4);
  },
  'SUM-17': (state, _card, up, _isReal, options) => {
    const ally =
      (options.targetAllyId && state.allies.find((u) => u.unitId === options.targetAllyId)) ||
      state.allies[0];
    if (ally) buffAllyMaxHp(ally, up ? 7 : 5);
    gainPlayerBlock(state, up ? 7 : 5);
  },
  'SUM-18': (state, _card, up) => {
    getSpellContext(state).exhaustSelf = true;
    for (const u of state.allies) {
      buffAllyAtk(u, up ? 3 : 2);
    }
    if (state.allies.length < 3) {
      const u = summonAlly(state, {
        sourceCardId: 'SUM-18',
        name: 'Trail Pup',
        atk: up ? 3 : 2,
        hp: up ? 6 : 5,
      });
      if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
    }
  },
  'SUM-19': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'SUM-19',
      name: 'Moon Warden',
      atk: up ? 6 : 5,
      hp: up ? 18 : 15,
      hasInnateGuard: true,
      postActionTag: 'SUM-19',
      postActionUpgraded: up,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'SUM-20': () => {
    // Power handled at end of player turn after units
  },

  // ================= BLOOD MAGIC =================
  'BLD-01': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const paid = options.payHp !== false && payPlayerHp(state, 2);
    const dmg = paid ? (up ? 8 : 6) : up ? 3 : 2;
    attackEnemy(state, target, dmg, isReal);
  },
  'BLD-02': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const res = attackEnemy(state, target, up ? 8 : 6, isReal);
    const healed = healPlayer(state, Math.min(up ? 3 : 2, res.actualHpLost));
    if (healed > 0 && isReal) triggerOathOfRedMoon(state);
  },
  'BLD-03': (state, _card, up) => {
    let blk = up ? 9 : 7;
    if (state.player.paidHpThisTurn) blk += up ? 4 : 3;
    gainPlayerBlock(state, blk);
  },
  'BLD-04': (state, _card, up, _isReal, options) => {
    drawCards(state, up ? 2 : 1, false);
    if (options.payHp !== false && payPlayerHp(state, 2)) {
      drawCards(state, 2, false);
    }
  },
  'BLD-05': (state, _card, up) => {
    let blk = up ? 9 : 7;
    if (state.player.hp <= Math.floor(state.player.maxHp / 2)) {
      blk += up ? 5 : 4;
    }
    gainPlayerBlock(state, blk);
  },
  'BLD-06': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = target.vulnerable > 0 ? (up ? 6 : 4) : 0;
    attackEnemy(state, target, (up ? 9 : 7) + bonus, isReal);
  },
  'BLD-07': (state, _card, up) => {
    getSpellContext(state).exhaustSelf = true;
    if (state.player.hp <= Math.floor(state.player.maxHp / 2)) {
      healPlayer(state, up ? 4 : 2);
    }
  },
  'BLD-08': (state, _card, up, _isReal, options) => {
    const u = summonAlly(state, {
      sourceCardId: 'BLD-08',
      name: 'Red Hound',
      atk: up ? 4 : 3,
      hp: up ? 6 : 5,
    });
    if (u) {
      getSpellContext(state).summonedUnitsThisSpell.push(u);
      if (options.payHp !== false && payPlayerHp(state, 2)) {
        buffAllyAtk(u, up ? 2 : 1);
      }
    }
  },
  'BLD-09': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const paid = options.payHp !== false && payPlayerHp(state, 2);
    attackEnemy(state, target, up ? 7 : 5, isReal);
    if (target.alive) {
      applyVulnerableToEnemy(target, paid ? 2 : 1);
    }
  },
  'BLD-10': (state, _card, up) => {
    getSpellContext(state).exhaustSelf = true;
    if (payPlayerHp(state, up ? 3 : 4)) {
      gainBonusMana(state, 2);
      if (up) gainPlayerBlock(state, 3);
    }
  },
  'BLD-11': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 5);
  },
  'BLD-12': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const res = attackEnemy(state, target, up ? 15 : 12, isReal);
    const healed = healPlayer(state, Math.min(up ? 5 : 4, res.actualHpLost));
    if (healed > 0 && isReal) triggerOathOfRedMoon(state);
    if (res.killed) gainPlayerBlock(state, up ? 6 : 4);
  },
  'BLD-13': (state, _card, up, isReal, options) => {
    const paid = options.payHp !== false && payPlayerHp(state, 3);
    const dmg = (up ? 10 : 8) + (paid ? (up ? 6 : 4) : 0);
    for (const e of [...getAliveEnemies(state)]) {
      attackEnemy(state, e, dmg, isReal);
    }
  },
  'BLD-14': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 9 : 7);
    if (options.payHp !== false && payPlayerHp(state, 2)) {
      bankMana(state, 2);
      if (up) runForesight(state, 2, 'BLD-14', options);
    }
  },
  'BLD-15': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = Math.min(up ? 18 : 14, state.player.hpPaidThisTurn * (up ? 3 : 2));
    attackEnemy(state, target, (up ? 15 : 12) + bonus, isReal);
  },
  'BLD-16': (state, _card, up) => {
    if (state.player.hp <= Math.floor(state.player.maxHp / 2)) {
      gainPlayerBlock(state, up ? 13 : 10);
      drawCards(state, 2, false);
    } else {
      gainPlayerBlock(state, up ? 7 : 5);
    }
  },
  'BLD-17': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const lowHp = state.player.hp <= Math.floor(state.player.maxHp / 2);
    const dmg = (up ? 24 : 20) + (lowHp ? (up ? 11 : 8) : 0);
    const res = attackEnemy(state, target, dmg, isReal);
    const healed = healPlayer(state, Math.min(5, res.actualHpLost));
    if (healed > 0 && isReal) triggerOathOfRedMoon(state);
  },
  'BLD-18': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    if (options.payHp !== false && payPlayerHp(state, 3)) {
      gainPlayerForce(state, up ? 3 : 2);
      drawCards(state, 1, false);
    }
  },
  'BLD-19': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 6);
  },
  'BLD-20': (state, _card, up, isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const aboveHalf = state.player.hp > Math.floor(state.player.maxHp / 2);
    if (aboveHalf) {
      attackEnemy(state, target, up ? 12 : 9, isReal);
    } else {
      const paid = options.payHp !== false && payPlayerHp(state, 3);
      attackEnemy(state, target, paid ? (up ? 33 : 26) : up ? 12 : 9, isReal);
    }
  },

  // ================= ELDRITCH =================
  'ELD-01': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    attackEnemy(state, target, up ? 7 : 5, isReal);
    if (target.alive) applyDoomToEnemy(target, up ? 4 : 3);
  },
  'ELD-02': (state, _card, up, _isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) applyCurseToEnemy(target, up ? 4 : 3);
    gainPlayerBlock(state, up ? 6 : 4);
  },
  'ELD-03': (state, _card, up, _isReal, options) => {
    // Forbidden 1 already triggered in playCard
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) applyDoomToEnemy(target, up ? 3 : 2);
  },
  'ELD-04': (state, _card, up) => {
    let blk = up ? 9 : 7;
    if (state.player.corruption >= 3) blk += up ? 4 : 3;
    gainPlayerBlock(state, blk);
  },
  'ELD-05': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = target.curse > 0 ? (up ? 6 : 4) : 0;
    attackEnemy(state, target, (up ? 8 : 6) + bonus, isReal);
  },
  'ELD-06': (state, _card, up, _isReal, options) => {
    purifyPlayer(state, up ? 3 : 2, ['Corruption'], options.purifyDistribution);
    drawCards(state, up ? 2 : 1, false);
  },
  'ELD-07': (state, _card, up, isReal) => {
    for (const e of [...getAliveEnemies(state)]) {
      attackEnemy(state, e, up ? 8 : 6, isReal);
      if (e.alive) applyCurseToEnemy(e, up ? 3 : 2);
    }
  },
  'ELD-08': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 8 : 6);
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) applyDoomToEnemy(target, up ? 3 : 2);
  },
  'ELD-09': (state, _card, up, _isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    let amt = up ? 5 : 4;
    if (target.curse >= 2) amt += up ? 3 : 2;
    applyDoomToEnemy(target, amt);
  },
  'ELD-10': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 4);
  },
  'ELD-11': (state, _card, up, _isReal, options) => {
    // Non-Purify Corruption reduction
    const maxRed = up ? 4 : 3;
    const reduced = Math.min(state.player.corruption, maxRed);
    state.player.corruption -= reduced;
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target && reduced > 0) applyDoomToEnemy(target, reduced * 2);
    gainPlayerBlock(state, up ? 5 : 3);
  },
  'ELD-12': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = target.doom >= 6 ? (up ? 8 : 6) : 0;
    attackEnemy(state, target, (up ? 17 : 13) + bonus, isReal);
  },
  'ELD-13': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'ELD-13',
      name: 'Drowned Oracle',
      atk: up ? 3 : 2,
      hp: up ? 11 : 9,
      postActionTag: 'ELD-13',
      postActionUpgraded: up,
    });
    if (u) getSpellContext(state).summonedUnitsThisSpell.push(u);
  },
  'ELD-14': (state, _card, up) => {
    // Forbidden 2 already triggered in playCard (wait: if Echo/Mirage couldn't have Forbidden because not Copyable)
    for (const e of getAliveEnemies(state)) {
      applyCurseToEnemy(e, up ? 3 : 2);
    }
    gainPlayerBlock(state, up ? 8 : 6);
  },
  'ELD-15': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 5);
  },
  'ELD-16': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) applyDoomToEnemy(target, up ? 9 : 7);
    if (up) gainPlayerBlock(state, 4);
  },
  'ELD-17': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const bonus = Math.min(up ? 16 : 12, state.player.corruption * 2);
    attackEnemy(state, target, (up ? 15 : 12) + bonus, isReal);
  },
  'ELD-18': (state, _card, up) => {
    for (const e of getAliveEnemies(state)) {
      const bonus = e.curse >= 3 ? (up ? 4 : 3) : 0;
      applyDoomToEnemy(e, (up ? 6 : 5) + bonus);
    }
  },
  'ELD-19': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 6);
  },
  'ELD-20': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    for (const e of getAliveEnemies(state)) {
      applyDoomToEnemy(e, up ? 5 : 4);
    }
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) {
      const loss = Math.min(up ? 18 : 14, target.doom);
      if (loss > 0) loseEnemyHp(state, target, loss);
    }
  },

  // ================= NEUTRAL =================
  'NTR-01': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) attackEnemy(state, target, up ? 9 : 6, isReal);
  },
  'NTR-02': (state, _card, up) => {
    gainPlayerBlock(state, up ? 8 : 5);
  },
  'NTR-03': (state, _card, up, _isReal, options) => {
    const drawn = drawCards(state, 2, false);
    if (state.hand.length > 0) {
      const pick =
        (options.targetHandInstanceId &&
          state.hand.find((c) => c.instanceId === options.targetHandInstanceId)) ||
        drawn[drawn.length - 1] ||
        state.hand[state.hand.length - 1];
      if (pick) discardHandCard(state, pick.instanceId);
    }
    if (up) gainPlayerBlock(state, 3);
  },
  'NTR-04': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 9 : 7);
    if (state.player.realSpellsPlayedThisTurn.some((h) => h.cardType === 'Attack')) {
      runForesight(state, 2, 'NTR-04', options);
    }
  },
  'NTR-05': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    if (target.block > 0) {
      target.block = Math.max(0, target.block - (up ? 5 : 3));
    }
    attackEnemy(state, target, up ? 9 : 7, isReal);
  },
  'NTR-06': (state, _card, up) => {
    // Check hand >= 4 at start of cast (after moving self out, hand had >= 4 originally -> >= 3 remaining, wait: "ตอนเริ่มร่าย" means before moving out? Let's check ARC-06 vs NTR-06! GDD 2: "ค่าที่อ้างถึงก่อนเริ่มคาถาใช้ทันทีหลังย้ายการ์ดออกจากมือและก่อนทำเอฟเฟกต์ส่วนแรก")
    const bigHand = state.hand.length >= 4;
    gainPlayerBlock(state, (up ? 6 : 4) + (bigHand ? (up ? 3 : 2) : 0));
    bankMana(state, 1);
  },
  'NTR-07': (state, _card, up) => {
    getSpellContext(state).exhaustSelf = true;
    healPlayer(state, up ? 3 : 2);
    gainPlayerBlock(state, up ? 7 : 5);
  },
  'NTR-08': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    runForesight(state, up ? 4 : 3, 'NTR-08', options, () => {
      if (up) drawCards(state, 1, false);
    });
  },
  'NTR-09': (state, _card, up) => {
    const drawn = drawCards(state, 2, false);
    if (drawn.length === 2) {
      const t1 = getCardDef(drawn[0].cardId).cardType;
      const t2 = getCardDef(drawn[1].cardId).cardType;
      if (t1 !== t2) gainPlayerBlock(state, up ? 6 : 4);
    }
  },
  'NTR-10': (state, _card, up) => {
    gainPlayerBlock(state, up ? 18 : 14);
  },
  'NTR-11': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const perHit = up ? 9 : 7;
    const res1 = attackEnemy(state, target, perHit, isReal);
    const secondTarget = res1.killed ? getLowestHpEnemy(state) : target;
    if (secondTarget && secondTarget.alive) {
      attackEnemy(state, secondTarget, perHit, isReal);
    }
  },
  'NTR-12': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 7 : 5);
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) {
      const hasArea = target.currentIntent.steps.some((s) => s.kind === 'attack' && s.area);
      if (hasArea) {
        gainPlayerBlock(state, up ? 5 : 4);
        for (const u of state.allies) {
          gainAllyBlock(u, up ? 4 : 3);
        }
      }
    }
  },
  'NTR-13': (state, _card, up) => {
    const u = summonAlly(state, {
      sourceCardId: 'NTR-13',
      name: 'Pebble Mote',
      atk: up ? 3 : 2,
      hp: up ? 8 : 6,
    });
    if (u) {
      getSpellContext(state).summonedUnitsThisSpell.push(u);
      if (state.allies.length === 1) {
        bankMana(state, 1);
        if (up) gainPlayerBlock(state, 3);
      }
    }
  },
  'NTR-14': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (!target) return;
    const debuffCount =
      (target.burn > 0 ? 1 : 0) +
      (target.chill > 0 ? 1 : 0) +
      (target.freeze ? 1 : 0) +
      (target.weak > 0 ? 1 : 0) +
      (target.vulnerable > 0 ? 1 : 0) +
      (target.curse > 0 ? 1 : 0) +
      (target.doom > 0 ? 1 : 0);
    const bonus = debuffCount >= 2 ? (up ? 7 : 5) : 0;
    attackEnemy(state, target, (up ? 9 : 7) + bonus, isReal);
  },
  'NTR-15': (state, _card, up, isReal, options) => {
    const target = getTargetEnemyOrDefault(state, options.targetEnemyId);
    if (target) {
      attackEnemy(state, target, up ? 16 : 13, isReal);
      if (target.alive) applyVulnerableToEnemy(target, 1);
    }
    const schools = new Set(state.player.realSpellsPlayedThisTurn.map((h) => h.school));
    if (schools.size >= 2) {
      gainPlayerBlock(state, up ? 7 : 5);
    }
  },
  'NTR-16': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    const maxDisc = up ? 3 : 2;
    const ids = options.targetHandInstanceIds
      ? options.targetHandInstanceIds.slice(0, maxDisc)
      : state.hand.slice(0, maxDisc).map((c) => c.instanceId);
    let discarded = 0;
    for (const id of ids) {
      if (discardHandCard(state, id)) discarded++;
    }
    drawCards(state, discarded + 1, false);
  },
  'NTR-17': (state, _card, up) => {
    if (up) gainPlayerBlock(state, 4);
  },
  'NTR-18': (state, _card, up, _isReal, options) => {
    gainPlayerBlock(state, up ? 8 : 6);
    const realInHand = state.hand.filter((c) => !c.temporary);
    const pick =
      (options.targetHandInstanceId &&
        realInHand.find((c) => c.instanceId === options.targetHandInstanceId)) ||
      (options.targetHandInstanceId === '' ? undefined : realInHand[0]);
    if (pick && exhaustHandCard(state, pick.instanceId)) {
      drawCards(state, up ? 3 : 2, false);
    }
  },
  'NTR-19': () => {
    // Power handled on 3rd distinct school real spell in turn
  },
  'NTR-20': (state, _card, up, _isReal, options) => {
    getSpellContext(state).exhaustSelf = true;
    gainPlayerBlock(state, up ? 14 : 11);
    let atkOk = false;
    let skillOk = false;

    const findAndRecall = (type: 'Attack' | 'Skill', preferredId?: string) => {
      const eligible = state.discardPile.filter(
        (c) => !c.temporary && !c.recalledThisFight && getCardDef(c.cardId).cardType === type,
      );
      const pick =
        (preferredId && eligible.find((c) => c.instanceId === preferredId)) || eligible[0];
      if (!pick) return false;
      return !!recallCard(state, pick.instanceId);
    };

    // Recall up to 1 Attack and 1 Skill (respects recallCountThisTurn cap 2)
    atkOk = findAndRecall('Attack', options.targetDiscardInstanceIds?.[0]);
    skillOk = findAndRecall('Skill', options.targetDiscardInstanceIds?.[1]);

    if (atkOk && skillOk) {
      gainPlayerForce(state, up ? 2 : 1);
    }
  },
};

function triggerOathOfRedMoon(state: Parameters<typeof getHighestHpEnemy>[0]): void {
  const oath = state.player.powerZone.find((p) => p.cardId === 'BLD-19');
  if (oath && !oath.usedThisTurn) {
    oath.usedThisTurn = true;
    gainPlayerForce(state, 1);
    if (oath.upgraded) drawCards(state, 1, false);
  }
}

export { addPlayerCorruption, getHighestHpEnemy };
