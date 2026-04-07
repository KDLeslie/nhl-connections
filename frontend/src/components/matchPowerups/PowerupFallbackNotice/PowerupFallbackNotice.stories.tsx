/* Purpose: Document UC-15 fallback recovery notice visibility states. */
import type { Meta, StoryObj } from '@storybook/react';
import { PowerupFallbackNotice } from './PowerupFallbackNotice';

const meta: Meta<typeof PowerupFallbackNotice> = {
  component: PowerupFallbackNotice,
  title: 'Match Powerups/PowerupFallbackNotice'
};

export default meta;

type Story = StoryObj<typeof PowerupFallbackNotice>;

export const Hidden: Story = {
  args: {
    notice: null
  }
};

export const Visible: Story = {
  args: {
    notice: {
      fallbackNoticeText:
        'A powerup outcome was received with incomplete details. The latest state was restored.',
      feedbackOutcomeId: 'feedback-1',
      summaryMessage: 'Momentum Boost applied successfully.'
    }
  }
};
