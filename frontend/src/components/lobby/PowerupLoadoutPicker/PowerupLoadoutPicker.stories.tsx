/* Purpose: Document UC-12 picker states for normal selection, invalid correction, retry-required, and locked boundaries. */
import type { Meta, StoryObj } from '@storybook/react';
import {
  createPrematchOptionMock,
  createSelectionStateMock
} from '../../../../tests/prematchPowerupLoadoutMocks';
import { PowerupLoadoutPicker } from './PowerupLoadoutPicker';

const meta: Meta<typeof PowerupLoadoutPicker> = {
  component: PowerupLoadoutPicker,
  title: 'Lobby/PowerupLoadoutPicker'
};

export default meta;
type Story = StoryObj<typeof PowerupLoadoutPicker>;

export const AvailableSelection: Story = {
  args: {
    onSaveLoadout: async () => ({
      activeSavedChoice: true,
      confirmationMessage: 'Loadout confirmed and saved for this match.',
      confirmedAt: '2026-03-27T18:10:00.000Z',
      isIntentionalEmpty: false,
      kind: 'confirmed',
      loadoutId: 'loadout-story',
      replacedPreviousLoadout: false,
      saveStatus: 'confirmed',
      selectedPowerupIds: ['powerup-double-down'],
      selectionCount: 1
    }),
    selectionState: createSelectionStateMock({
      powerupOptions: [
        createPrematchOptionMock({
          powerupId: 'powerup-double-down'
        }),
        createPrematchOptionMock({
          powerupId: 'powerup-shield'
        })
      ]
    })
  }
};

export const IncludesInvalidOption: Story = {
  args: {
    onSaveLoadout: async () => ({
      candidateLoadoutApplied: false,
      currentConfirmedLoadout: null,
      invalidPowerupIds: ['powerup-time-warp'],
      kind: 'rejected_invalid_loadout',
      reasonCode: 'contains_mode_ineligible',
      saveStatus: 'rejected_invalid_loadout',
      selectionLimit: 2,
      warningMessage: 'Time Warp cannot be used in this mode.'
    }),
    selectionState: createSelectionStateMock({
      powerupOptions: [
        createPrematchOptionMock({
          powerupId: 'powerup-double-down'
        }),
        createPrematchOptionMock({
          availabilityState: 'mode_ineligible',
          displayName: 'Time Warp',
          powerupId: 'powerup-time-warp',
          selectable: false,
          unavailabilityReason: 'Time Warp is unavailable in ranked head-to-head mode.'
        })
      ]
    })
  }
};

export const RetryRequired: Story = {
  args: {
    onSaveLoadout: async () => ({
      automaticRetryCount: 1,
      candidateLoadoutApplied: false,
      currentConfirmedLoadout: null,
      currentConfirmedLoadoutRetained: false,
      kind: 'manual_retry_required',
      manualRetryAcceptsEditedSelection: true,
      nextStep: 'retry_manually',
      playerMessage: 'Save is still pending after one automatic retry. Retry manually.',
      saveStatus: 'manual_retry_required'
    }),
    selectionState: createSelectionStateMock()
  }
};

export const LockedWindow: Story = {
  args: {
    onSaveLoadout: async () => ({
      candidateLoadoutApplied: false,
      currentConfirmedLoadout: null,
      kind: 'setup_window_locked',
      matchStartLoadoutStatus: 'no_loadout',
      nextStep: 'proceed_to_match_state',
      playerMessage: 'Setup window is locked. The match will start without a saved loadout.',
      saveStatus: 'setup_window_locked'
    }),
    selectionState: createSelectionStateMock({
      setupWindowState: 'locked'
    })
  }
};
