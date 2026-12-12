import { useMemo, useState } from 'react';
import {
  ALL_CARD_TYPES,
  ALL_GDD_KEYWORDS,
  ALL_RARITIES,
  ALL_SCHOOLS,
  CARD_CATALOG,
} from '../../engine/catalog.ts';
import type { CardDefinition } from '../../engine/types.ts';
import { GrimoireCard } from '../components/GrimoireCard.tsx';
import { KeywordBadge, ModalFrame } from '../components/KeywordTooltip.tsx';
import { SchoolSigil } from '../components/SchoolSigil.tsx';
import { RARITY_THEMES } from '../theme/schools.ts';

interface CardCollectionScreenProps {
  onBack: () => void;
}

const PAGE_SIZE = 40;

export default function CardCollectionScreen({ onBack }: CardCollectionScreenProps) {
  const [search, setSearch] = useState('');
  const [school, setSchool] = useState('ALL');
  const [rarity, setRarity] = useState('ALL');
  const [manaCost, setManaCost] = useState('ALL');
  const [cardType, setCardType] = useState('ALL');
  const [keyword, setKeyword] = useState('ALL');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [previewUpgraded, setPreviewUpgraded] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedCard, setSelectedCard] = useState<CardDefinition | null>(null);
  const [modalUpgraded, setModalUpgraded] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CARD_CATALOG.filter((c) => {
      if (school !== 'ALL' && c.school !== school) return false;
      if (rarity !== 'ALL' && c.rarity !== rarity) return false;
      if (manaCost !== 'ALL' && c.manaCost !== Number(manaCost)) return false;
      if (cardType !== 'ALL' && c.cardType !== cardType) return false;
      if (keyword !== 'ALL' && !c.keywords.includes(keyword as CardDefinition['keywords'][number])) {
        return false;
      }
      if (!q) return true;
      return (
        c.cardId.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.effect.toLowerCase().includes(q) ||
        c.upgradedEffect.toLowerCase().includes(q) ||
        c.synergy.toLowerCase().includes(q)
      );
    });
  }, [search, school, rarity, manaCost, cardType, keyword]);

  const shownCards = filtered.slice(0, visibleCount);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background:
          'linear-gradient(180deg, #100e14 0%, #15141c 45%, #0c0c12 100%)',
      }}
    >
      {/* Top Bar */}
      <header className="run-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="g-btn" style={{ minHeight: 30, fontSize: 12 }} onClick={onBack}>
            ← Main Menu
          </button>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              color: 'var(--gold-burnished)',
              fontSize: 15,
            }}
          >
            Grimoire Archives ({filtered.length} / {CARD_CATALOG.length})
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className={`g-btn ${previewUpgraded ? 'g-btn-gold' : ''}`}
            style={{ minHeight: 30, padding: '3px 10px', fontSize: 12 }}
            onClick={() => setPreviewUpgraded((v) => !v)}
          >
            {previewUpgraded ? 'รุ่นอัปเกรด (+)' : 'รุ่นปกติ'}
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 1360, width: '100%', margin: '0 auto', padding: '14px 18px 36px' }}>
        {/* School Icon Tabs (Hearthstone / LoR Style) */}
        <div className="school-tab-bar" role="tablist" aria-label="Magic Schools">
          <button
            role="tab"
            aria-selected={school === 'ALL'}
            className={`school-tab-btn ${school === 'ALL' ? 'is-active' : ''}`}
            onClick={() => {
              setSchool('ALL');
              setVisibleCount(PAGE_SIZE);
            }}
          >
            All (260)
          </button>
          {ALL_SCHOOLS.map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={school === s}
              className={`school-tab-btn ${school === s ? 'is-active' : ''}`}
              onClick={() => {
                setSchool(s);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <SchoolSigil school={s} size={15} />
              <span>{s}</span>
            </button>
          ))}
        </div>

        {/* Compact Mana Crystal + Rarity Gem + Search Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '10px 0 14px',
            borderBottom: '1px solid rgba(184, 148, 84, 0.22)',
            marginBottom: 18,
          }}
        >
          {/* Mana Crystal Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11.5, color: 'var(--parchment-dim)', marginRight: 2 }}>Mana:</span>
            {['ALL', '0', '1', '2', '3'].map((m) => (
              <button
                key={m}
                className={`g-btn ${manaCost === m ? 'g-btn-gold' : ''}`}
                style={{ minHeight: 30, minWidth: 34, padding: '2px 8px', fontSize: 12 }}
                onClick={() => {
                  setManaCost(m);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                {m === 'ALL' ? 'All' : m}
              </button>
            ))}

            <span style={{ fontSize: 11.5, color: 'var(--parchment-dim)', marginLeft: 8, marginRight: 2 }}>
              Rarity:
            </span>
            <button
              className={`g-btn ${rarity === 'ALL' ? 'g-btn-gold' : ''}`}
              style={{ minHeight: 30, padding: '2px 9px', fontSize: 12 }}
              onClick={() => {
                setRarity('ALL');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              All
            </button>
            {ALL_RARITIES.map((r) => (
              <button
                key={r}
                className={`g-btn ${rarity === r ? 'g-btn-gold' : ''}`}
                style={{ minHeight: 30, padding: '2px 9px', fontSize: 12 }}
                onClick={() => {
                  setRarity(r);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                <span className="g-rarity-gem" style={{ background: RARITY_THEMES[r].gemColor }} />
                {r}
              </button>
            ))}
          </div>

          {/* Search & Advanced Filters Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input
              className="g-input"
              style={{ width: 210, minHeight: 32 }}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="ค้นหาชื่อ, ID, Effect..."
            />
            <button
              className={`g-btn ${showAdvanced ? 'g-btn-gold' : ''}`}
              style={{ minHeight: 32, padding: '3px 10px', fontSize: 12 }}
              onClick={() => setShowAdvanced((v) => !v)}
            >
              Advanced Filters
            </button>
          </div>
        </div>

        {/* Collapsible Advanced Filters (Card Type & Keyword) */}
        {showAdvanced && (
          <div
            className="grimoire-panel"
            style={{
              padding: 12,
              marginBottom: 18,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              alignItems: 'center',
            }}
          >
            <select
              className="g-select"
              value={cardType}
              onChange={(e) => {
                setCardType(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <option value="ALL">All Card Types</option>
              {ALL_CARD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              className="g-select"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <option value="ALL">All Keywords (34)</option>
              {ALL_GDD_KEYWORDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <button
              className="g-btn"
              style={{ minHeight: 32, fontSize: 12 }}
              onClick={() => {
                setSearch('');
                setSchool('ALL');
                setRarity('ALL');
                setManaCost('ALL');
                setCardType('ALL');
                setKeyword('ALL');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              รีเซ็ตตัวกรองทั้งหมด
            </button>
          </div>
        )}

        {/* Visual Card Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(198px, 1fr))',
            gap: 18,
            justifyItems: 'center',
          }}
        >
          {shownCards.map((card) => (
            <div
              key={card.cardId}
              style={{ transition: 'transform 140ms ease' }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
            >
              <GrimoireCard
                card={card}
                upgraded={previewUpgraded}
                onClick={() => {
                  setSelectedCard(card);
                  setModalUpgraded(previewUpgraded);
                }}
              />
            </div>
          ))}
        </div>

        {visibleCount < filtered.length && (
          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <button
              className="g-btn g-btn-gold"
              onClick={() => setVisibleCount((c) => Math.min(filtered.length, c + PAGE_SIZE))}
            >
              แสดงการ์ดเพิ่ม ({shownCards.length} / {filtered.length})
            </button>
          </div>
        )}
      </main>

      {/* Card Detail & Normal/Upgraded Comparison Modal */}
      {selectedCard && (
        <ModalFrame
          title={`${selectedCard.name}${modalUpgraded ? ' +' : ''}`}
          subtitle={`${selectedCard.cardId} • ${selectedCard.school} • ${selectedCard.rarity}`}
          onClose={() => setSelectedCard(null)}
          maxWidth={700}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22, alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <GrimoireCard card={selectedCard} upgraded={modalUpgraded} size="lg" />
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`g-btn ${!modalUpgraded ? 'g-btn-gold' : ''}`}
                  style={{ minHeight: 32, fontSize: 12 }}
                  onClick={() => setModalUpgraded(false)}
                >
                  Normal
                </button>
                <button
                  className={`g-btn ${modalUpgraded ? 'g-btn-gold' : ''}`}
                  style={{ minHeight: 32, fontSize: 12 }}
                  onClick={() => setModalUpgraded(true)}
                >
                  Upgraded (+)
                </button>
              </div>
            </div>

            <div style={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="grimoire-panel" style={{ padding: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--parchment-dim)', marginBottom: 4 }}>
                  NORMAL EFFECT
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>{selectedCard.effect}</div>
              </div>

              <div className="grimoire-panel" style={{ padding: 12, borderColor: 'var(--gold-antique)' }}>
                <div style={{ fontSize: 11, color: 'var(--gold-burnished)', marginBottom: 4 }}>
                  UPGRADED EFFECT (+)
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.5, color: '#fef3c7' }}>
                  {selectedCard.upgradedEffect}
                </div>
              </div>

              <div style={{ fontSize: 13, color: 'var(--parchment-mid)' }}>
                <strong>Target:</strong> {selectedCard.targetText}
                <br />
                <strong>Synergy:</strong> {selectedCard.synergy}
              </div>

              {selectedCard.keywords.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {selectedCard.keywords.map((kw) => (
                    <KeywordBadge key={kw} keyword={kw} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </ModalFrame>
      )}
    </div>
  );
}
