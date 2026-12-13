import type { CombatState, MagicSchool } from '../../engine/types.ts';
import type { AnimationSpeed } from '../storage/runStorage.ts';

export type CombatAnimEventKind =
  | 'spell_cast'
  | 'card_draw_fx'
  | 'turn_banner'
  | 'damage_enemy'
  | 'damage_player'
  | 'chain_hit'
  | 'block_gain'
  | 'heal_player'
  | 'status_apply'
  | 'summon_ally'
  | 'enemy_death'
  | 'boss_phase2'
  | 'evasion_dodge'
  | 'victory'
  | 'defeat';

export interface CombatAnimEvent {
  id: string;
  kind: CombatAnimEventKind;
  targetId?: string; // enemyId or 'player'
  school?: MagicSchool;
  value?: number;
  label?: string;
  shake?: boolean;
  durationMs: number;
}

let animSeq = 1;

export function scaleDuration(baseMs: number, speed: AnimationSpeed, reducedMotion: boolean): number {
  if (reducedMotion || speed === 'instant') return 0;
  if (speed === 'fast') return Math.max(80, Math.round(baseMs * 0.5));
  return baseMs;
}

/**
 * Builds an ordered animation queue from real Game Engine log events + state deltas
 * without modifying any engine logic or re-running any card effects.
 */
export function buildCombatAnimationQueue(
  before: CombatState,
  after: CombatState,
  castMeta?: {
    school: MagicSchool;
    targetEnemyId?: string;
    cardName?: string;
    isEnemyTargeted?: boolean;
  },
): CombatAnimEvent[] {
  const queue: CombatAnimEvent[] = [];
  const nextId = () => `fx_${animSeq++}`;
  const newLogs = after.log.slice(before.log.length);
  const turnAdvanced = after.turn > before.turn;

  // 0. Explicit Enemy Turn banner when ending player turn
  if (turnAdvanced) {
    queue.push({
      id: nextId(),
      kind: 'turn_banner',
      label: 'ENEMY TURN',
      durationMs: 360,
    });
  }

  // 1. Spell cast school VFX — route to enemy ONLY if card targets/hits an enemy
  if (castMeta) {
    const anyEnemyDamaged = after.enemies.some((ae) => {
      const be = before.enemies.find((e) => e.enemyId === ae.enemyId);
      return be && (ae.hp < be.hp || ae.block < be.block || ae.burn > be.burn || ae.chill > be.chill || ae.weak > be.weak || ae.vulnerable > be.vulnerable || ae.curse > be.curse || ae.doom > be.doom);
    });
    const drawnCount = newLogs.filter((l) => l.includes('จั่ว ')).length;
    const discardedCount = newLogs.filter((l) => l.includes('ทิ้ง ')).length;

    if (castMeta.isEnemyTargeted || anyEnemyDamaged) {
      queue.push({
        id: nextId(),
        kind: 'spell_cast',
        school: castMeta.school,
        targetId: castMeta.targetEnemyId ?? after.enemies.find((e) => e.alive)?.enemyId ?? 'player',
        label: castMeta.cardName,
        durationMs: 260,
      });
    } else if (drawnCount > 0 || discardedCount > 0) {
      const parts: string[] = [];
      if (drawnCount > 0) parts.push('จั่วการ์ด');
      if (discardedCount > 0) parts.push('ทิ้งการ์ด');
      queue.push({
        id: nextId(),
        kind: 'card_draw_fx',
        school: castMeta.school,
        targetId: 'player',
        label: `${castMeta.cardName ?? ''} • ${parts.join(' / ')}`,
        durationMs: 240,
      });
    } else {
      queue.push({
        id: nextId(),
        kind: 'spell_cast',
        school: castMeta.school,
        targetId: 'player',
        label: castMeta.cardName,
        durationMs: 220,
      });
    }
  }

  // 2. Parse ordered engine log entries for Chain, Summon, Boss Phase II, Evasion, Freeze, Doom
  for (const line of newLogs) {
    if (line.includes('Chain ทำดาเมจ') || line.includes('Storm Ledger: Chain')) {
      const m = line.match(/(\d+)/g);
      const dmg = m && m.length > 1 ? Number(m[1]) : 0;
      const hitEnemy = after.enemies.find((e) => line.includes(e.name));
      queue.push({
        id: nextId(),
        kind: 'chain_hit',
        school: 'Electromancy',
        targetId: hitEnemy?.enemyId,
        value: dmg || undefined,
        label: dmg ? `⚡ -${dmg}` : '⚡ Chain',
        durationMs: 220,
      });
    } else if (line.includes('เข้าสู่ Phase II')) {
      const boss = after.enemies.find((e) => e.tier === 'Boss');
      queue.push({
        id: nextId(),
        kind: 'boss_phase2',
        targetId: boss?.enemyId,
        label: `${boss?.name ?? 'Boss'} — PHASE II`,
        shake: true,
        durationMs: 750,
      });
    } else if (line.includes('ใช้ Evasion หลบฮิต')) {
      queue.push({
        id: nextId(),
        kind: 'evasion_dodge',
        targetId: 'player',
        school: 'Illusion',
        label: 'EVADED',
        durationMs: 280,
      });
    } else if (line.includes('ติด Freeze!')) {
      const frozenEnemy = after.enemies.find((e) => line.includes(e.name));
      queue.push({
        id: nextId(),
        kind: 'status_apply',
        targetId: frozenEnemy?.enemyId,
        school: 'Cryomancy',
        label: 'FREEZE',
        durationMs: 260,
      });
    } else if (line.includes('Doom ระเบิดใส่')) {
      const doomedEnemy = after.enemies.find((e) => line.includes(e.name));
      queue.push({
        id: nextId(),
        kind: 'damage_enemy',
        targetId: doomedEnemy?.enemyId,
        school: 'Eldritch',
        label: 'DOOM!',
        shake: true,
        durationMs: 360,
      });
    }
  }

  // 3. Enemy HP & Death deltas (ordered left to right)
  for (const afterEnemy of after.enemies) {
    const beforeEnemy = before.enemies.find((e) => e.enemyId === afterEnemy.enemyId);
    if (!beforeEnemy) continue;
    const hpLost = beforeEnemy.hp - afterEnemy.hp;
    const blockLost = Math.max(0, beforeEnemy.block - afterEnemy.block);
    if (hpLost > 0 || (blockLost > 0 && afterEnemy.block < beforeEnemy.block)) {
      queue.push({
        id: nextId(),
        kind: 'damage_enemy',
        targetId: afterEnemy.enemyId,
        school: castMeta?.school,
        value: hpLost > 0 ? hpLost : blockLost,
        label: hpLost > 0 ? `-${hpLost}` : `Blk -${blockLost}`,
        shake: hpLost >= 10,
        durationMs: 240,
      });
    }
    if (beforeEnemy.alive && !afterEnemy.alive) {
      queue.push({
        id: nextId(),
        kind: 'enemy_death',
        targetId: afterEnemy.enemyId,
        label: 'DEFEATED',
        shake: true,
        durationMs: 320,
      });
    }
  }

  // 4. Player Block / Heal / Damage deltas
  const blockGain = after.player.block - before.player.block;
  if (blockGain > 0) {
    queue.push({
      id: nextId(),
      kind: 'block_gain',
      targetId: 'player',
      school: castMeta?.school ?? 'Holy Magic',
      value: blockGain,
      label: `+${blockGain} Block`,
      durationMs: 200,
    });
  }

  const playerHpDelta = after.player.hp - before.player.hp;
  if (playerHpDelta > 0) {
    queue.push({
      id: nextId(),
      kind: 'heal_player',
      targetId: 'player',
      school: 'Druidism',
      value: playerHpDelta,
      label: `+${playerHpDelta} HP`,
      durationMs: 240,
    });
  } else if (playerHpDelta < 0) {
    queue.push({
      id: nextId(),
      kind: 'damage_player',
      targetId: 'player',
      school: 'Blood Magic',
      value: Math.abs(playerHpDelta),
      label: `-${Math.abs(playerHpDelta)}`,
      shake: Math.abs(playerHpDelta) >= 6,
      durationMs: 280,
    });
  }

  // 5. Newly summoned allies
  const prevAllyIds = new Set(before.allies.map((a) => a.unitId));
  for (const ally of after.allies) {
    if (!prevAllyIds.has(ally.unitId)) {
      queue.push({
        id: nextId(),
        kind: 'summon_ally',
        targetId: ally.unitId,
        school: castMeta?.school ?? 'Summoning',
        label: `Summon ${ally.name}`,
        durationMs: 260,
      });
    }
  }

  // 6. New Player Turn banner after enemy actions resolve
  if (turnAdvanced && after.phase === 'player_turn') {
    queue.push({
      id: nextId(),
      kind: 'turn_banner',
      label: `TURN ${after.turn} • YOUR TURN`,
      durationMs: 360,
    });
  }

  // 7. Victory / Defeat
  if (before.phase !== 'victory' && after.phase === 'victory') {
    queue.push({ id: nextId(), kind: 'victory', label: 'VICTORY', durationMs: 420 });
  } else if (before.phase !== 'defeat' && after.phase === 'defeat') {
    queue.push({ id: nextId(), kind: 'defeat', label: 'DEFEAT', shake: true, durationMs: 420 });
  }

  return queue;
}
