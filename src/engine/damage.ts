import { getPressureBonus, scaleEnemyBaseAttack } from './enemies.ts';
import type { CombatState, EnemyState } from './types.ts';

export interface PlayerHitResult {
  damageBeforeBlock: number;
  actualHpLost: number;
  killed: boolean;
  usedVulnerable: boolean;
  curseBonusApplied: number;
}

export function computePlayerAttackHitDamage(
  state: CombatState,
  enemy: EnemyState,
  baseDamage: number,
  isRealCard: boolean,
): { finalDamage: number; usedVulnerable: boolean; curseBonus: number } {
  const raw = baseDamage + state.player.force;
  const weakMult = state.player.weak > 0 ? 0.75 : 1;
  const vulnMult = enemy.vulnerable > 0 ? 1.5 : 1;
  let dmg = Math.floor(raw * weakMult * vulnMult);
  const usedVulnerable = enemy.vulnerable > 0 && raw > 0;
  let curseBonus = 0;

  // GDD 4: Curse applies on first positive Attack hit from a real card in the round
  if (isRealCard && !enemy.curseTriggeredThisRound && enemy.curse > 0 && dmg > 0) {
    curseBonus = enemy.curse;
    dmg += curseBonus;
  }

  return { finalDamage: Math.max(0, dmg), usedVulnerable, curseBonus };
}

export function applyHitToEnemy(
  state: CombatState,
  enemy: EnemyState,
  baseDamage: number,
  isRealCard: boolean,
): PlayerHitResult {
  if (!enemy.alive) {
    return {
      damageBeforeBlock: 0,
      actualHpLost: 0,
      killed: false,
      usedVulnerable: false,
      curseBonusApplied: 0,
    };
  }

  const { finalDamage, usedVulnerable, curseBonus } = computePlayerAttackHitDamage(
    state,
    enemy,
    baseDamage,
    isRealCard,
  );

  if (usedVulnerable) {
    enemy.vulnerableUsedThisPhase = true;
  }
  if (curseBonus > 0) {
    enemy.curseTriggeredThisRound = true;
  }

  const absorbed = Math.min(enemy.block, finalDamage);
  enemy.block -= absorbed;
  const hpDmg = finalDamage - absorbed;
  const prevHp = enemy.hp;
  const actualHpLost = Math.min(prevHp, hpDmg);
  enemy.hp = prevHp - actualHpLost;

  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
  }

  return {
    damageBeforeBlock: finalDamage,
    actualHpLost,
    killed: prevHp > 0 && !enemy.alive,
    usedVulnerable,
    curseBonusApplied: curseBonus,
  };
}

export function applyEffectDamageToEnemy(
  enemy: EnemyState,
  amount: number,
): { actualHpLost: number; killed: boolean } {
  if (!enemy.alive || amount <= 0) {
    return { actualHpLost: 0, killed: false };
  }
  const absorbed = Math.min(enemy.block, amount);
  enemy.block -= absorbed;
  const hpDmg = amount - absorbed;
  const prevHp = enemy.hp;
  const actualHpLost = Math.min(prevHp, hpDmg);
  enemy.hp = prevHp - actualHpLost;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
  }
  return { actualHpLost, killed: prevHp > 0 && !enemy.alive };
}

export function applyHpLossToEnemy(
  enemy: EnemyState,
  amount: number,
): { actualHpLost: number; killed: boolean } {
  if (!enemy.alive || amount <= 0) {
    return { actualHpLost: 0, killed: false };
  }
  const prevHp = enemy.hp;
  const actualHpLost = Math.min(prevHp, amount);
  enemy.hp = prevHp - actualHpLost;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
  }
  return { actualHpLost, killed: prevHp > 0 && !enemy.alive };
}

export function computeEnemyAttackHitDamage(
  state: CombatState,
  enemy: EnemyState,
  basePrintedDamage: number,
  targetIsPlayer: boolean,
  applyFreeze: boolean,
): { finalDamage: number; usedVulnerable: boolean } {
  const scaledBase = scaleEnemyBaseAttack(basePrintedDamage, state.seal, {
    act: state.act,
    tier: enemy.tier,
    fightIndexInAct: state.fightIndexInAct,
  });
  const pressure = getPressureBonus(state.turn, state.seal);
  const raw = scaledBase + enemy.force + pressure;

  const weakMult = enemy.weak > 0 ? 0.75 : 1;
  const vulnMult = targetIsPlayer && state.player.vulnerable > 0 ? 1.5 : 1;
  let dmg = Math.floor(raw * weakMult * vulnMult);
  const usedVulnerable = targetIsPlayer && state.player.vulnerable > 0 && raw > 0;

  if (applyFreeze && enemy.freeze) {
    if (enemy.tier === 'Normal') {
      dmg = 0;
    } else if (enemy.tier === 'Elite') {
      dmg = Math.floor(dmg * 0.5);
    } else if (enemy.tier === 'Boss') {
      dmg = Math.floor(dmg * 0.7);
    }
  }

  return { finalDamage: Math.max(0, dmg), usedVulnerable };
}
