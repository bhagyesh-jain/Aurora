import { describe, expect, it } from 'vitest';
import { createGameState, movePlayer, PLAYER_SPEED, STAR_GOAL, stepGame, type GameState } from './gameEngine';

const bounds = { width: 800, height: 400 };
const noKeys = new Set<never>();
const stableRandom = () => 0.5;

describe('Star Collector game rules', () => {
  it('creates a fresh round with the documented timer, lives, and target field', () => {
    const state = createGameState(bounds, stableRandom);
    expect(state.score).toBe(0);
    expect(state.lives).toBe(3);
    expect(state.remainingSeconds).toBe(60);
    expect(state.stars).toHaveLength(6);
    expect(state.status).toBe('playing');
  });

  it('moves the explorer and clamps it inside the playfield', () => {
    const player = { x: 20, y: 20, radius: 13, invulnerable: 0 };
    const moved = movePlayer(player, new Set(['right', 'down']), 0.05, bounds);
    expect(moved.x).toBeGreaterThan(player.x);
    expect(moved.y).toBeGreaterThan(player.y);
    expect(Math.hypot(moved.x - player.x, moved.y - player.y)).toBeCloseTo(PLAYER_SPEED * 0.05, 3);
    const clamped = movePlayer({ ...player, x: 799, y: 399 }, new Set(['right', 'down']), 0.05, bounds);
    expect(clamped.x).toBeLessThanOrEqual(bounds.width - player.radius);
    expect(clamped.y).toBeLessThanOrEqual(bounds.height - player.radius);
  });

  it('adds one point when the player touches a star and replenishes the field', () => {
    const state = createGameState(bounds, stableRandom);
    const next = stepGame({ ...state, stars: [{ x: state.player.x, y: state.player.y, radius: 10, phase: 0 }], hazards: [] }, noKeys, 0, bounds, stableRandom);
    expect(next.score).toBe(1);
    expect(next.stars).toHaveLength(1);
    expect(next.status).toBe('playing');
  });

  it('notices the optional constellation mark without changing score, time, or collision rules', () => {
    const state = createGameState(bounds, stableRandom);
    const player = { ...state.player, x: state.discoveryMark.x, y: state.discoveryMark.y };
    const next = stepGame({ ...state, player, stars: [], hazards: [] }, noKeys, 0, bounds, stableRandom);
    expect(next.discoveryMark.discovered).toBe(true);
    expect(next.score).toBe(0);
    expect(next.remainingSeconds).toBe(state.remainingSeconds);
    expect(next.lives).toBe(state.lives);
  });

  it('costs one lantern on comet contact and applies a brief grace period', () => {
    const state = createGameState(bounds, stableRandom);
    const player = { ...state.player, y: bounds.height * 0.6 };
    const hazard = { x: player.x, y: player.y, radius: 16, vx: 0, vy: 0 };
    const hit = stepGame({ ...state, player, stars: [], hazards: [hazard] }, noKeys, 0, bounds, stableRandom);
    expect(hit.lives).toBe(2);
    expect(hit.player.invulnerable).toBeGreaterThan(0);
    const graceHit = stepGame(hit, noKeys, 0, bounds, stableRandom);
    expect(graceHit.lives).toBe(2);
  });

  it('wins after collecting the twelfth star', () => {
    const state = createGameState(bounds, stableRandom);
    const almostThere: GameState = { ...state, score: STAR_GOAL - 1, stars: [{ x: state.player.x, y: state.player.y, radius: 10, phase: 0 }], hazards: [] };
    const next = stepGame(almostThere, noKeys, 0, bounds, stableRandom);
    expect(next.score).toBe(STAR_GOAL);
    expect(next.status).toBe('won');
    expect(next.endReason).toBe('stars');
  });

  it('ends the round when lives are depleted or the timer expires', () => {
    const state = createGameState(bounds, stableRandom);
    const player = { ...state.player, y: bounds.height * 0.6 };
    const hazard = { x: player.x, y: player.y, radius: 16, vx: 0, vy: 0 };
    const outOfLives = stepGame({ ...state, player, lives: 1, stars: [], hazards: [hazard] }, noKeys, 0, bounds, stableRandom);
    expect(outOfLives.status).toBe('lost');
    expect(outOfLives.endReason).toBe('lives');
    const outOfTime = stepGame({ ...state, remainingSeconds: 0.02, stars: [], hazards: [] }, noKeys, 0.05, bounds, stableRandom);
    expect(outOfTime.status).toBe('lost');
    expect(outOfTime.endReason).toBe('time');
  });
});
