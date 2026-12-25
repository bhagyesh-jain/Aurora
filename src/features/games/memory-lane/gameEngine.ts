export type Difficulty = 'easy' | 'medium' | 'hard';
export type MemoryCard = { id: string; pairId: string; symbol: string; label: string; faceUp: boolean; matched: boolean };
export type MemoryGameState = { difficulty: Difficulty; cards: MemoryCard[]; moves: number; pairsFound: number; selectedIds: string[]; locked: boolean; complete: boolean; lastMatchedPairId: string | null };

export const PAIRS_BY_DIFFICULTY: Record<Difficulty, number> = { easy: 6, medium: 8, hard: 12 };
export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
export const SYMBOLS = [
  ['✦', 'North star'], ['☾', 'Crescent moon'], ['✿', 'Wildflower'], ['☄', 'Comet'],
  ['♧', 'Fern'], ['♫', 'Music note'], ['◆', 'Crystal'], ['☼', 'Sun'],
  ['❋', 'Snowflake'], ['♢', 'Gem'], ['⚝', 'Starburst'], ['❀', 'Blossom'],
] as const;

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function createBoard(difficulty: Difficulty = 'easy', random: () => number = Math.random): MemoryCard[] {
  const pairs = SYMBOLS.slice(0, PAIRS_BY_DIFFICULTY[difficulty]);
  return shuffle(pairs.flatMap(([symbol, label], index) => [0, 1].map(copy => ({ id: `${difficulty}-${index}-${copy}`, pairId: `${difficulty}-${index}`, symbol, label, faceUp: false, matched: false }))), random);
}

export function createMemoryGame(difficulty: Difficulty = 'easy', random: () => number = Math.random): MemoryGameState {
  return { difficulty, cards: createBoard(difficulty, random), moves: 0, pairsFound: 0, selectedIds: [], locked: false, complete: false, lastMatchedPairId: null };
}

export function revealCard(state: MemoryGameState, cardId: string): MemoryGameState {
  const card = state.cards.find(item => item.id === cardId);
  if (!card || card.matched || card.faceUp || state.locked || state.complete || state.selectedIds.length >= 2) return state;
  const cards = state.cards.map(item => item.id === cardId ? { ...item, faceUp: true } : item);
  if (state.selectedIds.length === 0) return { ...state, cards, selectedIds: [cardId] };
  const first = state.cards.find(item => item.id === state.selectedIds[0])!;
  const matched = first.pairId === card.pairId;
  const nextMoves = state.moves + 1;
  if (matched) {
    const matchedCards = cards.map(item => item.id === first.id || item.id === cardId ? { ...item, matched: true } : item);
    const pairsFound = state.pairsFound + 1;
    return { ...state, cards: matchedCards, moves: nextMoves, pairsFound, selectedIds: [], complete: pairsFound === PAIRS_BY_DIFFICULTY[state.difficulty], lastMatchedPairId: card.pairId };
  }
  return { ...state, cards, moves: nextMoves, selectedIds: [first.id, cardId], locked: true, lastMatchedPairId: null };
}

export function resolveMismatch(state: MemoryGameState): MemoryGameState {
  if (!state.locked) return state;
  const ids = new Set(state.selectedIds);
  return { ...state, cards: state.cards.map(card => ids.has(card.id) ? { ...card, faceUp: false } : card), selectedIds: [], locked: false };
}

export function calculateScore(state: Pick<MemoryGameState, 'difficulty' | 'moves'>): number {
  const pairs = PAIRS_BY_DIFFICULTY[state.difficulty];
  return pairs * 100 + Math.max(0, pairs * 2 - state.moves) * 10;
}
