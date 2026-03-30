/* Purpose: Document UC-16 live opponent notice component states for rich single and queued updates. */

import type { Meta, StoryObj } from '@storybook/react';
import { OpponentPowerupNotice } from './OpponentPowerupNotice';

const meta: Meta<typeof OpponentPowerupNotice> = {
  title: 'MatchPowerups/OpponentPowerupNotice',
  component: OpponentPowerupNotice
};

export default meta;
type Story = StoryObj<typeof OpponentPowerupNotice>;

const baseNotice = {
  activationRequestId: 'activation-1',
  affectedView: {
    availableActionsChanged: true,
    chainStateChanged: false,
    timerStateChanged: true,
    turnStateChanged: true
  },
  authoritativeStateVersion: 3,
  effectSummary: 'Target Lock prevented one action this turn.',
  headlineText: 'account:opponent activated Target Lock.',
  initiatingParticipantId: 'account:opponent',
  matchId: 'match-1',
  powerupId: 'powerup-target-lock',
  presentationMode: 'rich_notice' as const,
  publishedAt: '2026-03-29T18:30:00.000Z',
  recipientParticipantId: 'account:viewer',
  sequenceNumber: 2,
  usageOutcomeId: 'usage-2'
};

export const SingleNotice: Story = {
  args: {
    notice: baseNotice,
    orderedNotices: [baseNotice]
  }
};

export const QueuedNotices: Story = {
  args: {
    notice: baseNotice,
    orderedNotices: [
      {
        ...baseNotice,
        sequenceNumber: 1,
        usageOutcomeId: 'usage-1'
      },
      baseNotice
    ]
  }
};
