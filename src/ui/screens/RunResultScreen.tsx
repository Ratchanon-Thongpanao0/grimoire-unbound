import { getRelicDef } from '../../engine/relics.ts';
import type { RunState, SealLevel } from '../../engine/types.ts';
import { GrimoireCard } from '../components/GrimoireCard.tsx';

interface RunResultScreenProps {
  run: RunState;
  onReplaySeed: (seed: string, seal: SealLevel) => void;
  onReturnMenu: () => void;
}

export function RunResultScreen({ run, onReplaySeed, onReturnMenu }: RunResultScreenProps) {
  const isVictory = run.status === 'victory';

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: '32px 16px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: isVictory
          ? 'radial-gradient(ellipse at 50% 20%, rgba(201, 166, 107, 0.25), transparent 55%), linear-gradient(180deg, #0b1020 0%, #141b2d 100%)'
          : 'radial-gradient(ellipse at 50% 20%, rgba(185, 28, 28, 0.25), transparent 55%), linear-gradient(180deg, #11090e 0%, #0b1020 100%)',
      }}
    >
      <div className="grimoire-panel" style={{ width: '100%', maxWidth: 960, padding: '28px 24px', textAlign: 'center' }}>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontSize: 40,
            color: isVictory ? 'var(--gold-bright)' : '#fca5a5',
            letterSpacing: '0.1em',
          }}
        >
          {isVictory ? 'VICTORY' : 'DEFEAT'}
        </h1>
        <p style={{ color: 'var(--parchment-muted)', fontSize: 15, margin: '8px 0 20px' }}>
          {isVictory
            ? 'คุณปิดผนึกบอสประจำหอคัมภีร์สำเร็จแล้ว!'
            : `การผจญภัยสิ้นสุดที่ Act ${run.act} ด่าน ${run.stage}`}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 22 }}>
          <span className="hud-pill">Seed: {run.seed}</span>
          <span className="hud-pill">Seal: {run.seal === 0 ? 'Expedition' : `Seal ${run.seal}`}</span>
          <span className="hud-pill">Deck: {run.deck.length} ใบ</span>
          <span className="hud-pill">Gold: {run.gold}</span>
          {run.relics.map((r) => (
            <span key={r} className="hud-pill" style={{ color: 'var(--gold-bright)' }}>
              ◆ {getRelicDef(r)?.name ?? r}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 26 }}>
          <button
            className="g-btn g-btn-gold"
            onClick={() => onReplaySeed(run.seed, run.seal)}
          >
            เล่น Seed เดิมซ้ำ
          </button>
          <button className="g-btn" onClick={onReturnMenu}>
            กลับสู่ Main Menu
          </button>
        </div>

        <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--gold-ancient)', marginBottom: 14 }}>
          Final Grimoire Deck ({run.deck.length} ใบ)
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
            gap: 12,
            justifyItems: 'center',
          }}
        >
          {run.deck.map((c) => (
            <GrimoireCard key={c.instanceId} card={c} size="sm" />
          ))}
        </div>
      </div>
    </div>
  );
}
