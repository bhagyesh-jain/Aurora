import type { ClueId } from './progress';

export type DiscoveryClue = { id: ClueId; title: string; phrase: string; sequenceFragment: readonly string[] };

// Internal puzzle construction: the first fragment climbs from the western horizon to the zenith;
// the second continues from that shared zenith and follows its reflection down to the eastern horizon.
export const DISCOVERY_CLUES: readonly DiscoveryClue[] = [
  { id: 'star-path', title: 'A line in the night', phrase: 'Three quiet lights seem to lean toward a high point.', sequenceFragment: ['horizon-west', 'rising-light', 'zenith'] },
  { id: 'memory-reflection', title: 'A reflected path', phrase: 'A familiar crescent leaves a second trail in its wake.', sequenceFragment: ['zenith', 'falling-light', 'horizon-east'] },
];

export function isClueId(value: unknown): value is ClueId { return DISCOVERY_CLUES.some(clue => clue.id === value); }
