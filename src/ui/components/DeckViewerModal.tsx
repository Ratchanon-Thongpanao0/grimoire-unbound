import { useState } from 'react';
import { getCardDef } from '../../engine/catalog.ts';
import type { CardInstance } from '../../engine/types.ts';
import { GrimoireCard } from './GrimoireCard.tsx';
import { KeywordBadge, ModalFrame } from './KeywordTooltip.tsx';

interface DeckViewerModalProps {
  title: string;
  cards: CardInstance[];
  onClose: () => void;
  selectable?: boolean;
  selectLabel?: string;
  filterSelectable?: (card: CardInstance) => boolean;
  onSelectCard?: (card: CardInstance) => void;
}

export function DeckViewerModal({
  title,
  cards,
  onClose,
  selectable = false,
  selectLabel = 'เลือกการ์ดนี้',
  filterSelectable,
  onSelectCard,
}: DeckViewerModalProps) {
  const [inspectCard, setInspectCard] = useState<CardInstance | null>(null);

  return (
    <ModalFrame
      title={title}
      subtitle={`จำนวนการ์ดทั้งหมด ${cards.length} ใบ${selectable ? ' — คลิกการ์ดที่ต้องการเลือก' : ' — คลิกเพื่อดูรายละเอียด'}`}
      onClose={onClose}
      maxWidth={960}
    >
      {cards.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--parchment-muted)' }}>
          ไม่มีการ์ดในกองนี้
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(162px, 1fr))',
            gap: 14,
            justifyItems: 'center',
            paddingTop: 6,
          }}
        >
          {cards.map((c) => {
            const canPick = !filterSelectable || filterSelectable(c);
            return (
              <div
                key={c.instanceId}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
              >
                <GrimoireCard
                  card={c}
                  size="sm"
                  playable={canPick}
                  onClick={() => {
                    if (selectable && canPick && onSelectCard) {
                      onSelectCard(c);
                    } else {
                      setInspectCard(c);
                    }
                  }}
                />
                {selectable && canPick && onSelectCard && (
                  <button
                    className="g-btn g-btn-gold"
                    style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
                    onClick={() => onSelectCard(c)}
                  >
                    {selectLabel}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {inspectCard && (
        <ModalFrame
          title={getCardDef(inspectCard.cardId).name}
          subtitle={`${inspectCard.cardId} • ${getCardDef(inspectCard.cardId).school} • ${getCardDef(inspectCard.cardId).rarity}`}
          onClose={() => setInspectCard(null)}
          maxWidth={520}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' }}>
            <GrimoireCard card={inspectCard} size="lg" />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 13, color: 'var(--parchment-muted)', marginBottom: 8 }}>
                <strong>Synergy:</strong> {getCardDef(inspectCard.cardId).synergy}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {getCardDef(inspectCard.cardId).keywords.map((kw) => (
                  <KeywordBadge key={kw} keyword={kw} />
                ))}
              </div>
            </div>
          </div>
        </ModalFrame>
      )}
    </ModalFrame>
  );
}
