import { Link, useParams } from 'react-router-dom';
import { NotFoundPage } from '../../app/NotFoundPage';
import { games } from '../arcade/gameCatalog';
import { StarCollectorGame } from './star-collector/StarCollectorGame';
import { MemoryLaneGame } from './memory-lane/MemoryLaneGame';

export function GamePage() {
  const { gameId } = useParams();
  const game = games.find(item => item.id === gameId);
  if (!game) return <NotFoundPage />;
  if (game.id === 'star-collector') return <StarCollectorGame />;
  if (game.id === 'memory-lane') return <MemoryLaneGame />;
  return <main className="page-wrap detail-page"><Link className="back-link" to="/games">← All games</Link><div className={`detail-hero detail-hero--${game.accent}`}><span aria-hidden="true">{game.icon}</span><p>GAME PREVIEW · PHASE 2</p><i className="detail-star detail-star--one">✦</i><i className="detail-star detail-star--two">·</i></div><div className="detail-columns"><section><p className="eyebrow">{game.genre}</p><h1>{game.title}</h1><p className="detail-description">{game.description}</p><div className="status-message"><span aria-hidden="true">◷</span><div><strong>Playable version in development</strong><p>This page is a preview of the planned game. Its mechanics are not implemented yet.</p></div></div></section><aside className="instructions"><p className="eyebrow">HOW TO PLAY</p><h2>Planned controls</h2><ol>{game.instructions.map(instruction => <li key={instruction}>{instruction}</li>)}</ol><Link className="button button--primary" to="/games">Browse other games</Link></aside></div></main>;
}
