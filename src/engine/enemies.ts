import {
  applyDifficultyAttackMultiplier,
  applyDifficultyHpMultiplier,
  type BalanceScalingContext,
} from './balance.ts';
import type { EnemyIntent, EnemyState, EnemyTemplate, SealLevel } from './types.ts';

function atk(damage: number, hits = 1, area = false): EnemyIntent['steps'][number] {
  return { kind: 'attack', damage, hits, area };
}
function blk(amount: number): EnemyIntent['steps'][number] {
  return { kind: 'block', amount };
}
function frc(amount: number): EnemyIntent['steps'][number] {
  return { kind: 'force', amount };
}
function st(
  status: 'Weak' | 'Vulnerable' | 'Burn' | 'Corruption',
  amount: number,
): EnemyIntent['steps'][number] {
  return { kind: 'status', status, amount };
}
function sum(templateId: string, ifNoneAlive = true): EnemyIntent['steps'][number] {
  return { kind: 'summon', templateId, ifNoneAlive };
}

export const ENEMY_TEMPLATES: Record<string, EnemyTemplate> = {
  // Act I Normal
  moss_sentry: {
    templateId: 'moss_sentry',
    name: 'Moss Sentry',
    act: 1,
    tier: 'Normal',
    maxHp: 26,
    intents: [
      { label: 'โจมตี 7', steps: [atk(7)] },
      { label: 'Block 6', steps: [blk(6)] },
      { label: 'โจมตี 10', steps: [atk(10)] },
    ],
  },
  cinder_mite: {
    templateId: 'cinder_mite',
    name: 'Cinder Mite',
    act: 1,
    tier: 'Normal',
    maxHp: 15,
    intents: [
      { label: 'โจมตี 4 + Burn 2', steps: [atk(4), st('Burn', 2)] },
      { label: 'โจมตี 5', steps: [atk(5)] },
    ],
  },
  crag_scribe: {
    templateId: 'crag_scribe',
    name: 'Crag Scribe',
    act: 1,
    tier: 'Normal',
    maxHp: 30,
    intents: [
      { label: 'Block 8', steps: [blk(8)] },
      { label: 'โจมตี 8 + Weak 1', steps: [atk(8), st('Weak', 1)] },
      { label: 'โจมตี 10', steps: [atk(10)] },
    ],
  },

  // Act II Normal
  saltblade: {
    templateId: 'saltblade',
    name: 'Saltblade',
    act: 2,
    tier: 'Normal',
    maxHp: 45,
    intents: [
      { label: 'โจมตี 8 ×2', steps: [atk(8, 2)] },
      { label: 'Block 8', steps: [blk(8)] },
      { label: 'โจมตี 15', steps: [atk(15)] },
    ],
  },
  reed_wisp: {
    templateId: 'reed_wisp',
    name: 'Reed Wisp',
    act: 2,
    tier: 'Normal',
    maxHp: 24,
    intents: [
      { label: 'Weak 1', steps: [st('Weak', 1)] },
      { label: 'โจมตี 8', steps: [atk(8)] },
      { label: 'โจมตี 6 + Burn 2', steps: [atk(6), st('Burn', 2)] },
    ],
  },
  glass_husk: {
    templateId: 'glass_husk',
    name: 'Glass Husk',
    act: 2,
    tier: 'Normal',
    maxHp: 42,
    intents: [
      { label: 'Block 11', steps: [blk(11)] },
      { label: 'โจมตี 14', steps: [atk(14)] },
      { label: 'โจมตีพื้นที่ 9', steps: [atk(9, 1, true)] },
    ],
  },

  // Act III Normal
  margin_beast: {
    templateId: 'margin_beast',
    name: 'Margin Beast',
    act: 3,
    tier: 'Normal',
    maxHp: 63,
    intents: [
      { label: 'โจมตี 17', steps: [atk(17)] },
      { label: 'Vulnerable 1', steps: [st('Vulnerable', 1)] },
      { label: 'โจมตี 9 ×2', steps: [atk(9, 2)] },
    ],
  },
  index_beetle: {
    templateId: 'index_beetle',
    name: 'Index Beetle',
    act: 3,
    tier: 'Normal',
    maxHp: 26,
    intents: [
      { label: 'โจมตี 8', steps: [atk(8)] },
      { label: 'Block 7 + Force 1', steps: [blk(7), frc(1)] },
      { label: 'โจมตี 7', steps: [atk(7)] },
    ],
  },
  quill_specter: {
    templateId: 'quill_specter',
    name: 'Quill Specter',
    act: 3,
    tier: 'Normal',
    maxHp: 58,
    intents: [
      { label: 'โจมตีพื้นที่ 13', steps: [atk(13, 1, true)] },
      { label: 'Block 12', steps: [blk(12)] },
      { label: 'โจมตี 14 + Corruption 2', steps: [atk(14), st('Corruption', 2)] },
    ],
  },

  // Act I Elite
  iron_minotaur: {
    templateId: 'iron_minotaur',
    name: 'Iron Minotaur',
    act: 1,
    tier: 'Elite',
    maxHp: 62,
    intents: [
      { label: 'โจมตี 12', steps: [atk(12)] },
      { label: 'Block 10 + Force 1', steps: [blk(10), frc(1)] },
      { label: 'โจมตี 7 ×2', steps: [atk(7, 2)] },
    ],
  },
  bellcaller: {
    templateId: 'bellcaller',
    name: 'Bellcaller',
    act: 1,
    tier: 'Elite',
    maxHp: 55,
    intents: [
      { label: 'เรียก Cinder Mite 1 ถ้ายังไม่มี Mite ที่อยู่รอด', steps: [sum('cinder_mite', true)] },
      { label: 'โจมตีพื้นที่ 9', steps: [atk(9, 1, true)] },
      { label: 'โจมตี 13', steps: [atk(13)] },
    ],
  },

  // Act II Elite
  silt_hydra: {
    templateId: 'silt_hydra',
    name: 'Silt Hydra',
    act: 2,
    tier: 'Elite',
    maxHp: 92,
    intents: [
      { label: 'โจมตี 6 ×3', steps: [atk(6, 3)] },
      { label: 'Block 14', steps: [blk(14)] },
      { label: 'โจมตีพื้นที่ 12', steps: [atk(12, 1, true)] },
    ],
  },
  marionette_judge: {
    templateId: 'marionette_judge',
    name: 'Marionette Judge',
    act: 2,
    tier: 'Elite',
    maxHp: 83,
    intents: [
      { label: 'โจมตี 17', steps: [atk(17)] },
      { label: 'Weak 1 + Corruption 2', steps: [st('Weak', 1), st('Corruption', 2)] },
      { label: 'โจมตี 10 ×2', steps: [atk(10, 2)] },
    ],
  },

  // Act III Elite
  archive_eater: {
    templateId: 'archive_eater',
    name: 'Archive Eater',
    act: 3,
    tier: 'Elite',
    maxHp: 132,
    intents: [
      { label: 'โจมตี 20', steps: [atk(20)] },
      { label: 'Block 16 + Force 2', steps: [blk(16), frc(2)] },
      { label: 'โจมตีพื้นที่ 17', steps: [atk(17, 1, true)] },
    ],
  },
  grey_executioner: {
    templateId: 'grey_executioner',
    name: 'Grey Executioner',
    act: 3,
    tier: 'Elite',
    maxHp: 118,
    intents: [
      { label: 'โจมตี 10 ×2', steps: [atk(10, 2)] },
      { label: 'Vulnerable 1', steps: [st('Vulnerable', 1)] },
      { label: 'โจมตี 25', steps: [atk(25)] },
    ],
  },

  // Bosses
  thornbound_archivist: {
    templateId: 'thornbound_archivist',
    name: 'Thornbound Archivist',
    act: 1,
    tier: 'Boss',
    maxHp: 84,
    intents: [
      { label: 'โจมตี 11', steps: [atk(11)] },
      { label: 'Block 9', steps: [blk(9)] },
      { label: 'โจมตี 15', steps: [atk(15)] },
    ],
    phase2Intents: [
      { label: 'โจมตี 16', steps: [atk(16)] },
      { label: 'Burn 3 + โจมตี 9', steps: [st('Burn', 3), atk(9)] },
      { label: 'โจมตี 7 ×2', steps: [atk(7, 2)] },
    ],
  },
  brass_familiar: {
    templateId: 'brass_familiar',
    name: 'Brass Familiar',
    act: 1,
    tier: 'Boss',
    maxHp: 82,
    intents: [
      { label: 'โจมตี 9 ×2', steps: [atk(9, 2)] },
      { label: 'Block 11', steps: [blk(11)] },
      { label: 'Weak 1', steps: [st('Weak', 1)] },
    ],
    phase2Intents: [
      { label: 'โจมตีพื้นที่ 12', steps: [atk(12, 1, true)] },
      { label: 'Block 8 + Force 1', steps: [blk(8), frc(1)] },
      { label: 'โจมตี 19', steps: [atk(19)] },
    ],
  },
  mirror_regent: {
    templateId: 'mirror_regent',
    name: 'Mirror Regent',
    act: 2,
    tier: 'Boss',
    maxHp: 118,
    intents: [
      { label: 'โจมตี 14', steps: [atk(14)] },
      { label: 'Block 12', steps: [blk(12)] },
      { label: 'โจมตี 8 ×2', steps: [atk(8, 2)] },
    ],
    phase2Intents: [
      { label: 'โจมตี 21', steps: [atk(21)] },
      { label: 'Vulnerable 1 + โจมตี 8', steps: [st('Vulnerable', 1), atk(8)] },
      { label: 'โจมตีพื้นที่ 15', steps: [atk(15, 1, true)] },
    ],
  },
  clockroot_matron: {
    templateId: 'clockroot_matron',
    name: 'Clockroot Matron',
    act: 2,
    tier: 'Boss',
    maxHp: 124,
    intents: [
      { label: 'โจมตีพื้นที่ 10', steps: [atk(10, 1, true)] },
      { label: 'เรียก Reed Wisp 1 ถ้ายังไม่มี Wisp ที่รอด', steps: [sum('reed_wisp', true)] },
      { label: 'โจมตี 16', steps: [atk(16)] },
    ],
    phase2Intents: [
      { label: 'โจมตี 9 ×2', steps: [atk(9, 2)] },
      { label: 'Block 15 + Force 1', steps: [blk(15), frc(1)] },
      { label: 'โจมตีพื้นที่ 16', steps: [atk(16, 1, true)] },
    ],
  },
  the_hollow_index: {
    templateId: 'the_hollow_index',
    name: 'The Hollow Index',
    act: 3,
    tier: 'Boss',
    maxHp: 154,
    intents: [
      { label: 'โจมตี 15', steps: [atk(15)] },
      { label: 'Block 11 + Weak 1', steps: [blk(11), st('Weak', 1)] },
      { label: 'โจมตี 9 ×2', steps: [atk(9, 2)] },
    ],
    phase2Intents: [
      { label: 'โจมตี 24', steps: [atk(24)] },
      { label: 'โจมตี 12 + Corruption 3', steps: [atk(12), st('Corruption', 3)] },
      { label: 'โจมตีพื้นที่ 18', steps: [atk(18, 1, true)] },
    ],
  },
  the_clockless_king: {
    templateId: 'the_clockless_king',
    name: 'The Clockless King',
    act: 3,
    tier: 'Boss',
    maxHp: 168,
    intents: [
      { label: 'โจมตี 16', steps: [atk(16)] },
      { label: 'โจมตีพื้นที่ 14', steps: [atk(14, 1, true)] },
      { label: 'Block 16 + Corruption 2', steps: [blk(16), st('Corruption', 2)] },
    ],
    phase2Intents: [
      { label: 'โจมตี 8 ×3', steps: [atk(8, 3)] },
      { label: 'Weak 1 + โจมตี 16', steps: [st('Weak', 1), atk(16)] },
      { label: 'โจมตีพื้นที่ 23', steps: [atk(23, 1, true)] },
    ],
  },
};

export interface EncounterRoomTemplate {
  roomId: string;
  label: string;
  enemyTemplateIds: string[];
}

export const NORMAL_ROOMS: Record<1 | 2 | 3, { early: EncounterRoomTemplate[]; late: EncounterRoomTemplate[] }> = {
  1: {
    early: [
      { roomId: 'act1_moss_sentry', label: 'Moss Sentry', enemyTemplateIds: ['moss_sentry'] },
      { roomId: 'act1_crag_scribe', label: 'Crag Scribe', enemyTemplateIds: ['crag_scribe'] },
      { roomId: 'act1_cinder_mite_2', label: 'Cinder Mite ×2', enemyTemplateIds: ['cinder_mite', 'cinder_mite'] },
    ],
    late: [
      { roomId: 'act1_crag_mite', label: 'Crag Scribe + Cinder Mite', enemyTemplateIds: ['crag_scribe', 'cinder_mite'] },
      { roomId: 'act1_moss_mite', label: 'Moss Sentry + Cinder Mite', enemyTemplateIds: ['moss_sentry', 'cinder_mite'] },
      { roomId: 'act1_cinder_mite_3', label: 'Cinder Mite ×3', enemyTemplateIds: ['cinder_mite', 'cinder_mite', 'cinder_mite'] },
    ],
  },
  2: {
    early: [
      { roomId: 'act2_saltblade', label: 'Saltblade', enemyTemplateIds: ['saltblade'] },
      { roomId: 'act2_glass_husk', label: 'Glass Husk', enemyTemplateIds: ['glass_husk'] },
      { roomId: 'act2_reed_wisp_2', label: 'Reed Wisp ×2', enemyTemplateIds: ['reed_wisp', 'reed_wisp'] },
    ],
    late: [
      { roomId: 'act2_glass_wisp', label: 'Glass Husk + Reed Wisp', enemyTemplateIds: ['glass_husk', 'reed_wisp'] },
      { roomId: 'act2_salt_wisp', label: 'Saltblade + Reed Wisp', enemyTemplateIds: ['saltblade', 'reed_wisp'] },
      { roomId: 'act2_reed_wisp_3', label: 'Reed Wisp ×3', enemyTemplateIds: ['reed_wisp', 'reed_wisp', 'reed_wisp'] },
    ],
  },
  3: {
    early: [
      { roomId: 'act3_margin_beast', label: 'Margin Beast', enemyTemplateIds: ['margin_beast'] },
      { roomId: 'act3_quill_specter', label: 'Quill Specter', enemyTemplateIds: ['quill_specter'] },
      { roomId: 'act3_index_beetle_2', label: 'Index Beetle ×2', enemyTemplateIds: ['index_beetle', 'index_beetle'] },
    ],
    late: [
      { roomId: 'act3_margin_beetle', label: 'Margin Beast + Index Beetle', enemyTemplateIds: ['margin_beast', 'index_beetle'] },
      { roomId: 'act3_quill_beetle', label: 'Quill Specter + Index Beetle', enemyTemplateIds: ['quill_specter', 'index_beetle'] },
      { roomId: 'act3_index_beetle_3', label: 'Index Beetle ×3', enemyTemplateIds: ['index_beetle', 'index_beetle', 'index_beetle'] },
    ],
  },
};

export const ACT_ELITES: Record<1 | 2 | 3, string[]> = {
  1: ['iron_minotaur', 'bellcaller'],
  2: ['silt_hydra', 'marionette_judge'],
  3: ['archive_eater', 'grey_executioner'],
};

export const ACT_BOSSES: Record<1 | 2 | 3, string[]> = {
  1: ['thornbound_archivist', 'brass_familiar'],
  2: ['mirror_regent', 'clockroot_matron'],
  3: ['the_hollow_index', 'the_clockless_king'],
};

export function scaleEnemyMaxHp(
  baseHp: number,
  tier: 'Normal' | 'Elite' | 'Boss',
  seal: SealLevel,
  balanceCtx?: BalanceScalingContext,
): number {
  const balancedBase = applyDifficultyHpMultiplier(baseHp, balanceCtx);
  if (seal === 0) return balancedBase;
  if (seal >= 5 && (tier === 'Elite' || tier === 'Boss')) {
    return Math.ceil(balancedBase * 1.08 * 1.1);
  }
  return Math.ceil(balancedBase * 1.08);
}

export function scaleEnemyBaseAttack(
  baseDamage: number,
  seal: SealLevel,
  balanceCtx?: BalanceScalingContext,
): number {
  const balancedBase = applyDifficultyAttackMultiplier(baseDamage, balanceCtx);
  if (seal < 2) return balancedBase;
  return Math.ceil(balancedBase * 1.1);
}

export function getPressureBonus(turn: number, seal: SealLevel): number {
  const startTurn = seal >= 4 ? 7 : 9;
  if (turn < startTurn) return 0;
  return 2 + (turn - startTurn) * 2;
}

export function createEnemyInstance(
  templateId: string,
  enemyId: string,
  seal: SealLevel,
  initialIntentOffset = 0,
  summonedByEnemyId?: string,
  balanceCtx?: BalanceScalingContext,
): EnemyState {
  const tpl = ENEMY_TEMPLATES[templateId];
  if (!tpl) throw new Error(`Unknown enemy template: ${templateId}`);
  const effectiveCtx: BalanceScalingContext | undefined = balanceCtx
    ? { ...balanceCtx, tier: tpl.tier }
    : undefined;
  const maxHp = scaleEnemyMaxHp(tpl.maxHp, tpl.tier, seal, effectiveCtx);
  const idx = initialIntentOffset % tpl.intents.length;
  return {
    enemyId,
    templateId,
    name: tpl.name,
    tier: tpl.tier,
    hp: maxHp,
    maxHp,
    block: 0,
    force: 0,
    weak: 0,
    vulnerable: 0,
    burn: 0,
    chill: 0,
    freeze: false,
    freezeRestNextTurn: false,
    curse: 0,
    curseTriggeredThisRound: false,
    doom: 0,
    vulnerableUsedThisPhase: false,
    intentIndex: idx,
    phase: 1,
    currentIntent: tpl.intents[idx],
    summonedByEnemyId,
    alive: true,
  };
}

export function createEncounterEnemies(
  templateIds: string[],
  seal: SealLevel,
  startSeq = 1,
  balanceCtx?: BalanceScalingContext,
): { enemies: EnemyState[]; nextSeq: number } {
  const seenCount = new Map<string, number>();
  let seq = startSeq;
  const enemies = templateIds.map((tid) => {
    const count = seenCount.get(tid) ?? 0;
    seenCount.set(tid, count + 1);
    return createEnemyInstance(tid, `e_${seq++}`, seal, count, undefined, balanceCtx);
  });
  return { enemies, nextSeq: seq };
}
