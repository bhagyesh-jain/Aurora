import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ArcadeLayout } from '../features/arcade/ArcadeLayout';
import { LoadingState } from './LoadingState';

const HomePage = lazy(() => import('../features/arcade/HomePage').then(module => ({ default: module.HomePage })));
const CatalogPage = lazy(() => import('../features/arcade/CatalogPage').then(module => ({ default: module.CatalogPage })));
const GamePage = lazy(() => import('../features/games/GamePage').then(module => ({ default: module.GamePage })));
const WorldPreviewPage = lazy(() => import('../features/couple-world/WorldPreviewPage').then(module => ({ default: module.WorldPreviewPage })));
const SignInPage = lazy(() => import('../features/auth/AuthPages').then(module => ({ default: module.SignInPage })));
const InvitationPage = lazy(() => import('../features/auth/AuthPages').then(module => ({ default: module.InvitationPage })));
const AuthCallbackPage = lazy(() => import('../features/auth/AuthPages').then(module => ({ default: module.AuthCallbackPage })));
const PrivateWorldPage = lazy(() => import('../features/auth/PrivateWorldPage').then(module => ({ default: module.PrivateWorldPage })));
const DiscoveryPage = lazy(() => import('../features/discovery/DiscoveryPage').then(module => ({ default: module.DiscoveryPage })));
const NotFoundPage = lazy(() => import('./NotFoundPage').then(module => ({ default: module.NotFoundPage })));

export function App() {
  return <Suspense fallback={<LoadingState />}><Routes>
    <Route element={<ArcadeLayout />}><Route index element={<HomePage />} /><Route path="games" element={<CatalogPage />} /><Route path="games/:gameId" element={<GamePage />} /><Route path="discover" element={<DiscoveryPage />} /><Route path="our-little-world-preview" element={<WorldPreviewPage />} /><Route path="*" element={<NotFoundPage />} /></Route>
    <Route path="sign-in" element={<SignInPage />} /><Route path="invite" element={<InvitationPage />} /><Route path="auth/callback" element={<AuthCallbackPage />} /><Route path="our-little-world" element={<PrivateWorldPage />} />
  </Routes></Suspense>;
}
