/* Purpose: Verify UC-15 explicit feedback and reconnect summary rendering for full and partial outcomes. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PowerupFeedbackBanner } from './PowerupFeedbackBanner';

describe('PowerupFeedbackBanner', () => {
  it('renders nothing when there is no live feedback and no reconnect summary', () => {
    render(<PowerupFeedbackBanner feedback={null} reconnectSummaries={[]} />);

    expect(screen.queryByTestId('powerup-feedback-banner')).toBeNull();
  });

  it('renders full-effect explicit feedback without partial details', () => {
    render(
      <PowerupFeedbackBanner
        feedback={{
          activationRequestId: 'activation-1',
          affectedView: {
            availableActionsChanged: true,
            chainStateChanged: false,
            historyChanged: true,
            timerStateChanged: true,
            turnStateChanged: true
          },
          authoritativeStateVersion: 4,
          deliveryMode: 'explicit_message',
          effectSummary: 'Target lock is active for one turn.',
          feedbackOutcomeId: 'feedback-1',
          headlineMessage: 'Target Lock applied successfully.',
          historyEntryId: 'history-1',
          initiatingParticipantId: 'account:initiator',
          matchId: 'match-1',
          outcomeType: 'full_effect',
          powerupId: 'powerup-target-lock',
          publishedAt: '2026-03-28T20:00:00.000Z',
          recipientMode: 'initiating_player',
          recipientParticipantId: 'account:initiator'
        }}
      />
    );

    expect(screen.getByTestId('powerup-feedback-headline')).toHaveTextContent(
      'Target Lock applied successfully.'
    );
    expect(screen.getByTestId('powerup-feedback-summary')).toHaveTextContent(
      'Target lock is active for one turn.'
    );
    expect(screen.queryByTestId('powerup-feedback-partial-effect')).toBeNull();
  });

  it('renders partial-effect details when present', () => {
    render(
      <PowerupFeedbackBanner
        feedback={{
          activationRequestId: 'activation-2',
          affectedView: {
            availableActionsChanged: true,
            chainStateChanged: true,
            historyChanged: true,
            timerStateChanged: true,
            turnStateChanged: true
          },
          authoritativeStateVersion: 5,
          deliveryMode: 'explicit_message',
          effectSummary: 'Some effects were blocked by match constraints.',
          feedbackOutcomeId: 'feedback-2',
          headlineMessage: 'Target Lock applied partially.',
          historyEntryId: 'history-2',
          initiatingParticipantId: 'account:initiator',
          matchId: 'match-1',
          outcomeType: 'partial_effect',
          partialEffect: {
            appliedEffects: ['Primary lock applied'],
            constraintReason: 'target_locked',
            unappliedEffects: ['Secondary suppression skipped']
          },
          powerupId: 'powerup-target-lock',
          publishedAt: '2026-03-28T20:00:01.000Z',
          recipientMode: 'initiating_player',
          recipientParticipantId: 'account:initiator'
        }}
      />
    );

    expect(screen.getByTestId('powerup-feedback-partial-effect')).toHaveTextContent(
      'Primary lock applied'
    );
    expect(screen.getByTestId('powerup-feedback-partial-effect')).toHaveTextContent(
      'Secondary suppression skipped'
    );
  });

  it('renders the latest reconnect summary when no live explicit feedback is available', () => {
    render(
      <PowerupFeedbackBanner
        feedback={null}
        reconnectSummaries={[
          {
            authoritativeStateVersion: 2,
            feedbackOutcomeId: 'feedback-early',
            historyEntryId: 'history-early',
            outcomeType: 'full_effect',
            participantId: 'account:initiator',
            powerupId: 'powerup-early',
            publishedAt: '2026-03-28T20:00:02.000Z',
            reconnectSummaryId: 'reconnect-early',
            summaryMessage: 'Earlier reconnect summary.'
          },
          {
            authoritativeStateVersion: 3,
            feedbackOutcomeId: 'feedback-latest',
            historyEntryId: 'history-latest',
            outcomeType: 'partial_effect',
            participantId: 'account:initiator',
            powerupId: 'powerup-latest',
            publishedAt: '2026-03-28T20:00:03.000Z',
            reconnectSummaryId: 'reconnect-latest',
            summaryMessage: 'Latest reconnect summary.'
          }
        ]}
      />
    );

    expect(screen.getByTestId('powerup-feedback-reconnect-summary')).toHaveTextContent(
      'Latest reconnect summary.'
    );
  });
});
