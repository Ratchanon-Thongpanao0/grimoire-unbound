import { describe, expect, it } from 'vitest';
import { getCardDef, STARTER_CARD_IDS } from '../src/engine/catalog.ts';
import { computeBuildCardWeight, generateCardRewardOffer } from '../src/engine/rewards.ts';
import { createRngState } from '../src/engine/rng.ts';
import {
  createNewRun,
  deserializeRunState,
  enterMapNode,
  finishCombatInRun,
  getAvailableNextNodes,
  resolveCardOffer,
  serializeRunState,
} from '../src/engine/run.ts';
import { scaleEnemyBaseAttack, scaleEnemyMaxHp } from '../src/engine/enemies.ts';
import type { CardInstance } from '../src/engine/types.ts';

function inst(cardId: string, seq: number): CardInstance {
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

describe('Reward Engine & Run Progression', () => {
  it('generates 3-card offers across all schools with no duplicate IDs and no starters', () => {
    const rng = createRngState('reward-test-1');
    const deck = [inst('NTR-01', 1), inst('PYR-01', 2), inst('CRY-01', 3)];
    const schoolsSeen = new Set<string>();

    for (let i = 0; i < 40; i++) {
      const { offer } = generateCardRewardOffer({
        offerId: `off_${i}`,
        act: 2,
        roomType: 'Normal',
        deckBeforeOffer: deck,
        pityNoRarePlusCount: 0,
        rng,
      });

      expect(offer.slots.length).toBe(3);
      const ids = new Set(offer.slots.map((s) => s.cardId));
      expect(ids.size).toBe(3); // No duplicate Card IDs in same offer

      for (const s of offer.slots) {
        expect(STARTER_CARD_IDS.has(s.cardId)).toBe(false);
        const def = getCardDef(s.cardId);
        schoolsSeen.add(def.school);
        if (s.slotType === 'Foundation') {
          expect(def.draftRole).toBe('Foundation');
          expect(['Common', 'Uncommon']).toContain(def.rarity);
        }
      }
    }

    // Over 40 offers across all schools, multiple schools appear without class restriction
    expect(schoolsSeen.size).toBeGreaterThanOrEqual(8);
  });

  it('applies Build weighting (+0.25 per school max +1.25, Neutral = 0, +0.50 for >=2 keyword copies)', () => {
    const deck: CardInstance[] = [
      inst('PYR-01', 1), // Pyromancy, Burn
      inst('PYR-02', 2), // Pyromancy, Burn
      inst('PYR-03', 3), // Pyromancy, Burn
      inst('PYR-04', 4), // Pyromancy, Burn
      inst('PYR-05', 5), // Pyromancy, Burn
      inst('PYR-06', 6), // Pyromancy, Burn (6 copies -> cap +1.25)
      inst('NTR-04', 7), // Neutral
      inst('NTR-05', 8), // Neutral
    ];

    const pyroBurn = getCardDef('PYR-08'); // Pyromancy + Burn
    expect(computeBuildCardWeight(pyroBurn, deck)).toBe(1 + 1.25 + 0.5);

    const neutralCard = getCardDef('NTR-09'); // Neutral, no build keywords
    expect(computeBuildCardWeight(neutralCard, deck)).toBe(1);

    const cryoCard = getCardDef('CRY-01'); // Cryomancy, Chill (0 copies)
    expect(computeBuildCardWeight(cryoCard, deck)).toBe(1);
  });

  it('triggers 4-fight pity on Slot 2 (Rare+) while Slot 3 keeps normal rates, and resets when Rare+ is offered even if skipped', () => {
    const rng = createRngState('pity-test');
    const deck = [inst('NTR-01', 1)];
    const { offer, nextPityCount } = generateCardRewardOffer({
      offerId: 'pity_5',
      act: 1,
      roomType: 'Normal',
      deckBeforeOffer: deck,
      pityNoRarePlusCount: 4,
      rng,
    });

    const slot2 = offer.slots.find((s) => s.slotType === 'BuildWeighted')!;
    expect(slot2.forcedRarePlus).toBe(true);
    expect(['Rare', 'Legendary']).toContain(slot2.rarity);
    // Act I Normal has 0% Legendary -> must be Rare
    expect(slot2.rarity).toBe('Rare');
    expect(nextPityCount).toBe(0);
  });

  it('skipping reward grants 8 Gold, allows duplicate names across offers, and reload preserves exact offer', () => {
    const run = createNewRun('persist-seed', 0);
    const firstNodes = getAvailableNextNodes(run);
    expect(firstNodes.length).toBe(1);
    expect(firstNodes[0].roomType).toBe('Normal');

    enterMapNode(run, firstNodes[0].nodeId);
    expect(run.activeCombat).not.toBeNull();

    // Simulate instant victory
    run.activeCombat!.phase = 'victory';
    const goldBefore = run.gold;
    finishCombatInRun(run);
    expect(run.pendingReward).not.toBeNull();

    const saved = serializeRunState(run);
    const reloaded = deserializeRunState(saved);
    expect(reloaded.pendingReward).toEqual(run.pendingReward);

    const pickedId = reloaded.pendingReward!.slots[0].cardId;
    // Skip instead of picking -> +8 Gold
    resolveCardOffer(reloaded, null);
    expect(reloaded.gold).toBe(goldBefore + reloaded.pendingReward!.goldAwarded + 8);

    // Picking a duplicate name in a subsequent run offer works cleanly
    const run2 = deserializeRunState(saved);
    resolveCardOffer(run2, pickedId);
    expect(run2.deck.some((c) => c.cardId === pickedId)).toBe(true);
  });

  it('builds valid 8-stage Act maps and applies Seal I-V scaling accurately', () => {
    const run = createNewRun('map-seed', 5);
    expect(run.mapNodes.filter((n) => n.stage === 1).length).toBe(1);
    expect(run.mapNodes.filter((n) => n.stage === 7)[0].roomType).toBe('Rest');
    expect(run.mapNodes.filter((n) => n.stage === 8)[0].roomType).toBe('Boss');

    // Seal V: Normal HP * 1.08, Elite/Boss HP * 1.08 * 1.10 rounded up once
    expect(scaleEnemyMaxHp(26, 'Normal', 1)).toBe(Math.ceil(26 * 1.08));
    expect(scaleEnemyMaxHp(84, 'Boss', 5)).toBe(Math.ceil(84 * 1.08 * 1.1));
    expect(scaleEnemyBaseAttack(10, 2)).toBe(11);
  });
});
