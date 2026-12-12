import { describe, expect, it } from 'vitest';
import {
  ALL_SCHOOLS,
  CARD_CATALOG,
  createStarterDeck,
  getRewardPool,
  STARTER_CARD_IDS,
  validateCatalog,
} from '../src/engine/catalog.ts';
import { getEffectCoverageReport } from '../src/engine/effects/index.ts';

describe('Card Catalog & Database Validation', () => {
  it('validates all 260 cards and 257 reward pool cards with zero errors', () => {
    const report = validateCatalog();
    expect(report.valid).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.totalCards).toBe(260);
    expect(report.rewardPoolCount).toBe(257);
    expect(report.countsByRarity).toEqual({
      Common: 104,
      Uncommon: 78,
      Rare: 52,
      Legendary: 26,
    });
    expect(report.rewardCountsByRarity).toEqual({
      Common: 101,
      Uncommon: 78,
      Rare: 52,
      Legendary: 26,
    });
    for (const school of ALL_SCHOOLS) {
      expect(report.countsBySchool[school]).toBe(20);
    }
  });

  it('excludes NTR-01..NTR-03 from reward pool', () => {
    const pool = getRewardPool();
    expect(pool.length).toBe(257);
    for (const id of STARTER_CARD_IDS) {
      expect(pool.some((c) => c.cardId === id)).toBe(false);
    }
  });

  it('creates exact 10-card starter deck (5x NTR-01, 4x NTR-02, 1x NTR-03)', () => {
    const { deck } = createStarterDeck();
    expect(deck.length).toBe(10);
    expect(deck.filter((c) => c.cardId === 'NTR-01').length).toBe(5);
    expect(deck.filter((c) => c.cardId === 'NTR-02').length).toBe(4);
    expect(deck.filter((c) => c.cardId === 'NTR-03').length).toBe(1);
    const ids = new Set(deck.map((c) => c.instanceId));
    expect(ids.size).toBe(10);
  });

  it('covers all 260 card effects in the resolver registry', () => {
    const cov = getEffectCoverageReport();
    expect(cov.totalCatalogCards).toBe(260);
    expect(cov.pendingCardIds).toEqual([]);
    expect(cov.implementedCount).toBe(260);
    expect(CARD_CATALOG.length).toBe(260);
  });
});
