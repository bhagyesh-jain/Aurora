import { beforeEach, describe, expect, it, vi } from 'vitest';
import { discoverClue, markPuzzleSolved, readDiscoveryProgress, resetDiscoveryProgressForTests, subscribeDiscoveryProgress, validateDiscoveryProgress } from './progress';

function makeStorage(seed: Record<string, string> = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    values,
  };
}

beforeEach(() => resetDiscoveryProgressForTests());

describe('discovery progress', () => {
  it('starts empty and validates versioned clue progress', () => {
    expect(readDiscoveryProgress(makeStorage())).toEqual({ version: 1, clues: [], puzzleSolved: false });
    expect(validateDiscoveryProgress({ version: 1, clues: ['star-path', 'star-path', 'invalid'], puzzleSolved: false })).toEqual({ version: 1, clues: ['star-path'], puzzleSolved: false });
    expect(validateDiscoveryProgress({ version: 9, clues: ['memory-reflection'], puzzleSolved: true })).toEqual({ version: 1, clues: [], puzzleSolved: false });
  });

  it('records clues once and restores valid progress from storage', () => {
    const storage = makeStorage();
    expect(markPuzzleSolved(storage).puzzleSolved).toBe(false);
    expect(discoverClue('star-path', storage).newlyDiscovered).toBe(true);
    expect(discoverClue('star-path', storage).newlyDiscovered).toBe(false);
    expect(discoverClue('memory-reflection', storage).progress.clues).toEqual(['star-path', 'memory-reflection']);
    expect(readDiscoveryProgress(storage).clues).toHaveLength(2);
    expect(markPuzzleSolved(storage).puzzleSolved).toBe(true);
  });

  it('handles corrupt and unavailable storage without duplicate awards', () => {
    const malformed = makeStorage({ 'aurora.discovery.progress.v1': '{broken' });
    expect(readDiscoveryProgress(malformed).clues).toEqual([]);
    const unavailable = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(discoverClue('star-path', unavailable).newlyDiscovered).toBe(true);
    expect(discoverClue('star-path', unavailable).newlyDiscovered).toBe(false);
  });

  it('test reset clears discovery only and not either game personal record', () => {
    const storage = makeStorage({ 'aurora.memory-lane.records.v1': '{"easy":{"score":400}}' });
    discoverClue('star-path', storage);
    resetDiscoveryProgressForTests(storage);
    expect(readDiscoveryProgress(storage).clues).toEqual([]);
    expect(storage.values.has('aurora.memory-lane.records.v1')).toBe(true);
  });

  it('notifies subscribers of cross-tab storage updates and removes the listener', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeDiscoveryProgress(listener);
    window.dispatchEvent(new StorageEvent('storage', { key: 'aurora.discovery.progress.v1', newValue: JSON.stringify({ version: 1, clues: ['star-path'], puzzleSolved: false }) }));
    expect(listener).toHaveBeenCalledWith({ version: 1, clues: ['star-path'], puzzleSolved: false });
    unsubscribe();
  });
});
