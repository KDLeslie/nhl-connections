/* Purpose: Document spectator-chain view states for ready, restricted, and long-history scenarios. */
import type { Meta, StoryObj } from '@storybook/react';
import { SpectatorChainView } from './SpectatorChainView';

const sessionContext = {
  playerType: 'registered_user' as const,
  sessionId: 'session-spectator'
};

const meta: Meta<typeof SpectatorChainView> = {
  component: SpectatorChainView,
  title: 'Spectator/SpectatorChainView'
};

export default meta;

type Story = StoryObj<typeof SpectatorChainView>;

export const Ready: Story = {
  args: {
    loadChainSnapshot: async () => ({
      entries: [
        {
          entryIndex: 0,
          playerName: 'Connor McDavid'
        },
        {
          entryIndex: 1,
          playerName: 'Leon Draisaitl'
        }
      ],
      lastEntryIndex: 1,
      matchId: 'match-story',
      snapshotVersion: 1,
      visibilityStatus: 'available'
    }),
    matchId: 'match-story',
    pollIntervalMilliseconds: 100000,
    sessionContext
  }
};

export const Restricted: Story = {
  args: {
    loadChainSnapshot: async () => ({
      matchId: 'match-story',
      message: 'Chain view unavailable in this match.',
      snapshotVersion: 0,
      visibilityStatus: 'restricted_live'
    }),
    matchId: 'match-story',
    pollIntervalMilliseconds: 100000,
    sessionContext
  }
};

export const LongHistory: Story = {
  args: {
    loadChainSnapshot: async () => ({
      entries: Array.from({ length: 52 }, (_, index) => ({
        entryIndex: index,
        playerName: `Player ${index}`
      })),
      lastEntryIndex: 51,
      matchId: 'match-story',
      snapshotVersion: 51,
      visibilityStatus: 'available'
    }),
    matchId: 'match-story',
    pollIntervalMilliseconds: 100000,
    sessionContext
  }
};

