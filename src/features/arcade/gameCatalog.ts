export type Game = { id: string; title: string; genre: string; description: string; instructions: string[]; icon: string; accent: 'pink' | 'violet' | 'mint'; status: 'playable' | 'phase-2-preview'; featured: boolean };

export const games: Game[] = [
  { id: 'star-collector', title: 'Star Collector', genre: 'Arcade · Reflex', description: 'A tiny cosmic chase through a sky full of glittering chances.', instructions: ['Move with the arrow keys or WASD.', 'Collect the stars and watch out for drifting comets.', 'Bring 12 stars home before the 60-second round ends.'], icon: '✦', accent: 'pink', status: 'playable', featured: true },
  { id: 'memory-lane', title: 'Memory Lane', genre: 'Puzzle · Memory', description: 'Turn over a few cards and see what your memory keeps.', instructions: ['Flip two cards at a time.', 'Find every matching pair to clear the board.', 'Choose from three cozy difficulty levels.'], icon: '▧', accent: 'violet', status: 'playable', featured: true },
];
