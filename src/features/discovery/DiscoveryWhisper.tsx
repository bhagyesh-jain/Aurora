import { Link } from 'react-router-dom';
import { useDiscoveryProgress } from './useDiscoveryProgress';
import './discovery-ui.css';

export function DiscoveryWhisper() {
  const progress = useDiscoveryProgress();
  if (!progress.clues.length) return null;
  return <p className="discovery-whisper"><span aria-hidden="true">✧</span> Something in the sky is connected. <Link to="/discover">Follow the faint pattern</Link></p>;
}
