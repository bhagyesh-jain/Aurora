import { Link } from 'react-router-dom';
import type { Game } from './gameCatalog';

export function GameCard({ game, featured = false }: { game: Game; featured?: boolean }) {
  const playable = game.status === 'playable';
  return <article className={`game-card game-card--${game.accent}${featured ? ' game-card--featured' : ''}`}><Link className="game-card__link" to={`/games/${game.id}`} aria-label={`${playable ? 'Play' : 'View'} ${game.title}${playable ? '' : ' preview'}`}><div className="game-card__art" aria-hidden="true"><span className="art-grid" /><span className="game-icon">{game.icon}</span><span className="art-spark art-spark--one">✦</span><span className="art-spark art-spark--two">·</span><span className="art-caption">AURORA ARCADE</span></div><div className="game-card__copy"><div className="game-card__meta"><span>{game.genre}</span><span className={`preview-tag${playable ? ' preview-tag--playable' : ''}`}>{playable ? 'PLAYABLE NOW' : 'PHASE 2 PREVIEW'}</span></div><h3>{game.title}</h3><p>{game.description}</p><span className="card-action">{playable ? 'Play now' : 'View game details'} <span aria-hidden="true">→</span></span></div></Link></article>;
}
