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

    await user.click(screen.getByRole('button', { name: /review full path/i }));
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

    expect(completionPanel).toHaveTextContent('Your Steps');
    expect(completionPanel).toHaveTextContent('1');
    expect(completionPanel).toHaveTextContent('Known Shortest Path');
    expect(completionPanel).toHaveTextContent('4');
  });

  it('renders the ordered full-path review with explicit step numbers and endpoint labels', async () => {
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
      screen.getByText('Showing all 3 players in exact order from start to end.')
    ).toBeInTheDocument();
    const steps = screen.getAllByTestId('practice-full-path-step');
    expect(steps).toHaveLength(3);
    expect(steps[0]).toHaveTextContent('Step 1');
    expect(steps[0]).toHaveTextContent('Start Skater Start');
    expect(steps[1]).toHaveTextContent('Step 2');
    expect(steps[2]).toHaveTextContent('Finish Skater End');
    expect(screen.getByText(/Loaded in 84ms/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close full path/i }));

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
          message: 'The full connection path is temporarily unavailable. Please retry.',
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

    await user.click(screen.getByRole('button', { name: /retry full path/i }));
    await user.click(screen.getByRole('button', { name: /close full path/i }));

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

    expect(screen.getByRole('status')).toHaveTextContent(/loading the authoritative full connection path/i);
    await user.click(screen.getByRole('button', { name: /cancel full path/i }));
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
          message: 'Full path review is unavailable until this practice attempt is completed with a valid chain.',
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

    expect(screen.queryByRole('button', { name: /cancel full path/i })).not.toBeInTheDocument();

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

    expect(screen.queryByRole('button', { name: /close full path/i })).not.toBeInTheDocument();

    rerender(
      <CompletionResultPanel
        completionResult={completionResult}
        fullPathResult={{
          attemptEligibilityUnchanged: true,
          attemptId: 'practice-temporary-no-actions',
          interruptionRecoverable: true,
          kind: 'temporary_unavailable',
          message: 'The full connection path is temporarily unavailable. Please retry.',
          nextStep: 'retry_manually',
          pathStatus: 'temporary_unavailable',
          retryEligible: true,
          showPath: false
        }}
      />
    );

    expect(screen.queryByRole('button', { name: /retry full path/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /close full path/i })).not.toBeInTheDocument();

    rerender(
      <CompletionResultPanel
        completionResult={completionResult}
        fullPathResult={{
          attemptId: 'practice-unavailable-no-dismiss',
          kind: 'unavailable_invalid_or_incomplete',
          message:
            'Full path review is unavailable until this practice attempt is completed with a valid chain.',
          pathStatus: 'unavailable_invalid_or_incomplete',
          showPath: false
        }}
      />
    );

    expect(screen.queryByRole('button', { name: /dismiss/i })).not.toBeInTheDocument();
  });
});
