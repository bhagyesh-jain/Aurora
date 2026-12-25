import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return <main className="empty-state page-wrap"><span className="pixel-star" aria-hidden="true">✦</span><p className="eyebrow">Wrong portal</p><h1>This corner of the arcade is still a mystery.</h1><Link className="button button--primary" to="/">Back to the arcade</Link></main>;
}
