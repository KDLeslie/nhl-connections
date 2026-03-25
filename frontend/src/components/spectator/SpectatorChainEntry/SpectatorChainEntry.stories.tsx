/* Purpose: Document spectator-chain entry states for latest, loading, and evidence-expanded scenarios. */
import type { Meta, StoryObj } from '@storybook/react';
import { SpectatorChainEntry } from './SpectatorChainEntry';

const meta: Meta<typeof SpectatorChainEntry> = {
  component: SpectatorChainEntry,
  title: 'Spectator/SpectatorChainEntry'
};

export default meta;

type Story = StoryObj<typeof SpectatorChainEntry>;

export const MostRecent: Story = {
  args: {
    entry: {
      createdAt: '2026-03-24T21:00:00.000Z',
      entryIndex: 2,
      playerName: 'Leon Draisaitl'
    },
    evidence: {
      entryIndex: 2,
      season: '2025-2026',
      teamName: 'Edmonton Oilers'
    },
    evidenceStatus: 'ready',
    isExpanded: true,
    isMostRecent: true,
    onToggleEvidence: () => {}
  }
};

export const LoadingEvidence: Story = {
  args: {
    entry: {
      entryIndex: 1,
      playerName: 'Zach Hyman'
    },
    evidenceStatus: 'loading',
    isExpanded: true,
    onToggleEvidence: () => {}
  }
};

