import { ENEMY_TEMPLATES } from '../../engine/enemies.ts';
import { getRelicDef } from '../../engine/relics.ts';
import { getAvailableNextNodes } from '../../engine/run.ts';
import type { MapNode, RoomType, RunState } from '../../engine/types.ts';
import { InfoTooltip } from '../components/KeywordTooltip.tsx';

interface AdventureMapScreenProps {
  run: RunState;
  onSelectNode: (nodeId: string) => void;
  onOpenDeckViewer: () => void;
  onOpenSettings: () => void;
  onReturnMenu: () => void;
}

const ROOM_META: Record<RoomType, { label: string; color: string; symbol: string }> = {
  Normal: { label: 'Normal', color: '#94a3b8', symbol: '⚔' },
  Elite: { label: 'Elite', color: '#f59e0b', symbol: '♛' },
  Shop: { label: 'Shop', color: '#38bdf8', symbol: '◈' },
  Encounter: { label: 'Encounter', color: '#c084fc', symbol: '?' },
  Rest: { label: 'Rest Site', color: '#34d399', symbol: '✦' },
  Boss: { label: 'Boss', color: '#ef4444', symbol: '❖' },
};

export function AdventureMapScreen({
  run,
  onSelectNode,
  onOpenDeckViewer,
  onOpenSettings,
  onReturnMenu,
}: AdventureMapScreenProps) {
  const availableIds = new Set(getAvailableNextNodes(run).map((n) => n.nodeId));
  const actNodes = run.mapNodes.filter((n) => n.act === run.act);
  const stages: MapNode[][] = [1, 2, 3, 4, 5, 6, 7, 8].map((s) =>
    actNodes.filter((n) => n.stage === s).sort((a, b) => a.indexInStage - b.indexInStage),
  );

  // Compute SVG coordinates in a 1080 x 420 canvas
  const coords = new Map<string, { x: number; y: number }>();
  stages.forEach((stageNodes, sIdx) => {
    const x = 76 + sIdx * 132;
    const count = stageNodes.length;
    stageNodes.forEach((node, nIdx) => {
      const y = count === 1 ? 210 : 95 + (nIdx * 230) / (count - 1);
      coords.set(node.nodeId, { x, y });
    });
  });

  const bossName = ENEMY_TEMPLATES[run.actBossId[run.act]]?.name ?? 'Unknown Boss';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background:
          'radial-gradient(ellipse at 50% 15%, rgba(201, 166, 107, 0.14), transparent 55%), linear-gradient(180deg, #090e1c 0%, #10172b 55%, #070b15 100%)',
      }}
    >
      {/* Top Adventure Bar */}
      <header className="run-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              color: 'var(--gold-bright)',
              fontSize: 15,
            }}
          >
            Act {run.act} — Tower Map
          </span>
          <span className="hud-pill" style={{ color: '#fca5a5' }}>
            HP {run.hp}/{run.maxHp}
          </span>
          <span className="hud-pill" style={{ color: '#fde68a' }}>
            Gold {run.gold}
          </span>
          <span className="hud-pill" style={{ fontSize: 11.5, color: 'var(--parchment-muted)' }}>
            Seed: {run.seed}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {run.relics.map((rid) => {
            const rel = getRelicDef(rid);
            return (
              <InfoTooltip key={rid} title={rel?.name ?? rid} description={rel?.effect ?? ''}>
                <span className="hud-pill" style={{ fontSize: 11, color: 'var(--gold-bright)' }}>
                  ◆ {rel?.name ?? rid}
                </span>
              </InfoTooltip>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="g-btn g-btn-gold" style={{ minHeight: 34, fontSize: 12 }} onClick={onOpenDeckViewer}>
            Run Deck ({run.deck.length})
          </button>
          <button className="g-btn" style={{ minHeight: 34, fontSize: 12 }} onClick={onOpenSettings}>
            Settings
          </button>
          <button className="g-btn" style={{ minHeight: 34, fontSize: 12 }} onClick={onReturnMenu}>
            Main Menu
          </button>
        </div>
      </header>

      {/* Map Body */}
      <main
        style={{
          flex: 1,
          maxWidth: 1220,
          width: '100%',
          margin: '0 auto',
          padding: '24px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          justifyContent: 'center',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                color: 'var(--gold-bright)',
                fontSize: 26,
              }}
            >
              เส้นทางแห่งหอคัมภีร์ — Act {run.act}
            </h2>
            <div style={{ fontSize: 13, color: 'var(--parchment-muted)', marginTop: 4 }}>
              บอสประจำ Act: <strong style={{ color: '#fca5a5' }}>{bossName}</strong> • เลือกจุดที่เรืองแสงเพื่อเดินทางต่อ
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12 }}>
            {Object.entries(ROOM_META).map(([type, meta]) => (
              <span key={type} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: meta.color }}>
                <span>{meta.symbol}</span> {meta.label}
              </span>
            ))}
          </div>
        </div>

        {/* Fantasy Map Parchment Frame */}
        <div
          className="grimoire-panel"
          style={{
            padding: '18px 14px',
            overflowX: 'auto',
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(201, 166, 107, 0.08), transparent 72%), linear-gradient(180deg, rgba(20, 27, 45, 0.96), rgba(10, 14, 26, 0.98))',
          }}
        >
          <div style={{ position: 'relative', width: 1080, height: 420, margin: '0 auto' }}>
            {/* Connecting Paths SVG */}
            <svg
              viewBox="0 0 1080 420"
              width="1080"
              height="420"
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
              aria-hidden="true"
            >
              {actNodes.map((node) => {
                const from = coords.get(node.nodeId);
                if (!from) return null;
                return node.nextNodeIds.map((nextId) => {
                  const to = coords.get(nextId);
                  if (!to) return null;
                  const isActivePath =
                    node.nodeId === run.currentNodeId && availableIds.has(nextId);
                  const isDonePath = node.completed && actNodes.find((x) => x.nodeId === nextId)?.completed;
                  return (
                    <path
                      key={`${node.nodeId}-${nextId}`}
                      d={`M ${from.x} ${from.y} C ${(from.x + to.x) / 2} ${from.y}, ${(from.x + to.x) / 2} ${to.y}, ${to.x} ${to.y}`}
                      fill="none"
                      stroke={
                        isActivePath
                          ? '#fde68a'
                          : isDonePath
                            ? '#10b981'
                            : 'rgba(201, 166, 107, 0.28)'
                      }
                      strokeWidth={isActivePath ? 3 : 1.8}
                      strokeDasharray={isActivePath ? 'none' : '5 5'}
                    />
                  );
                });
              })}
            </svg>

            {/* Stage Column Labels */}
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s, idx) => (
              <div
                key={s}
                style={{
                  position: 'absolute',
                  left: 76 + idx * 132 - 28,
                  top: 10,
                  width: 56,
                  textAlign: 'center',
                  fontFamily: 'var(--font-display)',
                  fontSize: 11,
                  color: s === run.stage + 1 ? 'var(--gold-bright)' : 'var(--parchment-dim)',
                }}
              >
                ด่าน {s}
              </div>
            ))}

            {/* Interactive Map Nodes */}
            {actNodes.map((node) => {
              const pos = coords.get(node.nodeId);
              if (!pos) return null;
              const meta = ROOM_META[node.roomType];
              const isAvailable = availableIds.has(node.nodeId);
              const isCurrent = run.currentNodeId === node.nodeId;
              const subLabel =
                node.roomType === 'Elite' && node.eliteTemplateId
                  ? ENEMY_TEMPLATES[node.eliteTemplateId]?.name
                  : node.roomType === 'Boss'
                    ? bossName
                    : meta.label;

              return (
                <button
                  key={node.nodeId}
                  disabled={!isAvailable}
                  onClick={() => onSelectNode(node.nodeId)}
                  style={{
                    position: 'absolute',
                    left: pos.x - 36,
                    top: pos.y - 36,
                    width: 72,
                    height: 72,
                    borderRadius: node.roomType === 'Boss' ? 14 : '50%',
                    border: isAvailable
                      ? '2.5px solid #fde68a'
                      : isCurrent
                        ? '2px solid #8b5cf6'
                        : node.completed
                          ? '2px solid #10b981'
                          : '1.5px solid rgba(201, 166, 107, 0.3)',
                    background: node.completed
                      ? 'radial-gradient(circle, rgba(16, 185, 129, 0.25), #0b141a 75%)'
                      : isAvailable
                        ? `radial-gradient(circle, color-mix(in srgb, ${meta.color} 35%, #161d31), #0b1020 75%)`
                        : 'rgba(11, 16, 32, 0.85)',
                    color: node.completed ? '#a7f3d0' : isAvailable ? '#fff8e7' : 'var(--parchment-dim)',
                    cursor: isAvailable ? 'pointer' : 'default',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                    padding: 4,
                    animation: isAvailable ? 'nodePulse 2s ease-in-out infinite' : 'none',
                    transition: 'transform 140ms ease',
                  }}
                  title={`Stage ${node.stage}: ${subLabel}`}
                >
                  <span style={{ fontSize: node.roomType === 'Boss' ? 22 : 18, color: meta.color }}>
                    {node.completed ? '✓' : meta.symbol}
                  </span>
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      lineHeight: 1.1,
                      textAlign: 'center',
                      maxWidth: 64,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {subLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
