import type { AnimationSpeed, GameSettings } from '../storage/runStorage.ts';
import { ModalFrame } from './KeywordTooltip.tsx';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onOpenHowToPlay?: () => void;
  onOpenDebugHarness: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onChange,
  onOpenHowToPlay,
  onOpenDebugHarness,
  onClose,
}: SettingsModalProps) {
  const speeds: Array<{ id: AnimationSpeed; label: string; desc: string }> = [
    { id: 'normal', label: 'Normal', desc: 'จังหวะมาตรฐาน (1x)' },
    { id: 'fast', label: 'Fast', desc: 'รวดเร็ว (2x)' },
    { id: 'instant', label: 'Instant', desc: 'แสดงผลทันที' },
  ];

  return (
    <ModalFrame
      title="Settings"
      subtitle="ตั้งค่าการแสดงผล แอนิเมชัน และเครื่องมือทดสอบ"
      onClose={onClose}
      maxWidth={520}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--gold-bright)' }}>
            Animation Speed
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {speeds.map((s) => (
              <button
                key={s.id}
                className={`g-btn ${settings.animationSpeed === s.id ? 'g-btn-gold' : ''}`}
                style={{ flexDirection: 'column', gap: 2, padding: '10px 8px' }}
                onClick={() => onChange({ ...settings, animationSpeed: s.id })}
              >
                <span>{s.label}</span>
                <span style={{ fontSize: 11, opacity: 0.8, fontWeight: 400 }}>{s.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 12px',
            borderRadius: 8,
            background: 'rgba(7, 11, 21, 0.55)',
            border: '1px solid rgba(201, 166, 107, 0.22)',
            cursor: 'pointer',
          }}
        >
          <div>
            <div style={{ fontWeight: 600 }}>Reduced Motion</div>
            <div style={{ fontSize: 12, color: 'var(--parchment-muted)' }}>
              ลดการเคลื่อนไหวของพื้นหลังและแอนิเมชันเพื่อความสบายตา
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => onChange({ ...settings, reducedMotion: e.target.checked })}
            style={{ width: 18, height: 18 }}
          />
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 12px',
            borderRadius: 8,
            background: 'rgba(7, 11, 21, 0.55)',
            border: '1px solid rgba(201, 166, 107, 0.22)',
            cursor: 'pointer',
          }}
        >
          <div>
            <div style={{ fontWeight: 600 }}>Screen Shake</div>
            <div style={{ fontSize: 12, color: 'var(--parchment-muted)' }}>
              สั่นหน้าจอเล็กน้อยเมื่อโจมตีหนักหรือบอสเข้าสู่ Phase II
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.screenShake}
            onChange={(e) => onChange({ ...settings, screenShake: e.target.checked })}
            style={{ width: 18, height: 18 }}
          />
        </label>

        {onOpenHowToPlay && (
          <button
            className="g-btn g-btn-arcane"
            onClick={() => {
              onClose();
              onOpenHowToPlay();
            }}
          >
            📖 How to Play (คู่มือการเล่น &amp; สารานุกรม Keyword)
          </button>
        )}

        <details
          style={{
            paddingTop: 12,
            borderTop: '1px solid rgba(201, 166, 107, 0.2)',
          }}
        >
          <summary
            style={{
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--parchment-muted)',
              userSelect: 'none',
            }}
          >
            Developer Mode
          </summary>
          <div
            style={{
              marginTop: 10,
              padding: '10px 12px',
              borderRadius: 6,
              background: 'rgba(7, 11, 21, 0.55)',
              border: '1px solid rgba(201, 166, 107, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--parchment-muted)' }}>
              เปิด Local Test Harness สำหรับทดสอบการ์ด 260 ใบ, Combat Engine และ Reward Engine
            </div>
            <button
              className="g-btn"
              style={{ flexShrink: 0 }}
              onClick={() => {
                onClose();
                onOpenDebugHarness();
              }}
            >
              Test Harness
            </button>
          </div>
        </details>
      </div>
    </ModalFrame>
  );
}
