/* Purpose: Document the concurrent-session replacement notice component. */
import type { Meta, StoryObj } from '@storybook/react';
import { ConcurrentSessionNotice } from './ConcurrentSessionNotice';

const meta = {
  component: ConcurrentSessionNotice,
  title: 'Auth/ConcurrentSessionNotice'
} satisfies Meta<typeof ConcurrentSessionNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    displacedSessionAt: '2026-03-14T12:00:00.000Z',
    recommendedNextAction: 're_authenticate_displaced_device',
    supportReference: 'AUTH-SESSION-REPLACED'
  }
};
