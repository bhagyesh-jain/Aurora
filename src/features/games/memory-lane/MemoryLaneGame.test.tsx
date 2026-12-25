import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MemoryLaneGame } from './MemoryLaneGame';
import { readDiscoveryProgress, resetDiscoveryProgressForTests } from '../../discovery/progress';

beforeEach(() => resetDiscoveryProgressForTests());

describe('Memory Lane game controls', () => {
  it('exposes labelled cards, difficulty choices, instructions, and round controls', () => {
    render(<MemoryLaneGame />);
    expect(screen.getByRole('group', { name: /easy board, 6 pairs/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /hidden/i })).toHaveLength(12);
    expect(screen.getByText(/reveal two cards per move/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /hard, 12 pairs/i }));
    expect(screen.getByRole('group', { name: /hard board, 12 pairs/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /hidden/i })).toHaveLength(24);
    expect(screen.getByRole('status')).toHaveTextContent(/previous round was safely reset/i);
  });

  it('prevents a third card selection while a mismatch is waiting to resolve', () => {
    render(<MemoryLaneGame />);
    const cards = screen.getAllByRole('button', { name: /hidden/i });
    const firstLabel = cards[0].getAttribute('aria-label')!.split(',')[0];
    const second = cards.find(card => !card.getAttribute('aria-label')!.startsWith(firstLabel))!;
    fireEvent.click(cards[0]);
    fireEvent.click(second);
    const third = screen.getAllByRole('button', { name: /hidden/i })[0];
    fireEvent.click(third);
    expect(third).toHaveAttribute('aria-label', expect.stringMatching(/hidden/));
    expect(screen.getByText(/changing difficulty starts a fresh round/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/not a match/i);
  });

  it('cancels an old mismatch callback when restarting the round', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    try {
      render(<MemoryLaneGame />);
      const cards = screen.getAllByRole('button', { name: /hidden/i });
      const firstLabel = cards[0].getAttribute('aria-label')!.split(',')[0];
      const second = cards.find(card => !card.getAttribute('aria-label')!.startsWith(firstLabel))!;
      fireEvent.click(cards[0]);
      fireEvent.click(second);
      fireEvent.click(screen.getByRole('button', { name: /restart/i }));
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getAllByRole('button', { name: /hidden/i })).toHaveLength(12);
      expect(screen.getByText('MOVES').parentElement).toHaveTextContent('MOVES0');
    } finally {
      vi.useRealTimers();
    }
  });

  it('quietly records the Crescent moon match as a single optional clue', async () => {
    render(<MemoryRouter><MemoryLaneGame /></MemoryRouter>);
    const pair = screen.getAllByRole('button', { name: /crescent moon, hidden/i });
    fireEvent.click(pair[0]);
    fireEvent.click(pair[1]);
    expect(await screen.findByText(/a pale trail appears between those old symbols/i)).toBeInTheDocument();
    expect(readDiscoveryProgress().clues).toContain('memory-reflection');
    expect(screen.getByText('SCORE').parentElement).toHaveTextContent('SCORE100');
  });
});
