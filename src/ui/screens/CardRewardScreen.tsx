import { useState } from 'react';
import { getCardDef } from '../../engine/catalog.ts';
import { getRelicDef } from '../../engine/relics.ts';
import type { RunState } from '../../engine/types.ts';
import { GrimoireCard } from '../components/GrimoireCard.tsx';
import { KeywordBadge } from '../components/KeywordTooltip.tsx';
import { RARITY_THEMES } from '../theme/schools.ts';

interface CardRewardScreenProps {
  run: RunState;
  onPickCard: (cardId: string) => void;
  onSkipCard: () => void;
  onPickBossRelic: (relicId: string | null) => void;
  onOpenDeckViewer: () => void;
}

export function CardRewardScreen({
  run,
  onPickCard,
  onSkipCard,
  onPickBossRelic,
  onOpenDeckViewer,
}: CardRewardScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const offer = run.pendingReward;
  const bossRelics = run.pendingBossRelicChoices;
  const skipGold = run.relics.includes('copper_purse') ? 13 : 8;

  const selectedDef = selectedId ? getCardDef(selectedId) : null;
  const isRelicStep = (!offer || offer.resolved) && Boolean(bossRelics);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
        backgroundColor: '#080a0f',
        backgroundImage: "url('/art/bg-main-menu.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        position: 'relative',
      }}
    >
      {/* Atmospheric Dark Overlay (NO giant dashboard box!) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(16, 18, 28, 0.78) 0%, rgba(7, 9, 14, 0.96) 76%)',
          pointerEvents: 'none',
        }}
      />

      <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 960, textAlign: 'center' }}>
        <div style={{ marginBottom: 24 }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 12,
              letterSpacing: '0.28em',
              color: 'var(--gold-antique)',
              marginBottom: 6,
            }}
          >
            {isRelicStep ? 'BOSS RELIC REWARD' : 'DISCOVERED SPELLS'}
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              color: '#f5ead3',
              fontSize: 'clamp(26px, 4vw, 36px)',
              letterSpacing: '0.08em',
              textShadow: '0 4px 18px rgba(0, 0, 0, 0.9)',
            }}
          >
            {isRelicStep ? 'Relics of the Sanctum' : 'Spoils of Victory'}
          </h2>
          <div style={{ fontSize: 13.5, color: 'var(--parchment-mid)', marginTop: 8 }}>
            {isRelicStep ? (
              <>เลือก Boss Relic 1 ชิ้นเพื่อเสริมพลังถาวรตลอดการผจญภัย หรือกดข้าม</>
            ) : (
              <>
                ได้รับ <strong style={{ color: '#f3d796' }}>+{offer?.goldAwarded ?? 0} Gold</strong> (รวม {run.gold} Gold) •
                เลือกคาถา 1 ใบเข้าสู่คัมภีร์ของคุณ
              </>
            )}
          </div>
        </div>

        {/* 3-Card Offer Centerpiece (Hidden Foundation/BuildWeighted/OpenRandom from players!) */}
        {offer && !offer.resolved && (
          <>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 28,
                padding: '12px 0 24px',
              }}
            >
              {offer.slots.map((slot, idx) => {
                const def = getCardDef(slot.cardId);
                const rarityTheme = RARITY_THEMES[def.rarity];
                const isSelected = selectedId === slot.cardId;

                return (
                  <div
                    key={slot.cardId}
                    className="anim-reward-reveal"
                    style={{
                      animationDelay: `${idx * 90}ms`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 16,
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 11.5,
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        color: rarityTheme.badgeText,
                      }}
                    >
                      <span
                        className="g-rarity-gem"
                        style={{ background: rarityTheme.gemColor }}
                      />
                      {def.rarity.toUpperCase()}
                    </div>

                    <div
                      style={{
                        transform: isSelected ? 'translateY(-6px) scale(1.03)' : 'none',
                        transition: 'transform 140ms ease',
                      }}
                    >
                      <GrimoireCard
                        card={def}
                        size="lg"
                        selected={isSelected}
                        onClick={() => setSelectedId((cur) => (cur === slot.cardId ? null : slot.cardId))}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Card Synergy & Confirmation Bar */}
            <div style={{ minHeight: 54, marginBottom: 14 }}>
              {selectedDef ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {selectedDef.keywords.map((kw) => (
                      <KeywordBadge key={kw} keyword={kw} />
                    ))}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--parchment-mid)' }}>
                    {selectedDef.synergy}
                  </div>
                  <button
                    className="g-btn g-btn-gold"
                    style={{ minWidth: 240, minHeight: 46, fontSize: 15, fontFamily: 'var(--font-display)' }}
                    onClick={() => onPickCard(selectedDef.cardId)}
                  >
                    ยืนยันรับ {selectedDef.name}
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: 13, color: 'var(--parchment-dim)', paddingTop: 12 }}>
                  คลิกการ์ดที่ต้องการเพื่อตรวจสอบและยืนยัน
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button className="g-btn" onClick={onOpenDeckViewer}>
                ดู Run Deck ({run.deck.length} ใบ)
              </button>
              <button className="g-btn" onClick={onSkipCard}>
                ข้ามรางวัล (+{skipGold} Gold)
              </button>
            </div>
          </>
        )}

        {/* Boss Relic Selection (after Act I & II Boss) */}
        {(!offer || offer.resolved) && bossRelics && (
          <div style={{ marginTop: 12 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--gold-burnished)', marginTop: 0 }}>
              Choose a Boss Relic
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              {bossRelics.map((rid) => {
                const rel = getRelicDef(rid);
                return (
                  <div
                    key={rid}
                    className="grimoire-panel grimoire-folio-corners"
                    style={{
                      padding: 16,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', color: 'var(--gold-burnished)', fontWeight: 700, fontSize: 16 }}>
                        ◆ {rel?.name ?? rid}
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--parchment-mid)', margin: '8px 0 0' }}>
                        {rel?.effect}
                      </p>
                    </div>
                    <button className="g-btn g-btn-gold" onClick={() => onPickBossRelic(rid)}>
                      รับ Relic นี้
                    </button>
                  </div>
                );
              })}
            </div>
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <button className="g-btn" onClick={() => onPickBossRelic(null)}>
                ข้าม Boss Relic
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
