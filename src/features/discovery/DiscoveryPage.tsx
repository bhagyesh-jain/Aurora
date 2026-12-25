import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DISCOVERY_CLUES } from './clues';
import { readDiscoveryProgress, markPuzzleSolved } from './progress';
import { activateStar, createPuzzleState, retryPuzzle, STAR_NODES, type PuzzleState } from './puzzle';
import { useDiscoveryProgress } from './useDiscoveryProgress';
import './discovery.css';

export function DiscoveryPage() {
  const progress = useDiscoveryProgress();
  const [puzzle, setPuzzle] = useState<PuzzleState>(() => {
    const saved = readDiscoveryProgress();
    return createPuzzleState(saved.clues, saved.puzzleSolved);
  });

  useEffect(() => setPuzzle(createPuzzleState(progress.clues, progress.puzzleSolved)), [progress]);

  const handleStar = (nodeId: string) => {
    const next = activateStar(puzzle, nodeId);
    if (next === puzzle) return;
    setPuzzle(next);
    if (next.status === 'solved') markPuzzleSolved();
  };

  const activatedNodes = puzzle.activated.map(id => STAR_NODES.find(node => node.id === id)!).filter(Boolean);
  const path = activatedNodes.map(node => `${node.x},${node.y}`).join(' ');

  return <main className="page-wrap discovery-page">
    <div className="discovery-top"><Link className="back-link" to="/games">← Arcade</Link><span className="discovery-index">A QUIET CONSTELLATION · FIELD NOTES</span></div>
    {puzzle.status === 'incomplete' && <section className="discovery-incomplete" aria-labelledby="discovery-title">
      <p className="eyebrow">THE PATTERN IS NOT WHOLE</p><h1 id="discovery-title">Something is <span>missing.</span></h1>
      <p>Two distant moments seem to describe the same sky. Find their traces in the games, then return here.</p>
      <div className="discovery-fragments" aria-label={`${progress.clues.length} of ${DISCOVERY_CLUES.length} clues found`}>
        {DISCOVERY_CLUES.map(clue => <article className={progress.clues.includes(clue.id) ? 'is-found' : ''} key={clue.id}><span aria-hidden="true">{progress.clues.includes(clue.id) ? '✧' : '·'}</span><div><h2>{progress.clues.includes(clue.id) ? clue.title : 'A quiet trace'}</h2><p>{progress.clues.includes(clue.id) ? clue.phrase : 'Still waiting somewhere in the arcade.'}</p></div></article>)}
      </div>
      <div className="discovery-game-links"><Link to="/games/star-collector">Return to Star Collector <span aria-hidden="true">→</span></Link><Link to="/games/memory-lane">Visit Memory Lane <span aria-hidden="true">→</span></Link></div>
      <p className="discovery-private-note">This is only a browser-side puzzle. It does not unlock private information.</p>
    </section>}

    {puzzle.status !== 'incomplete' && puzzle.status !== 'solved' && <section className="constellation-puzzle" aria-labelledby="discovery-title">
      <p className="eyebrow">THE TWO TRACES MEET</p><h1 id="discovery-title">Follow the <span>quiet line.</span></h1>
      <p className="constellation-instructions">Trace one continuous path between the horizon lights, rising to the high point before following its reflection down. Choose the stars in order; you can always begin again.</p>
      <div className={`constellation-board${puzzle.status === 'incorrect' ? ' is-incorrect' : ''}`} role="group" aria-label="Interactive constellation puzzle">
        <svg className="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="constellation-guide" d="M10 72 L30 50 L50 25 L70 50 L90 72" />
          {activatedNodes.length > 1 && <polyline className="constellation-active-line" points={path} />}
        </svg>
        {STAR_NODES.map(node => {
          const active = puzzle.activated.includes(node.id);
          return <button className={`constellation-node${active ? ' is-active' : ''}`} key={node.id} type="button" style={{ left: `${node.x}%`, top: `${node.y}%` }} aria-label={`${node.name}${active ? ', correctly activated' : ''}`} aria-pressed={active} onClick={() => handleStar(node.id)}><span aria-hidden="true">✦</span></button>;
        })}
      </div>
      <p className="constellation-live" role="status" aria-live="polite" aria-atomic="true">{puzzle.status === 'incorrect' ? 'The line wandered. Take a breath and try the pattern again.' : `${puzzle.activated.length} of ${STAR_NODES.length} stars aligned.`}</p>
      {puzzle.status === 'incorrect' && <button className="button button--outline" type="button" onClick={() => setPuzzle(retryPuzzle(progress.clues))}>Try the constellation again</button>}
      <p className="discovery-private-note">The constellation is only a story. Private access is checked separately.</p>
    </section>}

    {puzzle.status === 'solved' && <section className="portal-reveal" aria-labelledby="portal-title">
      <div className="portal-sky" aria-hidden="true"><i className="portal-orbit portal-orbit--one"/><i className="portal-orbit portal-orbit--two"/><i className="portal-ring"/><i className="portal-core"/><i className="portal-spark portal-spark--one">✧</i><i className="portal-spark portal-spark--two">✦</i><i className="portal-spark portal-spark--three">·</i></div>
      <p className="eyebrow">THE SKY ANSWERS</p><h1 id="portal-title">A little world is <span>waking.</span></h1>
      <p>The scattered lights were part of a larger place. Its first glimpse is ready.</p>
      <div className="portal-actions"><Link className="button button--primary" to="/our-little-world">Continue to Our Little World <span aria-hidden="true">→</span></Link><Link className="quiet-link" to="/games">Return to the arcade</Link></div>
      <p className="discovery-private-note">A presentation only — no private content or account access.</p>
    </section>}
  </main>;
}
