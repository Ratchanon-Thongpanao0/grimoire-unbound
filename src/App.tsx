import { lazy, Suspense, useEffect, useState } from 'react';
import { ensureCardEffectsRegistered } from './engine/effects/index.ts';
import {
  buyShopCard,
  buyShopRelic,
  createNewRun,
  deserializeRunState,
  enterMapNode,
  finishCombatInRun,
  leaveShop,
  openEncounterOffer,
  removeCardInShop,
  resolveBossRelicChoice,
  resolveCardOffer,
  resolveEncounterAction,
  resolveEncounterCardPick,
  resolveRestSite,
  serializeRunState,
  upgradeCardInShop,
} from './engine/run.ts';
import type { CombatState, RunState, SealLevel } from './engine/types.ts';
import { DeckViewerModal } from './ui/components/DeckViewerModal.tsx';
import { HowToPlayModal } from './ui/components/HowToPlayModal.tsx';
import { ModalFrame } from './ui/components/KeywordTooltip.tsx';
import { SettingsModal } from './ui/components/SettingsModal.tsx';
import { AdventureMapScreen } from './ui/screens/AdventureMapScreen.tsx';
import { BattleScreen } from './ui/screens/BattleScreen.tsx';
import { CardRewardScreen } from './ui/screens/CardRewardScreen.tsx';
import { MainMenu } from './ui/screens/MainMenu.tsx';
import { RunResultScreen } from './ui/screens/RunResultScreen.tsx';
import { EncounterScreen, RestSiteScreen, ShopScreen } from './ui/screens/ShopRestScreen.tsx';
import { TutorialScreen } from './ui/screens/TutorialScreen.tsx';
import {
  clearActiveRun,
  loadActiveRun,
  loadSettings,
  loadTutorialStatus,
  saveActiveRun,
  saveSettings,
  saveTutorialStatus,
  type GameSettings,
} from './ui/storage/runStorage.ts';

ensureCardEffectsRegistered();

const CardCollectionScreen = lazy(() => import('./ui/screens/CardCollectionScreen.tsx'));
const TestHarness = lazy(() => import('./ui/debug/TestHarness.tsx'));

type AppView = 'menu' | 'run' | 'collection' | 'tutorial' | 'debug';

function cloneRun(r: RunState): RunState {
  const safe: RunState = r.activeCombat
    ? { ...r, activeCombat: { ...r.activeCombat, pendingContinuation: undefined } }
    : r;
  return deserializeRunState(serializeRunState(safe));
}

export default function App() {
  const [view, setView] = useState<AppView>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('debug=1')) {
      return 'debug';
    }
    return 'menu';
  });

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedRun, setSavedRun] = useState<RunState | null>(() => loadActiveRun());
  const [activeRun, setActiveRun] = useState<RunState | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showDeckViewer, setShowDeckViewer] = useState(false);
  const [showWelcomeTutorial, setShowWelcomeTutorial] = useState(
    () => loadTutorialStatus() === 'unseen' && !loadActiveRun(),
  );

  // Sync settings to DOM attributes & LocalStorage
  useEffect(() => {
    saveSettings(settings);
    document.documentElement.setAttribute('data-anim-speed', settings.animationSpeed);
    document.documentElement.setAttribute('data-reduced-motion', String(settings.reducedMotion));
  }, [settings]);

  // Persist activeRun automatically on every meaningful state update
  function commitRun(next: RunState) {
    setActiveRun(next);
    if (next.status === 'in_progress') {
      saveActiveRun(next);
      setSavedRun(next);
    } else {
      clearActiveRun();
      setSavedRun(null);
    }
  }

  function handleStartNewAdventure(seed: string, seal: SealLevel) {
    const fresh = createNewRun(seed, seal);
    commitRun(fresh);
    setView('run');
  }

  function handleContinueAdventure() {
    const loaded = loadActiveRun();
    if (!loaded) return;
    setActiveRun(loaded);
    setView('run');
  }

  function handleSelectMapNode(nodeId: string) {
    if (!activeRun) return;
    const w = cloneRun(activeRun);
    const res = enterMapNode(w, nodeId);
    if (!res.ok) return;
    commitRun(w);
  }

  function handleCombatChange(nextCombat: CombatState) {
    if (!activeRun) return;
    const nextRun: RunState = {
      ...activeRun,
      activeCombat: nextCombat,
      hp: nextCombat.player.hp,
      rng: nextCombat.rng,
    };
    commitRun(nextRun);
  }

  function handleCombatComplete(finalCombat: CombatState) {
    if (!activeRun) return;
    const w = cloneRun({ ...activeRun, activeCombat: finalCombat });
    finishCombatInRun(w);
    commitRun(w);
  }

  // Determine which screen to render inside an active Run
  function renderActiveRunScreen() {
    if (!activeRun) return null;

    if (activeRun.status === 'victory' || activeRun.status === 'defeat') {
      return (
        <RunResultScreen
          run={activeRun}
          onReplaySeed={(seed, seal) => handleStartNewAdventure(seed, seal)}
          onReturnMenu={() => {
            setActiveRun(null);
            setView('menu');
          }}
        />
      );
    }

    if (activeRun.activeCombat) {
      return (
        <BattleScreen
          run={activeRun}
          combat={activeRun.activeCombat}
          settings={settings}
          onCombatChange={handleCombatChange}
          onCombatComplete={handleCombatComplete}
          onOpenDeckViewer={() => setShowDeckViewer(true)}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onOpenSettings={() => setShowSettings(true)}
          onReturnMenu={() => setView('menu')}
        />
      );
    }

    if (
      (activeRun.pendingReward && !activeRun.pendingReward.resolved) ||
      activeRun.pendingBossRelicChoices
    ) {
      return (
        <CardRewardScreen
          run={activeRun}
          onPickCard={(cardId) => {
            const w = cloneRun(activeRun);
            resolveCardOffer(w, cardId);
            commitRun(w);
          }}
          onSkipCard={() => {
            const w = cloneRun(activeRun);
            resolveCardOffer(w, null);
            commitRun(w);
          }}
          onPickBossRelic={(relicId) => {
            const w = cloneRun(activeRun);
            resolveBossRelicChoice(w, relicId);
            commitRun(w);
          }}
          onOpenDeckViewer={() => setShowDeckViewer(true)}
        />
      );
    }

    if (activeRun.pendingShop) {
      return (
        <ShopScreen
          run={activeRun}
          onBuyCard={(cardId) => {
            const w = cloneRun(activeRun);
            buyShopCard(w, cardId);
            commitRun(w);
          }}
          onBuyRelic={(relicId) => {
            const w = cloneRun(activeRun);
            buyShopRelic(w, relicId);
            commitRun(w);
          }}
          onRemoveCard={(instanceId) => {
            const w = cloneRun(activeRun);
            removeCardInShop(w, instanceId);
            commitRun(w);
          }}
          onUpgradeCard={(instanceId) => {
            const w = cloneRun(activeRun);
            upgradeCardInShop(w, instanceId);
            commitRun(w);
          }}
          onLeave={() => {
            const w = cloneRun(activeRun);
            leaveShop(w);
            commitRun(w);
          }}
          onOpenDeckViewer={() => setShowDeckViewer(true)}
        />
      );
    }

    if (activeRun.pendingEncounterId) {
      return (
        <EncounterScreen
          run={activeRun}
          onOpenOffer={() => {
            const w = cloneRun(activeRun);
            const res = openEncounterOffer(w);
            if (res.ok) commitRun(w);
          }}
          onPickOfferCard={(cardId) => {
            const w = cloneRun(activeRun);
            const res = resolveEncounterCardPick(w, cardId);
            if (res.ok) commitRun(w);
          }}
          onAction={(action, cardInstanceId) => {
            const w = cloneRun(activeRun);
            const res = resolveEncounterAction(w, action, cardInstanceId);
            if (res.ok) commitRun(w);
          }}
        />
      );
    }

    const currentNode = activeRun.mapNodes.find((n) => n.nodeId === activeRun.currentNodeId);
    if (currentNode && currentNode.roomType === 'Rest' && !currentNode.completed) {
      return (
        <RestSiteScreen
          run={activeRun}
          onRestHeal={() => {
            const w = cloneRun(activeRun);
            resolveRestSite(w, 'heal');
            commitRun(w);
          }}
          onRestUpgrade={(instanceId) => {
            const w = cloneRun(activeRun);
            resolveRestSite(w, 'upgrade', instanceId);
            commitRun(w);
          }}
        />
      );
    }

    return (
      <AdventureMapScreen
        run={activeRun}
        onSelectNode={handleSelectMapNode}
        onOpenDeckViewer={() => setShowDeckViewer(true)}
        onOpenHowToPlay={() => setShowHowToPlay(true)}
        onOpenSettings={() => setShowSettings(true)}
        onReturnMenu={() => setView('menu')}
      />
    );
  }

  return (
    <>
      {view === 'menu' && (
        <MainMenu
          savedRun={savedRun}
          reducedMotion={settings.reducedMotion}
          onNewAdventure={handleStartNewAdventure}
          onContinueAdventure={handleContinueAdventure}
          onOpenCollection={() => setView('collection')}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onStartTutorial={() => {
            setShowWelcomeTutorial(false);
            setView('tutorial');
          }}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {view === 'run' && renderActiveRunScreen()}

      {view === 'tutorial' && (
        <TutorialScreen
          onCompleteStartRun={() => {
            saveTutorialStatus('completed');
            handleStartNewAdventure(`GRIM-${Math.floor(1000 + Math.random() * 9000)}`, 0);
          }}
          onCompleteReturnMenu={() => {
            saveTutorialStatus('completed');
            setView('menu');
          }}
          onSkip={() => {
            saveTutorialStatus('skipped');
            setView('menu');
          }}
        />
      )}

      {view === 'collection' && (
        <Suspense
          fallback={
            <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--gold-bright)' }}>
              Loading Grimoire Archives...
            </div>
          }
        >
          <CardCollectionScreen onBack={() => setView('menu')} />
        </Suspense>
      )}

      {view === 'debug' && (
        <Suspense
          fallback={
            <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
              Loading Debug Test Harness...
            </div>
          }
        >
          <TestHarness onExit={() => setView('menu')} />
        </Suspense>
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onOpenDebugHarness={() => setView('debug')}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}

      {view === 'menu' && showWelcomeTutorial && (
        <ModalFrame
          title="ยินดีต้อนรับสู่ Grimoire: Unbound"
          subtitle="คำแนะนำสำหรับผู้เล่นใหม่ — ใช้เวลาเพียง 3 นาทีในการเรียนรู้การต่อสู้และระบบการ์ด"
          onClose={() => {
            saveTutorialStatus('skipped');
            setShowWelcomeTutorial(false);
          }}
          maxWidth={500}
        >
          <p style={{ margin: '0 0 18px', fontSize: 13.5, lineHeight: 1.6, color: 'var(--parchment-mid)' }}>
            ต้องการเริ่ม <strong>Interactive Tutorial</strong> เพื่อทดลองเล่นการ์ด โจมตี ป้องกัน ใช้ Keyword และทำ Combo จริงก่อนออกผจญภัยหรือไม่? (สามารถกลับมาเล่นซ้ำได้ตลอดจากหน้า Main Menu)
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button
              className="g-btn"
              onClick={() => {
                saveTutorialStatus('skipped');
                setShowWelcomeTutorial(false);
              }}
            >
              Skip Tutorial
            </button>
            <button
              className="g-btn g-btn-gold"
              onClick={() => {
                setShowWelcomeTutorial(false);
                setView('tutorial');
              }}
            >
              Start Tutorial →
            </button>
          </div>
        </ModalFrame>
      )}

      {showDeckViewer && activeRun && (
        <DeckViewerModal
          title={`Run Deck — Act ${activeRun.act}`}
          cards={activeRun.deck}
          onClose={() => setShowDeckViewer(false)}
        />
      )}
    </>
  );
}
