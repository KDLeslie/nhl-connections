/* Purpose: Document canonical ranked queue status wording for searching, expansion, delay, timeout, and reconnect states. */
import type { Meta, StoryObj } from '@storybook/react';
import { RankedQueueStatus } from './RankedQueueStatus';

const baseState = {
  activeBandState: 'initial',
  isRealtimeConnected: true,
  lastError: null,
  lastUpdatedAt: '2026-03-21T00:00:00.000Z',
  matchId: null,
  message: 'Searching for in-band opponents with connection priority.',
  messageCode: 'RANKED_QUEUE_SEARCHING',
  participantId: null,
  preferredOpponentClass: 'connection_priority_within_band',
  ratingStatus: 'established',
  requestId: 'request-story',
  status: 'searching_initial_band',
  timeoutAt: '2026-03-21T00:00:45.000Z',
  viewState: 'searching',
  waitProgressSeconds: 5
} as const;

const meta: Meta<typeof RankedQueueStatus> = {
  component: RankedQueueStatus,
  title: 'Matchmaking/RankedQueueStatus'
};

export default meta;
type Story = StoryObj<typeof RankedQueueStatus>;

export const Idle: Story = {
  args: {
    state: {
      ...baseState,
      message: 'Enter ranked queue to start searching for a fair opponent.',
      messageCode: null,
      requestId: null,
      status: null,
      viewState: 'idle'
    }
  }
};

export const SearchingInitial: Story = {
  args: {
    state: {
      ...baseState
    }
  }
};

export const SearchingExpanded: Story = {
  args: {
    state: {
      ...baseState,
      activeBandState: 'expanded',
      message: 'Search has expanded to include a wider rating range while keeping fairness constraints.',
      messageCode: 'RANKED_QUEUE_EXPANDED',
      status: 'searching_expanded_band',
      viewState: 'expanded',
      waitProgressSeconds: 20
    }
  }
};

export const DelayedAndRequeued: Story = {
  args: {
    state: {
      ...baseState,
      message:
        'Match creation was delayed. Your queue request stays active with preserved wait progress.',
      messageCode: 'RANKED_QUEUE_CREATION_DELAY',
      preferredOpponentClass: 'provisional_preferred',
      ratingStatus: 'provisional',
      status: 'requeued_after_creation_failure',
      viewState: 'delayed',
      waitProgressSeconds: 24
    }
  }
};

export const TimedOutReconnect: Story = {
  args: {
    state: {
      ...baseState,
      isRealtimeConnected: false,
      message: 'No acceptable opponent was found before timeout. You can start a fresh queue request.',
      messageCode: 'RANKED_QUEUE_NO_MATCH_FOUND',
      preferredOpponentClass: 'provisional_preferred',
      ratingStatus: 'provisional',
      status: 'timed_out',
      viewState: 'timed_out',
      waitProgressSeconds: 46
    }
  }
};
