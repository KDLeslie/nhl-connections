/* Purpose: Document the private-lobby status banner across ready, retry, and auth-gated states. */
import type { Meta, StoryObj } from '@storybook/react';
import { PrivateLobbyStatusBanner } from './PrivateLobbyStatusBanner';

const meta = {
  args: {
    kind: 'connected',
    message: 'Host connected. Share the invite when ready.'
  },
  component: PrivateLobbyStatusBanner,
  title: 'Private Lobby/Status Banner'
} satisfies Meta<typeof PrivateLobbyStatusBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Connected: Story = {};

export const RetryAvailable: Story = {
  args: {
    kind: 'recoverable_error',
    message: 'Realtime session did not attach. Retry without re-creating the lobby.',
    retryAfterSeconds: 60
  }
};

export const NeedsAuth: Story = {
  args: {
    kind: 'needs_auth',
    message: 'Sign in with a registered account to create a private lobby.'
  }
};
