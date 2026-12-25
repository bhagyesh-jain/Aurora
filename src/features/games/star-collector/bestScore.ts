import { STAR_GOAL } from './gameEngine';

const STORAGE_KEY = 'aurora.star-collector.best.v1';
const VERSION = 1;
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function getStorage(storage?: StorageLike): StorageLike {
  if (storage) return storage;
  return window.localStorage;
}

function isScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= STAR_GOAL;
}

export function readBestScore(storage?: StorageLike): number {
  try {
    const raw = getStorage(storage).getItem(STORAGE_KEY);
    if (!raw) return 0;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('version' in value) || !('score' in value)) return 0;
    const record = value as { version: unknown; score: unknown };
    return record.version === VERSION && isScore(record.score) ? record.score : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number, currentBest: number, storage?: StorageLike): number {
  const safeBest = isScore(currentBest) ? currentBest : 0;
  if (!isScore(score)) return safeBest;
  const best = Math.max(safeBest, readBestScore(storage), score);
  try {
    getStorage(storage).setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, score: best }));
  } catch {
    // The current session remains playable even if browser storage is unavailable.
  }
  return best;
}
