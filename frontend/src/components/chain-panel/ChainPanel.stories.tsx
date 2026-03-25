/* Purpose: Document chain panel states for default and spectator read-only match contexts. */
import type { Meta, StoryObj } from '@storybook/react';
import { ChainPanel } from './ChainPanel';

const meta = {
  args: {
    matchId: 'match-storybook-09',
    participantId: 'participant-storybook',
    participantRole: 'active',
    sessionContext: {
      playerType: 'registered_user',
      sessionId: 'session-storybook'
    },
    snapshotLoader: async () => ({
      chain: {
        entries: [
          {
            displayName: 'Connor McDavid',
            entryId: 'chain-entry-0',
            explanationDetail: null,
            orderIndex: 0,
            playerId: '8478402',
            submittedAt: '2026-03-11T20:09:00.000Z',
            submittedByParticipantId: null,
            validationDetail: null,
            validationDetailId: null
          },
          {
            displayName: 'Leon Draisaitl',
            entryId: 'chain-entry-1',
            explanationDetail: {
              supportingRecords: [
                {
                  explanationText:
                    'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
                  gameType: 'regular_season',
                  isPrimary: true,
                  seasonLabel: '2025-2026',
                  teamDisplayName: 'Edmonton Oilers',
                  teamId: '22'
                },
                {
                  explanationText:
                    'Connection accepted: both players were teammates on Team Canada during the 2024-2025 playoff.',
                  gameType: 'playoff',
                  isPrimary: false,
                  seasonLabel: '2024-2025',
                  teamDisplayName: 'Team Canada',
                  teamId: '90'
                }
              ],
              transparencyWarning: null
            },
            orderIndex: 1,
            playerId: '8477934',
            submittedAt: '2026-03-11T20:10:00.000Z',
            submittedByParticipantId: 'participant-storybook',
            validationDetail: {
              gameType: 'regular_season',
              seasonRange: '2025-2026',
              source: 'connection_metadata',
              teamName: 'Edmonton Oilers'
            },
            validationDetailId: 'submission-storybook-1'
          }
        ],
        lastUpdatedAt: '2026-03-11T20:10:00.000Z',
        matchId: 'match-storybook-09',
        version: 2
      },
      kind: 'success' as const
    })
  },
  component: ChainPanel,
  title: 'Chain/ChainPanel'
} satisfies Meta<typeof ChainPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SpectatorReadOnly: Story = {
  args: {
    participantRole: 'spectator'
  }
};
