import type { Difficulty } from './gameEngine';

const STORAGE_KEY = 'aurora.memory-lane.records.v1';
export type PersonalRecord = { score: number; moves: number; seconds: number };
export type Records = Partial<Record<Difficulty, PersonalRecord>>;

export function validateRecords(value: unknown): Records {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Records = {};
  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    const record = (value as Record<string, unknown>)[difficulty];
    if (!record || typeof record !== 'object' || Array.isArray(record)) continue;
    const candidate = record as Record<string, unknown>;
    if ([candidate.score, candidate.moves, candidate.seconds].every(item => Number.isSafeInteger(item) && Number(item) >= 0)) {
      result[difficulty] = { score: Number(candidate.score), moves: Number(candidate.moves), seconds: Number(candidate.seconds) };
    }
  }
  return result;
}

export function readRecords(): Records {
  try { return validateRecords(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')); } catch { return {}; }
}

export function saveRecord(difficulty: Difficulty, next: PersonalRecord, current: Records = readRecords()): Records {
  const previous = current[difficulty];
  const isBetter = !previous || next.score > previous.score || (next.score === previous.score && next.seconds < previous.seconds);
  const result = isBetter ? { ...current, [difficulty]: next } : current;
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result)); } catch { /* Storage is optional; the round remains playable. */ }
  return result;
}
