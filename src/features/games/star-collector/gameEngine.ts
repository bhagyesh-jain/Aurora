export const ROUND_SECONDS = 60;
export const STARTING_LIVES = 3;
export const STAR_GOAL = 12;
export const STAR_FIELD_SIZE = 6;
export const HAZARD_COUNT = 3;
export const PLAYER_SPEED = 235;
export const PLAYER_RADIUS = 13;
export const HAZARD_RADIUS = 16;
export const HIT_GRACE_SECONDS = 1.25;

export type Direction = 'up' | 'down' | 'left' | 'right';
export type Point = { x: number; y: number };
export type Player = Point & { radius: number; invulnerable: number };
export type Star = Point & { radius: number; phase: number };
export type Hazard = Point & { radius: number; vx: number; vy: number };
export type DiscoveryMark = Point & { radius: number; discovered: boolean };
export type GameStatus = 'playing' | 'won' | 'lost';
export type EndReason = 'stars' | 'lives' | 'time' | null;

export type GameState = {
  player: Player;
  stars: Star[];
  hazards: Hazard[];
  score: number;
  lives: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  status: GameStatus;
  endReason: EndReason;
  discoveryMark: DiscoveryMark;
};

export type Bounds = { width: number; height: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const randomBetween = (random: () => number, min: number, max: number) => min + random() * (max - min);

function makeStar(bounds: Bounds, random: () => number): Star {
  return {
    x: randomBetween(random, 28, Math.max(29, bounds.width - 28)),
    y: randomBetween(random, 28, Math.max(29, bounds.height - 28)),
    radius: randomBetween(random, 8, 11),
    phase: randomBetween(random, 0, Math.PI * 2),
  };
}

export function createGameState(bounds: Bounds, random: () => number = Math.random): GameState {
  const width = Math.max(bounds.width, 240);
  const height = Math.max(bounds.height, 200);
  const player: Player = { x: width / 2, y: height * 0.77, radius: PLAYER_RADIUS, invulnerable: 0 };
  const stars = Array.from({ length: STAR_FIELD_SIZE }, () => {
    const star = makeStar({ width, height }, random);
    if (Math.hypot(star.x - player.x, star.y - player.y) < 70) star.y = Math.max(30, height * 0.42);
    return star;
  });
  const hazards = Array.from({ length: HAZARD_COUNT }, (_, index): Hazard => ({
    x: width * (0.22 + index * 0.28),
    y: height * (0.22 + (index % 2) * 0.19),
    radius: HAZARD_RADIUS,
    vx: (index % 2 ? -1 : 1) * (68 + index * 12),
    vy: index % 2 ? -18 : 23,
  }));
  return { player, stars, hazards, score: 0, lives: STARTING_LIVES, remainingSeconds: ROUND_SECONDS, elapsedSeconds: 0, status: 'playing', endReason: null, discoveryMark: { x: width * 0.5, y: height * 0.16, radius: 18, discovered: false } };
}

export function movePlayer(player: Player, directions: ReadonlySet<Direction>, deltaSeconds: number, bounds: Bounds): Player {
  let dx = Number(directions.has('right')) - Number(directions.has('left'));
  let dy = Number(directions.has('down')) - Number(directions.has('up'));
  if (dx !== 0 && dy !== 0) {
    const diagonal = Math.SQRT1_2;
    dx *= diagonal;
    dy *= diagonal;
  }
  const dt = clamp(deltaSeconds, 0, 0.05);
  const radius = player.radius;
  return {
    ...player,
    x: clamp(player.x + dx * PLAYER_SPEED * dt, radius, Math.max(radius, bounds.width - radius)),
    y: clamp(player.y + dy * PLAYER_SPEED * dt, radius, Math.max(radius, bounds.height - radius)),
  };
}

export function collectStars(player: Point & { radius: number }, stars: Star[]): { remainingStars: Star[]; collected: number } {
  let collected = 0;
  const remainingStars = stars.filter(star => {
    const hit = Math.hypot(player.x - star.x, player.y - star.y) <= player.radius + star.radius;
    if (hit) collected += 1;
    return !hit;
  });
  return { remainingStars, collected };
}

export function touchesHazard(player: Point & { radius: number }, hazards: Hazard[]): boolean {
  return hazards.some(hazard => Math.hypot(player.x - hazard.x, player.y - hazard.y) <= player.radius + hazard.radius);
}

function moveHazards(hazards: Hazard[], deltaSeconds: number, bounds: Bounds): Hazard[] {
  const dt = clamp(deltaSeconds, 0, 0.05);
  return hazards.map(hazard => {
    let x = hazard.x + hazard.vx * dt;
    let y = hazard.y + hazard.vy * dt;
    let vx = hazard.vx;
    let vy = hazard.vy;
    if (x < hazard.radius || x > bounds.width - hazard.radius) vx *= -1;
    if (y < hazard.radius || y > bounds.height * 0.67) vy *= -1;
    x = clamp(x, hazard.radius, Math.max(hazard.radius, bounds.width - hazard.radius));
    y = clamp(y, hazard.radius, Math.max(hazard.radius, bounds.height * 0.67));
    return { ...hazard, x, y, vx, vy };
  });
}

export function stepGame(state: GameState, directions: ReadonlySet<Direction>, deltaSeconds: number, bounds: Bounds, random: () => number = Math.random): GameState {
  if (state.status !== 'playing') return state;
  const dt = clamp(deltaSeconds, 0, 0.05);
  const player = movePlayer(state.player, directions, dt, bounds);
  const hazards = moveHazards(state.hazards, dt, bounds);
  const collection = collectStars(player, state.stars);
  const mark = state.discoveryMark;
  const discoveryMark = !mark.discovered && Math.hypot(player.x - mark.x, player.y - mark.y) <= player.radius + mark.radius
    ? { ...mark, discovered: true }
    : mark;
  const score = Math.min(STAR_GOAL, state.score + collection.collected);
  const stars = score >= STAR_GOAL
    ? collection.remainingStars
    : [...collection.remainingStars, ...Array.from({ length: collection.collected }, () => makeStar(bounds, random))];
  const elapsedSeconds = state.elapsedSeconds + dt;
  const remainingSeconds = Math.max(0, state.remainingSeconds - dt);
  const hit = state.player.invulnerable <= 0 && touchesHazard(player, hazards);
  const lives = hit ? Math.max(0, state.lives - 1) : state.lives;
  const invulnerable = hit ? HIT_GRACE_SECONDS : Math.max(0, state.player.invulnerable - dt);
  const status: GameStatus = score >= STAR_GOAL ? 'won' : lives <= 0 || remainingSeconds <= 0 ? 'lost' : 'playing';
  const endReason: EndReason = score >= STAR_GOAL ? 'stars' : lives <= 0 ? 'lives' : remainingSeconds <= 0 ? 'time' : null;
  return { ...state, player: { ...player, invulnerable }, stars, hazards, score, lives, elapsedSeconds, remainingSeconds, status, endReason, discoveryMark };
}
