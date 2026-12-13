import { deserializeRunState, serializeRunState } from '../../engine/run.ts';
import type { RunState } from '../../engine/types.ts';

export type AnimationSpeed = 'normal' | 'fast' | 'instant';

export interface GameSettings {
  animationSpeed: AnimationSpeed;
  reducedMotion: boolean;
  screenShake: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  animationSpeed: 'normal',
  reducedMotion: false,
  screenShake: false,
};

const ACTIVE_RUN_KEY = 'grimoire_active_run_v1';
const SETTINGS_KEY = 'grimoire_settings_v1';
const TUTORIAL_STATUS_KEY = 'grimoire_tutorial_status_v1';

export type TutorialStatus = 'unseen' | 'completed' | 'skipped';

export function loadTutorialStatus(): TutorialStatus {
  const storage = getStorage();
  if (!storage) return 'unseen';
  try {
    const val = storage.getItem(TUTORIAL_STATUS_KEY);
    if (val === 'completed' || val === 'skipped') return val;
    return 'unseen';
  } catch {
    return 'unseen';
  }
}

export function saveTutorialStatus(status: TutorialStatus): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(TUTORIAL_STATUS_KEY, status);
  } catch {
    // ignore
  }
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveActiveRun(run: RunState | null): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (!run || run.status !== 'in_progress') {
      storage.removeItem(ACTIVE_RUN_KEY);
      return;
    }
    // Strip non-serializable pendingContinuation if present on activeCombat
    const safeRun: RunState = run.activeCombat
      ? {
          ...run,
          activeCombat: {
            ...run.activeCombat,
            pendingContinuation: undefined,
          },
        }
      : run;
    storage.setItem(ACTIVE_RUN_KEY, serializeRunState(safeRun));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveRun(): RunState | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(ACTIVE_RUN_KEY);
    if (!raw) return null;
    const parsed = deserializeRunState(raw);
    if (!parsed || !parsed.seed || !Array.isArray(parsed.deck)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hasSavedActiveRun(): boolean {
  return loadActiveRun() !== null;
}

export function clearActiveRun(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(ACTIVE_RUN_KEY);
  } catch {
    // ignore
  }
}

export function saveSettings(settings: GameSettings): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadSettings(): GameSettings {
  const storage = getStorage();
  if (!storage) return { ...DEFAULT_SETTINGS };
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      animationSpeed:
        parsed.animationSpeed === 'fast' || parsed.animationSpeed === 'instant'
          ? parsed.animationSpeed
          : 'normal',
      reducedMotion: Boolean(parsed.reducedMotion),
      screenShake: Boolean(parsed.screenShake),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
