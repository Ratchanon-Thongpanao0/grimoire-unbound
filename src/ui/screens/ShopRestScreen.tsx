import { useState } from 'react';
import { getCardDef } from '../../engine/catalog.ts';
import { getRelicDef } from '../../engine/relics.ts';
import { ENCOUNTERS, getShopRemoveCost, type EncounterActionId } from '../../engine/run.ts';
import type { CardInstance, RunState } from '../../engine/types.ts';
import { DeckViewerModal } from '../components/DeckViewerModal.tsx';
import { GrimoireCard } from '../components/GrimoireCard.tsx';

interface ShopScreenProps {
  run: RunState;
  onBuyCard: (cardId: string) => void;
  onBuyRelic: (relicId: string) => void;
  onRemoveCard: (instanceId: string) => void;
  onUpgradeCard: (instanceId: string) => void;
  onLeave: () => void;
  onOpenDeckViewer: () => void;
}

export function ShopScreen({
  run,
  onBuyCard,
  onBuyRelic,
  onRemoveCard,
  onUpgradeCard,
  onLeave,
  onOpenDeckViewer,
}: ShopScreenProps) {
  const [deckPickerMode, setDeckPickerMode] = useState<'remove' | 'upgrade' | null>(null);
  const shop = run.pendingShop;
  if (!shop) return null;

  const removeCost = getShopRemoveCost(run);

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        backgroundColor: '#0e0c12',
        backgroundImage: "url('/art/bg-main-menu.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 25%, rgba(22, 20, 27, 0.84) 0%, rgba(12, 11, 16, 0.97) 80%)',
          pointerEvents: 'none',
        }}
      />
      <div
        className="grimoire-panel grimoire-folio-corners"
        style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 1200, padding: '20px 24px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            paddingBottom: 14,
            marginBottom: 16,
            borderBottom: '1px solid rgba(182, 147, 87, 0.35)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <svg width="42" height="42" viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="21" fill="#1b1822" stroke="#b69357" strokeWidth="1.4" />
              <path d="M24 10v28M12 17h24M14 17l-4 11h8l-4-11zm20 0l-4 11h8l-4-11zM16 38h16" fill="none" stroke="#eadcc0" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 10.5, letterSpacing: '0.2em', color: 'var(--gold-antique)', textTransform: 'uppercase' }}>
                Act {run.act} • Merchant Ledger
              </div>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--parchment-light)', fontSize: 24 }}>
                Arcane Merchant
              </h2>
              <div style={{ fontSize: 12.5, color: 'var(--parchment-muted)', marginTop: 2 }}>
                Gold คงเหลือ: <strong style={{ color: '#d5b87e' }}>{run.gold}</strong> • เด็คปัจจุบัน {run.deck.length} ใบ
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="g-btn" onClick={onOpenDeckViewer}>
              Run Deck ({run.deck.length})
            </button>
            <button className="g-btn g-btn-gold" onClick={onLeave}>
              ออกจากร้านค้า →
            </button>
          </div>
        </div>

        {/* Cards for Sale — 5-up single row on wide desktop so services stay above the fold */}
        <div className="shop-cards-row">
          {shop.cards.map((item) => {
            const def = getCardDef(item.cardId);
            const canBuy = !item.sold && run.gold >= item.price;
            return (
              <div key={item.cardId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <GrimoireCard card={def} playable={!item.sold} />
                <button
                  className={`g-btn ${canBuy ? 'g-btn-gold' : ''}`}
                  style={{ width: '100%', maxWidth: 186 }}
                  disabled={!canBuy}
                  onClick={() => onBuyCard(item.cardId)}
                >
                  {item.sold ? 'ขายแล้ว' : `ซื้อ ${item.price} Gold`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Relics & Services */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          {shop.relics.map((item) => {
            const rel = getRelicDef(item.relicId);
            const canBuy = !item.sold && run.gold >= item.price;
            return (
              <div key={item.relicId} className="grimoire-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', color: 'var(--gold-bright)', fontWeight: 700 }}>
                    ◆ {rel?.name ?? item.relicId}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--parchment-muted)', marginTop: 4 }}>{rel?.effect}</div>
                </div>
                <button className={`g-btn ${canBuy ? 'g-btn-gold' : ''}`} disabled={!canBuy} onClick={() => onBuyRelic(item.relicId)}>
                  {item.sold ? 'ขายแล้ว' : `ซื้อ Relic (${item.price} Gold)`}
                </button>
              </div>
            );
          })}

          <div className="grimoire-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', color: 'var(--gold-bright)', fontWeight: 700 }}>
                ถอดการ์ดออกจากเด็ค
              </div>
              <div style={{ fontSize: 12, color: 'var(--parchment-muted)', marginTop: 4 }}>
                เลือกถอดการ์ด 1 ใบ (ต้องเหลืออย่างน้อย 8 ใบในเด็ค)
              </div>
            </div>
            <button
              className="g-btn g-btn-crimson"
              disabled={shop.removeUsed || run.deck.length <= 8 || run.gold < removeCost}
              onClick={() => setDeckPickerMode('remove')}
            >
              {shop.removeUsed
                ? 'ใช้สิทธิ์แล้ว'
                : run.deck.length <= 8
                  ? 'เด็คถึงขั้นต่ำ 8 ใบแล้ว'
                  : `เลือกการ์ดถอด (${removeCost} Gold)`}
            </button>
          </div>

          <div className="grimoire-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', color: 'var(--gold-bright)', fontWeight: 700 }}>
                อัปเกรดการ์ด (+)
              </div>
              <div style={{ fontSize: 12, color: 'var(--parchment-muted)', marginTop: 4 }}>
                เลือกการ์ดที่ยังไม่อัปเกรด 1 ใบเพื่อใช้ Upgraded Effect
              </div>
            </div>
            <button
              className="g-btn g-btn-arcane"
              disabled={shop.upgradeUsed || run.gold < 40 || !run.deck.some((c) => !c.upgraded)}
              onClick={() => setDeckPickerMode('upgrade')}
            >
              {shop.upgradeUsed ? 'ใช้สิทธิ์แล้ว' : 'เลือกการ์ดอัปเกรด (40 Gold)'}
            </button>
          </div>
        </div>
      </div>

      {deckPickerMode && (
        <DeckViewerModal
          title={deckPickerMode === 'remove' ? 'เลือกการ์ดที่ต้องการถอด' : 'เลือกการ์ดที่ต้องการอัปเกรด'}
          cards={run.deck}
          selectable
          selectLabel={deckPickerMode === 'remove' ? 'ถอดใบนี้' : 'อัปเกรด (+)'}
          filterSelectable={(c: CardInstance) => (deckPickerMode === 'upgrade' ? !c.upgraded : true)}
          onSelectCard={(c) => {
            if (deckPickerMode === 'remove') onRemoveCard(c.instanceId);
            else onUpgradeCard(c.instanceId);
            setDeckPickerMode(null);
          }}
          onClose={() => setDeckPickerMode(null)}
        />
      )}
    </div>
  );
}

interface RestEncounterProps {
  run: RunState;
  onRestHeal: () => void;
  onRestUpgrade: (instanceId: string) => void;
  onLeaveEncounter: () => void;
}

export function RestSiteScreen({ run, onRestHeal, onRestUpgrade }: Omit<RestEncounterProps, 'onLeaveEncounter'>) {
  const [pickingUpgrade, setPickingUpgrade] = useState(false);
  const healAmt = Math.ceil(run.maxHp * (run.seal >= 3 ? 0.25 : 0.3));

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background:
          'radial-gradient(circle at 50% 45%, rgba(245, 158, 11, 0.18), transparent 52%), linear-gradient(180deg, #090d1a 0%, #141724 100%)',
      }}
    >
      <div
        className="grimoire-panel grimoire-folio-corners"
        style={{ position: 'relative', zIndex: 2, maxWidth: 640, width: '100%', padding: 28, textAlign: 'center' }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="28" fill="#1b1822" stroke="#b69357" strokeWidth="1.4" />
            <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(182, 147, 87, 0.35)" strokeWidth="1" />
            <path d="M32 14c5 7 9 12 9 19a9 9 0 1 1-18 0c0-7 4-12 9-19z" fill="#7f6132" stroke="#eadcc0" strokeWidth="1.5" />
            <path d="M32 24c2.5 4 4 6.5 4 9.5a4 4 0 1 1-8 0c0-3 1.5-5.5 4-9.5z" fill="#eadcc0" />
            <path d="M18 47h28" stroke="#b69357" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--parchment-light)', fontSize: 26 }}>
          Sanctuary Rest Site
        </h2>
        <p style={{ color: 'var(--parchment-muted)', fontSize: 14, margin: '8px 0 22px' }}>
          พักฟื้นพลังก่อนเผชิญหน้าบอสประจำ Act {run.act} (HP ปัจจุบัน {run.hp}/{run.maxHp})
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <button
            className="g-btn g-btn-gold"
            style={{ minHeight: 74, flexDirection: 'column' }}
            onClick={onRestHeal}
          >
            <span style={{ fontSize: 16 }}>ฟื้นพลัง (+{healAmt} HP)</span>
            <span style={{ fontSize: 12, opacity: 0.85, fontWeight: 400 }}>
              {run.seal >= 3 ? '25%' : '30%'} ของ Max HP
            </span>
          </button>

          <button
            className="g-btn g-btn-arcane"
            style={{ minHeight: 74, flexDirection: 'column' }}
            disabled={!run.deck.some((c) => !c.upgraded)}
            onClick={() => setPickingUpgrade(true)}
          >
            <span style={{ fontSize: 16 }}>อัปเกรดการ์ดฟรี 1 ใบ</span>
            <span style={{ fontSize: 12, opacity: 0.85, fontWeight: 400 }}>
              เลือกจาก Run Deck ({run.deck.filter((c) => !c.upgraded).length} ใบที่อัปได้)
            </span>
          </button>
        </div>
      </div>

      {pickingUpgrade && (
        <DeckViewerModal
          title="เลือกการ์ดเพื่ออัปเกรดฟรี"
          cards={run.deck}
          selectable
          selectLabel="อัปเกรด (+)"
          filterSelectable={(c) => !c.upgraded}
          onSelectCard={(c) => {
            onRestUpgrade(c.instanceId);
            setPickingUpgrade(false);
          }}
          onClose={() => setPickingUpgrade(false)}
        />
      )}
    </div>
  );
}

function EncounterObjectEmblem({ encounterId }: { encounterId: string | null }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
      <svg width="78" height="78" viewBox="0 0 80 80" aria-hidden="true">
        <defs>
          <radialGradient id="encMedallion" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#27324a" />
            <stop offset="100%" stopColor="#121017" />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="36" fill="url(#encMedallion)" stroke="#b69357" strokeWidth="1.6" />
        <circle cx="40" cy="40" r="30" fill="none" stroke="rgba(182, 147, 87, 0.38)" strokeWidth="1" strokeDasharray="3 3" />

        {encounterId === 'broken_sigil' ? (
          /* Fractured Gold-and-Ink Arcane Seal */
          <>
            <polygon points="40,14 60,26 60,54 40,66 20,54 20,26" fill="#1a2234" stroke="#b69357" strokeWidth="1.8" />
            <circle cx="40" cy="40" r="11" fill="none" stroke="#eadcc0" strokeWidth="1.4" />
            <polyline points="26,20 38,36 33,44 52,60" fill="none" stroke="#0c0b10" strokeWidth="4" strokeLinecap="round" />
            <polyline points="26,20 38,36 33,44 52,60" fill="none" stroke="#d5b87e" strokeWidth="1.5" strokeLinecap="round" />
          </>
        ) : encounterId === 'lost_satchel' ? (
          /* Weathered Leather Satchel & Brass Buckle */
          <>
            <rect x="20" y="28" width="40" height="30" rx="5" fill="#2c211a" stroke="#b69357" strokeWidth="1.8" />
            <path d="M20 34 Q40 44 60 34" fill="none" stroke="#b69357" strokeWidth="1.6" />
            <rect x="35" y="37" width="10" height="9" rx="1.5" fill="#16141b" stroke="#eadcc0" strokeWidth="1.5" />
            <path d="M30 28 C30 18, 50 18, 50 28" fill="none" stroke="#b69357" strokeWidth="1.8" />
            <circle cx="53" cy="51" r="4.5" fill="#b69357" stroke="#eadcc0" strokeWidth="1" />
          </>
        ) : encounterId === 'tallow_scribe' ? (
          /* Dripping Tallow Candle & Quill */
          <>
            <rect x="33" y="34" width="14" height="26" rx="2" fill="#eadcc0" stroke="#b69357" strokeWidth="1.4" />
            <path d="M40 16 C44 22, 45 26, 40 31 C35 26, 36 22, 40 16Z" fill="#d5b87e" stroke="#fff6e3" strokeWidth="1.2" />
            <path d="M22 60 H58" stroke="#b69357" strokeWidth="2" strokeLinecap="round" />
            <path d="M54 22 C60 28, 56 42, 46 52" fill="none" stroke="#cbbda2" strokeWidth="1.8" strokeLinecap="round" />
          </>
        ) : encounterId === 'broken_writ' || encounterId === 'folded_letter' ? (
          /* Wax-Sealed Parchment Writ / Folded Letter */
          <>
            <rect x="20" y="24" width="40" height="32" rx="2" fill="#241e19" stroke="#b69357" strokeWidth="1.6" />
            <path d="M20 26 L40 42 L60 26" fill="none" stroke="#b69357" strokeWidth="1.4" />
            <circle cx="40" cy="43" r="6.5" fill="#7a1f28" stroke="#eadcc0" strokeWidth="1.3" />
          </>
        ) : encounterId === 'blank_reliquary' ? (
          /* Gothic Iron-and-Gold Reliquary Box */
          <>
            <polygon points="40,18 58,32 58,56 22,56 22,32" fill="#1e1b26" stroke="#b69357" strokeWidth="1.8" />
            <line x1="22" y1="34" x2="58" y2="34" stroke="#b69357" strokeWidth="1.4" />
            <circle cx="40" cy="45" r="5" fill="#27324a" stroke="#eadcc0" strokeWidth="1.4" />
          </>
        ) : encounterId === 'oath_of_embers' ? (
          /* Smoldering Ember Chalice */
          <>
            <path d="M26 28 H54 L47 46 Q40 52 33 46 Z" fill="#36161a" stroke="#b69357" strokeWidth="1.6" />
            <line x1="40" y1="49" x2="40" y2="60" stroke="#b69357" strokeWidth="2.4" />
            <ellipse cx="40" cy="61" rx="12" ry="3" fill="#b69357" />
            <path d="M40 14 C44 19, 44 23, 40 27 C36 23, 36 19, 40 14Z" fill="#d5b87e" />
          </>
        ) : (
          /* Wayside Spring / Wellspring of Echoes: Rippling Stone Basin */
          <>
            <ellipse cx="40" cy="44" rx="20" ry="9" fill="#27324a" stroke="#b69357" strokeWidth="1.6" />
            <ellipse cx="40" cy="44" rx="11" ry="4.5" fill="none" stroke="#eadcc0" strokeWidth="1.2" opacity="0.7" />
            <path d="M40 18 C40 18 33 27 33 32 a7 7 0 0 0 14 0 C47 27 40 18 40 18Z" fill="#3d4f75" stroke="#eadcc0" strokeWidth="1.3" />
          </>
        )}
      </svg>
    </div>
  );
}

export function EncounterScreen({
  run,
  onOpenOffer,
  onPickOfferCard,
  onAction,
}: {
  run: RunState;
  onOpenOffer: () => void;
  onPickOfferCard: (cardId: string | null) => void;
  onAction: (action: EncounterActionId, cardInstanceId?: string) => void;
}) {
  const [deckPickerMode, setDeckPickerMode] = useState<'upgrade' | 'remove' | null>(null);
  const [selectedOfferCardId, setSelectedOfferCardId] = useState<string | null>(null);

  const encId = run.pendingEncounterId;
  const enc = ENCOUNTERS.find((e) => e.encounterId === encId);
  const offer = run.pendingEncounterOffer;

  const hasUpgradable = run.deck.some((c) => !c.upgraded);
  const hasUpgradableCommon = run.deck.some(
    (c) => !c.upgraded && getCardDef(c.cardId).rarity === 'Common',
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        position: 'relative',
        backgroundColor: '#0e0c12',
        backgroundImage: "url('/art/bg-main-menu.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(22, 20, 27, 0.84) 0%, rgba(12, 11, 16, 0.97) 78%)',
          pointerEvents: 'none',
        }}
      />
      <div
        className="grimoire-panel grimoire-folio-corners"
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: offer ? 840 : 620,
          width: '100%',
          padding: '26px 28px',
          textAlign: 'center',
        }}
      >
        <EncounterObjectEmblem encounterId={encId} />
        <div
          style={{
            fontFamily: 'var(--font-display)',
            color: 'var(--gold-antique)',
            fontSize: 11,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            marginBottom: 4,
          }}
        >
          Illuminated Encounter • Act {run.act}
        </div>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--parchment-light)', fontSize: 26 }}>
          {enc?.name ?? encId}
        </h2>
        <div
          style={{
            display: 'inline-flex',
            gap: 10,
            marginTop: 8,
            padding: '4px 12px',
            borderRadius: 2,
            background: 'rgba(14, 12, 18, 0.85)',
            border: '1px solid rgba(182, 147, 87, 0.35)',
            fontSize: 12,
            color: 'var(--parchment-mid)',
          }}
        >
          <span>HP <strong style={{ color: '#fca5a5' }}>{run.hp}/{run.maxHp}</strong></span>
          <span>•</span>
          <span>Gold <strong style={{ color: '#d5b87e' }}>{run.gold}</strong></span>
          <span>•</span>
          <span>เด็ค <strong>{run.deck.length}</strong> ใบ</span>
        </div>
        <p
          style={{
            color: 'var(--parchment-light)',
            fontSize: 14,
            lineHeight: 1.65,
            margin: '14px auto 20px',
            maxWidth: 500,
            padding: '10px 14px',
            background: 'rgba(14, 12, 18, 0.72)',
            borderTop: '1px solid rgba(182, 147, 87, 0.25)',
            borderBottom: '1px solid rgba(182, 147, 87, 0.25)',
          }}
        >
          {enc?.description ?? 'เหตุการณ์สุ่มระหว่างการเดินทาง'}
        </p>

        {/* Active 3-card Encounter Offer */}
        {offer && !offer.resolved ? (
          <div>
            {encId === 'oath_of_embers' && (
              <div style={{ fontSize: 12.5, color: '#fca5a5', marginBottom: 12 }}>
                การยืนยันเลือกรับการ์ด 1 ใบจะเสีย HP 8 (หากไม่รับหรือ HP ไม่พอ สามารถกดข้ามได้โดยไม่เสีย HP)
              </div>
            )}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 18,
                marginBottom: 20,
                paddingTop: 12,
              }}
            >
              {offer.slots.map((slot) => {
                const def = getCardDef(slot.cardId);
                const isSelected = selectedOfferCardId === slot.cardId;
                return (
                  <div
                    key={slot.cardId}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <GrimoireCard
                      card={def}
                      selected={isSelected}
                      onClick={() => setSelectedOfferCardId(isSelected ? null : slot.cardId)}
                    />
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button
                className="g-btn g-btn-gold"
                disabled={
                  !selectedOfferCardId || (encId === 'oath_of_embers' && run.hp <= 8)
                }
                onClick={() => selectedOfferCardId && onPickOfferCard(selectedOfferCardId)}
              >
                {selectedOfferCardId
                  ? encId === 'oath_of_embers'
                    ? `ยืนยันรับ ${getCardDef(selectedOfferCardId).name} (-8 HP)`
                    : `ยืนยันรับ ${getCardDef(selectedOfferCardId).name}`
                  : 'คลิกเลือกการ์ด 1 ใบ'}
              </button>
              <button className="g-btn" onClick={() => onPickOfferCard(null)}>
                ไม่รับการ์ด / เดินทางต่อ
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 460, margin: '0 auto' }}>
            {encId === 'lost_satchel' && (
              <>
                <button className="g-btn g-btn-gold" onClick={onOpenOffer}>
                  เปิดกระเป๋า: ดูข้อเสนอ Common Foundation 3 ใบ
                </button>
                <button className="g-btn g-btn-arcane" onClick={() => onAction('take_gold')}>
                  เก็บ 10 Gold แทนก่อนเปิด
                </button>
              </>
            )}

            {encId === 'broken_sigil' && (
              <>
                <button
                  className="g-btn g-btn-gold"
                  disabled={run.gold < 25}
                  onClick={onOpenOffer}
                >
                  จ่าย 25 Gold เพื่อเปิดข้อเสนอ Common/Uncommon 3 ใบ
                  {run.gold < 25 ? ' (Gold ไม่พอ)' : ''}
                </button>
                <button className="g-btn g-btn-arcane" onClick={() => onAction('take_gold')}>
                  เก็บ 8 Gold แทนก่อนดู
                </button>
              </>
            )}

            {encId === 'tallow_scribe' && (
              <button
                className="g-btn g-btn-gold"
                disabled={run.hp <= 5 || !hasUpgradable}
                onClick={() => setDeckPickerMode('upgrade')}
              >
                จ่าย 5 HP เพื่ออัปเกรดการ์ด 1 ใบ
                {run.hp <= 5 ? ' (HP ไม่พอ)' : !hasUpgradable ? ' (ไม่มีการ์ดที่อัปได้)' : ''}
              </button>
            )}

            {encId === 'broken_writ' && (
              <>
                <button
                  className="g-btn g-btn-crimson"
                  disabled={run.gold < 20 || run.deck.length <= 8}
                  onClick={() => setDeckPickerMode('remove')}
                >
                  จ่าย 20 Gold ถอดการ์ด 1 ใบ (ไม่เพิ่มราคาถอดร้าน)
                  {run.gold < 20 ? ' (Gold ไม่พอ)' : run.deck.length <= 8 ? ' (เด็คขั้นต่ำ 8 ใบ)' : ''}
                </button>
                <button className="g-btn g-btn-gold" onClick={() => onAction('take_gold')}>
                  รับ 10 Gold
                </button>
              </>
            )}

            {encId === 'wellspring_of_echoes' && (
              <button
                className="g-btn g-btn-arcane"
                disabled={run.hp <= 6}
                onClick={onOpenOffer}
              >
                จ่าย 6 HP เพื่อเปิดการ์ด Uncommon 3 ใบ
                {run.hp <= 6 ? ' (HP ไม่พอ)' : ''}
              </button>
            )}

            {encId === 'blank_reliquary' && (
              <button
                className="g-btn g-btn-gold"
                disabled={run.gold < 65}
                onClick={() => onAction('buy_relic')}
              >
                จ่าย 65 Gold สุ่ม Relic มาตรฐาน Uncommon/Rare (80/20)
                {run.gold < 65 ? ' (Gold ไม่พอ)' : ''}
              </button>
            )}

            {encId === 'oath_of_embers' && (
              <button className="g-btn g-btn-gold" onClick={onOpenOffer}>
                เปิดดูข้อเสนอ Rare 3 ใบ (จ่าย 8 HP เฉพาะเมื่อยืนยันรับ)
              </button>
            )}

            {encId === 'wayside_spring' && (
              <>
                <button className="g-btn g-btn-gold" onClick={() => onAction('heal')}>
                  พักดื่มน้ำพุ: ฟื้นฟู +10 HP (HP ปัจจุบัน {run.hp}/{run.maxHp})
                </button>
                <button className="g-btn g-btn-arcane" onClick={() => onAction('take_gold')}>
                  ค้นหาเหรียญใต้น้ำพุ: รับ 12 Gold
                </button>
              </>
            )}

            {encId === 'folded_letter' && (
              <>
                <button className="g-btn g-btn-gold" onClick={() => onAction('take_gold')}>
                  รับ 15 Gold
                </button>
                <button
                  className="g-btn g-btn-arcane"
                  disabled={!hasUpgradableCommon}
                  onClick={() => onAction('upgrade_random_common')}
                >
                  อัปเกรดการ์ด Common แบบสุ่ม 1 ใบในเด็ค
                  {!hasUpgradableCommon ? ' (ไม่มี Common ที่อัปได้)' : ''}
                </button>
              </>
            )}

            <button className="g-btn" onClick={() => onAction('leave')}>
              เดินทางต่อโดยไม่เสียทรัพยากร →
            </button>
          </div>
        )}
      </div>

      {deckPickerMode && (
        <DeckViewerModal
          title={
            deckPickerMode === 'upgrade'
              ? 'เลือกการ์ดเพื่ออัปเกรด (-5 HP)'
              : 'เลือกการ์ดเพื่อถอดออกจากเด็ค (-20 Gold)'
          }
          cards={run.deck}
          selectable
          selectLabel={deckPickerMode === 'upgrade' ? 'อัปเกรด (+)' : 'ถอดใบนี้'}
          filterSelectable={(c) => (deckPickerMode === 'upgrade' ? !c.upgraded : true)}
          onSelectCard={(c) => {
            onAction(deckPickerMode === 'upgrade' ? 'upgrade_card' : 'remove_card', c.instanceId);
            setDeckPickerMode(null);
          }}
          onClose={() => setDeckPickerMode(null)}
        />
      )}
    </div>
  );
}
