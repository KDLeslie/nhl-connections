/* Purpose: Document the UC-18 join-public-lobby component states for Storybook review. */
import type { Meta, StoryObj } from '@storybook/react';
import { JoinPublicLobby } from './JoinPublicLobby';

const meta = {
  component: JoinPublicLobby,
  title: 'Matchmaking/JoinPublicLobby'
} satisfies Meta<typeof JoinPublicLobby>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NeedsSession: Story = {
  args: {
    sessionContext: null
  }
};

export const RegisteredReady: Story = {
  args: {
    sessionContext: {
      playerType: 'registered_user',
      sessionId: 'session-story'
    }
  }
};

export const GuestReady: Story = {
  args: {
    sessionContext: {
      guestSessionId: 'guest-story',
      playerType: 'guest_user'
    }
  }
};
