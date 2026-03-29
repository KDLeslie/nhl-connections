/* Purpose: Verify single-player practice completion metrics render correctly with and without replay actions. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CompletionResultPanel } from './CompletionResultPanel';

describe('CompletionResultPanel', () => {
  it('renders nothing when no completion result is available', () => {
    const { container } = render(<CompletionResultPanel completionResult={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders completion metrics and calls the replay action when requested', async () => {
    const user = userEvent.setup();
    const onStartNewChallenge = vi.fn();

    render(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          shortestPathLength: 2,
          stepCount: 3
        }}
        endPlayer={{
          displayName: 'Finish Skater',
          playerId: 'player-finish'
        }}
        onStartNewChallenge={onStartNewChallenge}
      />
    );

    expect(screen.getByTestId('practice-completion-panel')).toHaveTextContent('You reached Finish Skater.');
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /start new challenge/i }));

    expect(onStartNewChallenge).toHaveBeenCalledTimes(1);
  });

  it('falls back to generic solved copy and disables replay when no callback is provided', () => {
    render(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          shortestPathLength: 4,
          stepCount: 6
        }}
      />
    );

    expect(screen.getByTestId('practice-completion-panel')).toHaveTextContent(
      'You reached the final player.'
    );
    expect(screen.getByRole('button', { name: /start new challenge/i })).toBeDisabled();
  });

  it('renders a clearly labeled positive step count for single-step solutions', () => {
    render(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          shortestPathLength: 4,
          stepCount: 1
        }}
        endPlayer={{
          displayName: 'One Step Away',
          playerId: 'player-one-step'
        }}
      />
    );

    const completionPanel = screen.getByTestId('practice-completion-panel');

    expect(completionPanel).toHaveTextContent('Your Steps');
    expect(completionPanel).toHaveTextContent('1');
    expect(completionPanel).toHaveTextContent('Known Shortest Path');
    expect(completionPanel).toHaveTextContent('4');
  });
});
