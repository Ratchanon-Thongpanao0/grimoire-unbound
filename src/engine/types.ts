export type MagicSchool =
  | 'Arcane'
  | 'Pyromancy'
  | 'Cryomancy'
  | 'Electromancy'
  | 'Necromancy'
  | 'Druidism'
  | 'Chronomancy'
  | 'Holy Magic'
  | 'Illusion'
  | 'Summoning'
  | 'Blood Magic'
  | 'Eldritch'
  | 'Neutral';

export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Legendary';

export type CardType = 'Attack' | 'Skill' | 'Power' | 'Summon';

export type DraftRole = 'Foundation' | 'Specialist';

export type Keyword =
  | 'Accelerate'
  | 'Attune'
  | 'Bank'
  | 'Block'
  | 'Burn'
  | 'Chain'
  | 'Chill'
  | 'Combo'
  | 'Copyable'
  | 'Corruption'
  | 'Curse'
  | 'Delay'
  | 'Doom'
  | 'Echo'
  | 'Evasion'
  | 'Exhaust'
  | 'Forbidden'
  | 'Force'
  | 'Foresight'
  | 'Freeze'
  | 'Growth'
  | 'Guard'
  | 'Heal'
  | 'Lifesteal'
  | 'Mirage'
  | 'Pay HP'
  | 'Purify'
  | 'Recall'
  | 'Resurrect'
  | 'Retain'
  | 'Sacrifice'
  | 'Summon'
  | 'Vulnerable'
  | 'Weak';

export interface RawCardRow {
  'Card ID': string;
  'Card Name': string;
  'Magic School': string;
  Rarity: string;
  'Card Type': string;
  'Mana Cost': number;
  Effect: string;
  'Upgraded Effect': string;
  Keywords: string;
  Target: string;
  Synergy: string;
  'Draft Role': string;
}

export interface CardDefinition {
  cardId: string;
  name: string;
  school: MagicSchool;
  rarity: Rarity;
  cardType: CardType;
  manaCost: number;
  effect: string;
  upgradedEffect: string;
  keywords: Keyword[];
  targetText: string;
  synergy: string;
  draftRole: DraftRole;
  raw: RawCardRow;
}

export interface CardInstance {
  instanceId: string;
  cardId: string;
  upgraded: boolean;
  temporary: boolean; // Mirage copies
  tempCostDelta: number; // Negative = reduction until end of turn
  retainedLastTurn: boolean;
  retainedThisTurn: boolean;
  recalledThisFight: boolean;
}

export type RngStreamName =
  | 'map'
  | 'enemy'
  | 'encounter'
  | 'shop'
  | 'cardReward'
  | 'relic'
  | 'deckShuffle';

export type RngState = Record<RngStreamName, number>;

export type RoomType = 'Normal' | 'Elite' | 'Boss' | 'Shop' | 'Encounter' | 'Rest';

export type SealLevel = 0 | 1 | 2 | 3 | 4 | 5; // 0 = Expedition

export type IntentStep =
  | { kind: 'attack'; damage: number; hits: number; area: boolean }
  | { kind: 'block'; amount: number }
  | { kind: 'force'; amount: number }
  | { kind: 'status'; status: 'Weak' | 'Vulnerable' | 'Burn' | 'Corruption'; amount: number }
  | { kind: 'summon'; templateId: string; ifNoneAlive?: boolean };

export interface EnemyIntent {
  label: string;
  steps: IntentStep[];
}

export interface EnemyTemplate {
  templateId: string;
  name: string;
  act: 1 | 2 | 3;
  tier: 'Normal' | 'Elite' | 'Boss';
  maxHp: number;
  intents: EnemyIntent[];
  phase2Intents?: EnemyIntent[];
}

export interface EnemyState {
  enemyId: string;
  templateId: string;
  name: string;
  tier: 'Normal' | 'Elite' | 'Boss';
  hp: number;
  maxHp: number;
  block: number;
  force: number;
  weak: number;
  vulnerable: number;
  burn: number;
  chill: number;
  freeze: boolean;
  freezeRestNextTurn: boolean;
  curse: number;
  curseTriggeredThisRound: boolean;
  doom: number;
  vulnerableUsedThisPhase: boolean;
  intentIndex: number;
  phase: 1 | 2;
  currentIntent: EnemyIntent;
  summonedByEnemyId?: string;
  alive: boolean;
}

export interface AllyUnit {
  unitId: string;
  sourceCardId: string;
  name: string;
  atk: number;
  hp: number;
  maxHp: number;
  block: number;
  baseAtk: number;
  baseMaxHp: number;
  hasInnateGuard: boolean;
  tempGuardThisRound: boolean;
  resurrected: boolean;
  noDeathRecord: boolean;
  attackedImmediatelyThisTurn: boolean;
  postActionTag?: string;
  postActionUpgraded?: boolean;
  lastTargetEnemyId?: string;
  createdOrder: number;
}

export interface DeathRecord {
  recordId: string;
  sourceCardId: string;
  name: string;
  baseAtk: number;
  baseMaxHp: number;
  hasInnateGuard: boolean;
  postActionTag?: string;
  postActionUpgraded?: boolean;
}

export interface ActivePower {
  powerId: string;
  cardId: string;
  name: string;
  upgraded: boolean;
  usedThisTurn: boolean;
  usedThisRound: boolean;
  playedOrder: number;
  schoolsPlayedAfter?: MagicSchool[];
}

export interface DelayEntry {
  delayId: string;
  timing: 'start_of_turn' | 'end_of_turn';
  turnsRemaining: number;
  sourceCardId: string;
  upgraded: boolean;
  targetEnemyId?: string;
  effectTag: string;
  payload?: Record<string, unknown>;
}

export interface RealSpellHistoryEntry {
  instanceId: string;
  cardId: string;
  school: MagicSchool;
  cardType: CardType;
  manaPaid: number;
  upgraded: boolean;
  copyable: boolean;
}

export interface RelicCombatFlags {
  ashRibbonUsed: boolean;
  friendlyButtonUsed: boolean;
  frostedCompassUsed: boolean;
  abacusBeadUsed: boolean;
  hollowPearlUsed: boolean;
  salvagedSpineUsed: boolean;
}

export interface PlayerCombatState {
  hp: number;
  maxHp: number;
  block: number;
  baseMana: number;
  mana: number;
  bonusManaGainedThisRound: number;
  bankedMana: number;
  force: number;
  weak: number;
  vulnerable: number;
  vulnerableUsedThisPhase: boolean;
  evasion: number;
  burn: number;
  corruption: number;
  growth: number;
  healGainedThisTurn: number;
  healGainedThisFight: number;
  hpPaidThisTurn: number;
  paidHpThisTurn: boolean;
  evasionDodgedLastEnemyPhase: boolean;
  playedCardCountThisTurn: number;
  realSpellsPlayedThisTurn: RealSpellHistoryEntry[];
  echoMirageCountThisTurn: number;
  recallCountThisTurn: number;
  resurrectCountThisTurn: number;
  resurrectCapThisTurn: number;
  unitDiedThisTurn: boolean;
  miragePlayedThisTurn: boolean;
  delayProcessedThisTurn: boolean;
  powerZone: ActivePower[];
  relicFlags: RelicCombatFlags;
}

export type PendingChoice =
  | {
      kind: 'foresight';
      sourceCardId: string;
      cards: CardInstance[];
    }
  | {
      kind: 'choose_hand_cards';
      purpose: 'discard' | 'exhaust' | 'retain_temp' | 'cost_reduce' | 'mirage' | 'margin_note' | 'retain_end_turn';
      sourceCardId: string;
      minCount: number;
      maxCount: number;
      eligibleInstanceIds: string[];
      payload?: Record<string, unknown>;
    }
  | {
      kind: 'choose_pile_cards';
      pile: 'draw' | 'discard';
      purpose: string;
      sourceCardId: string;
      minCount: number;
      maxCount: number;
      eligibleInstanceIds: string[];
      distinctCardIds?: boolean;
      payload?: Record<string, unknown>;
    }
  | {
      kind: 'choose_purify';
      sourceCardId: string;
      maxStacks: number;
      allowedStatuses: Array<'Burn' | 'Weak' | 'Vulnerable' | 'Corruption'>;
      payload?: Record<string, unknown>;
    }
  | {
      kind: 'choose_binary';
      sourceCardId: string;
      prompt: string;
      options: Array<{ id: string; label: string }>;
      payload?: Record<string, unknown>;
    };

export interface CombatState {
  act: 1 | 2 | 3;
  fightIndexInAct: number; // 1-based; Act I fights 1 and 2 have opening hand swap rule
  roomType: 'Normal' | 'Elite' | 'Boss';
  seal: SealLevel;
  turn: number;
  phase: 'player_turn' | 'awaiting_choice' | 'enemy_phase' | 'victory' | 'defeat';
  player: PlayerCombatState;
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  resolvingCard: CardInstance | null;
  enemies: EnemyState[];
  allies: AllyUnit[];
  focusEnemyId: string | null;
  deathRecords: DeathRecord[];
  delayQueue: DelayEntry[];
  relics: string[];
  nextUnitOrder: number;
  nextEntitySeq: number;
  rng: RngState;
  pendingChoice: PendingChoice | null;
  pendingContinuation?: () => void; // Internal runtime continuation (non-serializable)
  log: string[];
}

export interface PlayCardOptions {
  targetEnemyId?: string;
  secondaryEnemyId?: string;
  targetAllyId?: string;
  targetHandInstanceId?: string;
  targetHandInstanceIds?: string[];
  targetDiscardInstanceId?: string;
  targetDiscardInstanceIds?: string[];
  targetDrawInstanceIds?: string[];
  targetDeathRecordId?: string;
  targetDeathRecordIds?: string[];
  targetDelayId?: string;
  targetDelayIds?: string[];
  targetHistoryInstanceId?: string;
  targetHistoryInstanceIds?: string[];
  secondaryTargetEnemyId?: string;
  secondaryTargetEnemyIds?: string[];
  payHp?: boolean;
  spendGrowth?: number;
  binaryChoice?: string;
  purifyDistribution?: Partial<Record<'Burn' | 'Weak' | 'Vulnerable' | 'Corruption', number>>;
  foresightTopIds?: string[];
  foresightBottomIds?: string[];
  interactive?: boolean;
}

export interface CardOfferSlot {
  slotIndex: 0 | 1 | 2;
  slotType: 'Foundation' | 'BuildWeighted' | 'OpenRandom';
  cardId: string;
  rarity: Rarity;
  weightUsed?: number;
  forcedRarePlus?: boolean;
}

export interface CardRewardOffer {
  offerId: string;
  act: 1 | 2 | 3;
  roomType: 'Normal' | 'Elite' | 'Boss';
  goldAwarded: number;
  slots: CardOfferSlot[];
  resolved: boolean;
  pickedCardId?: string;
  skipped?: boolean;
}

export interface MapNode {
  nodeId: string;
  act: 1 | 2 | 3;
  stage: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  indexInStage: number;
  roomType: RoomType;
  nextNodeIds: string[];
  enemyRoomId?: string;
  eliteTemplateId?: string;
  bossTemplateId?: string;
  completed: boolean;
}

export interface ShopInventory {
  cards: Array<{ cardId: string; price: number; sold: boolean }>;
  relics: Array<{ relicId: string; price: number; sold: boolean }>;
  removeUsed: boolean;
  upgradeUsed: boolean;
}

export interface RunState {
  seed: string;
  seal: SealLevel;
  act: 1 | 2 | 3;
  stage: number; // 0 = before stage 1, 1..8 = current stage
  currentNodeId: string | null;
  hp: number;
  maxHp: number;
  gold: number;
  baseMana: number;
  deck: CardInstance[];
  relics: string[];
  bossRelics: string[];
  pityNoRarePlusCount: number; // 0..4
  shopRemoveCount: number;
  usedNormalRooms: Record<string, string[]>;
  usedElitesInAct: string[];
  usedEncounters: string[];
  actBossId: Record<1 | 2 | 3, string>;
  mapNodes: MapNode[];
  rng: RngState;
  activeCombat: CombatState | null;
  pendingReward: CardRewardOffer | null;
  pendingBossRelicChoices: string[] | null;
  pendingShop: ShopInventory | null;
  pendingEncounterId: string | null;
  pendingEncounterOffer?: CardRewardOffer | null;
  status: 'in_progress' | 'victory' | 'defeat';
  nextInstanceSeq: number;
}
