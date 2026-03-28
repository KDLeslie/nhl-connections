/* Purpose: Document UC-12 save-status banner variants for confirmed, invalid, retry-required, and locked messaging. */
import type { Meta, StoryObj } from '@storybook/react';
import { createSaveResultMock } from '../../../../tests/prematchPowerupLoadoutMocks';
import { LoadoutSaveStatusBanner } from './LoadoutSaveStatusBanner';

const meta: Meta<typeof LoadoutSaveStatusBanner> = {
  component: LoadoutSaveStatusBanner,
  title: 'Lobby/LoadoutSaveStatusBanner'
};

export default meta;
type Story = StoryObj<typeof LoadoutSaveStatusBanner>;

export const Confirmed: Story = {
  args: {
    saveResult: createSaveResultMock()
  }
};

export const InvalidWarning: Story = {
  args: {
    saveResult: {
      candidateLoadoutApplied: false,
      currentConfirmedLoadout: null,
      invalidPowerupIds: ['powerup-time-warp'],
      kind: 'rejected_invalid_loadout',
      reasonCode: 'contains_mode_ineligible',
      saveStatus: 'rejected_invalid_loadout',
      selectionLimit: 2,
      warningMessage: 'Time Warp is unavailable in this mode.'
    }
  }
};

export const ManualRetryRequired: Story = {
  args: {
    saveResult: {
      automaticRetryCount: 1,
      candidateLoadoutApplied: false,
      currentConfirmedLoadout: null,
      currentConfirmedLoadoutRetained: false,
      kind: 'manual_retry_required',
      manualRetryAcceptsEditedSelection: true,
      nextStep: 'retry_manually',
      playerMessage: 'Save is still pending after one automatic retry. Retry manually.',
      saveStatus: 'manual_retry_required'
    }
  }
};

export const LockedWindow: Story = {
  args: {
    saveResult: {
      candidateLoadoutApplied: false,
      currentConfirmedLoadout: null,
      kind: 'setup_window_locked',
      matchStartLoadoutStatus: 'no_loadout',
      nextStep: 'proceed_to_match_state',
      playerMessage: 'Setup window is locked. The match will start without a saved loadout.',
      saveStatus: 'setup_window_locked'
    }
  }
};
