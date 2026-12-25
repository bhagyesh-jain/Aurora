import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { discoverClue, resetDiscoveryProgressForTests } from './progress';
import { PUZZLE_SEQUENCE, STAR_NODES } from './puzzle';

beforeEach(() => resetDiscoveryProgressForTests());

describe('discovery route and portal', () => {
  it('does not fabricate progress on direct incomplete visits', async () => {
    render(<MemoryRouter initialEntries={['/discover']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: /something is missing/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /return to star collector/i })).toHaveAttribute('href', '/games/star-collector');
    expect(screen.queryByRole('link', { name: /discover/i })).not.toBeInTheDocument();
  });

  it('gives an incorrect sequence a retry without solving the puzzle', async () => {
    discoverClue('star-path');
    discoverClue('memory-reflection');
    render(<MemoryRouter initialEntries={['/discover']}><App /></MemoryRouter>);
    await screen.findByRole('heading', { name: /follow the quiet line/i });
    const wrongNode = STAR_NODES.find(node => node.id !== PUZZLE_SEQUENCE[0])!;
    fireEvent.click(screen.getByRole('button', { name: new RegExp(wrongNode.name, 'i') }));
    expect(screen.getByRole('status')).toHaveTextContent(/line wandered/i);
    expect(screen.getByRole('button', { name: /try the constellation again/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /world is waking/i })).not.toBeInTheDocument();
  });

  it('accepts the clue-derived sequence and points the portal at the protected world route', async () => {
    discoverClue('star-path');
    discoverClue('memory-reflection');
    render(<MemoryRouter initialEntries={['/discover']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: /follow the quiet line/i })).toBeInTheDocument();
    for (const id of PUZZLE_SEQUENCE) {
      const node = STAR_NODES.find(item => item.id === id)!;
      fireEvent.click(screen.getByRole('button', { name: new RegExp(node.name, 'i') }));
    }
    expect(await screen.findByRole('heading', { name: /a little world is waking/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /continue to our little world/i })).toHaveAttribute('href', '/our-little-world');
  });
});
