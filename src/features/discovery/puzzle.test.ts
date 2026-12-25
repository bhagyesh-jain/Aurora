import { describe, expect, it } from 'vitest';
import { activateStar, createPuzzleState, PUZZLE_SEQUENCE, retryPuzzle } from './puzzle';

const clues = ['star-path', 'memory-reflection'] as const;

describe('constellation puzzle', () => {
  it('starts incomplete until both independent clues are found', () => {
    expect(createPuzzleState([]).status).toBe('incomplete');
    expect(createPuzzleState(['star-path']).status).toBe('incomplete');
    expect(createPuzzleState(clues).status).toBe('ready');
  });

  it('advances only through the derived sequence and enables the portal at completion', () => {
    let state = createPuzzleState(clues);
    PUZZLE_SEQUENCE.forEach(node => { state = activateStar(state, node); });
    expect(state.status).toBe('solved');
    expect(state.activated).toEqual(PUZZLE_SEQUENCE);
  });

  it('rejects wrong, duplicate, unknown, and rapid interactions without solving', () => {
    const ready = createPuzzleState(clues);
    expect(activateStar(ready, 'not-a-star')).toBe(ready);
    const wrong = activateStar(ready, 'zenith');
    expect(wrong.status).toBe('incorrect');
    expect(activateStar(wrong, PUZZLE_SEQUENCE[0])).toBe(wrong);
    expect(retryPuzzle(clues)).toEqual(ready);
    const afterFirst = activateStar(ready, PUZZLE_SEQUENCE[0]);
    const duplicate = activateStar(afterFirst, PUZZLE_SEQUENCE[0]);
    expect(duplicate.status).toBe('incorrect');
    expect(duplicate.status).not.toBe('solved');
  });

  it('restores a solved state only with valid clue progress', () => {
    expect(createPuzzleState(clues, true).status).toBe('solved');
    expect(createPuzzleState(['star-path'], true).status).toBe('incomplete');
  });
});
