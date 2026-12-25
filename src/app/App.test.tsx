import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('public routes', () => {
  it('renders the featured arcade home page', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: /press play on/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /explore the games/i })).toHaveAttribute('href', '/games');
  });
  it('opens the playable Star Collector route with a clear start action', async () => {
    render(<MemoryRouter initialEntries={['/games/star-collector']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { level: 1, name: 'Star Collector' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /play star collector/i })).toBeInTheDocument();
  });
  it('opens the playable Memory Lane route with an accessible board and difficulty controls', async () => {
    render(<MemoryRouter initialEntries={['/games/memory-lane']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { level: 1, name: 'Memory Lane' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /easy board, 6 pairs/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /hard, 12 pairs/i })).toBeInTheDocument();
  });
  it('renders the catalog route with both games', async () => {
    render(<MemoryRouter initialEntries={['/games']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: /choose your next game/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Star Collector' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Memory Lane' })).toBeInTheDocument();
  });
  it('preserves the non-sensitive private-world preview', async () => {
    render(<MemoryRouter initialEntries={['/our-little-world-preview']}><App /></MemoryRouter>);
    expect(await screen.findByText(/no account or private content lives here/i)).toBeInTheDocument();
  });
  it('shows a useful not-found state for unknown routes', async () => {
    render(<MemoryRouter initialEntries={['/unknown-portal']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: /still a mystery/i })).toBeInTheDocument();
  });
});
