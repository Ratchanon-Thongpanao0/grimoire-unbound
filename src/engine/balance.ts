export interface EnemyScalingMultipliers {
  hp: number;
  attack: number;
}

export interface BalanceScalingContext {
  act: 1 | 2 | 3;
  tier: 'Normal' | 'Elite' | 'Boss';
  fightIndexInAct: number; // 1-based stage/fight index in Act
  isTutorial?: boolean;
}

/**
 * Centralized Pre-Submission Difficulty Balance Config.
 * Base stats in ENEMY_TEMPLATES remain untouched; multipliers are applied cleanly from base stats.
 */
export const DIFFICULTY_BALANCE_CONFIG = {
  // First 2 Normal fights of Act I stay at 1.0x for smooth onboarding
  act1EarlyNormalFightCutoff: 2,
  normalByAct: {
    1: { hp: 1.1, attack: 1.05 },
    2: { hp: 1.15, attack: 1.1 },
    3: { hp: 1.2, attack: 1.15 },
  } as Record<1 | 2 | 3, EnemyScalingMultipliers>,
  elite: { hp: 1.15, attack: 1.1 } as EnemyScalingMultipliers,
  boss: { hp: 1.2, attack: 1.1 } as EnemyScalingMultipliers,
} as const;

export function getEnemyDifficultyMultipliers(
  ctx?: BalanceScalingContext,
): EnemyScalingMultipliers {
  if (!ctx || ctx.isTutorial) {
    return { hp: 1, attack: 1 };
  }
  if (ctx.tier === 'Elite') {
    return DIFFICULTY_BALANCE_CONFIG.elite;
  }
  if (ctx.tier === 'Boss') {
    return DIFFICULTY_BALANCE_CONFIG.boss;
  }
  // Normal enemy: first 2 Normal fights of Act I keep original difficulty (1.0x)
  if (ctx.act === 1 && ctx.fightIndexInAct <= DIFFICULTY_BALANCE_CONFIG.act1EarlyNormalFightCutoff) {
    return { hp: 1, attack: 1 };
  }
  return DIFFICULTY_BALANCE_CONFIG.normalByAct[ctx.act];
}

export function applyDifficultyHpMultiplier(baseHp: number, ctx?: BalanceScalingContext): number {
  const { hp } = getEnemyDifficultyMultipliers(ctx);
  if (hp === 1) return baseHp;
  return Math.round(baseHp * hp);
}

export function applyDifficultyAttackMultiplier(
  baseDamage: number,
  ctx?: BalanceScalingContext,
): number {
  const { attack } = getEnemyDifficultyMultipliers(ctx);
  if (attack === 1) return baseDamage;
  return Math.round(baseDamage * attack);
}
