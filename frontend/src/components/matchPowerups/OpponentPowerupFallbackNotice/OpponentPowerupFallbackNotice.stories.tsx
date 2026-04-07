/* Purpose: Document UC-16 text fallback notice component states for absent and visible fallback content. */

import type { Meta, StoryObj } from '@storybook/react';
import { OpponentPowerupFallbackNotice } from './OpponentPowerupFallbackNotice';

const meta: Meta<typeof OpponentPowerupFallbackNotice> = {
  title: 'MatchPowerups/OpponentPowerupFallbackNotice',
  component: OpponentPowerupFallbackNotice
};

export default meta;
type Story = StoryObj<typeof OpponentPowerupFallbackNotice>;

export const Empty: Story = {
  args: {
    notice: null
  }
};

export const TextFallback: Story = {
  args: {
    notice: {
      effectSummary: 'Target Lock prevented one action this turn.',
      headlineText: 'account:opponent used Target Lock.',
      usageOutcomeId: 'usage-1'
    }
  }
};
