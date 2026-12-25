import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { GameCard } from './GameCard';
import { games } from './gameCatalog';

describe('GameCard', () => {
  it('labels Memory Lane as playable and links to its game route', () => {
    render(<MemoryRouter><GameCard game={games[1]} /></MemoryRouter>);
    expect(screen.getByText('PLAYABLE NOW')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Play Memory Lane' })).toHaveAttribute('href', '/games/memory-lane');
  });
});
