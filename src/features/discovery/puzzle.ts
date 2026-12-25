import { DISCOVERY_CLUES } from './clues';
import { type ClueId } from './progress';

export type PuzzleStatus = 'incomplete' | 'ready' | 'incorrect' | 'solved';
export type StarNode = { id: string; name: string; x: number; y: number };
export type PuzzleState = { status: PuzzleStatus; activated: string[]; nextIndex: number };

export const STAR_NODES: readonly StarNode[] = [
  { id: 'horizon-west', name: 'Western horizon', x: 10, y: 72 },
  { id: 'rising-light', name: 'Rising light', x: 30, y: 50 },
  { id: 'zenith', name: 'The high star', x: 50, y: 25 },
  { id: 'falling-light', name: 'Falling light', x: 70, y: 50 },
  { id: 'horizon-east', name: 'Eastern horizon', x: 90, y: 72 },
];

// Join clue fragments at their shared zenith. The puzzle has one source of truth: the two clue definitions.
export const PUZZLE_SEQUENCE: readonly string[] = DISCOVERY_CLUES.flatMap(clue => clue.sequenceFragment)
  .filter((nodeId, index, nodes) => index === 0 || nodeId !== nodes[index - 1]);

export function createPuzzleState(clues: readonly ClueId[], solved = false): PuzzleState {
  if (solved && hasAllClues(clues)) return { status: 'solved', activated: [...PUZZLE_SEQUENCE], nextIndex: PUZZLE_SEQUENCE.length };
  return { status: hasAllClues(clues) ? 'ready' : 'incomplete', activated: [], nextIndex: 0 };
}

export function hasAllClues(clues: readonly ClueId[]): boolean { return DISCOVERY_CLUES.every(clue => clues.includes(clue.id)); }

export function activateStar(state: PuzzleState, nodeId: string): PuzzleState {
  if (state.status !== 'ready') return state;
  if (!STAR_NODES.some(node => node.id === nodeId)) return state;
  if (nodeId !== PUZZLE_SEQUENCE[state.nextIndex]) return { ...state, status: 'incorrect' };
  const activated = [...state.activated, nodeId];
  const nextIndex = state.nextIndex + 1;
  return { status: nextIndex === PUZZLE_SEQUENCE.length ? 'solved' : 'ready', activated, nextIndex };
}

export function retryPuzzle(clues: readonly ClueId[]): PuzzleState { return createPuzzleState(clues); }
