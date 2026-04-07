/* Purpose: Document UC-16 reconnect summary component states for empty and multi-summary recovery flows. */

import type { Meta, StoryObj } from '@storybook/react';
import { OpponentPowerupSummary } from './OpponentPowerupSummary';

const meta: Meta<typeof OpponentPowerupSummary> = {
  title: 'MatchPowerups/OpponentPowerupSummary',
  component: OpponentPowerupSummary
};

export default meta;
type Story = StoryObj<typeof OpponentPowerupSummary>;

export const Empty: Story = {
  args: {
    summaries: []
  }
};

export const Populated: Story = {
  args: {
    summaries: [
      {
        authoritativeStateVersion: 3,
        initiatingParticipantId: 'account:opponent',
        participantId: 'account:viewer',
        powerupId: 'powerup-1',
        publishedAt: '2026-03-29T18:30:03.000Z',
        reconnectSummaryId: 'reconnect-1',
        sequenceNumber: 1,
        summaryMessage: 'First summary',
        usageOutcomeId: 'usage-1'
      },
      {
        authoritativeStateVersion: 4,
        initiatingParticipantId: 'account:opponent',
        participantId: 'account:viewer',
        powerupId: 'powerup-2',
        publishedAt: '2026-03-29T18:30:04.000Z',
        reconnectSummaryId: 'reconnect-2',
        sequenceNumber: 2,
        summaryMessage: 'Second summary',
        usageOutcomeId: 'usage-2'
      }
    ]
  }
};
