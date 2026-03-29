/* Purpose: Document UC-15 live and reconnect feedback states for in-match powerup outcomes. */
import type { Meta, StoryObj } from '@storybook/react';
import { PowerupFeedbackBanner } from './PowerupFeedbackBanner';

const meta: Meta<typeof PowerupFeedbackBanner> = {
  component: PowerupFeedbackBanner,
  title: 'Match Powerups/PowerupFeedbackBanner'
};

export default meta;

type Story = StoryObj<typeof PowerupFeedbackBanner>;

export const Hidden: Story = {
  args: {
    feedback: null,
    reconnectSummaries: []
  }
};

export const ExplicitFullEffect: Story = {
  args: {
    feedback: {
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
    },
    reconnectSummaries: []
  }
};

export const PartialEffectWithReconnect: Story = {
  args: {
    feedback: {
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
    },
    reconnectSummaries: [
      {
        authoritativeStateVersion: 5,
        feedbackOutcomeId: 'feedback-2',
        historyEntryId: 'history-2',
        outcomeType: 'partial_effect',
        participantId: 'account:initiator',
        powerupId: 'powerup-target-lock',
        publishedAt: '2026-03-28T20:00:03.000Z',
        reconnectSummaryId: 'reconnect-1',
        summaryMessage: 'Target Lock applied partially. Some effects were blocked.'
      }
    ]
  }
};
