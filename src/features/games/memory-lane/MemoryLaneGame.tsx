import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { calculateScore, createMemoryGame, DIFFICULTIES, PAIRS_BY_DIFFICULTY, revealCard, resolveMismatch, type Difficulty, type MemoryCard, type MemoryGameState } from './gameEngine';
import { readRecords, saveRecord, type Records } from './records';
import { discoverClue } from '../../discovery/progress';
import { DiscoveryWhisper } from '../../discovery/DiscoveryWhisper';
import './MemoryLane.css';

const MISMATCH_DELAY = 900;
const Card = memo(function Card({ card, onReveal }: { card: MemoryCard; onReveal: (id: string) => void }) {
  const state = card.matched ? 'matched' : card.faceUp ? 'revealed' : 'hidden';
  return <button className={`memory-card memory-card--${state}`} type="button" aria-label={`${card.label}, ${state}`} aria-pressed={card.faceUp || card.matched} disabled={card.matched} onClick={() => onReveal(card.id)}>
    <span className="memory-card__inner"><span className="memory-card__back" aria-hidden="true">✦<i>✧</i></span><span className="memory-card__face" aria-hidden="true"><b>{card.symbol}</b><small>{card.label}</small></span></span>
  </button>;
});

function useRoundTimer(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  const startedAt = useRef<number | null>(null);
  useEffect(() => {
    if (!running) { startedAt.current = null; return; }
    startedAt.current ??= Date.now();
    const update = () => setSeconds(Math.floor((Date.now() - startedAt.current!) / 1000));
    update();
    const interval = window.setInterval(update, 500);
    return () => window.clearInterval(interval);
  }, [running]);
  return [seconds, setSeconds] as const;
}

export function MemoryLaneGame() {
  const [game, setGame] = useState<MemoryGameState>(() => createMemoryGame('easy'));
  const [records, setRecords] = useState<Records>(readRecords);
  const timerRunning = !game.complete && (game.moves > 0 || game.selectedIds.length > 0 || game.pairsFound > 0);
  const [seconds, setSeconds] = useRoundTimer(timerRunning);
  const [notice, setNotice] = useState('Choose two cards and see what the night remembers.');
  const [discoveryNotice, setDiscoveryNotice] = useState(false);
  const roundRef = useRef(0);
  const recordedRef = useRef(false);
  const processedCluePairsRef = useRef(new Set<string>());

  useEffect(() => {
    if (!game.locked) return;
    const round = roundRef.current;
    const timer = window.setTimeout(() => {
      if (roundRef.current === round) setGame(current => resolveMismatch(current));
    }, MISMATCH_DELAY);
    return () => window.clearTimeout(timer);
  }, [game.locked, game.selectedIds]);

  useEffect(() => {
    if (game.selectedIds.length === 1) setNotice('One card revealed. Choose its matching pair.');
    else if (game.locked) setNotice('Not a match. The cards will turn back shortly.');
    else if (game.lastMatchedPairId) setNotice('A pair found!');
  }, [game.locked, game.selectedIds.length, game.lastMatchedPairId]);

  useEffect(() => {
    if (!game.lastMatchedPairId || processedCluePairsRef.current.has(game.lastMatchedPairId)) return;
    const pair = game.cards.find(card => card.pairId === game.lastMatchedPairId);
    if (pair?.label !== 'Crescent moon') return;
    processedCluePairsRef.current.add(game.lastMatchedPairId);
    setDiscoveryNotice(discoverClue('memory-reflection').newlyDiscovered);
  }, [game.cards, game.lastMatchedPairId]);

  useEffect(() => {
    if (!game.complete || recordedRef.current) return;
    recordedRef.current = true;
    const updated = saveRecord(game.difficulty, { score: calculateScore(game), moves: game.moves, seconds });
    setRecords(updated);
    setNotice(`All ${PAIRS_BY_DIFFICULTY[game.difficulty]} pairs found in ${game.moves} moves and ${seconds} seconds. Your score is ${calculateScore(game)}.`);
  }, [game, seconds]);

  const resetRound = useCallback((difficulty: Difficulty = game.difficulty, announcement = 'A fresh board is ready.') => {
    roundRef.current += 1;
    recordedRef.current = false;
    setGame(createMemoryGame(difficulty));
    setSeconds(0);
    setNotice(announcement);
  }, [game.difficulty, setSeconds]);

  const handleReveal = useCallback((id: string) => {
    setGame(current => revealCard(current, id));
  }, []);

  const changeDifficulty = (difficulty: Difficulty) => {
    if (difficulty !== game.difficulty) resetRound(difficulty, `New ${difficulty} board. The previous round was safely reset.`);
  };
  const best = records[game.difficulty];
  const score = game.complete ? calculateScore(game) : game.pairsFound * 100;

  return <main className="page-wrap memory-game">
    <div className="memory-game__top"><a className="back-link" href="/games">← All games</a><span className="memory-game__series">AURORA ARCADE <i>·</i> MEMORY ARCHIVE</span></div>
    <header className="memory-game__heading"><p className="eyebrow">PUZZLE · MEMORY · 1 PLAYER</p><h1>Memory <span>Lane</span></h1><p>Turn over a pair at a time and follow the little things you remember.</p></header>
    <section className="memory-console" aria-label="Memory Lane game">
      <div className="memory-console__toolbar">
        <div className="memory-difficulty" role="group" aria-label="Difficulty">
          {DIFFICULTIES.map(level => <button key={level} type="button" className={game.difficulty === level ? 'is-active' : ''} aria-label={`${level}, ${PAIRS_BY_DIFFICULTY[level]} pairs`} aria-pressed={game.difficulty === level} onClick={() => changeDifficulty(level)}>{level}<small>{PAIRS_BY_DIFFICULTY[level]} pairs</small></button>)}
        </div>
        <button className="memory-restart" type="button" onClick={() => resetRound(game.difficulty, 'A new shuffled board is ready.')}>↻ <span>Restart</span></button>
      </div>
      <p className="memory-reset-note">Changing difficulty starts a fresh round.</p>
      <div className={`memory-board memory-board--${game.difficulty}`} role="group" aria-label={`${game.difficulty} board, ${PAIRS_BY_DIFFICULTY[game.difficulty]} pairs`}>
        {game.cards.map(card => <Card key={card.id} card={card} onReveal={handleReveal} />)}
      </div>
      <div className="memory-stats" aria-label="Round statistics">
        <div><span>MOVES</span><b>{game.moves}</b></div><div><span>PAIRS</span><b>{game.pairsFound} / {PAIRS_BY_DIFFICULTY[game.difficulty]}</b></div><div><span>TIME</span><b>{formatTime(seconds)}</b></div><div><span>SCORE</span><b>{score}</b></div>
      </div>
      <p className="memory-scoring">Score = 100 per pair, plus 10 points for each move saved versus a perfect match count.</p>
      {best && <p className="memory-record">LOCAL PERSONAL BEST · {best.score} pts · {best.moves} moves · {formatTime(best.seconds)}</p>}
      <p className="memory-instructions"><strong>How to play:</strong> reveal two cards per move. Matching symbols stay up; mismatched cards turn down after a moment. Find every pair to finish.</p>
      <p className="memory-live" role="status" aria-live="polite" aria-atomic="true">{notice}</p>
      {discoveryNotice && <p className="memory-discovery-note">A pale trail appears between those old symbols.</p>}
      <DiscoveryWhisper />
      {game.complete && <div className="memory-victory" role="group" aria-labelledby="memory-victory-title"><span aria-hidden="true">✧</span><p className="eyebrow">BOARD COMPLETE</p><h2 id="memory-victory-title">A lovely thing to remember.</h2><p>You matched all {PAIRS_BY_DIFFICULTY[game.difficulty]} pairs in {formatTime(seconds)}.</p><button className="button button--primary" type="button" onClick={() => resetRound(game.difficulty, 'A new shuffled board is ready.')}>Play again <span aria-hidden="true">↻</span></button></div>}
    </section>
  </main>;
}

function formatTime(seconds: number) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }
