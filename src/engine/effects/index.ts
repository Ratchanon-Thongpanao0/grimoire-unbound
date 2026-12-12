import { CARD_CATALOG } from '../catalog.ts';
import { registerCardEffects, type EffectFn } from '../combatPrimitives.ts';
import { ARC_PYR_CRY_EFFECTS } from './arcanePyroCryo.ts';
import { CHR_HOL_ILL_EFFECTS } from './chronoHolyIllusion.ts';
import { ELC_NCR_DRU_EFFECTS } from './electroNecroDruid.ts';
import { SUM_BLD_ELD_NTR_EFFECTS } from './summonBloodEldritchNeutral.ts';

export const ALL_CARD_EFFECTS: Record<string, EffectFn> = {
  ...ARC_PYR_CRY_EFFECTS,
  ...ELC_NCR_DRU_EFFECTS,
  ...CHR_HOL_ILL_EFFECTS,
  ...SUM_BLD_ELD_NTR_EFFECTS,
};

let initialized = false;
export function ensureCardEffectsRegistered(): void {
  if (!initialized) {
    registerCardEffects(ALL_CARD_EFFECTS);
    initialized = true;
  }
}

export interface EffectCoverageReport {
  totalCatalogCards: number;
  implementedCount: number;
  pendingCardIds: string[];
}

export function getEffectCoverageReport(): EffectCoverageReport {
  ensureCardEffectsRegistered();
  const pendingCardIds: string[] = [];
  for (const card of CARD_CATALOG) {
    if (!ALL_CARD_EFFECTS[card.cardId]) {
      pendingCardIds.push(card.cardId);
    }
  }
  return {
    totalCatalogCards: CARD_CATALOG.length,
    implementedCount: CARD_CATALOG.length - pendingCardIds.length,
    pendingCardIds,
  };
}
