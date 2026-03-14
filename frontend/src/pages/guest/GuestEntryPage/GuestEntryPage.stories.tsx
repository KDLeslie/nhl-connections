/* Purpose: Document the guest entry page for default, safe-retry, and cooldown states. */
import type { Meta, StoryObj } from '@storybook/react';
import { GuestEntryPage } from './GuestEntryPage';

const meta = {
  component: GuestEntryPage,
  title: 'Guest/GuestEntryPage'
} satisfies Meta<typeof GuestEntryPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SafeRetryState: Story = {
  args: {
    startSession: async () => ({
      errorCode: 'GAME_START_FAILED_INITIAL',
      guestSessionId: 'guest-story',
      guestSessionStatus: 'retry_pending',
      kind: 'safe_retry',
      message: 'The game could not be started yet. You can retry from the guest entry point.',
      retryWindow: {
        allowedAttempts: 1,
        expiresInSeconds: 180,
        remainingAttempts: 1
      },
      safeRetryState: true
    })
  }
};

export const CooldownState: Story = {
  args: {
    startSession: async () => ({
      errorCode: 'GUEST_SESSION_THROTTLED',
      kind: 'throttled',
      message: 'Guest play is temporarily unavailable. Please retry when the cooldown ends.',
      retryAfterSeconds: 120
    })
  }
};
