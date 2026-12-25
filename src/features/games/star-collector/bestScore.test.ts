import { describe, expect, it } from 'vitest';
import { readBestScore, saveBestScore } from './bestScore';

function memoryStorage(initial: string | null = null) {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => { value = next; },
  };
}

describe('local personal-best storage', () => {
  it('reads a valid versioned score and keeps only the highest round', () => {
    const storage = memoryStorage('{"version":1,"score":7}');
    expect(readBestScore(storage)).toBe(7);
    expect(saveBestScore(5, 7, storage)).toBe(7);
    expect(saveBestScore(9, 7, storage)).toBe(9);
    expect(readBestScore(storage)).toBe(9);
  });

  it('ignores malformed, outdated, and out-of-range records', () => {
    expect(readBestScore(memoryStorage('{bad json'))).toBe(0);
    expect(readBestScore(memoryStorage('{"version":2,"score":8}'))).toBe(0);
    expect(readBestScore(memoryStorage('{"version":1,"score":99}'))).toBe(0);
  });

  it('keeps a session-only result when storage is unavailable', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(readBestScore(blocked)).toBe(0);
    expect(saveBestScore(4, 2, blocked)).toBe(4);
  });
});
