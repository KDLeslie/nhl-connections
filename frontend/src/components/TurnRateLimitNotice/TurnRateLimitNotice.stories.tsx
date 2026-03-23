/* Purpose: Showcase UC-07 rate-limit cooldown messaging states in Storybook for UX validation. */
import type { Meta, StoryObj } from '@storybook/react';
import { TurnRateLimitNotice } from './TurnRateLimitNotice';

const meta = {
  component: TurnRateLimitNotice,
  title: 'Turn/TurnRateLimitNotice'
} satisfies Meta<typeof TurnRateLimitNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ActiveCooldown: Story = {
  args: {
    cooldownUntil: '2026-03-20T18:00:05.000Z',
    currentTime: new Date('2026-03-20T18:00:02.000Z'),
    message: 'Too many guesses in a short time.'
  }
};

export const CooldownExpired: Story = {
  args: {
    cooldownUntil: '2026-03-20T18:00:02.000Z',
    currentTime: new Date('2026-03-20T18:00:05.000Z'),
    message: 'Too many guesses in a short time.'
  }
};
