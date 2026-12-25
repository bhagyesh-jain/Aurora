import { useEffect, useRef, useState } from 'react';
import { readBestScore, saveBestScore } from './bestScore';
import { drawGame } from './drawGame';
import { createGameState, ROUND_SECONDS, STAR_GOAL, stepGame, type Direction, type GameState } from './gameEngine';
import { discoverClue } from '../../discovery/progress';
import { DiscoveryWhisper } from '../../discovery/DiscoveryWhisper';
import './StarCollector.css';

type View = 'ready' | 'playing' | 'paused' | 'won' | 'lost';
type Hud = { score: number; lives: number; seconds: number };
const INITIAL_HUD: Hud = { score: 0, lives: 3, seconds: ROUND_SECONDS };
const DIRECTIONS: { direction: Direction; label: string; symbol: string }[] = [
  { direction: 'up', label: 'Move up', symbol: '↑' },
  { direction: 'left', label: 'Move left', symbol: '←' },
  { direction: 'down', label: 'Move down', symbol: '↓' },
  { direction: 'right', label: 'Move right', symbol: '→' },
];

function readCanvasSize(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  return { width: Math.max(240, rect.width || 800), height: Math.max(200, rect.height || 380) };
}

function isEditableTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || Boolean(target.closest('input,textarea,select,[contenteditable="true"]')));
}

export function StarCollectorGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number | null>(null);
  const gameRef = useRef<GameState | null>(null);
  const sizeRef = useRef({ width: 800, height: 380 });
  const directionsRef = useRef(new Set<Direction>());
  const [size, setSize] = useState(sizeRef.current);
  const [view, setView] = useState<View>('ready');
  const [hud, setHud] = useState(INITIAL_HUD);
  const [bestScore, setBestScore] = useState(readBestScore);
  const [discoveryNotice, setDiscoveryNotice] = useState(false);
  const [reducedMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const next = readCanvasSize(canvas);
      const pixelRatio = window.devicePixelRatio || 1;
      canvas.width = Math.round(next.width * pixelRatio);
      canvas.height = Math.round(next.height * pixelRatio);
      canvas.getContext('2d')?.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      sizeRef.current = next;
      setSize(current => current.width === next.width && current.height === next.height ? current : next);
    };
    resize();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(canvas);
    window.addEventListener('resize', resize);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    if (view !== 'playing') return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let previousTime: number | null = null;
    let previousHud = '';
    const frame = (timestamp: number) => {
      const dt = previousTime === null ? 0 : Math.min((timestamp - previousTime) / 1000, 0.05);
      previousTime = timestamp;
      const current = gameRef.current;
      if (!current) return;
      const next = stepGame(current, directionsRef.current, dt, sizeRef.current);
      if (!current.discoveryMark.discovered && next.discoveryMark.discovered) {
        setDiscoveryNotice(discoverClue('star-path').newlyDiscovered);
      }
      gameRef.current = next;
      drawGame(context, next, sizeRef.current.width, sizeRef.current.height, reducedMotion);
      const nextHud: Hud = { score: next.score, lives: next.lives, seconds: Math.ceil(next.remainingSeconds) };
      const signature = `${nextHud.score}:${nextHud.lives}:${nextHud.seconds}`;
      if (signature !== previousHud) {
        previousHud = signature;
        setHud(nextHud);
      }
      if (next.status === 'won' || next.status === 'lost') {
        directionsRef.current.clear();
        setView(next.status);
        return;
      }
      frameRef.current = window.requestAnimationFrame(frame);
    };
    canvas.focus({ preventScroll: true });
    frameRef.current = window.requestAnimationFrame(frame);
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [view, reducedMotion, size]);

  useEffect(() => {
    if (view !== 'playing') return;
    const keyDirections: Record<string, Direction> = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
    const keyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const key = event.key.toLowerCase();
      const direction = keyDirections[key];
      if (direction) {
        if (key.startsWith('arrow')) event.preventDefault();
        directionsRef.current.add(direction);
      } else if ((key === 'escape' || key === 'p') && !event.repeat) {
        event.preventDefault();
        directionsRef.current.clear();
        setView('paused');
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const direction = keyDirections[key];
      if (direction) directionsRef.current.delete(direction);
    };
    const clearOnBlur = () => directionsRef.current.clear();
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', clearOnBlur);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clearOnBlur);
    };
  }, [view]);

  useEffect(() => {
    if ((view === 'won' || view === 'lost') && gameRef.current) {
      setBestScore(current => saveBestScore(gameRef.current?.score ?? 0, current));
    }
  }, [view]);

  const startRound = () => {
    gameRef.current = createGameState(sizeRef.current);
    directionsRef.current.clear();
    const startHud = { score: 0, lives: 3, seconds: ROUND_SECONDS };
    setHud(startHud);
    setView('playing');
  };

  const changeDirection = (direction: Direction, pressed: boolean) => {
    if (pressed) directionsRef.current.add(direction);
    else directionsRef.current.delete(direction);
  };

  const resultTitle = view === 'won' ? 'You found the whole constellation!' : gameRef.current?.endReason === 'time' ? 'The night slipped away.' : 'Your lanterns need a recharge.';
  const resultCopy = view === 'won' ? 'Every last star made it home.' : gameRef.current?.endReason === 'time' ? 'Time ran out before the sky was clear.' : 'Three comet bumps ended this little expedition.';

  return (
    <main className="page-wrap star-game">
      <div className="star-game__top"><a className="back-link" href="/games">← All games</a><span className="star-game__series">AURORA ARCADE <i>·</i> NIGHT RUN 01</span></div>
      <header className="star-game__heading"><p className="eyebrow">ARCADE · REFLEX · 1 PLAYER</p><h1>Star <span>Collector</span></h1><p>Follow the lights, dodge the comets, and bring twelve stars home.</p></header>
      <section className="star-console" aria-label="Star Collector game">
        <div className="star-hud" aria-live="polite" aria-atomic="true">
          <div><span className="star-hud__label">STARS</span><strong>{hud.score}<small> / {STAR_GOAL}</small></strong></div>
          <div><span className="star-hud__label">TIME</span><strong className={hud.seconds <= 10 && view === 'playing' ? 'star-hud__urgent' : ''}>{String(hud.seconds).padStart(2, '0')}<small>s</small></strong></div>
          <div><span className="star-hud__label">LANTERNS</span><strong aria-label={`${hud.lives} lives remaining`}>{'♥ '.repeat(hud.lives).trim() || '—'}<small>{hud.lives} / 3</small></strong></div>
          {view === 'playing' && <button className="star-pause" type="button" onClick={() => { directionsRef.current.clear(); setView('paused'); }} aria-label="Pause game">Ⅱ <span>Pause</span></button>}
        </div>
        <div className="star-stage">
          <canvas ref={canvasRef} className="star-canvas" aria-label="Star Collector game field. Use arrow keys or W A S D to move the glowing explorer. Collect gold stars and avoid marked comets." aria-describedby="star-controls-help" tabIndex={0} />
          {view !== 'playing' && <div className="star-overlay">
            {view === 'ready' && <div className="star-panel"><span className="star-panel__symbol" aria-hidden="true">✦</span><p className="eyebrow">A LITTLE NIGHT EXPEDITION</p><h2>Ready to gather<br />some starlight?</h2><p>Bring <strong>12 stars</strong> home within 60 seconds. A comet takes one lantern, with a short grace period after a bump. Lose all three lanterns or let time run out and the round ends.</p><div className="star-legend"><span><i className="legend-star">✦</i> +1 star</span><span><i className="legend-comet">☄</i> −1 lantern</span></div><button className="button button--primary star-play" type="button" onClick={startRound}>Play Star Collector <span aria-hidden="true">→</span></button><small id="star-controls-help">Move with arrow keys or W A S D. On a touch screen, use the direction pad below.</small>{bestScore > 0 && <div className="star-record">LOCAL PERSONAL BEST <b>{bestScore} / {STAR_GOAL}</b></div>}</div>}
            {view === 'paused' && <div className="star-panel star-panel--compact"><span className="star-panel__symbol" aria-hidden="true">Ⅱ</span><p className="eyebrow">TAKE A BREATHER</p><h2>Game paused</h2><p>Your round is right where you left it.</p><div className="star-panel__actions"><button className="button button--primary" type="button" onClick={() => setView('playing')}>Resume <span aria-hidden="true">→</span></button><button className="button button--outline" type="button" onClick={startRound}>Restart round</button></div><small>Press P or Escape to pause. The timer waits with you.</small></div>}
            {(view === 'won' || view === 'lost') && <div className="star-panel star-panel--compact"><span className="star-panel__symbol" aria-hidden="true">{view === 'won' ? '✧' : '☾'}</span><p className="eyebrow">ROUND COMPLETE</p><h2>{resultTitle}</h2><p>{resultCopy}</p><div className="star-results"><div><span>STARS BROUGHT HOME</span><b>{hud.score} / {STAR_GOAL}</b></div><div><span>TIME LEFT</span><b>{hud.seconds}s</b></div><div><span>LANTERNS LEFT</span><b>{hud.lives} / 3</b></div><div><span>LOCAL PERSONAL BEST</span><b>{bestScore} / {STAR_GOAL}</b></div></div><button className="button button--primary star-play" type="button" onClick={startRound}>Play again <span aria-hidden="true">↻</span></button></div>}
          </div>}
        </div>
        <div className="star-stage__footer"><span><i className="legend-star">✦</i> collect stars</span><span><i className="legend-comet">☄</i> avoid comets</span><span className="star-stage__pause-hint">P / Esc pauses</span></div>
        <div className="star-touch-pad" role="group" aria-label="Touch movement controls">{DIRECTIONS.map(({ direction, label, symbol }) => <button className={`star-touch-pad__${direction}`} key={direction} type="button" aria-label={label} onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); changeDirection(direction, true); }} onPointerUp={() => changeDirection(direction, false)} onPointerCancel={() => changeDirection(direction, false)} onLostPointerCapture={() => changeDirection(direction, false)}>{symbol}</button>)}</div>
      </section>
      <p className="star-game__note">A quiet little secret can hide in the night sky. It’s only a curiosity, never a requirement.</p>
      {discoveryNotice && <p className="star-discovery-note" role="status">A faint pattern lingers in the stars.</p>}
      <DiscoveryWhisper />
    </main>
  );
}
