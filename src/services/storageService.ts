import { DEFAULT_SIMULATOR_STATE } from '../config/catalog';
import type { SimulatorState } from '../types/simulator';

const ACTIVE_STATE_KEY = 'gabinete_luciano_state_v1';
const SNAPSHOTS_KEY = 'gabinete_luciano_snapshots_v1';

export interface SavedSnapshot {
  id: string;
  name: string;
  savedAt: string;
  state: SimulatorState;
}

function mergeWithDefaults(partial: Partial<SimulatorState>): SimulatorState {
  return {
    materials: {
      ...DEFAULT_SIMULATOR_STATE.materials,
      ...(partial.materials ?? {}),
    },
    lighting: {
      ...DEFAULT_SIMULATOR_STATE.lighting,
      ...(partial.lighting ?? {}),
    },
    furniture: {
      ...DEFAULT_SIMULATOR_STATE.furniture,
      ...(partial.furniture ?? {}),
    },
    cameraPreset: partial.cameraPreset ?? DEFAULT_SIMULATOR_STATE.cameraPreset,
    navigationMode: partial.navigationMode ?? DEFAULT_SIMULATOR_STATE.navigationMode,
    gyroEnabled: false, // Always start gyro off until user taps to enable/grant permission
  };
}

export function loadSavedSimulatorState(): SimulatorState {
  try {
    const raw = localStorage.getItem(ACTIVE_STATE_KEY);
    if (!raw) return structuredClone(DEFAULT_SIMULATOR_STATE);
    const parsed = JSON.parse(raw) as Partial<SimulatorState>;
    return mergeWithDefaults(parsed);
  } catch {
    return structuredClone(DEFAULT_SIMULATOR_STATE);
  }
}

export function saveSimulatorState(state: SimulatorState): void {
  try {
    localStorage.setItem(ACTIVE_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function loadSavedSnapshots(): SavedSnapshot[] {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectSnapshot(name: string, state: SimulatorState): SavedSnapshot[] {
  const existing = loadSavedSnapshots();
  const snapshot: SavedSnapshot = {
    id: `${Date.now()}`,
    name: name.trim() || `Cenário ${existing.length + 1}`,
    savedAt: new Date().toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
    state: structuredClone(state),
  };
  const updated = [snapshot, ...existing].slice(0, 6);
  try {
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors
  }
  return updated;
}

export function deleteProjectSnapshot(id: string): SavedSnapshot[] {
  const updated = loadSavedSnapshots().filter((s) => s.id !== id);
  try {
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors
  }
  return updated;
}
