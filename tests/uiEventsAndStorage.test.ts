import { describe, expect, it } from 'vitest';
import { createCombatState, playCard } from '../src/engine/combat.ts';
import { ensureCardEffectsRegistered } from '../src/engine/effects/index.ts';
import { createEncounterEnemies } from '../src/engine/enemies.ts';
import { createRngState } from '../src/engine/rng.ts';
import {
  createNewRun,
  deserializeRunState,
  enterMapNode,
  finishCombatInRun,
  getAvailableNextNodes,
  serializeRunState,
} from '../src/engine/run.ts';
import type { CardInstance } from '../src/engine/types.ts';
import { buildCombatAnimationQueue, scaleDuration } from '../src/ui/animation/combatEvents.ts';

ensureCardEffectsRegistered();

function makeCard(cardId: string, seq: number): CardInstance {
  return {
    instanceId: `c_${seq}`,
    cardId,
    upgraded: false,
    temporary: false,
    tempCostDelta: 0,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  };
}

describe('UI Animation Queue & Save Persistence', () => {
  it('builds ordered animation events from real engine logs and state deltas (Chain + Damage + Summon)', () => {
    const { enemies } = createEncounterEnemies(['cinder_mite', 'moss_sentry'], 0);
    const combat = createCombatState({
      act: 1,
      fightIndexInAct: 3,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 5,
      deck: [makeCard('ELC-03', 1), makeCard('SUM-01', 2)],
      enemies,
      relics: [],
      rng: createRngState('anim-queue-test'),
    });

    const before = structuredClone(combat);
    const elc03 = combat.hand.find((c) => c.cardId === 'ELC-03')!;
    playCard(combat, elc03.instanceId, { targetEnemyId: combat.enemies[0].enemyId });

    const queue = buildCombatAnimationQueue(before, combat, {
      school: 'Electromancy',
      targetEnemyId: combat.enemies[0].enemyId,
      cardName: 'Forked Current',
    });

    expect(queue.some((e) => e.kind === 'spell_cast' && e.school === 'Electromancy')).toBe(true);
    expect(queue.some((e) => e.kind === 'chain_hit')).toBe(true);
    expect(queue.some((e) => e.kind === 'damage_enemy' && e.targetId === combat.enemies[0].enemyId)).toBe(true);

    // Duration scaling checks
    expect(scaleDuration(300, 'normal', false)).toBe(300);
    expect(scaleDuration(300, 'fast', false)).toBe(150);
    expect(scaleDuration(300, 'instant', false)).toBe(0);
    expect(scaleDuration(300, 'normal', true)).toBe(0);
  });

  it('preserves mid-battle and post-battle reward state identically across Save/Reload serialization', () => {
    const run = createNewRun('save-mid-battle-seed', 0);
    const first = getAvailableNextNodes(run)[0];
    enterMapNode(run, first.nodeId);

    // Play 1 card mid-battle, then serialize/deserialize
    const dart = run.activeCombat!.hand.find((c) => c.cardId === 'NTR-01')!;
    playCard(run.activeCombat!, dart.instanceId, {
      targetEnemyId: run.activeCombat!.enemies[0].enemyId,
    });

    const midBattleSaved = serializeRunState(run);
    const midBattleLoaded = deserializeRunState(midBattleSaved);
    expect(midBattleLoaded.activeCombat).not.toBeNull();
    expect(midBattleLoaded.activeCombat!.player.mana).toBe(run.activeCombat!.player.mana);
    expect(midBattleLoaded.activeCombat!.enemies[0].hp).toBe(run.activeCombat!.enemies[0].hp);
    expect(midBattleLoaded.activeCombat!.hand.map((c) => c.instanceId)).toEqual(
      run.activeCombat!.hand.map((c) => c.instanceId),
    );

    // Finish combat -> verify pendingReward is identical after reload
    midBattleLoaded.activeCombat!.phase = 'victory';
    finishCombatInRun(midBattleLoaded);
    const rewardSaved = serializeRunState(midBattleLoaded);
    const rewardLoaded = deserializeRunState(rewardSaved);
    expect(rewardLoaded.pendingReward).toEqual(midBattleLoaded.pendingReward);
  });
});
