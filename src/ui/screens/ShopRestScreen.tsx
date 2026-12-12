import { useState } from 'react';
import { getCardDef } from '../../engine/catalog.ts';
import { getRelicDef } from '../../engine/relics.ts';
import { ENCOUNTERS, getShopRemoveCost } from '../../engine/run.ts';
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
        padding: '28px 16px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background:
          'radial-gradient(ellipse at 50% 15%, rgba(56, 189, 248, 0.14), transparent 55%), linear-gradient(180deg, #090e1c 0%, #121b30 55%, #070a14 100%)',
      }}
    >
      <div className="grimoire-panel" style={{ width: '100%', maxWidth: 1080, padding: '22px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--gold-bright)', fontSize: 26 }}>
              Arcane Merchant
            </h2>
            <div style={{ fontSize: 13, color: 'var(--parchment-muted)' }}>
              Gold คงเหลือ: <strong style={{ color: '#fde68a' }}>{run.gold}</strong> • เด็คปัจจุบัน {run.deck.length} ใบ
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

        {/* Cards for Sale */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center', marginBottom: 22 }}>
          {shop.cards.map((item) => {
            const def = getCardDef(item.cardId);
            const canBuy = !item.sold && run.gold >= item.price;
            return (
              <div key={item.cardId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <GrimoireCard card={def} playable={!item.sold} />
                <button
                  className={`g-btn ${canBuy ? 'g-btn-gold' : ''}`}
                  style={{ width: '100%' }}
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
      <div className="grimoire-panel" style={{ maxWidth: 640, width: '100%', padding: 28, textAlign: 'center' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--gold-bright)', fontSize: 28 }}>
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

export function EncounterScreen({
  run,
  onLeaveEncounter,
}: {
  run: RunState;
  onLeaveEncounter: () => void;
}) {
  const enc = ENCOUNTERS.find((e) => e.encounterId === run.pendingEncounterId);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background:
          'radial-gradient(circle at 50% 30%, rgba(139, 92, 246, 0.2), transparent 55%), linear-gradient(180deg, #090d1a 0%, #12172b 100%)',
      }}
    >
      <div className="grimoire-panel" style={{ maxWidth: 560, width: '100%', padding: 26, textAlign: 'center' }}>
        <div
          style={{
            display: 'inline-block',
            padding: '3px 10px',
            borderRadius: 999,
            background: 'rgba(180, 83, 9, 0.25)',
            border: '1px solid #f59e0b',
            color: '#fde68a',
            fontSize: 11,
            marginBottom: 10,
          }}
        >
          Random Encounter • Interactive Choices Pending Phase 2
        </div>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--gold-bright)', fontSize: 26 }}>
          {enc?.name ?? run.pendingEncounterId}
        </h2>
        <p style={{ color: 'var(--parchment-muted)', fontSize: 14, lineHeight: 1.6, margin: '12px 0 22px' }}>
          {enc?.description ?? 'เหตุการณ์สุ่มระหว่างการเดินทาง'}
        </p>
        <button className="g-btn g-btn-gold" onClick={onLeaveEncounter}>
          เดินทางต่อโดยไม่เสียทรัพยากร →
        </button>
      </div>
    </div>
  );
}
