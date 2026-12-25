import { GameCard } from './GameCard';
import { games } from './gameCatalog';

export function CatalogPage() {
  return <main className="page-wrap catalog-page"><div className="page-heading"><p className="eyebrow">THE ARCADE DIRECTORY</p><h1>Choose your <span>next game.</span></h1><p>Small worlds, currently being built. Browse a preview to see what’s planned.</p></div><div className="catalog-summary"><span>{games.length} WORLDS ON THE MAP</span><span>MORE PORTALS SOON <i aria-hidden="true">✦</i></span></div><div className="game-grid">{games.map(game => <GameCard key={game.id} game={game} />)}</div></main>;
}
