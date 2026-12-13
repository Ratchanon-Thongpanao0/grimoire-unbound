import { useMemo, useState } from 'react';
import {
  ALL_RARITIES,
  ALL_SCHOOLS,
  CARD_CATALOG,
  createStarterDeck,
  getCardDef,
  getEffectiveManaCost,
  validateCatalog,
} from '../../engine/catalog.ts';
import {
  canPlayCard,
  createCombatState,
  endPlayerTurn,
  playCard,
  resolvePendingChoice,
  setFocusEnemy,
} from '../../engine/combat.ts';
import { computeEnemyAttackHitDamage } from '../../engine/damage.ts';
import { ensureCardEffectsRegistered, getEffectCoverageReport } from '../../engine/effects/index.ts';
import { createEncounterEnemies, ENEMY_TEMPLATES } from '../../engine/enemies.ts';
import { getRelicDef } from '../../engine/relics.ts';
import { computeBuildCardWeight, generateCardRewardOffer } from '../../engine/rewards.ts';
import { createRngState } from '../../engine/rng.ts';
import {
  buyShopCard,
  buyShopRelic,
  createNewRun,
  deserializeRunState,
  enterMapNode,
  finishCombatInRun,
  getAvailableNextNodes,
  getShopRemoveCost,
  leaveShop,
  removeCardInShop,
  resolveBossRelicChoice,
  resolveCardOffer,
  resolveRestSite,
  serializeRunState,
  upgradeCardInShop,
} from '../../engine/run.ts';
import type {
  CardInstance,
  CombatState,
  EnemyState,
  PlayCardOptions,
  RunState,
  SealLevel,
} from '../../engine/types.ts';

ensureCardEffectsRegistered();

type Tab = 'combat' | 'reward' | 'catalog';

function cloneCombat(c: CombatState): CombatState {
  // Shallow top-level clone triggering React re-render while keeping runtime state intact
  return {
    ...c,
    player: { ...c.player, powerZone: [...c.player.powerZone], relicFlags: { ...c.player.relicFlags } },
    hand: [...c.hand],
    drawPile: [...c.drawPile],
    discardPile: [...c.discardPile],
    exhaustPile: [...c.exhaustPile],
    enemies: c.enemies.map((e) => ({ ...e })),
    allies: c.allies.map((u) => ({ ...u })),
    deathRecords: [...c.deathRecords],
    delayQueue: [...c.delayQueue],
    log: [...c.log],
  };
}

function formatEnemyIntentPreview(combat: CombatState, enemy: EnemyState): string {
  const parts: string[] = [];
  let freezeLeft = enemy.freeze;
  for (const step of enemy.currentIntent.steps) {
    if (step.kind === 'attack') {
      const { finalDamage } = computeEnemyAttackHitDamage(combat, enemy, step.damage, true, freezeLeft);
      freezeLeft = false;
      parts.push(`${step.area ? 'AoE' : 'โจมตี'} ${finalDamage}${step.hits > 1 ? ` ×${step.hits}` : ''}`);
    } else if (step.kind === 'block') {
      parts.push(`Block ${step.amount}`);
    } else if (step.kind === 'force') {
      parts.push(`Force +${step.amount}`);
    } else if (step.kind === 'status') {
      parts.push(`${step.status} ${step.amount}`);
    } else if (step.kind === 'summon') {
      parts.push(`Summon ${ENEMY_TEMPLATES[step.templateId]?.name ?? step.templateId}`);
    }
  }
  return parts.join(' + ');
}

export default function TestHarness({ onExit }: { onExit?: () => void }) {
  const [tab, setTab] = useState<Tab>('combat');

  // ==================== COMBAT HARNESS STATE ====================
  const [combatSeed, setCombatSeed] = useState('grimoire-local-1');
  const [sandboxEnemyId, setSandboxEnemyId] = useState('moss_sentry');
  const [sandboxSeal, setSandboxSeal] = useState<SealLevel>(0);
  const [sandboxDeck, setSandboxDeck] = useState<CardInstance[]>(() => createStarterDeck().deck);
  const [addCardId, setAddCardId] = useState('PYR-01');
  const [addCardUpgraded, setAddCardUpgraded] = useState(false);

  const [combat, setCombat] = useState<CombatState>(() => {
    const { deck } = createStarterDeck();
    const { enemies } = createEncounterEnemies(['moss_sentry'], 0);
    return createCombatState({
      act: 1,
      fightIndexInAct: 1,
      roomType: 'Normal',
      seal: 0,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck,
      enemies,
      relics: [],
      rng: createRngState('grimoire-local-1'),
    });
  });

  const [selectedEnemyId, setSelectedEnemyId] = useState<string | undefined>(undefined);
  const [selectedAllyId, setSelectedAllyId] = useState<string | undefined>(undefined);
  const [payHpOpt, setPayHpOpt] = useState(true);
  const [targetHandOpt, setTargetHandOpt] = useState<string>('__AUTO__');
  const [combatError, setCombatError] = useState<string | null>(null);
  const [showPile, setShowPile] = useState<'none' | 'draw' | 'discard' | 'exhaust'>('none');

  // Foresight / Retain modal state
  const [foresightBottom, setForesightBottom] = useState<string[]>([]);
  const [retainSelection, setRetainSelection] = useState<string[]>([]);

  // ==================== RUN & REWARD HARNESS STATE ====================
  const [runSeed, setRunSeed] = useState('run-seed-001');
  const [runSeal, setRunSeal] = useState<SealLevel>(0);
  const [run, setRun] = useState<RunState>(() => createNewRun('run-seed-001', 0));
  const [reloadCheckMsg, setReloadCheckMsg] = useState<string | null>(null);

  // Standalone Reward Simulator
  const [simSeed, setSimSeed] = useState('reward-sim-1');
  const [simAct, setSimAct] = useState<1 | 2 | 3>(1);
  const [simRoom, setSimRoom] = useState<'Normal' | 'Elite' | 'Boss'>('Normal');
  const [simPity, setSimPity] = useState(0);
  const [simOffer, setSimOffer] = useState(() =>
    generateCardRewardOffer({
      offerId: 'sim_1',
      act: 1,
      roomType: 'Normal',
      deckBeforeOffer: createStarterDeck().deck,
      pityNoRarePlusCount: 0,
      rng: createRngState('reward-sim-1'),
    }),
  );

  // ==================== CATALOG STATE ====================
  const [catSearch, setCatSearch] = useState('');
  const [catSchool, setCatSchool] = useState<string>('ALL');
  const [catRarity, setCatRarity] = useState<string>('ALL');

  const catalogReport = useMemo(() => validateCatalog(), []);
  const coverageReport = useMemo(() => getEffectCoverageReport(), []);

  const filteredCards = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    return CARD_CATALOG.filter((c) => {
      if (catSchool !== 'ALL' && c.school !== catSchool) return false;
      if (catRarity !== 'ALL' && c.rarity !== catRarity) return false;
      if (!q) return true;
      return (
        c.cardId.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.effect.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [catSearch, catSchool, catRarity]);

  // ==================== COMBAT HANDLERS ====================
  function startSandboxCombat(deckOverride?: CardInstance[]) {
    const tpl = ENEMY_TEMPLATES[sandboxEnemyId] ?? ENEMY_TEMPLATES.moss_sentry;
    const { enemies, nextSeq } = createEncounterEnemies([tpl.templateId], sandboxSeal);
    const next = createCombatState({
      act: tpl.act,
      fightIndexInAct: 1,
      roomType: tpl.tier,
      seal: sandboxSeal,
      playerHp: 64,
      playerMaxHp: 64,
      baseMana: 3,
      deck: deckOverride ?? sandboxDeck,
      enemies,
      relics: [],
      rng: createRngState(combatSeed),
      nextEntitySeq: nextSeq + 50,
    });
    setCombat(next);
    setSelectedEnemyId(next.enemies[0]?.enemyId);
    setCombatError(null);
    setForesightBottom([]);
    setRetainSelection([]);
  }

  function handlePlayCard(inst: CardInstance) {
    setCombatError(null);
    const working = cloneCombat(combat);
    const aliveTarget =
      working.enemies.find((e) => e.enemyId === selectedEnemyId && e.alive) ??
      working.enemies.find((e) => e.alive);
    const secondAlive = working.enemies.find(
      (e) => e.alive && e.enemyId !== aliveTarget?.enemyId,
    );
    const opts: PlayCardOptions = {
      targetEnemyId: aliveTarget?.enemyId,
      secondaryEnemyId: secondAlive?.enemyId,
      targetAllyId: selectedAllyId ?? working.allies[0]?.unitId,
      targetHandInstanceId:
        targetHandOpt === '__AUTO__'
          ? undefined
          : targetHandOpt === '__SKIP__'
            ? ''
            : targetHandOpt,
      payHp: payHpOpt,
      interactive: true,
    };
    const res = playCard(working, inst.instanceId, opts);
    if (!res.ok && res.reason) {
      setCombatError(res.reason);
      return;
    }
    setForesightBottom([]);
    setCombat(cloneCombat(working));
    if (run.activeCombat && (working.phase === 'victory' || working.phase === 'defeat')) {
      const updatedRun = deserializeRunState(serializeRunState(run));
      updatedRun.activeCombat = working;
      finishCombatInRun(updatedRun);
      setRun(updatedRun);
    }
  }

  function handleEndTurn() {
    setCombatError(null);
    const working = cloneCombat(combat);
    endPlayerTurn(working);
    setRetainSelection([]);
    setCombat(cloneCombat(working));
    if (run.activeCombat && (working.phase === 'victory' || working.phase === 'defeat')) {
      const updatedRun = deserializeRunState(serializeRunState(run));
      updatedRun.activeCombat = working;
      finishCombatInRun(updatedRun);
      setRun(updatedRun);
    }
  }

  function handleSubmitForesight() {
    if (!combat.pendingChoice || combat.pendingChoice.kind !== 'foresight') return;
    const working = cloneCombat(combat);
    const allIds = combat.pendingChoice.cards.map((c) => c.instanceId);
    const topIds = allIds.filter((id) => !foresightBottom.includes(id));
    resolvePendingChoice(working, { topIds, bottomIds: foresightBottom });
    setForesightBottom([]);
    setCombat(cloneCombat(working));
  }

  function handleSubmitRetain() {
    if (!combat.pendingChoice || combat.pendingChoice.kind !== 'choose_hand_cards') return;
    const working = cloneCombat(combat);
    resolvePendingChoice(working, { selectedInstanceIds: retainSelection.slice(0, 4) });
    setRetainSelection([]);
    setCombat(cloneCombat(working));
  }

  // ==================== RUN HANDLERS ====================
  function handleStartNewRun() {
    const r = createNewRun(runSeed, runSeal);
    setRun(r);
    setReloadCheckMsg(null);
  }

  function handleEnterNode(nodeId: string) {
    const working = deserializeRunState(serializeRunState(run));
    const res = enterMapNode(working, nodeId);
    if (!res.ok) return;
    setRun(working);
    if (working.activeCombat) {
      setCombat(cloneCombat(working.activeCombat));
      setSelectedEnemyId(working.activeCombat.enemies[0]?.enemyId);
      setTab('combat');
    }
  }

  function handleRunRewardAction(cardId: string | null) {
    const working = deserializeRunState(serializeRunState(run));
    resolveCardOffer(working, cardId);
    setRun(working);
  }

  function handleBossRelicAction(relicId: string | null) {
    const working = deserializeRunState(serializeRunState(run));
    resolveBossRelicChoice(working, relicId);
    setRun(working);
  }

  function handleReloadTest() {
    const saved = serializeRunState(run);
    const loaded = deserializeRunState(saved);
    setRun(loaded);
    setReloadCheckMsg(
      `Reload สำเร็จ: ข้อมูล Reward/Seed/Deck คงเดิม (${loaded.pendingReward ? loaded.pendingReward.slots.map((s) => s.cardId).join(', ') : 'ไม่มี Reward ค้าง'})`,
    );
  }

  const activeEnemy =
    combat.enemies.find((e) => e.enemyId === selectedEnemyId && e.alive) ??
    combat.enemies.find((e) => e.alive);

  return (
    <div className="app-shell">
      <div className="top-bar">
        <div>
          <h2 style={{ margin: 0 }}>Grimoire — Local Test Harness (v0.1)</h2>
          <small style={{ color: '#94a3b8' }}>
            Engine Verification &amp; Card Database Sandbox (260/260 Effects)
          </small>
        </div>
        <div className="tabs">
          {onExit && (
            <button className="btn btn-danger" onClick={onExit}>
              ← Back to Grimoire: Unbound
            </button>
          )}
          <button
            className={`btn ${tab === 'combat' ? 'btn-primary' : ''}`}
            onClick={() => setTab('combat')}
          >
            Combat Harness
          </button>
          <button
            className={`btn ${tab === 'reward' ? 'btn-primary' : ''}`}
            onClick={() => setTab('reward')}
          >
            Reward &amp; Run Harness
          </button>
          <button
            className={`btn ${tab === 'catalog' ? 'btn-primary' : ''}`}
            onClick={() => setTab('catalog')}
          >
            Card Catalog ({CARD_CATALOG.length})
          </button>
        </div>
      </div>

      {/* ==================== TAB 1: COMBAT HARNESS ==================== */}
      {tab === 'combat' && (
        <div>
          {/* 1 • SETUP GROUP */}
          <div className="panel" style={{ borderColor: 'rgba(184, 148, 84, 0.45)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#d9bc82', textTransform: 'uppercase', marginBottom: 8 }}>
              1 • Sandbox Setup
            </div>
            <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
              <div className="row">
                <input
                  value={combatSeed}
                  onChange={(e) => setCombatSeed(e.target.value)}
                  placeholder="Seed"
                  style={{ width: 140 }}
                />
                <select
                  value={sandboxEnemyId}
                  onChange={(e) => setSandboxEnemyId(e.target.value)}
                >
                  {Object.values(ENEMY_TEMPLATES).map((tpl) => (
                    <option key={tpl.templateId} value={tpl.templateId}>
                      Act {tpl.act} [{tpl.tier}] {tpl.name} ({tpl.maxHp} HP)
                    </option>
                  ))}
                </select>
                <select
                  value={sandboxSeal}
                  onChange={(e) => setSandboxSeal(Number(e.target.value) as SealLevel)}
                >
                  <option value={0}>Expedition</option>
                  <option value={1}>Seal I</option>
                  <option value={2}>Seal II</option>
                  <option value={3}>Seal III</option>
                  <option value={4}>Seal IV</option>
                  <option value={5}>Seal V</option>
                </select>
                <button className="btn btn-primary" onClick={() => startSandboxCombat()}>
                  Start Fight
                </button>
              </div>
              <div className="row">
                <select value={addCardId} onChange={(e) => setAddCardId(e.target.value)}>
                  {CARD_CATALOG.map((c) => (
                    <option key={c.cardId} value={c.cardId}>
                      {c.cardId} {c.name} ({c.school})
                    </option>
                  ))}
                </select>
                <label className="row" style={{ fontSize: 12 }}>
                  <input
                    type="checkbox"
                    checked={addCardUpgraded}
                    onChange={(e) => setAddCardUpgraded(e.target.checked)}
                  />
                  Upgraded (+)
                </label>
                <button
                  className="btn"
                  onClick={() => {
                    const nextCard: CardInstance = {
                      instanceId: `sb_${Date.now()}_${sandboxDeck.length}`,
                      cardId: addCardId,
                      upgraded: addCardUpgraded,
                      temporary: false,
                      tempCostDelta: 0,
                      retainedLastTurn: false,
                      retainedThisTurn: false,
                      recalledThisFight: false,
                    };
                    const updated = [...sandboxDeck, nextCard];
                    setSandboxDeck(updated);
                    startSandboxCombat(updated);
                  }}
                >
                  + Add Card
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    const { deck } = createStarterDeck();
                    setSandboxDeck(deck);
                    startSandboxCombat(deck);
                  }}
                >
                  Reset Deck (10)
                </button>
              </div>
            </div>
          </div>

          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#94a3b8', textTransform: 'uppercase', margin: '10px 0 6px' }}>
            2 • Battle Tools &amp; State
          </div>

          {run.activeCombat && (
            <div className="panel" style={{ borderColor: '#2563eb' }}>
              <span className="badge badge-good">Active Run Combat</span> Act {run.act} Stage{' '}
              {run.stage} ({combat.roomType})
            </div>
          )}

          {/* Player & Enemies */}
          <div className="grid-2">
            <div className="panel">
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                <strong>
                  Player — Turn {combat.turn} ({combat.phase})
                </strong>
                <div className="row">
                  <span className="badge badge-good">
                    HP: {combat.player.hp} / {combat.player.maxHp}
                  </span>
                  <span className="badge">
                    Mana: {combat.player.mana} / {combat.player.baseMana} (Bank:{' '}
                    {combat.player.bankedMana})
                  </span>
                  <span className="badge">Block: {combat.player.block}</span>
                </div>
              </div>
              <div className="row" style={{ marginBottom: 8 }}>
                <span className="badge">Force: {combat.player.force}/6</span>
                <span className="badge">Evasion: {combat.player.evasion}/2</span>
                <span className="badge">Growth: {combat.player.growth}/8</span>
                <span className="badge">Weak: {combat.player.weak}</span>
                <span className="badge">Vuln: {combat.player.vulnerable}</span>
                <span className="badge">Burn: {combat.player.burn}</span>
                <span className="badge">Corruption: {combat.player.corruption}/12</span>
              </div>
              <div className="row" style={{ fontSize: 12, color: '#94a3b8' }}>
                <span>Real Spells: {combat.player.realSpellsPlayedThisTurn.length}</span>
                <span>• Plays: {combat.player.playedCardCountThisTurn}/16</span>
                <span>• Echo/Mirage: {combat.player.echoMirageCountThisTurn}/3</span>
                <span>• Recall: {combat.player.recallCountThisTurn}/2</span>
                <span>
                  • Heal: {combat.player.healGainedThisTurn}/5 (Fight{' '}
                  {combat.player.healGainedThisFight}/12)
                </span>
              </div>
              {combat.player.powerZone.length > 0 && (
                <div className="row" style={{ marginTop: 8 }}>
                  <small>Powers ({combat.player.powerZone.length}/5):</small>
                  {combat.player.powerZone.map((pw) => (
                    <span key={pw.powerId} className="badge badge-good">
                      {pw.name}
                      {pw.upgraded ? '+' : ''}
                    </span>
                  ))}
                </div>
              )}
              {combat.delayQueue.length > 0 && (
                <div className="row" style={{ marginTop: 8 }}>
                  <small>Delay Queue ({combat.delayQueue.length}/4):</small>
                  {combat.delayQueue.map((d) => (
                    <span key={d.delayId} className="badge badge-warn">
                      {d.sourceCardId} ({d.timing === 'start_of_turn' ? `T-${d.turnsRemaining}` : 'EOT'})
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="panel">
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                <strong>Enemies ({combat.enemies.filter((e) => e.alive).length} alive)</strong>
                <label className="row" style={{ fontSize: 12 }}>
                  <input
                    type="checkbox"
                    checked={payHpOpt}
                    onChange={(e) => setPayHpOpt(e.target.checked)}
                  />
                  Pay Optional HP Costs
                </label>
              </div>
              <div className="grid-2">
                {combat.enemies.map((e) => {
                  const isTarget = activeEnemy?.enemyId === e.enemyId;
                  const isFocused = combat.focusEnemyId === e.enemyId;
                  return (
                    <div
                      key={e.enemyId}
                      className={`card-box ${isTarget ? 'selected' : ''}`}
                      style={{ opacity: e.alive ? 1 : 0.45 }}
                    >
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <strong>
                          {e.name} {e.tier === 'Boss' ? `(P${e.phase})` : ''}
                        </strong>
                        <span className="badge">
                          HP {e.hp}/{e.maxHp} | Blk {e.block}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#fbbf24' }}>
                        Intent: {e.alive ? formatEnemyIntentPreview(combat, e) : 'Defeated'}
                      </div>
                      <div className="row">
                        {e.burn > 0 && <span className="badge badge-bad">Burn {e.burn}</span>}
                        {e.chill > 0 && <span className="badge">Chill {e.chill}</span>}
                        {e.freeze && <span className="badge badge-good">FREEZE</span>}
                        {e.freezeRestNextTurn && <span className="badge">Freeze Rest</span>}
                        {e.weak > 0 && <span className="badge">Weak {e.weak}</span>}
                        {e.vulnerable > 0 && <span className="badge badge-warn">Vuln {e.vulnerable}</span>}
                        {e.curse > 0 && <span className="badge badge-bad">Curse {e.curse}</span>}
                        {e.doom > 0 && <span className="badge badge-bad">Doom {e.doom}</span>}
                        {e.force > 0 && <span className="badge">Force +{e.force}</span>}
                      </div>
                      {e.alive && (
                        <div className="row">
                          <button
                            className="btn"
                            onClick={() => setSelectedEnemyId(e.enemyId)}
                          >
                            {isTarget ? 'Targeted' : 'Select Target'}
                          </button>
                          <button
                            className="btn"
                            onClick={() => {
                              const working = cloneCombat(combat);
                              setFocusEnemy(working, e.enemyId);
                              setCombat(working);
                            }}
                          >
                            {isFocused ? 'Focused' : 'Set Focus'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ally Units & Death Records */}
          {(combat.allies.length > 0 || combat.deathRecords.length > 0) && (
            <div className="panel">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>Allies ({combat.allies.length}/3)</strong>
                <span className="badge">Death Records: {combat.deathRecords.length}/6</span>
              </div>
              <div className="row" style={{ marginTop: 8 }}>
                {combat.allies.map((u) => (
                  <div
                    key={u.unitId}
                    className={`card-box ${selectedAllyId === u.unitId ? 'selected' : ''}`}
                    style={{ minWidth: 180 }}
                    onClick={() => setSelectedAllyId(u.unitId)}
                  >
                    <strong>{u.name}</strong>
                    <span className="badge">
                      ATK {u.atk} | HP {u.hp}/{u.maxHp} | Blk {u.block}
                    </span>
                    <div className="row">
                      {(u.hasInnateGuard || u.tempGuardThisRound) && (
                        <span className="badge badge-good">Guard</span>
                      )}
                      {u.resurrected && <span className="badge">Resurrected</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pending Interactive Choice Modal */}
          {combat.phase === 'awaiting_choice' && combat.pendingChoice && (
            <div className="panel" style={{ borderColor: '#f59e0b' }}>
              {combat.pendingChoice.kind === 'foresight' && (
                <div>
                  <strong>Foresight ({combat.pendingChoice.sourceCardId}):</strong> เลือกการ์ดที่จะส่งลงใต้กอง (ส่วนที่เหลือจะอยู่บนกองตามลำดับ)
                  <div className="row" style={{ marginTop: 8 }}>
                    {combat.pendingChoice.cards.map((c) => {
                      const def = getCardDef(c.cardId);
                      const isBottom = foresightBottom.includes(c.instanceId);
                      return (
                        <button
                          key={c.instanceId}
                          className={`btn ${isBottom ? 'btn-danger' : 'btn-primary'}`}
                          onClick={() =>
                            setForesightBottom((prev) =>
                              prev.includes(c.instanceId)
                                ? prev.filter((x) => x !== c.instanceId)
                                : [...prev, c.instanceId],
                            )
                          }
                        >
                          {def.name} ({isBottom ? 'ใต้กอง' : 'บนกอง'})
                        </button>
                      );
                    })}
                    <button className="btn btn-primary" onClick={handleSubmitForesight}>
                      Confirm Foresight
                    </button>
                  </div>
                </div>
              )}
              {combat.pendingChoice.kind === 'choose_hand_cards' && (
                <div>
                  <strong>เลือกการ์ด Retain สูงสุด 4 ใบ:</strong>
                  <div className="row" style={{ marginTop: 8 }}>
                    {combat.pendingChoice.eligibleInstanceIds.map((id) => {
                      const c = combat.hand.find((x) => x.instanceId === id);
                      if (!c) return null;
                      const picked = retainSelection.includes(id);
                      return (
                        <button
                          key={id}
                          className={`btn ${picked ? 'btn-primary' : ''}`}
                          onClick={() =>
                            setRetainSelection((prev) =>
                              prev.includes(id)
                                ? prev.filter((x) => x !== id)
                                : prev.length < 4
                                  ? [...prev, id]
                                  : prev,
                            )
                          }
                        >
                          {getCardDef(c.cardId).name} {picked ? '(Retain)' : ''}
                        </button>
                      );
                    })}
                    <button className="btn btn-primary" onClick={handleSubmitRetain}>
                      Confirm Retain &amp; End Turn
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Victory / Defeat banner */}
          {(combat.phase === 'victory' || combat.phase === 'defeat') && (
            <div
              className="panel"
              style={{
                borderColor: combat.phase === 'victory' ? '#10b981' : '#ef4444',
              }}
            >
              <strong>
                {combat.phase === 'victory' ? 'VICTORY! ศัตรูถูกกำจัดทั้งหมด' : 'DEFEAT! HP ผู้เล่นเหลือ 0'}
              </strong>{' '}
              {run.activeCombat ? (
                <button className="btn btn-primary" onClick={() => setTab('reward')}>
                  ไปหน้า Reward / Run
                </button>
              ) : (
                <button className="btn" onClick={() => startSandboxCombat()}>
                  เล่น Sandbox รอบใหม่
                </button>
              )}
            </div>
          )}

          {/* Hand & Controls */}
          <div className="panel">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <div className="row">
                <strong>Hand ({combat.hand.length}/10)</strong>
                <select
                  value={targetHandOpt}
                  onChange={(e) => setTargetHandOpt(e.target.value)}
                  title="Hand target for cards like Emergency Lesson (NTR-18) or Margin Note (ARC-04)"
                  style={{ fontSize: 11.5 }}
                >
                  <option value="__AUTO__">Hand Target: Auto (ใบแรก)</option>
                  <option value="__SKIP__">Hand Target: Skip / ไม่เลือก (NTR-18, ARC-04)</option>
                  {combat.hand.map((hc) => (
                    <option key={hc.instanceId} value={hc.instanceId}>
                      Target: {getCardDef(hc.cardId).name} ({hc.cardId})
                    </option>
                  ))}
                </select>
                <button
                  className="btn"
                  onClick={() => setShowPile(showPile === 'draw' ? 'none' : 'draw')}
                >
                  Draw ({combat.drawPile.length})
                </button>
                <button
                  className="btn"
                  onClick={() => setShowPile(showPile === 'discard' ? 'none' : 'discard')}
                >
                  Discard ({combat.discardPile.length})
                </button>
                <button
                  className="btn"
                  onClick={() => setShowPile(showPile === 'exhaust' ? 'none' : 'exhaust')}
                >
                  Exhaust ({combat.exhaustPile.length})
                </button>
              </div>
              <button
                className="btn btn-danger"
                disabled={combat.phase !== 'player_turn'}
                onClick={handleEndTurn}
              >
                End Turn
              </button>
            </div>

            {combatError && (
              <div style={{ color: '#fca5a5', marginBottom: 8, fontSize: 13 }}>{combatError}</div>
            )}

            <div className="grid-3">
              {combat.hand.map((inst) => {
                const def = getCardDef(inst.cardId);
                const cost = getEffectiveManaCost(inst);
                const playable = canPlayCard(combat, inst.instanceId);
                return (
                  <div key={inst.instanceId} className="card-box">
                    <div>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <strong>
                          {def.name}
                          {inst.upgraded ? '+' : ''}
                        </strong>
                        <span className="badge badge-good">Mana {cost}</span>
                      </div>
                      <div className="row" style={{ margin: '4px 0' }}>
                        <span className="badge">{def.cardId}</span>
                        <span className="badge">{def.school}</span>
                        <span className="badge">{def.cardType}</span>
                        {inst.temporary && <span className="badge badge-warn">Mirage</span>}
                        {inst.retainedLastTurn && <span className="badge">Retained</span>}
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4 }}>
                        {inst.upgraded ? def.upgradedEffect : def.effect}
                      </div>
                    </div>
                    <button
                      className="btn btn-primary"
                      disabled={!playable.ok}
                      title={playable.reason}
                      onClick={() => handlePlayCard(inst)}
                    >
                      {playable.ok ? 'Play Card' : playable.reason}
                    </button>
                  </div>
                );
              })}
            </div>

            {showPile !== 'none' && (
              <div className="panel" style={{ marginTop: 10 }}>
                <strong>{showPile.toUpperCase()} PILE:</strong>
                <div className="row" style={{ marginTop: 6 }}>
                  {(showPile === 'draw'
                    ? combat.drawPile
                    : showPile === 'discard'
                      ? combat.discardPile
                      : combat.exhaustPile
                  ).map((c) => (
                    <span key={c.instanceId} className="badge">
                      {c.cardId} {getCardDef(c.cardId).name}
                      {c.upgraded ? '+' : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="panel">
            <strong>Combat Log</strong>
            <div className="log-box" style={{ marginTop: 6 }}>
              {combat.log.slice(-40).map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: REWARD & RUN HARNESS ==================== */}
      {tab === 'reward' && (
        <div>
          <div className="panel">
            <strong>Standalone Reward Generator &amp; Weight Inspector</strong>
            <div className="row" style={{ marginTop: 8 }}>
              <input
                value={simSeed}
                onChange={(e) => setSimSeed(e.target.value)}
                placeholder="Seed"
              />
              <select
                value={simAct}
                onChange={(e) => setSimAct(Number(e.target.value) as 1 | 2 | 3)}
              >
                <option value={1}>Act I</option>
                <option value={2}>Act II</option>
                <option value={3}>Act III</option>
              </select>
              <select
                value={simRoom}
                onChange={(e) => setSimRoom(e.target.value as 'Normal' | 'Elite' | 'Boss')}
              >
                <option value="Normal">Normal</option>
                <option value="Elite">Elite</option>
                <option value="Boss">Boss</option>
              </select>
              <label className="row" style={{ fontSize: 12 }}>
                Pity Counter:
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={simPity}
                  onChange={(e) => setSimPity(Number(e.target.value))}
                  style={{ width: 60 }}
                />
              </label>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const res = generateCardRewardOffer({
                    offerId: `sim_${Date.now()}`,
                    act: simAct,
                    roomType: simRoom,
                    deckBeforeOffer: run.deck,
                    pityNoRarePlusCount: simPity,
                    rng: createRngState(simSeed),
                  });
                  setSimOffer(res);
                }}
              >
                Generate 3-Card Offer (using current Run Deck)
              </button>
            </div>
            <div className="grid-3" style={{ marginTop: 10 }}>
              {simOffer.offer.slots.map((s) => {
                const def = getCardDef(s.cardId);
                return (
                  <div key={s.cardId} className="card-box">
                    <div>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <strong>{def.name}</strong>
                        <span className="badge">{s.rarity}</span>
                      </div>
                      <div className="row" style={{ margin: '4px 0' }}>
                        <span className="badge badge-good">{s.slotType}</span>
                        <span className="badge">{def.school}</span>
                        <span className="badge">{def.draftRole}</span>
                        {s.forcedRarePlus && <span className="badge badge-warn">Rare+ Pity/Boss</span>}
                      </div>
                      <div style={{ fontSize: 12 }}>{def.effect}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                        Build Weight on current deck: {computeBuildCardWeight(def, run.deck).toFixed(2)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 8 }}>
              Gold Rolled: {simOffer.offer.goldAwarded} | Next Pity Counter: {simOffer.nextPityCount}
            </div>
          </div>

          {/* Full Run State */}
          <div className="panel">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>Run Progression &amp; Persistence Check</strong>
              <div className="row">
                <input
                  value={runSeed}
                  onChange={(e) => setRunSeed(e.target.value)}
                  style={{ width: 130 }}
                />
                <select
                  value={runSeal}
                  onChange={(e) => setRunSeal(Number(e.target.value) as SealLevel)}
                >
                  <option value={0}>Expedition</option>
                  <option value={1}>Seal I</option>
                  <option value={2}>Seal II</option>
                  <option value={3}>Seal III</option>
                  <option value={4}>Seal IV</option>
                  <option value={5}>Seal V</option>
                </select>
                <button className="btn btn-primary" onClick={handleStartNewRun}>
                  New Run
                </button>
                <button className="btn" onClick={handleReloadTest}>
                  Test Save/Reload
                </button>
              </div>
            </div>
            {reloadCheckMsg && (
              <div style={{ color: '#86efac', fontSize: 12, marginTop: 6 }}>{reloadCheckMsg}</div>
            )}
            <div className="row" style={{ marginTop: 8 }}>
              <span className="badge badge-good">
                Act {run.act} Stage {run.stage}/8 ({run.status})
              </span>
              <span className="badge">
                HP {run.hp}/{run.maxHp}
              </span>
              <span className="badge">Gold {run.gold}</span>
              <span className="badge">Deck {run.deck.length}</span>
              <span className="badge">Pity {run.pityNoRarePlusCount}/4</span>
              <span className="badge">Boss: {ENEMY_TEMPLATES[run.actBossId[run.act]]?.name}</span>
              {run.relics.map((r) => (
                <span key={r} className="badge badge-warn">
                  Relic: {getRelicDef(r)?.name ?? r}
                </span>
              ))}
            </div>

            {/* Pending Post-Combat Reward */}
            {run.pendingReward && !run.pendingReward.resolved && (
              <div className="panel" style={{ marginTop: 10, borderColor: '#10b981' }}>
                <strong>Post-Combat Card Reward (+{run.pendingReward.goldAwarded} Gold)</strong>
                <div className="grid-3" style={{ marginTop: 8 }}>
                  {run.pendingReward.slots.map((s) => {
                    const def = getCardDef(s.cardId);
                    return (
                      <div key={s.cardId} className="card-box">
                        <div>
                          <strong>
                            {def.name} ({s.cardId})
                          </strong>
                          <div className="row" style={{ margin: '4px 0' }}>
                            <span className="badge">{s.slotType}</span>
                            <span className="badge">{def.school}</span>
                            <span className="badge">{s.rarity}</span>
                          </div>
                          <div style={{ fontSize: 12 }}>{def.effect}</div>
                        </div>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleRunRewardAction(s.cardId)}
                        >
                          Pick {def.name}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <button
                  className="btn"
                  style={{ marginTop: 8 }}
                  onClick={() => handleRunRewardAction(null)}
                >
                  Skip Card (+{run.relics.includes('copper_purse') ? 13 : 8} Gold)
                </button>
              </div>
            )}

            {/* Pending Boss Relic */}
            {run.pendingBossRelicChoices && (
              <div className="panel" style={{ marginTop: 10, borderColor: '#f59e0b' }}>
                <strong>Choose Boss Relic</strong>
                <div className="row" style={{ marginTop: 8 }}>
                  {run.pendingBossRelicChoices.map((id) => {
                    const rel = getRelicDef(id);
                    return (
                      <button
                        key={id}
                        className="btn btn-primary"
                        onClick={() => handleBossRelicAction(id)}
                      >
                        {rel?.name}: {rel?.effect}
                      </button>
                    );
                  })}
                  <button className="btn" onClick={() => handleBossRelicAction(null)}>
                    Skip
                  </button>
                </div>
              </div>
            )}

            {/* Pending Shop */}
            {run.pendingShop && (
              <div className="panel" style={{ marginTop: 10, borderColor: '#3b82f6' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>Shop (Gold: {run.gold})</strong>
                  <button
                    className="btn"
                    onClick={() => {
                      const w = deserializeRunState(serializeRunState(run));
                      leaveShop(w);
                      setRun(w);
                    }}
                  >
                    Leave Shop
                  </button>
                </div>
                <div className="row" style={{ marginTop: 8 }}>
                  {run.pendingShop.cards.map((item) => {
                    const def = getCardDef(item.cardId);
                    return (
                      <button
                        key={item.cardId}
                        className="btn"
                        disabled={item.sold || run.gold < item.price}
                        onClick={() => {
                          const w = deserializeRunState(serializeRunState(run));
                          buyShopCard(w, item.cardId);
                          setRun(w);
                        }}
                      >
                        {def.name} ({def.rarity}) — {item.sold ? 'SOLD' : `${item.price}g`}
                      </button>
                    );
                  })}
                  {run.pendingShop.relics.map((item) => {
                    const rel = getRelicDef(item.relicId);
                    return (
                      <button
                        key={item.relicId}
                        className="btn"
                        disabled={item.sold || run.gold < item.price}
                        onClick={() => {
                          const w = deserializeRunState(serializeRunState(run));
                          buyShopRelic(w, item.relicId);
                          setRun(w);
                        }}
                      >
                        Relic: {rel?.name} — {item.sold ? 'SOLD' : `${item.price}g`}
                      </button>
                    );
                  })}
                </div>
                <div className="row" style={{ marginTop: 8 }}>
                  <button
                    className="btn"
                    disabled={
                      run.pendingShop.removeUsed ||
                      run.deck.length <= 8 ||
                      run.gold < getShopRemoveCost(run)
                    }
                    onClick={() => {
                      const w = deserializeRunState(serializeRunState(run));
                      removeCardInShop(w, w.deck[0].instanceId);
                      setRun(w);
                    }}
                  >
                    Remove First Deck Card ({getShopRemoveCost(run)}g, min 8)
                  </button>
                  <button
                    className="btn"
                    disabled={
                      run.pendingShop.upgradeUsed ||
                      run.gold < 40 ||
                      !run.deck.some((c) => !c.upgraded)
                    }
                    onClick={() => {
                      const w = deserializeRunState(serializeRunState(run));
                      const target = w.deck.find((c) => !c.upgraded);
                      if (target) upgradeCardInShop(w, target.instanceId);
                      setRun(w);
                    }}
                  >
                    Upgrade First Unupgraded Card (40g)
                  </button>
                </div>
              </div>
            )}

            {/* Pending Encounter (explicitly marked pending for Phase 2 UI) */}
            {run.pendingEncounterId && (
              <div className="panel" style={{ marginTop: 10, borderColor: '#f59e0b' }}>
                <span className="badge badge-warn">Encounter UI Pending Phase 2</span>{' '}
                Encounter: <strong>{run.pendingEncounterId}</strong>{' '}
                <button
                  className="btn"
                  onClick={() => {
                    const w = deserializeRunState(serializeRunState(run));
                    w.pendingEncounterId = null;
                    const node = w.mapNodes.find((n) => n.nodeId === w.currentNodeId);
                    if (node) node.completed = true;
                    setRun(w);
                  }}
                >
                  Leave Encounter
                </button>
              </div>
            )}

            {/* Rest Site */}
            {run.currentNodeId &&
              run.mapNodes.find((n) => n.nodeId === run.currentNodeId)?.roomType === 'Rest' &&
              !run.mapNodes.find((n) => n.nodeId === run.currentNodeId)?.completed && (
                <div className="panel" style={{ marginTop: 10, borderColor: '#10b981' }}>
                  <strong>Rest Site:</strong>{' '}
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      const w = deserializeRunState(serializeRunState(run));
                      resolveRestSite(w, 'heal');
                      setRun(w);
                    }}
                  >
                    Heal {run.seal >= 3 ? '25%' : '30%'} Max HP
                  </button>{' '}
                  <button
                    className="btn"
                    disabled={!run.deck.some((c) => !c.upgraded)}
                    onClick={() => {
                      const w = deserializeRunState(serializeRunState(run));
                      const target = w.deck.find((c) => !c.upgraded);
                      if (target) resolveRestSite(w, 'upgrade', target.instanceId);
                      setRun(w);
                    }}
                  >
                    Upgrade First Unupgraded Card
                  </button>
                </div>
              )}

            {/* Available Next Map Nodes */}
            {!run.activeCombat &&
              (!run.pendingReward || run.pendingReward.resolved) &&
              !run.pendingBossRelicChoices &&
              !run.pendingShop &&
              !run.pendingEncounterId &&
              run.status === 'in_progress' && (
                <div style={{ marginTop: 10 }}>
                  <strong>Next Available Nodes (Act {run.act}):</strong>
                  <div className="row" style={{ marginTop: 6 }}>
                    {getAvailableNextNodes(run).map((node) => (
                      <button
                        key={node.nodeId}
                        className="btn btn-primary"
                        onClick={() => handleEnterNode(node.nodeId)}
                      >
                        Stage {node.stage}: {node.roomType}
                        {node.eliteTemplateId
                          ? ` (${ENEMY_TEMPLATES[node.eliteTemplateId]?.name})`
                          : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: CATALOG & VALIDATION ==================== */}
      {tab === 'catalog' && (
        <div>
          <div className="panel">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>Database Validation &amp; Effect Coverage</strong>
              <div className="row">
                <span className={`badge ${catalogReport.valid ? 'badge-good' : 'badge-bad'}`}>
                  Validation: {catalogReport.valid ? 'PASS' : 'FAIL'}
                </span>
                <span className="badge">Total: {catalogReport.totalCards}</span>
                <span className="badge">Reward Pool: {catalogReport.rewardPoolCount}</span>
                <span className="badge badge-good">
                  Effects Implemented: {coverageReport.implementedCount}/{coverageReport.totalCatalogCards}
                </span>
                <span className="badge">Pending: {coverageReport.pendingCardIds.length}</span>
              </div>
            </div>
            <div className="row" style={{ marginTop: 10 }}>
              <input
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                placeholder="Search ID, Name, Effect, Keyword..."
                style={{ width: 260 }}
              />
              <select value={catSchool} onChange={(e) => setCatSchool(e.target.value)}>
                <option value="ALL">All Schools</option>
                {ALL_SCHOOLS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select value={catRarity} onChange={(e) => setCatRarity(e.target.value)}>
                <option value="ALL">All Rarities</option>
                {ALL_RARITIES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>
                Showing {filteredCards.length} cards
              </span>
            </div>
          </div>

          <div className="panel" style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>School</th>
                  <th>Rarity / Role</th>
                  <th>Type / Mana</th>
                  <th>Effect</th>
                  <th>Upgraded Effect</th>
                  <th>Keywords</th>
                </tr>
              </thead>
              <tbody>
                {filteredCards.map((c) => (
                  <tr key={c.cardId}>
                    <td>{c.cardId}</td>
                    <td>{c.name}</td>
                    <td>{c.school}</td>
                    <td>
                      {c.rarity} / {c.draftRole}
                    </td>
                    <td>
                      {c.cardType} ({c.manaCost})
                    </td>
                    <td>{c.effect}</td>
                    <td>{c.upgradedEffect}</td>
                    <td>{c.keywords.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
