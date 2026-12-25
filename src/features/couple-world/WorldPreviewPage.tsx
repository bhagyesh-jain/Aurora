import { Link } from 'react-router-dom';
import './WorldPreview.css';
import './WorldPreviewLayers.css';

export function WorldPreviewPage() {
  return <main className="page-wrap private-preview world-preview"><div className="world-sky" aria-hidden="true"><span className="world-sky__stars">✦ · · ✧ · ✦ · · · ✧</span><i className="world-orb world-orb--moon"/><i className="world-island"><b/></i><i className="world-orb world-orb--one"/><i className="world-orb world-orb--two"/></div><p className="eyebrow">A SEPARATE PLACE, FOR A LATER CHAPTER</p><span className="preview-moon" aria-hidden="true">☾</span><h1>Our Little<br /><em>World</em></h1><p>A quiet place is taking shape beyond the arcade. For now, this is only its first glimpse — no account or private content lives here.</p><div className="world-teasers" aria-label="Possible future scenery"><span>Drifting gardens</span><span>Unmapped skies</span><span>Quiet rooms</span></div><span className="private-status"><i /> PREVIEW ONLY · NOT PRIVATE</span><Link className="button button--outline" to="/">Return to the arcade</Link></main>;
}
