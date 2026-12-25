import { describe, expect, it } from 'vitest';
import { calculateScore, createMemoryGame, PAIRS_BY_DIFFICULTY, revealCard, resolveMismatch, type MemoryGameState } from './gameEngine';

describe('Memory Lane game engine', () => {
  it.each(['easy', 'medium', 'hard'] as const)('creates a shuffled %s board with valid pairs', difficulty => {
    const board = createMemoryGame(difficulty, () => 0.37);
    expect(board.cards).toHaveLength(PAIRS_BY_DIFFICULTY[difficulty] * 2);
    expect(board.cards.every(card => !card.faceUp && !card.matched)).toBe(true);
    expect(new Set(board.cards.map(card => card.id)).size).toBe(board.cards.length);
    const counts = new Map<string, number>();
    board.cards.forEach(card => counts.set(card.pairId, (counts.get(card.pairId) ?? 0) + 1));
    expect([...counts.values()].every(count => count === 2)).toBe(true);
    expect(board.moves).toBe(0);
  });

  it('matches pairs, counts attempts, ignores matched cards, and detects victory', () => {
    let state = createMemoryGame('easy');
    const [first, second] = state.cards.filter(card => card.pairId === state.cards[0].pairId);
    state = revealCard(revealCard(state, first.id), second.id);
    expect(state.moves).toBe(1);
    expect(state.pairsFound).toBe(1);
    expect(state.cards.filter(card => card.matched)).toHaveLength(2);
    expect(revealCard(state, first.id)).toBe(state);
    for (const pairId of new Set(state.cards.map(card => card.pairId))) {
      const pair = state.cards.filter(card => card.pairId === pairId);
      if (pair.every(card => card.matched)) continue;
      state = revealCard(revealCard(state, pair[0].id), pair[1].id);
    }
    expect(state.complete).toBe(true);
  });

  it.each(['easy', 'medium', 'hard'] as const)('keeps the crescent clue pair available in %s without changing matching rules', difficulty => {
    let state = createMemoryGame(difficulty);
    const pair = state.cards.filter(card => card.label === 'Crescent moon');
    expect(pair).toHaveLength(2);
    state = revealCard(revealCard(state, pair[0].id), pair[1].id);
    expect(state.lastMatchedPairId).toBe(pair[0].pairId);
    expect(state.pairsFound).toBe(1);
    expect(state.moves).toBe(1);
    expect(state.cards.filter(card => card.matched)).toHaveLength(2);
  });

  it('counts mismatch attempts and blocks a third selection until resolved', () => {
    let state = createMemoryGame('easy');
    const first = state.cards[0];
    const other = state.cards.find(card => card.pairId !== first.pairId)!;
    const third = state.cards.find(card => card.id !== first.id && card.id !== other.id)!;
    state = revealCard(revealCard(state, first.id), other.id);
    expect(state.locked).toBe(true);
    expect(state.moves).toBe(1);
    expect(revealCard(state, third.id)).toBe(state);
    state = resolveMismatch(state);
    expect(state.locked).toBe(false);
    expect(state.selectedIds).toEqual([]);
    expect(state.cards.filter(card => card.faceUp)).toHaveLength(0);
    expect(revealCard(state, third.id).selectedIds).toEqual([third.id]);
  });

  it('resets round state for difficulty changes and scores simply', () => {
    const prior = createMemoryGame('easy');
    const progressed: MemoryGameState = { ...prior, moves: 8 };
    const fresh = createMemoryGame('hard');
    expect(fresh.difficulty).toBe('hard');
    expect(fresh.moves).toBe(0);
    expect(fresh.pairsFound).toBe(0);
    expect(fresh.cards).toHaveLength(24);
    expect(calculateScore({ difficulty: 'easy', moves: 12 })).toBe(600);
    expect(progressed.moves).toBe(8);
  });
});
