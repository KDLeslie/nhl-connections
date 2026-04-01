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
    const onViewFullPath = vi.fn();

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
        onViewFullPath={onViewFullPath}
      />
    );

    expect(screen.getByTestId('practice-completion-panel')).toHaveTextContent('You reached Finish Skater.');
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view optimal solution/i }));
    await user.click(screen.getByRole('button', { name: /start new challenge/i }));

    expect(onViewFullPath).toHaveBeenCalledTimes(1);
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

    expect(completionPanel).toHaveTextContent('Your Connections');
    expect(completionPanel).toHaveTextContent('1');
    expect(completionPanel).toHaveTextContent('Optimal Connections');
    expect(completionPanel).toHaveTextContent('4');
  });

  it('renders give-up review copy when the player ends the challenge before solving it', () => {
    render(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          outcome: 'gave_up',
          shortestPathLength: 3,
          stepCount: 1
        }}
        endPlayer={{
          displayName: 'Finish Skater',
          playerId: 'player-finish'
        }}
      />
    );

    const completionPanel = screen.getByTestId('practice-completion-panel');

    expect(completionPanel).toHaveTextContent('Challenge Ended');
    expect(completionPanel).toHaveTextContent('Optimal solution ready');
    expect(completionPanel).toHaveTextContent('You gave up before reaching Finish Skater.');
  });

  it('falls back to generic give-up copy when no end player is available', () => {
    render(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          outcome: 'gave_up',
          shortestPathLength: 3,
          stepCount: 1
        }}
      />
    );

    expect(screen.getByTestId('practice-completion-panel')).toHaveTextContent(
      'You gave up before reaching the final player.'
    );
  });

  it('renders the ordered full-path review with accepted-chain styling and endpoint badges', async () => {
    const user = userEvent.setup();
    const onCloseFullPath = vi.fn();

    render(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          shortestPathLength: 2,
          stepCount: 2
        }}
        fullPathResult={{
          attemptId: 'practice-full-path',
          displayLatencyMs: 84,
          endPlayer: {
            displayName: 'Finish Skater',
            playerId: 'player-finish'
          },
          fullPath: [
            {
              displayName: 'Start Skater',
              overlapSeasonContext: '2025-2026',
              playerId: 'player-start',
              sequenceIndex: 0,
              teamContext: 'Edmonton Oilers'
            },
            {
              displayName: 'Middle Skater',
              overlapSeasonContext: '2025-2026',
              playerId: 'player-middle',
              sequenceIndex: 1,
              teamContext: 'Edmonton Oilers'
            },
            {
              displayName: 'Finish Skater',
              overlapSeasonContext: '2025-2026',
              playerId: 'player-finish',
              sequenceIndex: 2,
              teamContext: 'Edmonton Oilers'
            }
          ],
          fullSequenceVisible: true,
          kind: 'available',
          orderIndicatorMode: 'explicit_sequence_index',
          pathStatus: 'available',
          startPlayer: {
            displayName: 'Start Skater',
            playerId: 'player-start'
          }
        }}
        onCloseFullPath={onCloseFullPath}
      />
    );

    expect(
      screen.getByText('Follow the minimum player chain from the start player to the end player.')
    ).toBeInTheDocument();
    const steps = screen.getAllByTestId('practice-full-path-step');
    expect(steps).toHaveLength(3);
    expect(steps[0]).toHaveTextContent('1');
    expect(steps[0]).toHaveTextContent('Start Skater');
    expect(steps[0]).toHaveTextContent('Edmonton Oilers');
    expect(steps[0]).toHaveTextContent('2025-2026');
    expect(steps[0]).toHaveTextContent('Start');
    expect(steps[0]).not.toHaveTextContent('Step 1');
    expect(steps[1]).toHaveTextContent('2');
    expect(steps[1]).toHaveTextContent('Middle Skater');
    expect(steps[2]).toHaveTextContent('3');
    expect(steps[2]).toHaveTextContent('Finish Skater');
    expect(steps[2]).toHaveTextContent('End');
    expect(screen.getByText(/3 players\. 2 connections\. Loaded in 84ms\./i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close optimal solution/i }));

    expect(onCloseFullPath).toHaveBeenCalledTimes(1);
  });

  it('renders retry and cancel controls for temporarily unavailable full-path reviews', async () => {
    const user = userEvent.setup();
    const onCloseFullPath = vi.fn();
    const onRetryFullPath = vi.fn();

    render(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          shortestPathLength: 3,
          stepCount: 4
        }}
        fullPathResult={{
          attemptEligibilityUnchanged: true,
          attemptId: 'practice-temporary',
          interruptionRecoverable: true,
          kind: 'temporary_unavailable',
          message: 'The optimal solution is temporarily unavailable. Please retry.',
          nextStep: 'retry_manually',
          pathStatus: 'temporary_unavailable',
          retryEligible: true,
          showPath: false
        }}
        onCloseFullPath={onCloseFullPath}
        onRetryFullPath={onRetryFullPath}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/temporarily unavailable/i);

    await user.click(screen.getByRole('button', { name: /retry optimal solution/i }));
    await user.click(screen.getByRole('button', { name: /close optimal solution/i }));

    expect(onRetryFullPath).toHaveBeenCalledTimes(1);
    expect(onCloseFullPath).toHaveBeenCalledTimes(1);
  });

  it('renders loading and unavailable states without showing partial path content', async () => {
    const user = userEvent.setup();
    const onCloseFullPath = vi.fn();

    const { rerender } = render(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          shortestPathLength: 3,
          stepCount: 4
        }}
        isLoadingFullPath={true}
        onCloseFullPath={onCloseFullPath}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(/loading the authoritative optimal solution/i);
    await user.click(screen.getByRole('button', { name: /cancel optimal solution/i }));
    expect(onCloseFullPath).toHaveBeenCalledTimes(1);

    rerender(
      <CompletionResultPanel
        completionResult={{
          completedAt: '2026-03-27T12:05:00.000Z',
          shortestPathLength: 3,
          stepCount: 4
        }}
        fullPathResult={{
          attemptId: 'practice-unavailable',
          kind: 'unavailable_invalid_or_incomplete',
          message: 'The optimal solution is unavailable until this practice attempt is completed or given up.',
          pathStatus: 'unavailable_invalid_or_incomplete',
          showPath: false
        }}
        onCloseFullPath={onCloseFullPath}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(/unavailable until this practice attempt is completed/i);
    expect(screen.queryByTestId('practice-full-path-list')).not.toBeInTheDocument();
  });

  it('omits optional full-path controls when close or retry callbacks are not provided', () => {
    const completionResult = {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 3,
      stepCount: 4
    };

    const { rerender } = render(
      <CompletionResultPanel completionResult={completionResult} isLoadingFullPath={true} />
    );

    expect(screen.queryByRole('button', { name: /cancel optimal solution/i })).not.toBeInTheDocument();

    rerender(
      <CompletionResultPanel
        completionResult={completionResult}
        fullPathResult={{
          attemptId: 'practice-available-no-close',
          displayLatencyMs: 21,
          endPlayer: {
            displayName: 'Finish Skater',
            playerId: 'player-finish'
          },
          fullPath: [
            {
              displayName: 'Start Skater',
              overlapSeasonContext: '2025-2026',
              playerId: 'player-start',
              sequenceIndex: 0,
              teamContext: 'Edmonton Oilers'
            },
            {
              displayName: 'Finish Skater',
              overlapSeasonContext: '2025-2026',
              playerId: 'player-finish',
              sequenceIndex: 1,
              teamContext: 'Edmonton Oilers'
            }
          ],
          fullSequenceVisible: true,
          kind: 'available',
          orderIndicatorMode: 'explicit_sequence_index',
          pathStatus: 'available',
          startPlayer: {
            displayName: 'Start Skater',
            playerId: 'player-start'
          }
        }}
      />
    );

    expect(screen.queryByRole('button', { name: /close optimal solution/i })).not.toBeInTheDocument();

    rerender(
      <CompletionResultPanel
        completionResult={completionResult}
        fullPathResult={{
          attemptEligibilityUnchanged: true,
          attemptId: 'practice-temporary-no-actions',
          interruptionRecoverable: true,
          kind: 'temporary_unavailable',
          message: 'The optimal solution is temporarily unavailable. Please retry.',
          nextStep: 'retry_manually',
          pathStatus: 'temporary_unavailable',
          retryEligible: true,
          showPath: false
        }}
      />
    );

    expect(screen.queryByRole('button', { name: /retry optimal solution/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /close optimal solution/i })).not.toBeInTheDocument();

    rerender(
      <CompletionResultPanel
        completionResult={completionResult}
        fullPathResult={{
          attemptId: 'practice-unavailable-no-dismiss',
          kind: 'unavailable_invalid_or_incomplete',
          message:
            'The optimal solution is unavailable until this practice attempt is completed or given up.',
          pathStatus: 'unavailable_invalid_or_incomplete',
          showPath: false
        }}
      />
    );

    expect(screen.queryByRole('button', { name: /dismiss/i })).not.toBeInTheDocument();
  });
});
