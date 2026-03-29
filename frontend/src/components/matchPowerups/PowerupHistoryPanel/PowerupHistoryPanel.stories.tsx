/* Purpose: Document UC-15 powerup history panel states for empty and populated match history views. */
import type { Meta, StoryObj } from '@storybook/react';
import { PowerupHistoryPanel } from './PowerupHistoryPanel';

const meta: Meta<typeof PowerupHistoryPanel> = {
  component: PowerupHistoryPanel,
  title: 'Match Powerups/PowerupHistoryPanel'
};

export default meta;

type Story = StoryObj<typeof PowerupHistoryPanel>;

export const Empty: Story = {
  args: {
    entries: []
  }
};

export const Populated: Story = {
  args: {
    entries: [
      {
        feedbackOutcomeId: 'feedback-1',
        historyEntryId: 'history-1',
        historySummary: 'Momentum Boost applied successfully.',
        initiatingParticipantId: 'account:initiator',
        matchId: 'match-1',
        outcomeType: 'full_effect',
        powerupId: 'powerup-momentum',
        recordedAt: '2026-03-28T20:00:00.000Z'
      },
      {
        feedbackOutcomeId: 'feedback-2',
        historyEntryId: 'history-2',
        historySummary: 'Target Lock applied partially. Secondary suppression skipped.',
        initiatingParticipantId: 'account:initiator',
        matchId: 'match-1',
        outcomeType: 'partial_effect',
        powerupId: 'powerup-target-lock',
        recordedAt: '2026-03-28T20:00:01.000Z'
      }
    ]
  }
};
