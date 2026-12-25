import { useEffect, useState } from 'react';
import { readDiscoveryProgress, subscribeDiscoveryProgress, type DiscoveryProgress } from './progress';

export function useDiscoveryProgress(): DiscoveryProgress {
  const [progress, setProgress] = useState(readDiscoveryProgress);
  useEffect(() => {
    setProgress(readDiscoveryProgress());
    return subscribeDiscoveryProgress(setProgress);
  }, []);
  return progress;
}
