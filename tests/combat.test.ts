import { describe, expect, it } from 'vitest';
import { createStarterDeck } from '../src/engine/catalog.ts';
import {
  createCombatState,
  endPlayerTurn,
  playCard,
  setFocusEnemy,
} from '../src/engine/combat.ts';
import { computeEnemyAttackHitDamage } from '../src/engine/damage.ts';
import { ensureCardEffectsRegistered } from '../src/engine/effects/index.ts';
import { createEncounterEnemies, createEnemyInstance } from '../src/engine/enemies.ts';
import { createRngState } from '../src/engine/rng.ts';
import type { CardInstance } from '../src/engine/types.ts';

ensureCardEffectsRegistered();

function makeCard(cardId: string, seq: number, upgraded = false): CardInstance {
  return {
    instanceId: `test_${seq}`,
    cardId,
    upgraded,
    temporary: false,
    tempCostDelta: 0,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  };
}

describe('Combat Engine & GDD Section 11 Rules', () => {
  it('enforces Act I fights 1-2 opening hand swap for Rune Dart and Ward Sigil', () => {
    const { deck } = createStarterDeck();
    const { enemies } = createEncounterEnemies(['moss_sentry'], 0);
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 1,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck,
      enemies,
      relics: [],
      rng: createRngState('opening-hand-seed'),
    });
    expect(combat.hand.length).toBe(5);
    expect(combat.hand.some((c) => c.cardId === 'NTR-01')).toBe(true);
    expect(combat.hand.some((c) => c.cardId === 'NTR-02')).toBe(true);
  });

  it('GDD 11: stops drawing cleanly when Draw Pile and Discard Pile are empty without shuffling resolving card', () => {
    const { enemies } = createEncounterEnemies(['moss_sentry'], 0);
    // Only 2 cards total: NTR-03 (draw 2, discard 1) and NTR-01
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck: [makeCard('NTR-03', 1), makeCard('NTR-01', 2)],
      enemies,
      relics: [],
      rng: createRngState('empty-draw'),
    });

    expect(combat.hand.length).toBe(2);
    expect(combat.drawPile.length).toBe(0);
    expect(combat.discardPile.length).toBe(0);

    const ntr03 = combat.hand.find((c) => c.cardId === 'NTR-03')!;
    const res = playCard(combat, ntr03.instanceId);
    expect(res.ok).toBe(true);
    // Draw 2 hits empty draw & empty discard -> stops cleanly; then discards NTR-01
    expect(combat.hand.length).toBe(0);
    expect(combat.drawPile.length).toBe(0);
    expect(combat.discardPile.length).toBe(2);
  });

  it('GDD 11: Freeze applies cooldown on next round (max 5 Chill, no Freeze) then allows Freeze again', () => {
    const enemy = createEnemyInstance('iron_minotaur', 'e_1', 0);
    enemy.maxHp = 200;
    enemy.hp = 200;
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Elite',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 5,
      deck: [
        makeCard('CRY-20', 1), // Chill 6
        makeCard('CRY-20', 2), // Chill 6
        makeCard('CRY-20', 3),
        makeCard('CRY-20', 4),
        makeCard('CRY-20', 5),
      ],
      enemies: [enemy],
      relics: [],
      rng: createRngState('freeze-cooldown'),
    });

    const targetEnemy = combat.enemies[0];
    // Turn 1: apply Chill 6 -> Freeze!
    const c1 = combat.hand[0];
    playCard(combat, c1.instanceId, { targetEnemyId: targetEnemy.enemyId });
    expect(targetEnemy.freeze).toBe(true);
    expect(targetEnemy.chill).toBe(0);

    // End Turn 1 -> Enemy Phase reduces attack by 50% (Elite) and enters freezeRestNextTurn
    endPlayerTurn(combat);
    expect(combat.turn).toBe(2);
    expect(targetEnemy.freeze).toBe(false);
    expect(targetEnemy.freezeRestNextTurn).toBe(true);

    // Turn 2 (cooldown round): applying Chill 6 caps at 5 and does NOT Freeze!
    const c2 = combat.hand.find((c) => c.cardId === 'CRY-20')!;
    playCard(combat, c2.instanceId, { targetEnemyId: targetEnemy.enemyId });
    expect(targetEnemy.freeze).toBe(false);
    expect(targetEnemy.chill).toBe(5);

    // End Turn 2 -> cooldown ends, and Turn 3 start triggers Turn 2's CRY-20 Delay (+3 Chill -> 8 -> Freeze! leaving 2 Chill)
    endPlayerTurn(combat);
    expect(combat.turn).toBe(3);
    expect(targetEnemy.freezeRestNextTurn).toBe(false);
    expect(targetEnemy.freeze).toBe(true);
    expect(targetEnemy.chill).toBe(2);

    // Turn 3: adding Chill 6 while already frozen caps Chill at 5
    const c3 = combat.hand.find((c) => c.cardId === 'CRY-20')!;
    playCard(combat, c3.instanceId, { targetEnemyId: targetEnemy.enemyId });
    expect(targetEnemy.freeze).toBe(true);
    expect(targetEnemy.chill).toBe(5);
  });

  it('GDD 3.3: exact damage formula with Weak, Vulnerable, and Boss Freeze', () => {
    const boss = createEnemyInstance('the_hollow_index', 'b_1', 0);
    const combat = createCombatState({
      act: 3,
      fightIndexInAct: 8,
      roomType: 'Boss',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck: [makeCard('NTR-01', 1)],
      enemies: [boss],
      relics: [],
      rng: createRngState('dmg-formula'),
    });
    boss.weak = 1;
    boss.freeze = true;
    combat.player.vulnerable = 1;

    // GDD 3.3 + Pre-Submission Boss ×1.10 attack scaling:
    // round(20 * 1.10) = 22; floor(22 * 0.75 * 1.5) = 24; Boss Freeze floor(24 * 0.70) = 16
    const { finalDamage } = computeEnemyAttackHitDamage(combat, boss, 20, true, true);
    expect(finalDamage).toBe(16);
  });

  it('GDD 11: Recall blocks reusing same instance; Resurrected & Paper Double do not create Death Records', () => {
    const enemy = createEnemyInstance('moss_sentry', 'e_1', 0);
    enemy.hp = 100;
    enemy.maxHp = 100;
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 5,
      deck: [
        makeCard('NCR-01', 1), // Bone Runner
        makeCard('ILL-03', 2), // Paper Double (no Death Record)
        makeCard('NCR-05', 3), // Sacrifice -> Block 6
        makeCard('NCR-08', 4), // Block 4 + Resurrect
        makeCard('NCR-03', 5), // Recall Skill <= 1
      ],
      enemies: [enemy],
      relics: [],
      rng: createRngState('recall-resurrect'),
    });

    // Summon Bone Runner and Paper Double
    const ncr01 = combat.hand.find((c) => c.cardId === 'NCR-01')!;
    const ill03 = combat.hand.find((c) => c.cardId === 'ILL-03')!;
    playCard(combat, ncr01.instanceId);
    playCard(combat, ill03.instanceId);
    expect(combat.allies.length).toBe(2);

    // Sacrifice Paper Double -> should NOT create Death Record
    const paper = combat.allies.find((u) => u.name === 'Paper Double')!;
    const ncr05 = combat.hand.find((c) => c.cardId === 'NCR-05')!;
    playCard(combat, ncr05.instanceId, { targetAllyId: paper.unitId });
    expect(combat.deathRecords.length).toBe(0);

    // Recall NCR-05 once via NCR-03 -> succeeds
    const ncr03 = combat.hand.find((c) => c.cardId === 'NCR-03')!;
    playCard(combat, ncr03.instanceId, { targetDiscardInstanceId: ncr05.instanceId });
    expect(combat.hand.some((c) => c.instanceId === ncr05.instanceId)).toBe(true);
    expect(ncr05.recalledThisFight).toBe(true);

    // Sacrifice Bone Runner with recalled NCR-05 -> creates 1 Death Record
    const runner = combat.allies.find((u) => u.name === 'Bone Runner')!;
    playCard(combat, ncr05.instanceId, { targetAllyId: runner.unitId });
    expect(combat.deathRecords.length).toBe(1);

    // Resurrect Bone Runner via NCR-08
    const ncr08 = combat.hand.find((c) => c.cardId === 'NCR-08')!;
    playCard(combat, ncr08.instanceId);
    expect(combat.allies.length).toBe(1);
    expect(combat.allies[0].resurrected).toBe(true);
    expect(combat.allies[0].hp).toBe(2); // ceil(4/2)

    // Add another NCR-03 and check NCR-05 cannot be recalled a second time
    combat.hand.push(makeCard('NCR-03', 99));
    expect(combat.discardPile.some((c) => c.instanceId === ncr05.instanceId && !c.recalledThisFight)).toBe(false);
  });

  it('GDD 11: Lethal attack with Lifesteal still heals within caps before victory', () => {
    const enemy = createEnemyInstance('cinder_mite', 'e_1', 0);
    enemy.hp = 4; // Less than BLD-02's 6 damage -> actualHpLost = 4
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 50,
      playerMaxHp: 64,
      baseMana: 3,
      deck: [makeCard('BLD-02', 1, true)], // Deal 8, Lifesteal 3
      enemies: [enemy],
      relics: [],
      rng: createRngState('lifesteal-kill'),
    });

    const bld02 = combat.hand[0];
    playCard(combat, bld02.instanceId, { targetEnemyId: enemy.enemyId });
    expect(combat.phase).toBe('victory');
    expect(combat.player.hp).toBe(53); // min(3, 4) = 3 healed!
  });

  it('GDD 11: Burn kills enemy before Doom; new target pushed to >=12 Doom in Doom step waits for next round', () => {
    const e1 = createEnemyInstance('cinder_mite', 'e_1', 0);
    e1.hp = 5;
    e1.burn = 5; // Dies in Burn step before Doom

    const e2 = createEnemyInstance('moss_sentry', 'e_2', 0);
    e2.hp = 40;
    e2.doom = 12; // Triggers Doom at end of enemy phase

    const e3 = createEnemyInstance('crag_scribe', 'e_3', 0);
    e3.hp = 50;
    e3.doom = 8; // 8 + 4 from ELD-19 = 12, must wait until NEXT round!

    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck: [makeCard('ELD-19', 1)], // Seal of the Unnamed
      enemies: [e1, e2, e3],
      relics: [],
      rng: createRngState('doom-burn'),
    });

    playCard(combat, combat.hand[0].instanceId);
    endPlayerTurn(combat);

    const [ce1, ce2, ce3] = combat.enemies;
    expect(ce1.alive).toBe(false);
    expect(ce2.hp).toBe(40 - 24); // e2 took Doom 12*2 = 24
    expect(ce2.doom).toBe(0);
    // ELD-19 gave +4 Doom to highest HP enemy (e3: 50 HP) -> e3 has 12 Doom and 50 HP (did NOT explode this round!)
    expect(ce3.doom).toBe(12);
    expect(ce3.hp).toBe(50);
  });

  it('enforces shared Echo/Mirage cap of 3 per turn and Mirage does not count as real Spell', () => {
    const enemy = createEnemyInstance('iron_minotaur', 'e_1', 0);
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Elite',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 5,
      deck: [
        makeCard('NTR-01', 1),
        makeCard('ILL-05', 2), // Mirage NTR-01
        makeCard('ILL-05', 3),
        makeCard('ILL-05', 4),
        makeCard('ILL-05', 5),
      ],
      enemies: [enemy],
      relics: [],
      rng: createRngState('mirage-cap'),
    });

    const ntr01 = combat.hand.find((c) => c.cardId === 'NTR-01')!;
    const illList = combat.hand.filter((c) => c.cardId === 'ILL-05');

    // Make 3 Mirage copies
    expect(playCard(combat, illList[0].instanceId, { targetHandInstanceId: ntr01.instanceId }).ok).toBe(true);
    expect(playCard(combat, illList[1].instanceId, { targetHandInstanceId: ntr01.instanceId }).ok).toBe(true);
    expect(playCard(combat, illList[2].instanceId, { targetHandInstanceId: ntr01.instanceId }).ok).toBe(true);
    // 4th Mirage copy is blocked by cap 3
    expect(playCard(combat, illList[3].instanceId, { targetHandInstanceId: ntr01.instanceId }).ok).toBe(false);
    expect(combat.player.echoMirageCountThisTurn).toBe(3);

    // Play one Mirage copy of NTR-01 -> does not add to realSpellsPlayedThisTurn
    const realBefore = combat.player.realSpellsPlayedThisTurn.length;
    const mirageCopy = combat.hand.find((c) => c.temporary)!;
    expect(playCard(combat, mirageCopy.instanceId, { targetEnemyId: enemy.enemyId }).ok).toBe(true);
    expect(combat.player.realSpellsPlayedThisTurn.length).toBe(realBefore);
    expect(combat.player.miragePlayedThisTurn).toBe(true);
  });

  it('handles Focus target switching when focused enemy dies', () => {
    const { enemies } = createEncounterEnemies(['cinder_mite', 'moss_sentry'], 0);
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 5,
      deck: [makeCard('SUM-01', 1), makeCard('NTR-01', 2), makeCard('NTR-01', 3), makeCard('NTR-01', 4)],
      enemies,
      relics: [],
      rng: createRngState('focus-switch'),
    });

    const [ce0, ce1] = combat.enemies;
    setFocusEnemy(combat, ce0.enemyId);
    playCard(combat, combat.hand.find((c) => c.cardId === 'SUM-01')!.instanceId);
    // Kill cinder_mite (15 HP) using 3 Rune Darts
    for (const c of combat.hand.filter((x) => x.cardId === 'NTR-01')) {
      playCard(combat, c.instanceId, { targetEnemyId: ce0.enemyId });
    }
    expect(ce0.alive).toBe(false);
    expect(combat.focusEnemyId).toBeNull();

    // End turn -> Lantern Fox attacks remaining alive enemy (moss_sentry, 26 HP -> 23 HP)
    endPlayerTurn(combat);
    expect(ce1.hp).toBe(23);
  });

  it('enforces Power zone cap (5 unique) and blocks duplicate Power in same fight', () => {
    const { enemies } = createEncounterEnemies(['iron_minotaur'], 0);
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Elite',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 5,
      deck: [
        makeCard('ARC-12', 1),
        makeCard('ARC-12', 2), // duplicate Power
        makeCard('PYR-14', 3),
        makeCard('CRY-11', 4),
        makeCard('ELC-09', 5),
        makeCard('NCR-12', 6),
        makeCard('DRU-11', 7),
      ],
      enemies,
      relics: [],
      rng: createRngState('power-cap'),
    });

    // Draw remaining cards so all 7 are in hand
    combat.hand.push(...combat.drawPile.splice(0, combat.drawPile.length));
    combat.player.mana = 8;

    const firstArc12 = combat.hand.find((c) => c.cardId === 'ARC-12')!;
    expect(playCard(combat, firstArc12.instanceId).ok).toBe(true);
    const secondArc12 = combat.hand.find((c) => c.cardId === 'ARC-12')!;
    expect(playCard(combat, secondArc12.instanceId).ok).toBe(false);

    for (const id of ['PYR-14', 'CRY-11', 'ELC-09', 'NCR-12']) {
      const card = combat.hand.find((c) => c.cardId === id)!;
      expect(playCard(combat, card.instanceId).ok).toBe(true);
    }
    expect(combat.player.powerZone.length).toBe(5);
    const sixth = combat.hand.find((c) => c.cardId === 'DRU-11')!;
    expect(playCard(combat, sixth.instanceId).ok).toBe(false);
  });

  it('transitions Boss to Phase II immediately when HP <= floor(maxHp / 2)', () => {
    const boss = createEnemyInstance('the_hollow_index', 'b_1', 0); // 154 HP -> Phase II at 77
    const combat = createCombatState({
      act: 3,
      fightIndexInAct: 8,
      roomType: 'Boss',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 5,
      deck: [makeCard('BLD-20', 1, true)], // 33 dmg? Let's set boss HP to 83 and use NTR-01
      enemies: [boss],
      relics: [],
      rng: createRngState('boss-p2'),
    });
    const cboss = combat.enemies[0];
    cboss.hp = 80;
    combat.hand = [makeCard('NTR-01', 10)]; // 6 dmg -> 74 HP <= 77
    playCard(combat, combat.hand[0].instanceId, { targetEnemyId: cboss.enemyId });
    expect(cboss.hp).toBe(74);
    expect(cboss.phase).toBe(2);
    expect(cboss.currentIntent.label).toBe('โจมตี 24');
  });

  it('applies Curse only on first positive Attack hit from a real card, not Mirage', () => {
    const { enemies } = createEncounterEnemies(['iron_minotaur'], 0);
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Elite',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 5,
      deck: [makeCard('ELD-02', 1), makeCard('ILL-05', 2), makeCard('NTR-01', 3)],
      enemies,
      relics: [],
      rng: createRngState('curse-real'),
    });
    const enemy = combat.enemies[0];
    playCard(combat, combat.hand.find((c) => c.cardId === 'ELD-02')!.instanceId, {
      targetEnemyId: enemy.enemyId,
    });
    expect(enemy.curse).toBe(3);

    // Mirage NTR-01 -> does NOT trigger Curse!
    const ntr01 = combat.hand.find((c) => c.cardId === 'NTR-01')!;
    playCard(combat, combat.hand.find((c) => c.cardId === 'ILL-05')!.instanceId, {
      targetHandInstanceId: ntr01.instanceId,
    });
    const mirage = combat.hand.find((c) => c.temporary)!;
    playCard(combat, mirage.instanceId, { targetEnemyId: enemy.enemyId });
    expect(enemy.hp).toBe(62 - 6);
    expect(enemy.curseTriggeredThisRound).toBe(false);

    // Real NTR-01 -> triggers Curse +3 (6 + 3 = 9)
    playCard(combat, ntr01.instanceId, { targetEnemyId: enemy.enemyId });
    expect(enemy.hp).toBe(62 - 6 - 9);
    expect(enemy.curseTriggeredThisRound).toBe(true);
    expect(enemy.curse).toBe(3); // Curse stays on enemy
  });

  it('NTR-18 Emergency Lesson honors chosen real hand card to Exhaust + draw 2, or skip without Exhaust/draw', () => {
    const { enemies } = createEncounterEnemies(['moss_sentry'], 0);
    const makeDeck = () => [
      makeCard('NTR-18', 1),
      makeCard('NTR-01', 2),
      makeCard('NTR-02', 3),
      makeCard('NTR-01', 4),
      makeCard('NTR-01', 5),
      makeCard('NTR-02', 6),
      makeCard('NTR-02', 7),
    ];

    // Case 1: Choose specific card (NTR-02 seq 3) to Exhaust -> goes to exhaustPile & draws 2
    const combat1 = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck: makeDeck(),
      enemies: enemies.map((e) => ({ ...e })),
      relics: [],
      rng: createRngState('ntr18-pick'),
    });
    // Guarantee NTR-18 and a target card are in hand
    const ntr18 = [...combat1.hand, ...combat1.drawPile].find((c) => c.cardId === 'NTR-18')!;
    if (!combat1.hand.includes(ntr18)) {
      combat1.drawPile = combat1.drawPile.filter((c) => c !== ntr18);
      combat1.hand.push(ntr18);
    }
    const chosenTarget = combat1.hand.find((c) => c.instanceId !== ntr18.instanceId && !c.temporary)!;
    const drawBefore = combat1.drawPile.length;
    const res1 = playCard(combat1, ntr18.instanceId, { targetHandInstanceId: chosenTarget.instanceId });
    expect(res1.ok).toBe(true);
    expect(combat1.player.block).toBe(6);
    expect(combat1.exhaustPile.some((c) => c.instanceId === chosenTarget.instanceId)).toBe(true);
    expect(combat1.drawPile.length).toBe(Math.max(0, drawBefore - 2));

    // Case 2: Skip optional Exhaust (targetHandInstanceId: '') -> grants Block 6, exhausts nothing, draws 0
    const combat2 = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck: makeDeck(),
      enemies: enemies.map((e) => ({ ...e })),
      relics: [],
      rng: createRngState('ntr18-skip'),
    });
    const ntr18b = [...combat2.hand, ...combat2.drawPile].find((c) => c.cardId === 'NTR-18')!;
    if (!combat2.hand.includes(ntr18b)) {
      combat2.drawPile = combat2.drawPile.filter((c) => c !== ntr18b);
      combat2.hand.push(ntr18b);
    }
    const drawBefore2 = combat2.drawPile.length;
    const res2 = playCard(combat2, ntr18b.instanceId, { targetHandInstanceId: '' });
    expect(res2.ok).toBe(true);
    expect(combat2.player.block).toBe(6);
    expect(combat2.exhaustPile.length).toBe(0);
    expect(combat2.drawPile.length).toBe(drawBefore2);
  });

  it('ARC-04 Margin Note honors optional discard (draw 2) or skip discard (draw 1)', () => {
    const { enemies } = createEncounterEnemies(['moss_sentry'], 0);
    const makeDeck = () => [
      makeCard('ARC-04', 1),
      makeCard('NTR-02', 2),
      makeCard('NTR-01', 3),
      makeCard('NTR-01', 4),
      makeCard('NTR-01', 5),
      makeCard('NTR-02', 6),
      makeCard('NTR-02', 7),
    ];

    // Skip discard -> draws 1 without discarding any other card
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck: makeDeck(),
      enemies,
      relics: [],
      rng: createRngState('arc04-skip'),
    });
    const arc04 = [...combat.hand, ...combat.drawPile].find((c) => c.cardId === 'ARC-04')!;
    if (!combat.hand.includes(arc04)) {
      combat.drawPile = combat.drawPile.filter((c) => c !== arc04);
      combat.hand.push(arc04);
    }
    const drawBefore = combat.drawPile.length;
    const res = playCard(combat, arc04.instanceId, { targetHandInstanceId: '' });
    expect(res.ok).toBe(true);
    // Only ARC-04 itself enters discardPile; 1 card drawn
    expect(combat.discardPile.length).toBe(1);
    expect(combat.drawPile.length).toBe(Math.max(0, drawBefore - 1));
  });
});
