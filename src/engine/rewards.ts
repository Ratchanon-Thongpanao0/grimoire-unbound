import { ALL_RARITIES, getCardDef, getRewardPool } from './catalog.ts';
import { nextInt, pickUniform, pickWeighted, shuffleInPlace } from './rng.ts';
import type {
  CardDefinition,
  CardInstance,
  CardOfferSlot,
  CardRewardOffer,
  Keyword,
  Rarity,
  RngState,
} from './types.ts';

export const BUILD_WEIGHT_KEYWORDS: ReadonlySet<Keyword> = new Set<Keyword>([
  'Burn',
  'Chill',
  'Combo',
  'Recall',
  'Growth',
  'Delay',
  'Purify',
  'Mirage',
  'Summon',
  'Lifesteal',
  'Doom',
  'Corruption',
  'Echo',
  'Curse',
  'Sacrifice',
  'Resurrect',
  'Bank',
]);

export const RARITY_RATES: Record<1 | 2 | 3, Record<'Normal' | 'Elite' | 'Boss', Record<Rarity, number>>> = {
  1: {
    Normal: { Common: 68, Uncommon: 27, Rare: 5, Legendary: 0 },
    Elite: { Common: 46, Uncommon: 38, Rare: 14, Legendary: 2 },
    Boss: { Common: 25, Uncommon: 43, Rare: 26, Legendary: 6 },
  },
  2: {
    Normal: { Common: 57, Uncommon: 34, Rare: 8, Legendary: 1 },
    Elite: { Common: 37, Uncommon: 41, Rare: 18, Legendary: 4 },
    Boss: { Common: 19, Uncommon: 41, Rare: 31, Legendary: 9 },
  },
  3: {
    Normal: { Common: 48, Uncommon: 38, Rare: 12, Legendary: 2 },
    Elite: { Common: 29, Uncommon: 43, Rare: 22, Legendary: 6 },
    Boss: { Common: 14, Uncommon: 38, Rare: 35, Legendary: 13 },
  },
};

export function rollGoldReward(
  rng: RngState,
  roomType: 'Normal' | 'Elite' | 'Boss',
): number {
  if (roomType === 'Normal') return nextInt(rng, 'cardReward', 12, 18);
  if (roomType === 'Elite') return nextInt(rng, 'cardReward', 24, 32);
  return nextInt(rng, 'cardReward', 35, 45);
}

export function computeBuildCardWeight(
  candidate: CardDefinition,
  deckBeforeOffer: readonly CardInstance[],
): number {
  let weight = 1.0;

  if (candidate.school !== 'Neutral') {
    let sameSchoolCount = 0;
    for (const inst of deckBeforeOffer) {
      if (getCardDef(inst.cardId).school === candidate.school) {
        sameSchoolCount += 1;
      }
    }
    weight += Math.min(1.25, sameSchoolCount * 0.25);
  }

  // Count how many deck cards carry each eligible keyword
  const kwCounts = new Map<Keyword, number>();
  for (const inst of deckBeforeOffer) {
    const def = getCardDef(inst.cardId);
    for (const kw of def.keywords) {
      if (BUILD_WEIGHT_KEYWORDS.has(kw)) {
        kwCounts.set(kw, (kwCounts.get(kw) ?? 0) + 1);
      }
    }
  }

  const hasSharedKeyword = candidate.keywords.some(
    (kw) => BUILD_WEIGHT_KEYWORDS.has(kw) && (kwCounts.get(kw) ?? 0) >= 2,
  );
  if (hasSharedKeyword) {
    weight += 0.5;
  }

  return weight;
}

function rollRarityFromPool(
  rng: RngState,
  allowedRarities: readonly Rarity[],
  rates: Record<Rarity, number>,
  getCandidatesForRarity: (rarity: Rarity) => CardDefinition[],
): { rarity: Rarity; candidates: CardDefinition[] } {
  const nonEmptyPositive = allowedRarities.filter(
    (r) => rates[r] > 0 && getCandidatesForRarity(r).length > 0,
  );
  if (nonEmptyPositive.length > 0) {
    const pickedRarity = pickWeighted(rng, 'cardReward', nonEmptyPositive, (r) => rates[r]);
    return { rarity: pickedRarity, candidates: getCandidatesForRarity(pickedRarity) };
  }

  // Fallback: zero-weight rarities in allowedRarities
  const nonEmptyZero = allowedRarities.filter((r) => getCandidatesForRarity(r).length > 0);
  if (nonEmptyZero.length > 0) {
    const pickedRarity = pickUniform(rng, 'cardReward', nonEmptyZero);
    return { rarity: pickedRarity, candidates: getCandidatesForRarity(pickedRarity) };
  }

  throw new Error('No eligible cards remaining for rarity roll');
}

export interface GenerateOfferParams {
  offerId: string;
  act: 1 | 2 | 3;
  roomType: 'Normal' | 'Elite' | 'Boss';
  deckBeforeOffer: readonly CardInstance[];
  pityNoRarePlusCount: number;
  rng: RngState;
  awardGold?: boolean;
}

export function generateCardRewardOffer(params: GenerateOfferParams): {
  offer: CardRewardOffer;
  nextPityCount: number;
} {
  const { offerId, act, roomType, deckBeforeOffer, pityNoRarePlusCount, rng } = params;
  const pool = getRewardPool();
  const rates = RARITY_RATES[act][roomType];
  const excludedIds = new Set<string>();
  const slots: CardOfferSlot[] = [];

  const goldAwarded = params.awardGold === false ? 0 : rollGoldReward(rng, roomType);

  // Slot 1: Foundation (Common / Uncommon)
  {
    const getFoundation = (r: Rarity) =>
      pool.filter(
        (c) => !excludedIds.has(c.cardId) && c.draftRole === 'Foundation' && c.rarity === r,
      );
    const hasFoundationCU = getFoundation('Common').length > 0 || getFoundation('Uncommon').length > 0;
    const picked = hasFoundationCU
      ? rollRarityFromPool(rng, ['Common', 'Uncommon'], rates, getFoundation)
      : rollRarityFromPool(rng, ALL_RARITIES, rates, (r) =>
          pool.filter((c) => !excludedIds.has(c.cardId) && c.rarity === r),
        );
    const card = pickUniform(rng, 'cardReward', picked.candidates);
    excludedIds.add(card.cardId);
    slots.push({
      slotIndex: 0,
      slotType: 'Foundation',
      cardId: card.cardId,
      rarity: card.rarity,
    });
  }

  // Slot 2: Build-weighted (Boss or 4-fight pity forces Rare+)
  {
    const forcedRarePlus = roomType === 'Boss' || pityNoRarePlusCount >= 4;
    const preferredRarities: readonly Rarity[] = forcedRarePlus
      ? ['Rare', 'Legendary']
      : ALL_RARITIES;
    const hasPreferred = preferredRarities.some((r) =>
      pool.some((c) => !excludedIds.has(c.cardId) && c.rarity === r),
    );
    const allowed = hasPreferred ? preferredRarities : ALL_RARITIES;
    const picked = rollRarityFromPool(rng, allowed, rates, (r) =>
      pool.filter((c) => !excludedIds.has(c.cardId) && c.rarity === r),
    );
    const card = pickWeighted(rng, 'cardReward', picked.candidates, (c) =>
      computeBuildCardWeight(c, deckBeforeOffer),
    );
    const weightUsed = computeBuildCardWeight(card, deckBeforeOffer);
    excludedIds.add(card.cardId);
    slots.push({
      slotIndex: 1,
      slotType: 'BuildWeighted',
      cardId: card.cardId,
      rarity: card.rarity,
      weightUsed,
      forcedRarePlus,
    });
  }

  // Slot 3: Open Random
  {
    const picked = rollRarityFromPool(rng, ALL_RARITIES, rates, (r) =>
      pool.filter((c) => !excludedIds.has(c.cardId) && c.rarity === r),
    );
    const card = pickUniform(rng, 'cardReward', picked.candidates);
    excludedIds.add(card.cardId);
    slots.push({
      slotIndex: 2,
      slotType: 'OpenRandom',
      cardId: card.cardId,
      rarity: card.rarity,
    });
  }

  // Shuffle display order of the 3 slots
  shuffleInPlace(rng, 'cardReward', slots);

  const hasRareOrLegendary = slots.some(
    (s) => s.rarity === 'Rare' || s.rarity === 'Legendary',
  );
  const nextPityCount = hasRareOrLegendary ? 0 : pityNoRarePlusCount + 1;

  return {
    offer: {
      offerId,
      act,
      roomType,
      goldAwarded,
      slots,
      resolved: false,
    },
    nextPityCount,
  };
}

export function generateEncounterCardOffer(params: {
  offerId: string;
  act: 1 | 2 | 3;
  mode: 'common_foundation' | 'uncommon_equal' | 'rare_equal' | 'broken_sigil';
  rng: RngState;
}): CardRewardOffer {
  const pool = getRewardPool();
  const excludedIds = new Set<string>();
  const slots: CardOfferSlot[] = [];

  for (let i = 0; i < 3; i++) {
    let candidates: CardDefinition[];
    if (params.mode === 'common_foundation') {
      candidates = pool.filter(
        (c) => !excludedIds.has(c.cardId) && c.rarity === 'Common' && c.draftRole === 'Foundation',
      );
    } else if (params.mode === 'uncommon_equal') {
      candidates = pool.filter((c) => !excludedIds.has(c.cardId) && c.rarity === 'Uncommon');
    } else if (params.mode === 'rare_equal') {
      candidates = pool.filter((c) => !excludedIds.has(c.cardId) && c.rarity === 'Rare');
    } else {
      // Broken Sigil: Common / Uncommon 60/40 one at a time
      const picked = rollRarityFromPool(
        params.rng,
        ['Common', 'Uncommon'],
        { Common: 60, Uncommon: 40, Rare: 0, Legendary: 0 },
        (r) => pool.filter((c) => !excludedIds.has(c.cardId) && c.rarity === r),
      );
      candidates = picked.candidates;
    }

    const card = pickUniform(params.rng, 'encounter', candidates);
    excludedIds.add(card.cardId);
    slots.push({
      slotIndex: i as 0 | 1 | 2,
      slotType: 'OpenRandom',
      cardId: card.cardId,
      rarity: card.rarity,
    });
  }

  return {
    offerId: params.offerId,
    act: params.act,
    roomType: 'Normal',
    goldAwarded: 0,
    slots,
    resolved: false,
  };
}
