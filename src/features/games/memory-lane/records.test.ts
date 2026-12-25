import { describe, expect, it, vi } from 'vitest';
import { readRecords, saveRecord, validateRecords } from './records';

describe('Memory Lane personal records', () => {
  it('validates versioned records and drops malformed values', () => {
    expect(validateRecords({ easy: { score: 520, moves: 10, seconds: 41 }, hard: { score: -1, moves: 2, seconds: 3 }, nope: {} })).toEqual({ easy: { score: 520, moves: 10, seconds: 41 } });
  });
  it('handles corrupt and unavailable storage safely', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockReturnValueOnce('{broken');
    expect(readRecords()).toEqual({});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => saveRecord('easy', { score: 600, moves: 8, seconds: 50 }, {})).not.toThrow();
  });
  it('keeps only improved records per difficulty', () => {
    const existing = { easy: { score: 500, moves: 12, seconds: 60 } };
    expect(saveRecord('easy', { score: 500, moves: 13, seconds: 61 }, existing)).toBe(existing);
    expect(saveRecord('easy', { score: 700, moves: 8, seconds: 40 }, existing).easy?.score).toBe(700);
  });
});
