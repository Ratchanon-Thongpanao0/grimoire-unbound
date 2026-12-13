import { useState } from 'react';
import type { RunState, SealLevel } from '../../engine/types.ts';
import { ModalFrame } from '../components/KeywordTooltip.tsx';

interface MainMenuProps {
  savedRun: RunState | null;
  reducedMotion: boolean;
  onNewAdventure: (seed: string, seal: SealLevel) => void;
  onContinueAdventure: () => void;
  onOpenCollection: () => void;
  onOpenHowToPlay: () => void;
  onStartTutorial: () => void;
  onOpenSettings: () => void;
}

const AMBIENT_MOTES = [
  { left: '46%', top: '54%', delay: '0s', dur: '10s', size: 3 },
  { left: '53%', top: '48%', delay: '2.5s', dur: '12s', size: 3 },
  { left: '50%', top: '60%', delay: '1.3s', dur: '11s', size: 2.5 },
  { left: '62%', top: '58%', delay: '3.8s', dur: '13s', size: 2.5 },
];

export function MainMenu({
  savedRun,
  reducedMotion,
  onNewAdventure,
  onContinueAdventure,
  onOpenCollection,
  onOpenHowToPlay,
  onStartTutorial,
  onOpenSettings,
}: MainMenuProps) {
  const [showNewModal, setShowNewModal] = useState(false);
  const [seedInput, setSeedInput] = useState(() => `GRIM-${Math.floor(1000 + Math.random() * 9000)}`);
  const [sealInput, setSealInput] = useState<SealLevel>(0);

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: '#07090f',
        backgroundImage: "url('/art/bg-main-menu.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Cinematic Directional Vignette so Left Title & Menu Sit Cleanly Over the Painted Library */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(7, 9, 15, 0.88) 0%, rgba(7, 9, 15, 0.56) 44%, rgba(7, 9, 15, 0.18) 78%, rgba(7, 9, 15, 0.65) 100%), linear-gradient(180deg, rgba(7, 9, 15, 0.45) 0%, transparent 28%, transparent 72%, rgba(7, 9, 15, 0.82) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle Ambient Dust Near the Floating Grimoire */}
      {!reducedMotion &&
        AMBIENT_MOTES.map((m, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
              borderRadius: '50%',
              background: '#e8cf97',
              pointerEvents: 'none',
              animation: `subtleEmberDrift ${m.dur} ease-in-out ${m.delay} infinite`,
            }}
          />
        ))}

      {/* Main Left-Aligned Cinematic Composition (NO giant box panel wrapping menu!) */}
      <main
        style={{
          position: 'relative',
          zIndex: 3,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          padding: '48px clamp(24px, 7vw, 96px)',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 400,
            animation: reducedMotion ? 'none' : 'cinematicFadeIn 480ms ease-out',
          }}
        >
          {/* Bespoke Game Emblem & Title */}
          <div style={{ marginBottom: 36, textAlign: 'center' }}>
            <svg width="56" height="24" viewBox="0 0 56 24" aria-hidden="true" style={{ marginBottom: 8 }}>
              <path d="M4 18 L20 12 L28 4 L36 12 L52 18 L35 16 L28 19 L21 16 Z" fill="#d9bc82" stroke="#5c4318" strokeWidth="1" />
            </svg>
            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(40px, 5.5vw, 60px)',
                fontWeight: 800,
                letterSpacing: '0.1em',
                lineHeight: 1.0,
                color: '#f5ead3',
                textShadow: '0 4px 20px rgba(0, 0, 0, 0.92), 0 1px 0 #5c4318',
              }}
            >
              GRIMOIRE
            </h1>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(15px, 2vw, 20px)',
                letterSpacing: '0.38em',
                color: 'var(--gold-burnished)',
                marginTop: 8,
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.9)',
              }}
            >
              UNBOUND
            </div>
            <div
              style={{
                width: 190,
                height: 1.5,
                margin: '16px auto 0',
                background: 'linear-gradient(90deg, transparent, var(--gold-antique), transparent)',
              }}
            />
          </div>

          {/* Open Fantasy Ribbon Menu (No Rectangular Container Box) */}
          <nav
            aria-label="Main Menu"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <button
              className="menu-ribbon-btn is-primary"
              onClick={() => setShowNewModal(true)}
            >
              <span>New Adventure</span>
            </button>

            <button
              className="menu-ribbon-btn"
              disabled={!savedRun}
              onClick={onContinueAdventure}
            >
              <span>Continue Adventure</span>
              {savedRun && (
                <span
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 11.5,
                    letterSpacing: '0.02em',
                    color: 'var(--gold-burnished)',
                    fontWeight: 500,
                  }}
                >
                  Act {savedRun.act} • ด่าน {savedRun.stage}/8 • HP {savedRun.hp}/{savedRun.maxHp} • {savedRun.gold} Gold
                </span>
              )}
            </button>

            <button className="menu-ribbon-btn" onClick={onOpenCollection}>
              <span>Card Collection</span>
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button className="menu-ribbon-btn" style={{ minHeight: 44, fontSize: 14, padding: '8px 12px' }} onClick={onOpenHowToPlay}>
                <span>How to Play</span>
              </button>
              <button className="menu-ribbon-btn" style={{ minHeight: 44, fontSize: 14, padding: '8px 12px' }} onClick={onStartTutorial}>
                <span>Tutorial</span>
              </button>
            </div>

            <button className="menu-ribbon-btn" onClick={onOpenSettings}>
              <span>Settings</span>
            </button>
          </nav>
        </div>
      </main>

      {/* Subtle Bottom Version Watermark */}
      <footer
        style={{
          position: 'relative',
          zIndex: 3,
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          fontSize: 11.5,
          color: 'var(--parchment-dim)',
        }}
      >
        <span>Grimoire: Unbound — Version 0.1 Prototype</span>
        <span>260 Cards • 12 Magic Schools + Neutral</span>
      </footer>

      {/* New Adventure Setup Modal */}
      {showNewModal && (
        <ModalFrame
          title="Begin New Adventure"
          subtitle="HP 64/64 • Gold 35 • Mana 3 • เด็คตั้งต้น 10 ใบ"
          onClose={() => setShowNewModal(false)}
          maxWidth={440}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 13, color: 'var(--gold-burnished)', fontWeight: 600 }}>
                Run Seed
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="g-input"
                  style={{ flex: 1 }}
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                />
                <button
                  className="g-btn"
                  onClick={() => setSeedInput(`GRIM-${Math.floor(1000 + Math.random() * 9000)}`)}
                >
                  สุ่มใหม่
                </button>
              </div>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 13, color: 'var(--gold-burnished)', fontWeight: 600 }}>
                ระดับความท้าทาย (Seal)
              </span>
              <select
                className="g-select"
                value={sealInput}
                onChange={(e) => setSealInput(Number(e.target.value) as SealLevel)}
              >
                <option value={0}>Expedition — ค่ามาตรฐานเริ่มต้น</option>
                <option value={1}>Seal I — ศัตรู Max HP ×1.08</option>
                <option value={2}>Seal II — ฐานฮิตโจมตีศัตรู ×1.10</option>
                <option value={3}>Seal III — Rest Site ฟื้น 25% Max HP</option>
                <option value={4}>Seal IV — Pressure เริ่มรอบ 7</option>
                <option value={5}>Seal V — Elite &amp; Boss Max HP ×1.10 เพิ่ม</option>
              </select>
            </label>

            {savedRun && (
              <div
                style={{
                  fontSize: 12,
                  color: '#f3d796',
                  background: 'rgba(116, 86, 40, 0.25)',
                  border: '1px solid var(--gold-dark)',
                  borderRadius: 3,
                  padding: '8px 10px',
                }}
              >
                การเริ่มใหม่จะแทนที่เซฟเดิม (Act {savedRun.act} ด่าน {savedRun.stage})
              </div>
            )}

            <button
              className="g-btn g-btn-gold"
              style={{ minHeight: 46, fontSize: 15, fontFamily: 'var(--font-display)' }}
              onClick={() => {
                setShowNewModal(false);
                onNewAdventure(seedInput.trim() || 'GRIM-1001', sealInput);
              }}
            >
              เข้าสู่หอคัมภีร์
            </button>
          </div>
        </ModalFrame>
      )}
    </div>
  );
}
