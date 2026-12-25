import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StarCollectorGame } from './StarCollectorGame';

describe('StarCollectorGame controls', () => {
  it('explains the rules and starts an accessible game session', () => {
    render(<StarCollectorGame />);
    expect(screen.getByText(/A comet takes one lantern/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /play star collector/i }));
    expect(screen.getByLabelText(/star collector game field/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pause game/i })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /touch movement controls/i })).toBeInTheDocument();
  });

  it('supports pause, resume, keyboard pause, and a round restart without reload', () => {
    render(<StarCollectorGame />);
    fireEvent.click(screen.getByRole('button', { name: /play star collector/i }));
    fireEvent.click(screen.getByRole('button', { name: /pause game/i }));
    expect(screen.getByRole('heading', { name: /game paused/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^resume/i }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('heading', { name: /game paused/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /restart round/i }));
    expect(screen.getByRole('button', { name: /pause game/i })).toBeInTheDocument();
    expect(screen.getByText('TIME').parentElement).toHaveTextContent('60s');
  });
});
