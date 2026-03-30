/* Purpose: Document the completion metrics panel and UC-33 full-path review states. */
import type { Meta, StoryObj } from '@storybook/react';
import { CompletionResultPanel } from './CompletionResultPanel';

const meta = {
  component: CompletionResultPanel,
  title: 'Practice/CompletionResultPanel'
} satisfies Meta<typeof CompletionResultPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Solved: Story = {
  args: {
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 2,
      stepCount: 3
    },
    endPlayer: {
      displayName: 'Nathan MacKinnon',
      playerId: '8477492'
    }
  }
};

export const ReplayReady: Story = {
  args: {
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 4,
      stepCount: 5
    },
    endPlayer: {
      displayName: 'Cale Makar',
      playerId: '8480069'
    },
    onStartNewChallenge: () => {},
    onViewFullPath: () => {}
  }
};

export const FullPathVisible: Story = {
  args: {
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 3,
      stepCount: 3
    },
    fullPathResult: {
      attemptId: 'practice-story-full-path',
      displayLatencyMs: 76,
      endPlayer: {
        displayName: 'Nathan MacKinnon',
        playerId: '8477492'
      },
      fullPath: [
        {
          displayName: 'Connor McDavid',
          overlapSeasonContext: '2025-2026',
          playerId: '8478402',
          sequenceIndex: 0,
          teamContext: 'Edmonton Oilers'
        },
        {
          displayName: 'Leon Draisaitl',
          overlapSeasonContext: '2025-2026',
          playerId: '8477934',
          sequenceIndex: 1,
          teamContext: 'Edmonton Oilers'
        },
        {
          displayName: 'Cale Makar',
          overlapSeasonContext: '2019-2020',
          playerId: '8480069',
          sequenceIndex: 2,
          teamContext: 'Colorado Avalanche'
        },
        {
          displayName: 'Nathan MacKinnon',
          overlapSeasonContext: '2019-2020',
          playerId: '8477492',
          sequenceIndex: 3,
          teamContext: 'Colorado Avalanche'
        }
      ],
      fullSequenceVisible: true,
      kind: 'available',
      orderIndicatorMode: 'explicit_sequence_index',
      pathStatus: 'available',
      startPlayer: {
        displayName: 'Connor McDavid',
        playerId: '8478402'
      }
    },
    onCloseFullPath: () => {},
    onStartNewChallenge: () => {}
  }
};

export const TemporaryUnavailable: Story = {
  args: {
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 4,
      stepCount: 5
    },
    fullPathResult: {
      attemptEligibilityUnchanged: true,
      attemptId: 'practice-story-temporary',
      interruptionRecoverable: true,
      kind: 'temporary_unavailable',
      message: 'The full connection path is temporarily unavailable. Please retry.',
      nextStep: 'retry_manually',
      pathStatus: 'temporary_unavailable',
      retryEligible: true,
      showPath: false
    },
    onCloseFullPath: () => {},
    onRetryFullPath: () => {},
    onStartNewChallenge: () => {}
  }
};

export const LoadingCancelable: Story = {
  args: {
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 4,
      stepCount: 5
    },
    isLoadingFullPath: true,
    onCloseFullPath: () => {},
    onStartNewChallenge: () => {}
  }
};

export const UnavailableDismissible: Story = {
  args: {
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 4,
      stepCount: 5
    },
    fullPathResult: {
      attemptId: 'practice-story-unavailable',
      kind: 'unavailable_invalid_or_incomplete',
      message:
        'Full path review is unavailable until this practice attempt is completed with a valid chain.',
      pathStatus: 'unavailable_invalid_or_incomplete',
      showPath: false
    },
    onCloseFullPath: () => {},
    onStartNewChallenge: () => {}
  }
};
