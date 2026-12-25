export type ClueId = 'star-path' | 'memory-reflection';
export type DiscoveryProgress = { version: 1; clues: ClueId[]; puzzleSolved: boolean };
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Listener = (progress: DiscoveryProgress) => void;

const STORAGE_KEY = 'aurora.discovery.progress.v1';
const VERSION = 1;
const CLUE_IDS: ClueId[] = ['star-path', 'memory-reflection'];
const EMPTY: DiscoveryProgress = { version: VERSION, clues: [], puzzleSolved: false };
let volatileProgress: DiscoveryProgress = EMPTY;
const listeners = new Set<Listener>();

function isClueId(value: unknown): value is ClueId { return typeof value === 'string' && CLUE_IDS.includes(value as ClueId); }

export function validateDiscoveryProgress(value: unknown): DiscoveryProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...EMPTY, clues: [] };
  const candidate = value as Record<string, unknown>;
  if (candidate.version !== VERSION || !Array.isArray(candidate.clues) || typeof candidate.puzzleSolved !== 'boolean') return { ...EMPTY, clues: [] };
  return { version: VERSION, clues: [...new Set(candidate.clues.filter(isClueId))], puzzleSolved: candidate.puzzleSolved };
}

export function readDiscoveryProgress(storage?: StorageLike): DiscoveryProgress {
  try {
    const source = storage ?? window.localStorage;
    const raw = source.getItem(STORAGE_KEY);
    if (raw === null) return storage ? { ...EMPTY, clues: [] } : volatileProgress;
    let value: unknown;
    try { value = JSON.parse(raw); } catch {
      if (!storage) volatileProgress = { ...EMPTY, clues: [] };
      return { ...EMPTY, clues: [] };
    }
    const parsed = validateDiscoveryProgress(value);
    if (!storage) volatileProgress = parsed;
    return parsed;
  } catch { return volatileProgress; }
}

function publish(progress: DiscoveryProgress, storage?: StorageLike): DiscoveryProgress {
  volatileProgress = progress;
  try { (storage ?? window.localStorage).setItem(STORAGE_KEY, JSON.stringify(progress)); } catch { /* Discovery remains available for this tab's session. */ }
  if (!storage) listeners.forEach(listener => listener(progress));
  return progress;
}

export function discoverClue(id: ClueId, storage?: StorageLike): { progress: DiscoveryProgress; newlyDiscovered: boolean } {
  const current = readDiscoveryProgress(storage);
  if (current.clues.includes(id)) return { progress: current, newlyDiscovered: false };
  return { progress: publish({ ...current, clues: [...current.clues, id] }, storage), newlyDiscovered: true };
}

export function markPuzzleSolved(storage?: StorageLike): DiscoveryProgress {
  const current = readDiscoveryProgress(storage);
  if (current.puzzleSolved || !CLUE_IDS.every(id => current.clues.includes(id))) return current;
  return publish({ ...current, puzzleSolved: true }, storage);
}

function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  volatileProgress = event.newValue ? validateDiscoveryProgress(safeParse(event.newValue)) : { ...EMPTY, clues: [] };
  listeners.forEach(listener => listener(volatileProgress));
}
function safeParse(raw: string): unknown { try { return JSON.parse(raw); } catch { return null; } }

export function subscribeDiscoveryProgress(listener: Listener): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', handleStorage);
  };
}

/** Test helper: clears discovery progress only; game records use their own storage keys. */
export function resetDiscoveryProgressForTests(storage?: StorageLike): void {
  volatileProgress = { ...EMPTY, clues: [] };
  try { (storage ?? window.localStorage).removeItem(STORAGE_KEY); } catch { /* Tests may use an unavailable-storage stub. */ }
  if (!storage) listeners.forEach(listener => listener(volatileProgress));
}
