import rawCardsData from '../data/Grimoire_Card_Database.json';
import type {
  CardDefinition,
  CardInstance,
  CardType,
  DraftRole,
  Keyword,
  MagicSchool,
  Rarity,
  RawCardRow,
} from './types.ts';

export const ALL_SCHOOLS: readonly MagicSchool[] = [
  'Arcane',
  'Pyromancy',
  'Cryomancy',
  'Electromancy',
  'Necromancy',
  'Druidism',
  'Chronomancy',
  'Holy Magic',
  'Illusion',
  'Summoning',
  'Blood Magic',
  'Eldritch',
  'Neutral',
] as const;

export const ALL_RARITIES: readonly Rarity[] = [
  'Common',
  'Uncommon',
  'Rare',
  'Legendary',
] as const;

export const ALL_CARD_TYPES: readonly CardType[] = [
  'Attack',
  'Skill',
  'Power',
  'Summon',
] as const;

export const ALL_GDD_KEYWORDS: readonly Keyword[] = [
  'Accelerate',
  'Attune',
  'Bank',
  'Block',
  'Burn',
  'Chain',
  'Chill',
  'Combo',
  'Copyable',
  'Corruption',
  'Curse',
  'Delay',
  'Doom',
  'Echo',
  'Evasion',
  'Exhaust',
  'Forbidden',
  'Force',
  'Foresight',
  'Freeze',
  'Growth',
  'Guard',
  'Heal',
  'Lifesteal',
  'Mirage',
  'Pay HP',
  'Purify',
  'Recall',
  'Resurrect',
  'Retain',
  'Sacrifice',
  'Summon',
  'Vulnerable',
  'Weak',
] as const;

export const STARTER_CARD_IDS = new Set(['NTR-01', 'NTR-02', 'NTR-03']);

const KEYWORD_SET = new Set<string>(ALL_GDD_KEYWORDS);
const SCHOOL_SET = new Set<string>(ALL_SCHOOLS);
const RARITY_SET = new Set<string>(ALL_RARITIES);
const TYPE_SET = new Set<string>(ALL_CARD_TYPES);

function parseKeywords(raw: string): Keyword[] {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '—' || trimmed === '-') return [];
  return trimmed
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean) as Keyword[];
}

export const CARD_CATALOG: readonly CardDefinition[] = (rawCardsData as RawCardRow[]).map((row) => ({
  cardId: row['Card ID'],
  name: row['Card Name'],
  school: row['Magic School'] as MagicSchool,
  rarity: row.Rarity as Rarity,
  cardType: row['Card Type'] as CardType,
  manaCost: row['Mana Cost'],
  effect: row.Effect,
  upgradedEffect: row['Upgraded Effect'],
  keywords: parseKeywords(row.Keywords),
  targetText: row.Target,
  synergy: row.Synergy,
  draftRole: row['Draft Role'] as DraftRole,
  raw: row,
}));

export const CARD_BY_ID: ReadonlyMap<string, CardDefinition> = new Map(
  CARD_CATALOG.map((c) => [c.cardId, c]),
);

export function getCardDef(cardId: string): CardDefinition {
  const def = CARD_BY_ID.get(cardId);
  if (!def) {
    throw new Error(`Unknown Card ID: ${cardId}`);
  }
  return def;
}

export function getRewardPool(): CardDefinition[] {
  return CARD_CATALOG.filter((c) => !STARTER_CARD_IDS.has(c.cardId));
}

export function isCardCopyable(card: CardDefinition): boolean {
  return (
    (card.cardType === 'Attack' || card.cardType === 'Skill') &&
    (card.manaCost === 1 || card.manaCost === 2) &&
    card.keywords.includes('Copyable')
  );
}

export function getEffectiveManaCost(inst: CardInstance): number {
  const def = getCardDef(inst.cardId);
  if (def.manaCost === 0) return 0;
  // GDD 3.2: Minimum cost is 1 for cards with printed cost > 0
  return Math.max(1, def.manaCost + inst.tempCostDelta);
}

export function createStarterDeck(startSeq = 1): { deck: CardInstance[]; nextSeq: number } {
  let seq = startSeq;
  const make = (cardId: string): CardInstance => ({
    instanceId: `c_${seq++}`,
    cardId,
    upgraded: false,
    temporary: false,
    tempCostDelta: 0,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  });

  const deck: CardInstance[] = [
    make('NTR-01'),
    make('NTR-01'),
    make('NTR-01'),
    make('NTR-01'),
    make('NTR-01'),
    make('NTR-02'),
    make('NTR-02'),
    make('NTR-02'),
    make('NTR-02'),
    make('NTR-03'),
  ];

  return { deck, nextSeq: seq };
}

export interface CatalogValidationReport {
  valid: boolean;
  totalCards: number;
  rewardPoolCount: number;
  countsBySchool: Record<string, number>;
  countsByRarity: Record<string, number>;
  rewardCountsByRarity: Record<string, number>;
  duplicateIds: string[];
  missingFields: string[];
  unknownKeywords: Array<{ cardId: string; keyword: string }>;
  copyableViolations: string[];
  errors: string[];
}

export function validateCatalog(cards: readonly CardDefinition[] = CARD_CATALOG): CatalogValidationReport {
  const duplicateIds: string[] = [];
  const missingFields: string[] = [];
  const unknownKeywords: Array<{ cardId: string; keyword: string }> = [];
  const copyableViolations: string[] = [];
  const errors: string[] = [];

  const seenIds = new Set<string>();
  const countsBySchool: Record<string, number> = {};
  const countsByRarity: Record<string, number> = {};
  const rewardCountsByRarity: Record<string, number> = {};

  for (const c of cards) {
    if (seenIds.has(c.cardId)) {
      duplicateIds.push(c.cardId);
    }
    seenIds.add(c.cardId);

    if (!c.cardId || !c.name || !c.effect || !c.upgradedEffect || !c.targetText) {
      missingFields.push(c.cardId || '(unknown)');
    }
    if (!SCHOOL_SET.has(c.school)) {
      errors.push(`${c.cardId}: invalid school ${c.school}`);
    }
    if (!RARITY_SET.has(c.rarity)) {
      errors.push(`${c.cardId}: invalid rarity ${c.rarity}`);
    }
    if (!TYPE_SET.has(c.cardType)) {
      errors.push(`${c.cardId}: invalid type ${c.cardType}`);
    }
    if (!Number.isInteger(c.manaCost) || c.manaCost < 0) {
      errors.push(`${c.cardId}: invalid manaCost ${c.manaCost}`);
    }
    if (c.draftRole !== 'Foundation' && c.draftRole !== 'Specialist') {
      errors.push(`${c.cardId}: invalid draftRole ${c.draftRole}`);
    }

    countsBySchool[c.school] = (countsBySchool[c.school] || 0) + 1;
    countsByRarity[c.rarity] = (countsByRarity[c.rarity] || 0) + 1;
    if (!STARTER_CARD_IDS.has(c.cardId)) {
      rewardCountsByRarity[c.rarity] = (rewardCountsByRarity[c.rarity] || 0) + 1;
    }

    for (const kw of c.keywords) {
      if (!KEYWORD_SET.has(kw)) {
        unknownKeywords.push({ cardId: c.cardId, keyword: kw });
      }
    }

    if (c.keywords.includes('Copyable')) {
      const forbidden = ['Echo', 'Mirage', 'Delay', 'Pay HP', 'Recall', 'Summon'] as Keyword[];
      // GDD 4: Cards mentioning Mirage or Pay HP solely as a condition (ILL-07, ILL-15, BLD-03, BLD-15) are valid Copyable cards
      const conditionalCopyables = new Set(['ILL-07', 'ILL-15', 'BLD-03', 'BLD-15']);
      if (
        (c.cardType !== 'Attack' && c.cardType !== 'Skill') ||
        (c.manaCost !== 1 && c.manaCost !== 2) ||
        (!conditionalCopyables.has(c.cardId) && forbidden.some((f) => c.keywords.includes(f)))
      ) {
        copyableViolations.push(c.cardId);
      }
    }
  }

  const rewardPoolCount = cards.filter((c) => !STARTER_CARD_IDS.has(c.cardId)).length;

  if (cards.length !== 260) {
    errors.push(`Expected 260 cards, got ${cards.length}`);
  }
  if (rewardPoolCount !== 257) {
    errors.push(`Expected 257 reward pool cards, got ${rewardPoolCount}`);
  }
  if (duplicateIds.length > 0) {
    errors.push(`Duplicate Card IDs: ${duplicateIds.join(', ')}`);
  }
  if (missingFields.length > 0) {
    errors.push(`Cards with missing fields: ${missingFields.join(', ')}`);
  }
  if (unknownKeywords.length > 0) {
    errors.push(`Unknown keywords: ${unknownKeywords.map((u) => `${u.cardId}:${u.keyword}`).join(', ')}`);
  }
  if (copyableViolations.length > 0) {
    errors.push(`Copyable rule violations: ${copyableViolations.join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    totalCards: cards.length,
    rewardPoolCount,
    countsBySchool,
    countsByRarity,
    rewardCountsByRarity,
    duplicateIds,
    missingFields,
    unknownKeywords,
    copyableViolations,
    errors,
  };
}
