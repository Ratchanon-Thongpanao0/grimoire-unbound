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
        padding: '28px 16px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background:
          'radial-gradient(ellipse at 50% 15%, rgba(56, 189, 248, 0.14), transparent 55%), linear-gradient(180deg, #090e1c 0%, #121b30 55%, #070a14 100%)',
      }}
    >
      <div className="grimoire-panel" style={{ width: '100%', maxWidth: 1200, padding: '20px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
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
        background:
          'radial-gradient(circle at 50% 30%, rgba(139, 92, 246, 0.16), transparent 55%), linear-gradient(180deg, #090d1a 0%, #12172b 100%)',
      }}
    >
      <div
        className="grimoire-panel"
        style={{
          maxWidth: offer ? 820 : 620,
          width: '100%',
          padding: '24px 26px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '3px 12px',
            borderRadius: 999,
            background: 'rgba(139, 92, 246, 0.18)',
            border: '1px solid rgba(201, 166, 107, 0.45)',
            color: 'var(--gold-bright)',
            fontSize: 11,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            marginBottom: 10,
          }}
        >
          Random Encounter • Act {run.act}
        </div>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--gold-bright)', fontSize: 26 }}>
          {enc?.name ?? encId}
        </h2>
        <div style={{ fontSize: 12.5, color: 'var(--parchment-muted)', marginTop: 6 }}>
          HP {run.hp}/{run.maxHp} • Gold {run.gold} • เด็ค {run.deck.length} ใบ
        </div>
        <p style={{ color: 'var(--parchment)', fontSize: 14, lineHeight: 1.6, margin: '12px 0 20px' }}>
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
