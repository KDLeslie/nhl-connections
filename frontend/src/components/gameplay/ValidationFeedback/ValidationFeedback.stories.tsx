/* Purpose: Document accepted, rejected, ambiguous, and unavailable UC-35 feedback states. */
import type { Meta, StoryObj } from '@storybook/react';
import { ValidationFeedback } from './ValidationFeedback';

const meta = {
  component: ValidationFeedback,
  title: 'Gameplay/ValidationFeedback'
} satisfies Meta<typeof ValidationFeedback>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Accepted: Story = {
  args: {
    result: {
      canonicalPlayerId: '8477934',
      evidenceSummary: {
        evidenceSource: 'derived_from_nhl_game_records',
        gameType: 'regular_season',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      kind: 'accepted',
      stateChanged: true,
      submissionId: 'submission-accepted',
      turnAdvanced: true
    }
  }
};

export const Rejected: Story = {
  args: {
    result: {
      canonicalPlayerId: '8483512',
      kind: 'rejected',
      message: 'No qualifying NHL teammate overlap was found. Submit a different player name.',
      reasonCode: 'no_qualifying_teammate_overlap',
      stateChanged: false,
      submissionId: 'submission-rejected',
      turnAdvanced: false
    }
  }
};

export const Ambiguous: Story = {
  args: {
    result: {
      disambiguation: {
        candidates: [
          {
            canonicalPlayerId: 'player-1',
            displayName: 'John Smith'
          },
          {
            canonicalPlayerId: 'player-2',
            displayName: 'John Smith'
          }
        ],
        expiresAt: '2026-03-15T18:01:00.000Z'
      },
      kind: 'ambiguous',
      stateChanged: false,
      submissionId: 'submission-ambiguous',
      turnAdvanced: false
    }
  }
};

export const Unavailable: Story = {
  args: {
    result: {
      kind: 'validation_unavailable',
      message:
        'NHL validation is temporarily unavailable. Match progress is unchanged and you can resubmit once service recovers.',
      reasonCode: 'nhl_validation_temporarily_unavailable',
      retryContext: {
        retryMode: 'auto_retry_then_manual',
        stateExpectation: 'match_progress_unchanged'
      },
      stateChanged: false,
      submissionId: 'submission-unavailable',
      turnAdvanced: false
    }
  }
};
