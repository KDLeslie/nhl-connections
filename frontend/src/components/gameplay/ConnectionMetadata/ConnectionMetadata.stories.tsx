/* Purpose: Document UC-36 connection metadata display states for primary, alternate, and incomplete evidence. */
import type { Meta, StoryObj } from '@storybook/react';
import { ConnectionMetadata } from './ConnectionMetadata';

const meta = {
  component: ConnectionMetadata,
  title: 'Gameplay/ConnectionMetadata'
} satisfies Meta<typeof ConnectionMetadata>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    metadata: {
      acceptedPlayerId: '8477934',
      alternateContextCount: 0,
      historyRecorded: true,
      participantAudience: 'all_active_participants',
      primaryMetadata: {
        completenessStatus: 'complete',
        gameType: 'regular_season',
        missingFields: [],
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      submissionId: 'submission-primary',
      turnId: 'turn-1'
    }
  }
};

export const WithAlternates: Story = {
  args: {
    alternateContextsState: {
      contexts: [
        {
          gameType: 'playoff',
          seasonLabel: '2024-2025',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        }
      ],
      errorMessage: null,
      isLoading: false,
      isOpen: true
    },
    metadata: {
      acceptedPlayerId: '8477934',
      alternateContextCount: 1,
      historyRecorded: true,
      participantAudience: 'all_active_participants',
      primaryMetadata: {
        completenessStatus: 'complete',
        gameType: 'regular_season',
        missingFields: [],
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      submissionId: 'submission-alternate',
      turnId: 'turn-1'
    }
  }
};

export const Incomplete: Story = {
  args: {
    metadata: {
      acceptedPlayerId: '8477934',
      alternateContextCount: 0,
      historyRecorded: true,
      participantAudience: 'all_active_participants',
      primaryMetadata: {
        completenessStatus: 'incomplete',
        gameType: null,
        missingFields: ['season', 'game_type'],
        seasonLabel: null,
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      submissionId: 'submission-incomplete',
      transparencyNotice:
        'Connection accepted. Metadata is incomplete because season and game type are unavailable.',
      turnId: 'turn-1'
    }
  }
};
