import { createStarterDeck, getCardDef, getRewardPool } from './catalog.ts';
import { createCombatState } from './combat.ts';
import {
  ACT_BOSSES,
  ACT_ELITES,
  createEncounterEnemies,
  NORMAL_ROOMS,
} from './enemies.ts';
import { BOSS_RELICS, STANDARD_RELICS } from './relics.ts';
import { generateCardRewardOffer, generateEncounterCardOffer } from './rewards.ts';
import { createRngState, nextInt, pickUniform, pickWeighted, shuffleInPlace } from './rng.ts';
import type {
  CardInstance,
  CardRewardOffer,
  MapNode,
  Rarity,
  RoomType,
  RunState,
  SealLevel,
  ShopInventory,
} from './types.ts';

export interface EncounterDef {
  encounterId: string;
  name: string;
  act: 1 | 2 | 3 | 'shared';
  description: string;
}

export const ENCOUNTERS: readonly EncounterDef[] = [
  {
    encounterId: 'tallow_scribe',
    name: 'Tallow Scribe',
    act: 1,
    description: 'จ่าย HP 5 และอัปเกรด 1 การ์ด หรือออก',
  },
  {
    encounterId: 'lost_satchel',
    name: 'Lost Satchel',
    act: 1,
    description: 'รับข้อเสนอ Common Foundation 3 ใบ เลือก 1 หรือไม่รับ หรือเลือกเก็บ 10 Gold แทนก่อนเปิด',
  },
  {
    encounterId: 'broken_writ',
    name: 'Broken Writ',
    act: 2,
    description: 'จ่าย Gold 20 เพื่อถอด 1 ใบ (ไม่เพิ่มราคาถอดร้าน) หรือรับ Gold 10 หรือออก',
  },
  {
    encounterId: 'wellspring_of_echoes',
    name: 'Wellspring of Echoes',
    act: 2,
    description: 'จ่าย HP 6 เพื่อเปิดการ์ด Uncommon 3 ใบ เลือก 1 หรือข้าม หรือออก',
  },
  {
    encounterId: 'blank_reliquary',
    name: 'Blank Reliquary',
    act: 3,
    description: 'จ่าย Gold 65 เพื่อสุ่ม Relic มาตรฐาน Uncommon/Rare (80/20) หรือออก',
  },
  {
    encounterId: 'oath_of_embers',
    name: 'Oath of Embers',
    act: 3,
    description: 'เปิดข้อเสนอ Rare 3 ใบก่อน จ่าย HP 8 เฉพาะเมื่อยืนยันเอา 1 ใบ หรือออก',
  },
  {
    encounterId: 'wayside_spring',
    name: 'Wayside Spring',
    act: 'shared',
    description: 'Heal 10 หรือรับ Gold 12 หรือออก',
  },
  {
    encounterId: 'folded_letter',
    name: 'Folded Letter',
    act: 'shared',
    description: 'รับ Gold 15 หรืออัปเกรดการ์ด Common ที่สุ่มได้ 1 ใบจากเด็ค หรือออก',
  },
  {
    encounterId: 'broken_sigil',
    name: 'Broken Sigil',
    act: 'shared',
    description: 'รับข้อเสนอ Common/Uncommon 60/40 ทีละ 3 ใบ แลก Gold 25 หรือเก็บ Gold 8 แทนก่อนดู',
  },
];

export function createNewRun(seed: string, seal: SealLevel = 0): RunState {
  const rng = createRngState(seed);
  const { deck, nextSeq } = createStarterDeck(1);

  const actBossId: Record<1 | 2 | 3, string> = {
    1: pickUniform(rng, 'enemy', ACT_BOSSES[1]),
    2: pickUniform(rng, 'enemy', ACT_BOSSES[2]),
    3: pickUniform(rng, 'enemy', ACT_BOSSES[3]),
  };

  const usedNormalRooms: Record<string, string[]> = {};
  const { nodes, usedElites } = generateActMap(1, rng, usedNormalRooms, actBossId[1]);

  return {
    seed,
    seal,
    act: 1,
    stage: 0,
    currentNodeId: null,
    hp: 64,
    maxHp: 64,
    gold: 35,
    baseMana: 3,
    deck,
    relics: [],
    bossRelics: [],
    pityNoRarePlusCount: 0,
    shopRemoveCount: 0,
    usedNormalRooms,
    usedElitesInAct: usedElites,
    usedEncounters: [],
    actBossId,
    mapNodes: nodes,
    rng,
    activeCombat: null,
    pendingReward: null,
    pendingBossRelicChoices: null,
    pendingShop: null,
    pendingEncounterId: null,
    pendingEncounterOffer: null,
    status: 'in_progress',
    nextInstanceSeq: nextSeq,
  };
}

function drawNormalRoom(
  act: 1 | 2 | 3,
  isLate: boolean,
  rng: RunState['rng'],
  usedMap: Record<string, string[]>,
): string {
  if (act === 1 && !isLate && !(usedMap['1_early'] ?? []).includes('act1_moss_sentry')) {
    usedMap['1_early'] = ['act1_moss_sentry'];
    return 'act1_moss_sentry';
  }
  const key = `${act}_${isLate ? 'late' : 'early'}`;
  const list = isLate ? NORMAL_ROOMS[act].late : NORMAL_ROOMS[act].early;
  const used = usedMap[key] ?? [];
  let avail = list.filter((r) => !used.includes(r.roomId));
  if (avail.length === 0) {
    usedMap[key] = [];
    avail = list;
  }
  const chosen = pickUniform(rng, 'enemy', avail);
  usedMap[key] = [...(usedMap[key] ?? []), chosen.roomId];
  return chosen.roomId;
}

export function generateActMap(
  act: 1 | 2 | 3,
  rng: RunState['rng'],
  usedNormalRooms: Record<string, string[]>,
  bossTemplateId: string,
): { nodes: MapNode[]; usedElites: string[] } {
  const elitesShuffled = shuffleInPlace(rng, 'map', [...ACT_ELITES[act]]);
  const stageSpecs: Array<{ stage: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; types: RoomType[] }> = [
    { stage: 1, types: ['Normal'] },
    { stage: 2, types: ['Normal', 'Encounter'] },
    { stage: 3, types: ['Shop', 'Normal'] },
    { stage: 4, types: ['Normal', 'Elite'] },
    { stage: 5, types: ['Encounter', 'Normal'] },
    { stage: 6, types: ['Normal', 'Elite'] },
    { stage: 7, types: ['Rest'] },
    { stage: 8, types: ['Boss'] },
  ];

  const nodesByStage: MapNode[][] = [];
  for (const spec of stageSpecs) {
    const types = [...spec.types];
    if (spec.stage >= 2 && spec.stage <= 6 && nextInt(rng, 'map', 0, 1) === 1) {
      types.push(pickUniform(rng, 'map', spec.types));
    }
    shuffleInPlace(rng, 'map', types);

    const stageNodes: MapNode[] = types.map((roomType, idx) => {
      const node: MapNode = {
        nodeId: `a${act}_s${spec.stage}_${idx}`,
        act,
        stage: spec.stage,
        indexInStage: idx,
        roomType,
        nextNodeIds: [],
        completed: false,
      };
      if (roomType === 'Normal') {
        node.enemyRoomId = drawNormalRoom(act, spec.stage >= 4, rng, usedNormalRooms);
      } else if (roomType === 'Elite') {
        node.eliteTemplateId = spec.stage === 4 ? elitesShuffled[0] : elitesShuffled[1];
      } else if (roomType === 'Boss') {
        node.bossTemplateId = bossTemplateId;
      }
      return node;
    });
    nodesByStage.push(stageNodes);
  }

  // Wire edges preserving reachability and guaranteed type choices
  for (let s = 0; s < nodesByStage.length - 1; s++) {
    const cur = nodesByStage[s];
    const nxt = nodesByStage[s + 1];
    if (nxt.length === 1) {
      for (const n of cur) n.nextNodeIds.push(nxt[0].nodeId);
    } else {
      const distinctTypes = [...new Set(nxt.map((x) => x.roomType))];
      for (const n of cur) {
        for (const dt of distinctTypes) {
          const matching = nxt.filter((x) => x.roomType === dt);
          const pick = pickUniform(rng, 'map', matching);
          if (!n.nextNodeIds.includes(pick.nodeId)) {
            n.nextNodeIds.push(pick.nodeId);
          }
        }
      }
      // Ensure every node in nxt is reachable from at least one node in cur
      for (const target of nxt) {
        if (!cur.some((c) => c.nextNodeIds.includes(target.nodeId))) {
          const src = pickUniform(rng, 'map', cur);
          src.nextNodeIds.push(target.nodeId);
        }
      }
    }
  }

  return { nodes: nodesByStage.flat(), usedElites: elitesShuffled };
}

export function getAvailableNextNodes(run: RunState): MapNode[] {
  if (run.stage === 0) {
    return run.mapNodes.filter((n) => n.act === run.act && n.stage === 1);
  }
  const cur = run.mapNodes.find((n) => n.nodeId === run.currentNodeId);
  if (!cur) return [];
  return run.mapNodes.filter((n) => cur.nextNodeIds.includes(n.nodeId));
}

export function enterMapNode(run: RunState, nodeId: string): { ok: boolean; reason?: string } {
  const available = getAvailableNextNodes(run);
  const node = available.find((n) => n.nodeId === nodeId);
  if (!node) return { ok: false, reason: 'จุดนี้ไม่สามารถเดินถึงได้ในขั้นปัจจุบัน' };

  run.currentNodeId = node.nodeId;
  run.stage = node.stage;

  if (node.roomType === 'Normal' || node.roomType === 'Elite' || node.roomType === 'Boss') {
    let tplIds: string[] = [];
    if (node.roomType === 'Normal') {
      const allRooms = [...NORMAL_ROOMS[run.act].early, ...NORMAL_ROOMS[run.act].late];
      const found = allRooms.find((r) => r.roomId === node.enemyRoomId);
      tplIds = found ? found.enemyTemplateIds : ['moss_sentry'];
    } else if (node.roomType === 'Elite') {
      tplIds = [node.eliteTemplateId ?? ACT_ELITES[run.act][0]];
    } else {
      tplIds = [node.bossTemplateId ?? run.actBossId[run.act]];
    }

    const actNormalFightsDone = run.mapNodes.filter(
      (n) => n.act === run.act && n.completed && n.roomType === 'Normal',
    ).length;
    const fightIndex = node.roomType === 'Normal' ? actNormalFightsDone + 1 : run.stage;
    const { enemies, nextSeq } = createEncounterEnemies(tplIds, run.seal, 1, {
      act: run.act,
      tier: node.roomType,
      fightIndexInAct: fightIndex,
    });
    run.activeCombat = createCombatState({
      act: run.act,
      fightIndexInAct: fightIndex,
      roomType: node.roomType,
      seal: run.seal,
      playerHp: run.hp,
      playerMaxHp: run.maxHp,
      baseMana: run.baseMana,
      deck: run.deck,
      enemies,
      relics: run.relics,
      rng: run.rng,
      nextEntitySeq: nextSeq + 50,
    });
  } else if (node.roomType === 'Shop') {
    run.pendingShop = generateShopInventory(run);
  } else if (node.roomType === 'Encounter') {
    const eligible = ENCOUNTERS.filter(
      (e) => (e.act === run.act || e.act === 'shared') && !run.usedEncounters.includes(e.encounterId),
    );
    const picked = pickUniform(
      run.rng,
      'encounter',
      eligible.length > 0 ? eligible : ENCOUNTERS.filter((e) => e.act === 'shared'),
    );
    run.usedEncounters.push(picked.encounterId);
    run.pendingEncounterId = picked.encounterId;
    run.pendingEncounterOffer = null;
  } else if (node.roomType === 'Rest') {
    // Rest Site resolved by player choice
  }

  return { ok: true };
}

export function finishCombatInRun(run: RunState): void {
  const combat = run.activeCombat;
  if (!combat) return;

  run.hp = combat.player.hp;
  run.rng = combat.rng;

  if (combat.phase === 'defeat' || run.hp <= 0) {
    run.activeCombat = null;
    run.status = 'defeat';
    return;
  }

  if (combat.phase !== 'victory') return;

  // Apothecary Knot: Heal 6 when winning Elite (outside combat heal cap)
  if (combat.roomType === 'Elite' && run.relics.includes('apothecary_knot')) {
    run.hp = Math.min(run.maxHp, run.hp + 6);
  }

  const { offer, nextPityCount } = generateCardRewardOffer({
    offerId: `offer_a${run.act}_s${run.stage}`,
    act: run.act,
    roomType: combat.roomType,
    deckBeforeOffer: run.deck,
    pityNoRarePlusCount: run.pityNoRarePlusCount,
    rng: run.rng,
  });

  run.gold += offer.goldAwarded;
  run.pityNoRarePlusCount = nextPityCount;
  run.pendingReward = offer;
  run.activeCombat = null;

  // Grant Standard Relic on Elite victory
  if (combat.roomType === 'Elite') {
    const relicId = rollStandardRelic(run, run.act);
    if (relicId) {
      run.relics.push(relicId);
    } else {
      run.gold += 20;
    }
  }

  // Boss Relic choices on Act I & II Boss
  if (combat.roomType === 'Boss' && (run.act === 1 || run.act === 2)) {
    const availableBossRelics = BOSS_RELICS.filter((r) => !run.bossRelics.includes(r.relicId));
    shuffleInPlace(run.rng, 'relic', availableBossRelics);
    run.pendingBossRelicChoices = availableBossRelics.slice(0, 3).map((r) => r.relicId);
  }
}

export function resolveCardOffer(run: RunState, pickedCardId: string | null): boolean {
  const offer = run.pendingReward;
  if (!offer || offer.resolved) return false;

  if (pickedCardId) {
    if (!offer.slots.some((s) => s.cardId === pickedCardId)) return false;
    const inst: CardInstance = {
      instanceId: `c_${run.nextInstanceSeq++}`,
      cardId: pickedCardId,
      upgraded: false,
      temporary: false,
      tempCostDelta: 0,
      retainedLastTurn: false,
      retainedThisTurn: false,
      recalledThisFight: false,
    };
    run.deck.push(inst);
    offer.pickedCardId = pickedCardId;
  } else {
    let skipGold = 8;
    if (run.relics.includes('copper_purse')) skipGold += 5;
    run.gold += skipGold;
    offer.skipped = true;
  }

  offer.resolved = true;
  const node = run.mapNodes.find((n) => n.nodeId === run.currentNodeId);
  if (node) node.completed = true;

  checkBossAdvanceOrWin(run);
  return true;
}

export function resolveBossRelicChoice(run: RunState, relicId: string | null): boolean {
  if (!run.pendingBossRelicChoices) return false;
  if (relicId) {
    if (!run.pendingBossRelicChoices.includes(relicId)) return false;
    run.bossRelics.push(relicId);
    run.relics.push(relicId);
    if (relicId === 'silver_route') {
      run.gold += 40;
    } else if (relicId === 'restorative_seal') {
      run.maxHp += 4;
      run.hp = Math.min(run.maxHp, run.hp + 10);
    } else if (relicId === 'scribe_medal') {
      const upgradable = run.deck.find((c) => !c.upgraded);
      if (upgradable) upgradable.upgraded = true;
      else run.gold += 20;
    }
  }
  run.pendingBossRelicChoices = null;
  checkBossAdvanceOrWin(run);
  return true;
}

function checkBossAdvanceOrWin(run: RunState): void {
  const node = run.mapNodes.find((n) => n.nodeId === run.currentNodeId);
  if (!node || node.roomType !== 'Boss') return;
  if (run.pendingReward && !run.pendingReward.resolved) return;
  if (run.pendingBossRelicChoices) return;

  if (run.act === 3) {
    run.status = 'victory';
  } else {
    run.act = (run.act + 1) as 2 | 3;
    run.stage = 0;
    run.currentNodeId = null;
    const { nodes, usedElites } = generateActMap(
      run.act,
      run.rng,
      run.usedNormalRooms,
      run.actBossId[run.act],
    );
    run.mapNodes = nodes;
    run.usedElitesInAct = usedElites;
  }
}

export function rollStandardRelic(
  run: RunState,
  act: 1 | 2 | 3,
  customRates?: Partial<Record<'Common' | 'Uncommon' | 'Rare', number>>,
): string | null {
  const owned = new Set(run.relics);
  const avail = STANDARD_RELICS.filter((r) => !owned.has(r.relicId));
  if (avail.length === 0) return null;

  const defaultRates =
    act === 1
      ? { Common: 65, Uncommon: 30, Rare: 5 }
      : act === 2
        ? { Common: 50, Uncommon: 40, Rare: 10 }
        : { Common: 35, Uncommon: 45, Rare: 20 };

  const rates = {
    Common: customRates?.Common ?? defaultRates.Common,
    Uncommon: customRates?.Uncommon ?? defaultRates.Uncommon,
    Rare: customRates?.Rare ?? defaultRates.Rare,
  };

  const nonEmptyRarities = (['Common', 'Uncommon', 'Rare'] as const).filter(
    (r) => rates[r] > 0 && avail.some((x) => x.rarity === r),
  );
  const chosenRarity =
    nonEmptyRarities.length > 0
      ? pickWeighted(run.rng, 'relic', nonEmptyRarities, (r) => rates[r])
      : pickUniform(run.rng, 'relic', avail).rarity as 'Common' | 'Uncommon' | 'Rare';

  const candidates = avail.filter((x) => x.rarity === chosenRarity);
  return pickUniform(run.rng, 'relic', candidates).relicId;
}

export function generateShopInventory(run: RunState): ShopInventory {
  const pool = getRewardPool();
  const usedIds = new Set<string>();

  const rollCardPrice = (rarity: Rarity) => {
    if (rarity === 'Common') return nextInt(run.rng, 'shop', 40, 54);
    if (rarity === 'Uncommon') return nextInt(run.rng, 'shop', 60, 78);
    if (rarity === 'Rare') return nextInt(run.rng, 'shop', 95, 120);
    return nextInt(run.rng, 'shop', 145, 175);
  };

  const cards: ShopInventory['cards'] = [];
  // 2 Common (at least 1 Foundation)
  const c1Pool = pool.filter((c) => c.rarity === 'Common' && c.draftRole === 'Foundation');
  const c1 = pickUniform(run.rng, 'shop', c1Pool);
  usedIds.add(c1.cardId);
  cards.push({ cardId: c1.cardId, price: rollCardPrice('Common'), sold: false });

  const c2Pool = pool.filter((c) => c.rarity === 'Common' && !usedIds.has(c.cardId));
  const c2 = pickUniform(run.rng, 'shop', c2Pool);
  usedIds.add(c2.cardId);
  cards.push({ cardId: c2.cardId, price: rollCardPrice('Common'), sold: false });

  // 2 Uncommon
  for (let i = 0; i < 2; i++) {
    const uPool = pool.filter((c) => c.rarity === 'Uncommon' && !usedIds.has(c.cardId));
    const u = pickUniform(run.rng, 'shop', uPool);
    usedIds.add(u.cardId);
    cards.push({ cardId: u.cardId, price: rollCardPrice('Uncommon'), sold: false });
  }

  // 1 Rare / Legendary (Act I 95/5, Act II 90/10, Act III 82/18)
  const legChance = run.act === 1 ? 5 : run.act === 2 ? 10 : 18;
  const topRarity: Rarity = nextInt(run.rng, 'shop', 1, 100) <= legChance ? 'Legendary' : 'Rare';
  const tPool = pool.filter((c) => c.rarity === topRarity && !usedIds.has(c.cardId));
  const topCard = pickUniform(run.rng, 'shop', tPool);
  cards.push({ cardId: topCard.cardId, price: rollCardPrice(topRarity), sold: false });

  // 2 Standard Relics
  const relics: ShopInventory['relics'] = [];
  const tempOwned = new Set(run.relics);
  for (let i = 0; i < 2; i++) {
    const avail = STANDARD_RELICS.filter((r) => !tempOwned.has(r.relicId));
    if (avail.length === 0) break;
    const picked = pickUniform(run.rng, 'shop', avail);
    tempOwned.add(picked.relicId);
    const price =
      picked.rarity === 'Common'
        ? nextInt(run.rng, 'shop', 95, 115)
        : picked.rarity === 'Uncommon'
          ? nextInt(run.rng, 'shop', 130, 155)
          : nextInt(run.rng, 'shop', 175, 205);
    relics.push({ relicId: picked.relicId, price, sold: false });
  }

  return { cards, relics, removeUsed: false, upgradeUsed: false };
}

export function getShopRemoveCost(run: RunState): number {
  return 35 + run.shopRemoveCount * 15;
}

export function buyShopCard(run: RunState, cardId: string): boolean {
  const shop = run.pendingShop;
  if (!shop) return false;
  const item = shop.cards.find((c) => c.cardId === cardId && !c.sold);
  if (!item || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push({
    instanceId: `c_${run.nextInstanceSeq++}`,
    cardId: item.cardId,
    upgraded: false,
    temporary: false,
    tempCostDelta: 0,
    retainedLastTurn: false,
    retainedThisTurn: false,
    recalledThisFight: false,
  });
  return true;
}

export function buyShopRelic(run: RunState, relicId: string): boolean {
  const shop = run.pendingShop;
  if (!shop) return false;
  const item = shop.relics.find((r) => r.relicId === relicId && !r.sold);
  if (!item || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.relics.push(item.relicId);
  return true;
}

export function removeCardInShop(run: RunState, instanceId: string): boolean {
  const shop = run.pendingShop;
  if (!shop || shop.removeUsed || run.deck.length <= 8) return false;
  const cost = getShopRemoveCost(run);
  if (run.gold < cost) return false;
  const idx = run.deck.findIndex((c) => c.instanceId === instanceId);
  if (idx < 0) return false;
  run.gold -= cost;
  run.deck.splice(idx, 1);
  run.shopRemoveCount += 1;
  shop.removeUsed = true;
  return true;
}

export function upgradeCardInShop(run: RunState, instanceId: string): boolean {
  const shop = run.pendingShop;
  if (!shop || shop.upgradeUsed || run.gold < 40) return false;
  const card = run.deck.find((c) => c.instanceId === instanceId && !c.upgraded);
  if (!card) return false;
  run.gold -= 40;
  card.upgraded = true;
  shop.upgradeUsed = true;
  return true;
}

export function leaveShop(run: RunState): void {
  run.pendingShop = null;
  const node = run.mapNodes.find((n) => n.nodeId === run.currentNodeId);
  if (node) node.completed = true;
}

export function resolveRestSite(run: RunState, action: 'heal' | 'upgrade' | 'leave', cardInstanceId?: string): boolean {
  const node = run.mapNodes.find((n) => n.nodeId === run.currentNodeId);
  if (!node || node.roomType !== 'Rest' || node.completed) return false;

  if (action === 'heal') {
    const pct = run.seal >= 3 ? 0.25 : 0.3;
    const heal = Math.ceil(run.maxHp * pct);
    run.hp = Math.min(run.maxHp, run.hp + heal);
  } else if (action === 'upgrade') {
    const card = run.deck.find((c) => c.instanceId === cardInstanceId && !c.upgraded);
    if (!card) return false;
    card.upgraded = true;
  }

  node.completed = true;
  return true;
}

function finishEncounterNode(run: RunState): void {
  run.pendingEncounterId = null;
  run.pendingEncounterOffer = null;
  const node = run.mapNodes.find((n) => n.nodeId === run.currentNodeId);
  if (node) node.completed = true;
}

export function openEncounterOffer(run: RunState): { ok: boolean; reason?: string } {
  const encId = run.pendingEncounterId;
  if (!encId) return { ok: false, reason: 'ไม่มี Encounter ที่เปิดอยู่' };
  if (run.pendingEncounterOffer && !run.pendingEncounterOffer.resolved) {
    return { ok: true };
  }

  let mode: 'common_foundation' | 'uncommon_equal' | 'rare_equal' | 'broken_sigil' | null = null;
  if (encId === 'lost_satchel') {
    mode = 'common_foundation';
  } else if (encId === 'wellspring_of_echoes') {
    if (run.hp <= 6) return { ok: false, reason: 'HP ไม่เพียงพอ (ต้องมีมากกว่า 6 HP)' };
    run.hp -= 6;
    mode = 'uncommon_equal';
  } else if (encId === 'oath_of_embers') {
    mode = 'rare_equal';
  } else if (encId === 'broken_sigil') {
    if (run.gold < 25) return { ok: false, reason: 'Gold ไม่พอ (ต้องใช้ 25 Gold)' };
    run.gold -= 25;
    mode = 'broken_sigil';
  }

  if (!mode) return { ok: false, reason: 'Encounter นี้ไม่มีข้อเสนอการ์ด' };

  run.pendingEncounterOffer = generateEncounterCardOffer({
    offerId: `enc_${encId}_a${run.act}_s${run.stage}`,
    act: run.act,
    mode,
    rng: run.rng,
  });
  return { ok: true };
}

export function resolveEncounterCardPick(run: RunState, pickedCardId: string | null): { ok: boolean; reason?: string } {
  const encId = run.pendingEncounterId;
  const offer = run.pendingEncounterOffer;
  if (!encId || !offer || offer.resolved) {
    return { ok: false, reason: 'ไม่มีข้อเสนอการ์ดใน Encounter' };
  }

  if (pickedCardId) {
    if (!offer.slots.some((s) => s.cardId === pickedCardId)) {
      return { ok: false, reason: 'การ์ดที่เลือกไม่อยู่ในข้อเสนอ' };
    }
    if (encId === 'oath_of_embers') {
      if (run.hp <= 8) return { ok: false, reason: 'HP ไม่เพียงพอ (ต้องมีมากกว่า 8 HP เพื่อยืนยันรับการ์ด)' };
      run.hp -= 8;
    }
    const inst: CardInstance = {
      instanceId: `c_${run.nextInstanceSeq++}`,
      cardId: pickedCardId,
      upgraded: false,
      temporary: false,
      tempCostDelta: 0,
      retainedLastTurn: false,
      retainedThisTurn: false,
      recalledThisFight: false,
    };
    run.deck.push(inst);
    offer.pickedCardId = pickedCardId;
  } else {
    offer.skipped = true;
  }

  offer.resolved = true;
  finishEncounterNode(run);
  return { ok: true };
}

export type EncounterActionId =
  | 'leave'
  | 'take_gold'
  | 'heal'
  | 'upgrade_card'
  | 'remove_card'
  | 'upgrade_random_common'
  | 'buy_relic';

export function resolveEncounterAction(
  run: RunState,
  action: EncounterActionId,
  cardInstanceId?: string,
): { ok: boolean; reason?: string } {
  const encId = run.pendingEncounterId;
  if (!encId) return { ok: false, reason: 'ไม่มี Encounter ที่เปิดอยู่' };

  if (action === 'leave') {
    finishEncounterNode(run);
    return { ok: true };
  }

  switch (encId) {
    case 'tallow_scribe': {
      if (action !== 'upgrade_card') return { ok: false, reason: 'ตัวเลือกไม่ถูกต้อง' };
      if (run.hp <= 5) return { ok: false, reason: 'HP ไม่เพียงพอ (ต้องมีมากกว่า 5 HP)' };
      const card = run.deck.find((c) => c.instanceId === cardInstanceId && !c.upgraded);
      if (!card) return { ok: false, reason: 'ไม่พบการ์ดที่อัปเกรดได้' };
      run.hp -= 5;
      card.upgraded = true;
      finishEncounterNode(run);
      return { ok: true };
    }
    case 'lost_satchel': {
      if (action !== 'take_gold' || run.pendingEncounterOffer) {
        return { ok: false, reason: 'ไม่สามารถรับ Gold หลังจากเปิดกระเป๋าแล้ว' };
      }
      run.gold += 10;
      finishEncounterNode(run);
      return { ok: true };
    }
    case 'broken_writ': {
      if (action === 'take_gold') {
        run.gold += 10;
        finishEncounterNode(run);
        return { ok: true };
      }
      if (action === 'remove_card') {
        if (run.gold < 20) return { ok: false, reason: 'Gold ไม่พอ (ต้องใช้ 20 Gold)' };
        if (run.deck.length <= 8) return { ok: false, reason: 'ขนาดเด็คขั้นต่ำคือ 8 ใบ' };
        const idx = run.deck.findIndex((c) => c.instanceId === cardInstanceId);
        if (idx < 0) return { ok: false, reason: 'ไม่พบการ์ดที่เลือก' };
        run.gold -= 20;
        run.deck.splice(idx, 1);
        finishEncounterNode(run);
        return { ok: true };
      }
      return { ok: false, reason: 'ตัวเลือกไม่ถูกต้อง' };
    }
    case 'blank_reliquary': {
      if (action !== 'buy_relic') return { ok: false, reason: 'ตัวเลือกไม่ถูกต้อง' };
      if (run.gold < 65) return { ok: false, reason: 'Gold ไม่พอ (ต้องใช้ 65 Gold)' };
      const owned = new Set(run.relics);
      const uncPool = STANDARD_RELICS.filter((r) => r.rarity === 'Uncommon' && !owned.has(r.relicId));
      const rarePool = STANDARD_RELICS.filter((r) => r.rarity === 'Rare' && !owned.has(r.relicId));
      if (uncPool.length === 0 && rarePool.length === 0) {
        return { ok: false, reason: 'คุณมี Relic ครบทั้งหมดแล้ว' };
      }
      const targetRarity = pickWeighted(
        run.rng,
        'encounter',
        ['Uncommon', 'Rare'] as const,
        (r) => (r === 'Rare' ? (rarePool.length > 0 ? 20 : 0) : uncPool.length > 0 ? 80 : 0),
      );
      const chosenPool = targetRarity === 'Rare' && rarePool.length > 0 ? rarePool : uncPool;
      const relic = pickUniform(run.rng, 'encounter', chosenPool);
      run.gold -= 65;
      run.relics.push(relic.relicId);
      finishEncounterNode(run);
      return { ok: true };
    }
    case 'wayside_spring': {
      if (action === 'heal') {
        run.hp = Math.min(run.maxHp, run.hp + 10);
        finishEncounterNode(run);
        return { ok: true };
      }
      if (action === 'take_gold') {
        run.gold += 12;
        finishEncounterNode(run);
        return { ok: true };
      }
      return { ok: false, reason: 'ตัวเลือกไม่ถูกต้อง' };
    }
    case 'folded_letter': {
      if (action === 'take_gold') {
        run.gold += 15;
        finishEncounterNode(run);
        return { ok: true };
      }
      if (action === 'upgrade_random_common') {
        const upgradableCommons = run.deck.filter(
          (c) => !c.upgraded && getCardDef(c.cardId).rarity === 'Common',
        );
        if (upgradableCommons.length === 0) {
          return { ok: false, reason: 'ไม่มีการ์ด Common ที่อัปเกรดได้ในเด็ค' };
        }
        const picked = pickUniform(run.rng, 'encounter', upgradableCommons);
        picked.upgraded = true;
        finishEncounterNode(run);
        return { ok: true };
      }
      return { ok: false, reason: 'ตัวเลือกไม่ถูกต้อง' };
    }
    case 'broken_sigil': {
      if (action !== 'take_gold' || run.pendingEncounterOffer) {
        return { ok: false, reason: 'ไม่สามารถรับ Gold หลังจากเปิดข้อเสนอแล้ว' };
      }
      run.gold += 8;
      finishEncounterNode(run);
      return { ok: true };
    }
    default:
      return { ok: false, reason: 'ตัวเลือกไม่รองรับใน Encounter นี้' };
  }
}

export function serializeRunState(run: RunState): string {
  return JSON.stringify(run);
}

export function deserializeRunState(json: string): RunState {
  return JSON.parse(json) as RunState;
}

export function describeCardRewardOffer(offer: CardRewardOffer): string[] {
  return offer.slots.map((s) => `${s.slotType}: ${getCardDef(s.cardId).name} (${s.cardId}, ${s.rarity})`);
}
