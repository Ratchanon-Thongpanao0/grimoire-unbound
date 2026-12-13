import { describe, expect, it } from 'vitest';
import {
  getCardKeywordEntries,
  KEYWORD_DATABASE,
  validateKeywordCoverage,
} from '../src/data/keywords.ts';
import {
  applyDifficultyAttackMultiplier,
  applyDifficultyHpMultiplier,
  getEnemyDifficultyMultipliers,
} from '../src/engine/balance.ts';
import { CARD_CATALOG, createStarterDeck, getCardDef } from '../src/engine/catalog.ts';
import { canPlayCard, createCombatState, endPlayerTurn, playCard } from '../src/engine/combat.ts';
import { computeEnemyAttackHitDamage } from '../src/engine/damage.ts';
import { ensureCardEffectsRegistered } from '../src/engine/effects/index.ts';
import { createEncounterEnemies, ENEMY_TEMPLATES } from '../src/engine/enemies.ts';
import { createRngState } from '../src/engine/rng.ts';
import {
  createNewRun,
  deserializeRunState,
  enterMapNode,
  getAvailableNextNodes,
  serializeRunState,
} from '../src/engine/run.ts';
import type { CardInstance } from '../src/engine/types.ts';

ensureCardEffectsRegistered();

function mkCard(cardId: string, seq: number, upgraded = false): CardInstance {
  return {
    instanceId: `sim_${seq}`,
    cardId,
    upgraded,
    temporary: false,
    tempCostDelta: 0,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  };
}

function simulateFight(params: {
  act: 1 | 2 | 3;
  fightIndexInAct: number;
  roomType: 'Normal' | 'Elite' | 'Boss';
  enemyIds: string[];
  deck: CardInstance[];
  seed: string;
}): { won: boolean; turns: number; hpLost: number } {
  const { enemies } = createEncounterEnemies(params.enemyIds, 0, 1, {
    act: params.act,
    tier: params.roomType,
    fightIndexInAct: params.fightIndexInAct,
  });
  const combat = createCombatState({
    act: params.act,
    fightIndexInAct: params.fightIndexInAct,
    roomType: params.roomType,
    seal: 0,
    playerHp: 64,
    playerMaxHp: 64,
    baseMana: 3,
    deck: params.deck,
    enemies,
    relics: [],
    rng: createRngState(params.seed),
  });

  let safety = 0;
  while (combat.phase === 'player_turn' && safety < 25) {
    safety++;
    // Simple deterministic bot: play affordable cards prioritizing Block if enemy attacks, else Attack/Skill
    let playedAny = true;
    let loopGuard = 0;
    while (playedAny && combat.phase === 'player_turn' && loopGuard < 14) {
      loopGuard++;
      playedAny = false;
      const aliveEnemy = combat.enemies.find((e) => e.alive);
      if (!aliveEnemy) break;
      for (const c of [...combat.hand]) {
        if (!canPlayCard(combat, c.instanceId).ok) continue;
        const res = playCard(combat, c.instanceId, {
          targetEnemyId: aliveEnemy.enemyId,
          secondaryEnemyId: combat.enemies.find((e) => e.alive && e.enemyId !== aliveEnemy.enemyId)?.enemyId,
          targetAllyId: combat.allies[0]?.unitId,
          targetHandInstanceId: '',
          payHp: combat.player.hp > 24,
        });
        if (res.ok) {
          playedAny = true;
          break;
        }
      }
    }
    if (combat.phase === 'player_turn') {
      endPlayerTurn(combat);
    }
  }

  return {
    won: combat.phase === 'victory',
    turns: combat.turn,
    hpLost: 64 - combat.player.hp,
  };
}

describe('Pre-Submission: Centralized Keyword Database & Card Coverage', () => {
  it('covers 100% of keywords across all 260 cards with zero missing entries', () => {
    const report = validateKeywordCoverage(CARD_CATALOG);
    expect(report.valid).toBe(true);
    expect(report.missingKeywords).toEqual([]);
    expect(report.unmappedCards).toEqual([]);
    expect(report.totalKeywordsSupported).toBe(34);
    expect(Object.keys(KEYWORD_DATABASE).length).toBe(34);
  });

  it('deduplicates keywords per card and returns empty for any card without keywords', () => {
    for (const card of CARD_CATALOG) {
      const entries = getCardKeywordEntries(card);
      const uniqueIds = new Set(entries.map((e) => e.id));
      expect(uniqueIds.size).toBe(entries.length);
      if (card.keywords.length === 0) {
        expect(entries).toEqual([]);
      }
    }

    const dart = getCardDef('NTR-01');
    expect(getCardKeywordEntries(dart).map((k) => k.name)).toEqual(['Copyable']);

    const ward = getCardDef('NTR-02');
    expect(getCardKeywordEntries(ward).map((k) => k.name)).toContain('Block');

    const ember = getCardDef('PYR-01');
    expect(getCardKeywordEntries(ember).some((k) => k.name === 'Burn')).toBe(true);
  });
});

describe('Pre-Submission: Difficulty Balance Config & Non-Double Scaling', () => {
  it('keeps Act I early Normal fights (1-2) and Tutorial at 1.0x while scaling later fights accurately', () => {
    expect(getEnemyDifficultyMultipliers({ act: 1, tier: 'Normal', fightIndexInAct: 1 })).toEqual({ hp: 1, attack: 1 });
    expect(getEnemyDifficultyMultipliers({ act: 1, tier: 'Normal', fightIndexInAct: 2 })).toEqual({ hp: 1, attack: 1 });
    expect(getEnemyDifficultyMultipliers({ act: 1, tier: 'Normal', fightIndexInAct: 3 })).toEqual({ hp: 1.1, attack: 1.05 });
    expect(getEnemyDifficultyMultipliers({ act: 2, tier: 'Normal', fightIndexInAct: 1 })).toEqual({ hp: 1.15, attack: 1.1 });
    expect(getEnemyDifficultyMultipliers({ act: 3, tier: 'Normal', fightIndexInAct: 1 })).toEqual({ hp: 1.2, attack: 1.15 });
    expect(getEnemyDifficultyMultipliers({ act: 3, tier: 'Elite', fightIndexInAct: 4 })).toEqual({ hp: 1.15, attack: 1.1 });
    expect(getEnemyDifficultyMultipliers({ act: 3, tier: 'Boss', fightIndexInAct: 8 })).toEqual({ hp: 1.2, attack: 1.1 });
    expect(getEnemyDifficultyMultipliers({ act: 3, tier: 'Boss', fightIndexInAct: 8, isTutorial: true })).toEqual({ hp: 1, attack: 1 });

    // Concrete nearest-integer rounding checks
    expect(applyDifficultyHpMultiplier(26, { act: 1, tier: 'Normal', fightIndexInAct: 3 })).toBe(29); // 28.6 -> 29
    expect(applyDifficultyAttackMultiplier(10, { act: 1, tier: 'Normal', fightIndexInAct: 3 })).toBe(11); // 10.5 -> 11
    expect(applyDifficultyHpMultiplier(62, { act: 1, tier: 'Elite', fightIndexInAct: 4 })).toBe(71); // 71.3 -> 71
    expect(applyDifficultyHpMultiplier(84, { act: 1, tier: 'Boss', fightIndexInAct: 8 })).toBe(101); // 100.8 -> 101
  });

  it('never double-scales HP or Attack Intent when saving and reloading an active combat', () => {
    const run = createNewRun('balance-save-check', 0);
    const first = getAvailableNextNodes(run)[0];
    enterMapNode(run, first.nodeId);
    const combatBefore = run.activeCombat!;
    const enemyBefore = combatBefore.enemies[0];
    const baseStep = enemyBefore.currentIntent.steps.find((s) => s.kind === 'attack');
    const intentBefore = baseStep
      ? computeEnemyAttackHitDamage(combatBefore, enemyBefore, baseStep.damage, true, false).finalDamage
      : 0;

    const reloaded = deserializeRunState(serializeRunState(run));
    const combatAfter = reloaded.activeCombat!;
    const enemyAfter = combatAfter.enemies[0];
    const intentAfter = baseStep
      ? computeEnemyAttackHitDamage(combatAfter, enemyAfter, baseStep.damage, true, false).finalDamage
      : 0;

    expect(enemyAfter.maxHp).toBe(enemyBefore.maxHp);
    expect(enemyAfter.hp).toBe(enemyBefore.hp);
    expect(intentAfter).toBe(intentBefore);
    // Stage 1 Act I Normal must remain at original template HP
    expect(enemyAfter.maxHp).toBe(ENEMY_TEMPLATES[enemyAfter.templateId].maxHp);
  });

  it('validates playable balance across 5 deck archetypes from Act I to Act III', () => {
    const starter = createStarterDeck().deck;
    const aggroDeck = [
      mkCard('PYR-01', 1, true), mkCard('PYR-02', 2, true), mkCard('PYR-03', 3, true),
      mkCard('BLD-02', 4, true), mkCard('BLD-06', 5, true), mkCard('NTR-01', 6, true),
      mkCard('NTR-02', 7, true), mkCard('NTR-02', 8), mkCard('HOL-01', 9, true), mkCard('ARC-01', 10, true),
    ];
    const defenseDeck = [
      mkCard('HOL-01', 1, true), mkCard('HOL-02', 2, true), mkCard('CRY-01', 3, true),
      mkCard('CRY-02', 4, true), mkCard('CHR-01', 5, true), mkCard('NTR-02', 6, true),
      mkCard('NTR-01', 7, true), mkCard('PYR-01', 8, true), mkCard('DRU-01', 9, true), mkCard('ARC-02', 10, true),
    ];
    const comboDeck = [
      mkCard('ARC-01', 1, true), mkCard('ARC-02', 2, true), mkCard('ARC-03', 3, true),
      mkCard('ARC-09', 4, true), mkCard('ELC-01', 5, true), mkCard('ELC-02', 6, true),
      mkCard('CHR-01', 7, true), mkCard('NTR-02', 8, true), mkCard('NTR-01', 9, true), mkCard('PYR-01', 10, true),
    ];
    const statusDeck = [
      mkCard('PYR-01', 1, true), mkCard('PYR-01', 2, true), mkCard('ELD-02', 3, true),
      mkCard('ELD-03', 4, true), mkCard('CRY-01', 5, true), mkCard('HOL-01', 6, true),
      mkCard('NTR-02', 7, true), mkCard('NTR-02', 8, true), mkCard('PYR-04', 9, true), mkCard('ARC-02', 10, true),
    ];

    const r1 = simulateFight({ act: 1, fightIndexInAct: 1, roomType: 'Normal', enemyIds: ['moss_sentry'], deck: starter, seed: 'b1' });
    const r2 = simulateFight({ act: 1, fightIndexInAct: 4, roomType: 'Elite', enemyIds: ['iron_minotaur'], deck: aggroDeck, seed: 'b2' });
    const r3 = simulateFight({ act: 2, fightIndexInAct: 1, roomType: 'Normal', enemyIds: ['saltblade'], deck: defenseDeck, seed: 'b3' });
    const r4 = simulateFight({ act: 2, fightIndexInAct: 1, roomType: 'Normal', enemyIds: ['glass_husk'], deck: comboDeck, seed: 'b4' });
    const r5 = simulateFight({ act: 3, fightIndexInAct: 1, roomType: 'Normal', enemyIds: ['margin_beast'], deck: statusDeck, seed: 'b5' });

    // Starter deck comfortably clears Act I fight 1; synergized decks clear Elite & Act II/III fights
    expect(r1.won).toBe(true);
    expect(r2.won).toBe(true);
    expect(r3.won).toBe(true);
    expect(r4.won).toBe(true);
    expect(r5.won).toBe(true);
  });
});
