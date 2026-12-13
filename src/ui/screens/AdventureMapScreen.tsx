import { ENEMY_TEMPLATES } from '../../engine/enemies.ts';
import { getRelicDef } from '../../engine/relics.ts';
import { getAvailableNextNodes } from '../../engine/run.ts';
import type { MapNode, RoomType, RunState } from '../../engine/types.ts';
import { InfoTooltip } from '../components/KeywordTooltip.tsx';

interface AdventureMapScreenProps {
  run: RunState;
  onSelectNode: (nodeId: string) => void;
  onOpenDeckViewer: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onReturnMenu: () => void;
}

const ACT_LOCATIONS: Record<1 | 2 | 3, { name: string; subtitle: string; bg: string }> = {
  1: {
    name: 'Mossbound Cloister',
    subtitle: 'ระเบียงคัมภีร์โบราณและหอศิลาชั้นล่าง',
    bg: '/art/bg-act1.jpg',
  },
  2: {
    name: 'Sunken Scriptorium',
    subtitle: 'ห้องคัดลอกอักขระต้องห้ามและคลังหมึกดำ',
    bg: '/art/bg-act2.jpg',
  },
  3: {
    name: 'Astral Sanctum',
    subtitle: 'หอคัมภีร์ชั้นยอดแห่งผนึกดาราจักร',
    bg: '/art/bg-act3.jpg',
  },
};

const ROOM_META: Record<
  RoomType,
  { label: string; sealBg: string; accent: string; ring: string }
> = {
  Normal: { label: 'Normal', sealBg: '#1c1a24', accent: '#eadcc0', ring: '#8a7a5c' },
  Elite: { label: 'Elite', sealBg: '#2a1d14', accent: '#f3d796', ring: '#b69357' },
  Shop: { label: 'Shop', sealBg: '#192233', accent: '#93c5fd', ring: '#5b82b8' },
  Encounter: { label: 'Encounter', sealBg: '#231b30', accent: '#d8b4fe', ring: '#8e6ab8' },
  Rest: { label: 'Rest Site', sealBg: '#16261e', accent: '#6ee7b7', ring: '#4a9b76' },
  Boss: { label: 'Boss', sealBg: '#361319', accent: '#fca5a5', ring: '#b69357' },
};

function RoomSealIcon({ type, completed }: { type: RoomType; completed: boolean }) {
  if (completed) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 13l4 4L19 7"
          fill="none"
          stroke="#b69357"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  switch (type) {
    case 'Normal':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 19L19 5M14 5h5v5M5 5l14 14M10 19H5v-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'Elite':
      return (
        <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 17l2-9 6 4 6-4 2 9H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="6" r="1.6" fill="currentColor" />
        </svg>
      );
    case 'Shop':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v16M6 8h12M7 8l-2 6h4L7 8zm10 0l-2 6h4l-2-6zM8 20h8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'Encounter':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="2.6" fill="currentColor" />
        </svg>
      );
    case 'Rest':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4c2.5 3 4 5.2 4 8a4 4 0 1 1-8 0c0-2.8 1.5-5 4-8z" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7 19h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'Boss':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="12,3 19,8 17,19 12,21 7,19 5,8" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="9.5" cy="11.5" r="1.4" fill="currentColor" />
          <circle cx="14.5" cy="11.5" r="1.4" fill="currentColor" />
          <path d="M9.5 16h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function AdventureMapScreen({
  run,
  onSelectNode,
  onOpenDeckViewer,
  onOpenHowToPlay,
  onOpenSettings,
  onReturnMenu,
}: AdventureMapScreenProps) {
  const availableIds = new Set(getAvailableNextNodes(run).map((n) => n.nodeId));
  const actNodes = run.mapNodes.filter((n) => n.act === run.act);
  const stages: MapNode[][] = [1, 2, 3, 4, 5, 6, 7, 8].map((s) =>
    actNodes.filter((n) => n.stage === s).sort((a, b) => a.indexInStage - b.indexInStage),
  );

  // Compact 880 x 390 Gothic Folio coordinate grid so 915px+ fits cleanly without scrolling
  const CANVAS_W = 880;
  const CANVAS_H = 390;
  const coords = new Map<string, { x: number; y: number }>();
  stages.forEach((stageNodes, sIdx) => {
    const x = 62 + sIdx * 108;
    const count = stageNodes.length;
    stageNodes.forEach((node, nIdx) => {
      const y = count === 1 ? 195 : 88 + (nIdx * 214) / (count - 1);
      coords.set(node.nodeId, { x, y });
    });
  });

  const bossName = ENEMY_TEMPLATES[run.actBossId[run.act]]?.name ?? 'Unknown Boss';
  const loc = ACT_LOCATIONS[run.act];

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        backgroundColor: '#0e0c12',
        backgroundImage: `url('${loc.bg}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Atmospheric Library Dusk Scrim */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(22, 20, 27, 0.78) 0%, rgba(12, 11, 16, 0.96) 80%)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Gothic Leather Rail */}
      <header className="run-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              color: 'var(--gold-burnished)',
              fontSize: 14.5,
              letterSpacing: '0.06em',
            }}
          >
            Act {run.act} • {loc.name}
          </span>
          <span className="hud-pill" style={{ color: '#fca5a5' }}>
            HP {run.hp}/{run.maxHp}
          </span>
          <span className="hud-pill" style={{ color: '#eadcc0' }}>
            Gold <strong style={{ color: '#d5b87e' }}>{run.gold}</strong>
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
                <span className="hud-pill" style={{ fontSize: 11, color: 'var(--gold-burnished)', cursor: 'help' }}>
                  ◆ {rel?.name ?? rid}
                </span>
              </InfoTooltip>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="g-btn g-btn-gold" style={{ minHeight: 32, fontSize: 12 }} onClick={onOpenDeckViewer}>
            Run Deck ({run.deck.length})
          </button>
          <button className="g-btn g-btn-arcane" style={{ minHeight: 32, fontSize: 12 }} onClick={onOpenHowToPlay}>
            ? How to Play
          </button>
          <button className="g-btn" style={{ minHeight: 32, fontSize: 12 }} onClick={onOpenSettings}>
            Settings
          </button>
          <button className="g-btn" style={{ minHeight: 32, fontSize: 12 }} onClick={onReturnMenu}>
            Main Menu
          </button>
        </div>
      </header>

      {/* Open Illuminated Grimoire Folio */}
      <main
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          maxWidth: 1020,
          width: '100%',
          margin: '0 auto',
          padding: '20px 16px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          justifyContent: 'center',
        }}
      >
        {/* Folio Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 11,
                letterSpacing: '0.22em',
                color: 'var(--gold-antique)',
                textTransform: 'uppercase',
              }}
            >
              Illuminated Folio • Act {run.act}
            </div>
            <h2
              style={{
                margin: '2px 0 0',
                fontFamily: 'var(--font-display)',
                color: 'var(--parchment-light)',
                fontSize: 25,
                letterSpacing: '0.04em',
              }}
            >
              เส้นทางแห่ง{loc.name}
            </h2>
            <div style={{ fontSize: 12.5, color: 'var(--parchment-muted)', marginTop: 3 }}>
              {loc.subtitle} • บอสประจำ Act: <strong style={{ color: '#fca5a5' }}>{bossName}</strong>
            </div>
          </div>

          {/* Seal Legend */}
          <div
            style={{
              display: 'flex',
              gap: 10,
              flexWrap: 'wrap',
              fontSize: 11.5,
              padding: '5px 10px',
              background: 'rgba(22, 20, 27, 0.84)',
              border: '1px solid rgba(182, 147, 87, 0.35)',
              borderRadius: 2,
            }}
          >
            {(Object.entries(ROOM_META) as Array<[RoomType, (typeof ROOM_META)[RoomType]]>).map(
              ([type, meta]) => (
                <span key={type} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: meta.accent }}>
                  <span style={{ display: 'inline-flex', transform: 'scale(0.76)' }}>
                    <RoomSealIcon type={type} completed={false} />
                  </span>
                  {meta.label}
                </span>
              ),
            )}
          </div>
        </div>

        {/* Illuminated Manuscript Map Spread */}
        <div
          className="grimoire-panel grimoire-folio-corners"
          style={{
            padding: '16px 14px 18px',
            overflowX: 'auto',
            background:
              'linear-gradient(90deg, rgba(22, 20, 27, 0.98) 0%, rgba(39, 50, 74, 0.32) 24%, rgba(16, 14, 21, 0.98) 50%, rgba(39, 50, 74, 0.32) 76%, rgba(22, 20, 27, 0.98) 100%)',
          }}
        >
          <div style={{ position: 'relative', width: CANVAS_W, height: CANVAS_H, margin: '0 auto' }}>
            {/* Book Spine Center Shadow & Illuminated Margin Rules */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: '50%',
                width: 44,
                transform: 'translateX(-50%)',
                background: 'linear-gradient(90deg, transparent, rgba(0,0,0,0.52) 50%, transparent)',
                pointerEvents: 'none',
              }}
            />

            {/* Connecting Ink Routes SVG */}
            <svg
              viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
              width={CANVAS_W}
              height={CANVAS_H}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
              aria-hidden="true"
            >
              {/* Faint Illuminated Border Rule inside Folio */}
              <rect
                x="8"
                y="26"
                width={CANVAS_W - 16}
                height={CANVAS_H - 34}
                fill="none"
                stroke="rgba(182, 147, 87, 0.22)"
                strokeWidth="1"
              />

              {actNodes.map((node) => {
                const from = coords.get(node.nodeId);
                if (!from) return null;
                return node.nextNodeIds.map((nextId) => {
                  const to = coords.get(nextId);
                  if (!to) return null;
                  const isActivePath =
                    node.nodeId === run.currentNodeId && availableIds.has(nextId);
                  const isDonePath =
                    node.completed && actNodes.find((x) => x.nodeId === nextId)?.completed;
                  return (
                    <path
                      key={`${node.nodeId}-${nextId}`}
                      d={`M ${from.x} ${from.y} C ${(from.x + to.x) / 2} ${from.y}, ${(from.x + to.x) / 2} ${to.y}, ${to.x} ${to.y}`}
                      fill="none"
                      stroke={
                        isActivePath
                          ? '#eadcc0'
                          : isDonePath
                            ? '#b69357'
                            : 'rgba(130, 145, 178, 0.24)'
                      }
                      strokeWidth={isActivePath ? 2.8 : isDonePath ? 2.2 : 1.4}
                      strokeDasharray={isActivePath || isDonePath ? 'none' : '4 5'}
                    />
                  );
                });
              })}
            </svg>

            {/* Roman/Stage Folio Columns */}
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s, idx) => (
              <div
                key={s}
                style={{
                  position: 'absolute',
                  left: 62 + idx * 108 - 30,
                  top: 4,
                  width: 60,
                  textAlign: 'center',
                  fontFamily: 'var(--font-display)',
                  fontSize: 10.5,
                  letterSpacing: '0.08em',
                  color: s === run.stage + 1 ? 'var(--gold-burnished)' : 'var(--parchment-dim)',
                }}
              >
                ด่าน {s}
              </div>
            ))}

            {/* Embossed Wax & Brass Room Seals */}
            {actNodes.map((node) => {
              const pos = coords.get(node.nodeId);
              if (!pos) return null;
              const meta = ROOM_META[node.roomType];
              const isAvailable = availableIds.has(node.nodeId);
              const isCurrent = run.currentNodeId === node.nodeId;
              const isBoss = node.roomType === 'Boss';
              const sealSize = isBoss ? 58 : 48;
              const subLabel =
                node.roomType === 'Elite' && node.eliteTemplateId
                  ? ENEMY_TEMPLATES[node.eliteTemplateId]?.name
                  : isBoss
                    ? bossName
                    : meta.label;

              return (
                <div
                  key={node.nodeId}
                  style={{
                    position: 'absolute',
                    left: pos.x - 46,
                    top: pos.y - sealSize / 2,
                    width: 92,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <button
                    disabled={!isAvailable}
                    onClick={() => onSelectNode(node.nodeId)}
                    style={{
                      width: sealSize,
                      height: sealSize,
                      borderRadius: isBoss ? 6 : '50%',
                      border: isAvailable
                        ? '2px solid #eadcc0'
                        : isCurrent
                          ? '2px solid #b69357'
                          : node.completed
                            ? '1.5px solid #b69357'
                            : `1px solid ${meta.ring}`,
                      background: node.completed
                        ? 'radial-gradient(circle, #24212d 0%, #16141b 80%)'
                        : isAvailable
                          ? `radial-gradient(circle, #27324a 0%, ${meta.sealBg} 78%)`
                          : meta.sealBg,
                      color: node.completed
                        ? '#b69357'
                        : isAvailable
                          ? '#fff8e8'
                          : meta.accent,
                      opacity: isAvailable || isCurrent || node.completed ? 1 : 0.62,
                      boxShadow: isAvailable
                        ? '0 0 0 3px rgba(182, 147, 87, 0.34), 0 6px 14px rgba(0,0,0,0.8)'
                        : '0 4px 10px rgba(0,0,0,0.7)',
                      cursor: isAvailable ? 'pointer' : 'default',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'transform 140ms ease, border-color 140ms ease',
                    }}
                    title={`ด่าน ${node.stage}: ${subLabel}`}
                    aria-label={`ด่าน ${node.stage}: ${subLabel}${isAvailable ? ' (พร้อมเดินทาง)' : ''}`}
                  >
                    <RoomSealIcon type={node.roomType} completed={node.completed} />
                  </button>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: isAvailable ? 700 : 600,
                      lineHeight: 1.15,
                      textAlign: 'center',
                      color: isAvailable
                        ? '#eadcc0'
                        : node.completed
                          ? '#b69357'
                          : 'var(--parchment-muted)',
                      textShadow: '0 1px 4px rgba(0,0,0,0.95)',
                    }}
                  >
                    {subLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
