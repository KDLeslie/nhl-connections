/* Purpose: Document UC-39 connection explanation display states for primary, rejected, supporting-record, and warning scenarios. */
import type { Meta, StoryObj } from '@storybook/react';
import { ConnectionExplanation } from './ConnectionExplanation';

const meta = {
  component: ConnectionExplanation,
  title: 'Gameplay/ConnectionExplanation'
} satisfies Meta<typeof ConnectionExplanation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PrimaryAcceptedExplanation: Story = {
  args: {
    explanation: {
      acceptedPlayerId: '8477934',
      additionalSupportingRecordCount: 0,
      historyRecorded: true,
      nextTurnReady: true,
      participantAudience: 'all_active_participants',
      primaryExplanation: {
        completenessStatus: 'complete',
        explanationText:
          'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
        gameType: 'regular_season',
        missingFields: [],
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      submissionId: 'submission-story-1',
      turnId: 'turn-1'
    }
  }
};

export const RejectedSubmissionFeedback: Story = {
  args: {
    invalidFeedbackMessage: 'No qualifying NHL overlap was found. Submit a different player name.'
  }
};

export const SupportingRecordsReview: Story = {
  args: {
    explanation: {
      acceptedPlayerId: '8477934',
      additionalSupportingRecordCount: 2,
      historyRecorded: true,
      nextTurnReady: true,
      participantAudience: 'all_active_participants',
      primaryExplanation: {
        completenessStatus: 'complete',
        explanationText:
          'Connection accepted: both players were teammates on Toronto Maple Leafs during the 2023-2024 regular season.',
        gameType: 'regular_season',
        missingFields: [],
        seasonLabel: '2023-2024',
        teamDisplayName: 'Toronto Maple Leafs',
        teamId: '10'
      },
      submissionId: 'submission-story-2',
      turnId: 'turn-1'
    },
    supportingRecordsState: {
      errorMessage: null,
      isLoading: false,
      isOpen: true,
      supportingRecords: [
        {
          explanationText:
            'Connection accepted: both players were teammates on Edmonton Oilers during the 2024-2025 playoff.',
          gameType: 'playoff',
          seasonLabel: '2024-2025',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        },
        {
          explanationText:
            'Connection accepted: both players were teammates on Winnipeg Jets during the 2024-2025 regular season.',
          gameType: 'regular_season',
          seasonLabel: '2024-2025',
          teamDisplayName: 'Winnipeg Jets',
          teamId: '52'
        }
      ]
    }
  }
};

export const TransparencyWarning: Story = {
  args: {
    explanation: {
      acceptedPlayerId: '8477934',
      additionalSupportingRecordCount: 0,
      historyRecorded: true,
      nextTurnReady: true,
      participantAudience: 'all_active_participants',
      primaryExplanation: {
        completenessStatus: 'incomplete',
        explanationText: null,
        gameType: null,
        missingFields: ['season', 'game_type', 'explanation_text'],
        seasonLabel: null,
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      submissionId: 'submission-story-3',
      transparencyWarning:
        'Connection accepted. Explanation is incomplete because season, game type, detailed explanation text are unavailable.',
      turnId: 'turn-1'
    }
  }
};
