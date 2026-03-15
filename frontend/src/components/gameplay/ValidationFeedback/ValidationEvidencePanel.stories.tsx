/* Purpose: Document the accepted-evidence review panel for UC-35 gameplay feedback. */
import type { Meta, StoryObj } from '@storybook/react';
import { ValidationEvidencePanel } from './ValidationEvidencePanel';

const meta = {
  component: ValidationEvidencePanel,
  title: 'Gameplay/ValidationEvidencePanel'
} satisfies Meta<typeof ValidationEvidencePanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Ready: Story = {
  args: {
    evidence: {
      acceptedPlayerId: '8477934',
      evidenceSource: 'derived_from_nhl_game_records',
      gameType: 'regular_season',
      kind: 'evidence_reference',
      recordedAt: '2026-03-15T18:00:00.000Z',
      seasonLabel: '2025-2026',
      submissionId: 'submission-accepted',
      teamDisplayName: 'Edmonton Oilers',
      teamId: '22',
      validationStatus: 'accepted'
    },
    isOpen: true
  }
};

export const Loading: Story = {
  args: {
    isLoading: true,
    isOpen: true
  }
};
