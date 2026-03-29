/* Purpose: Verify UC-12 picker interactions for selection, empty confirmation, invalid correction, retry messaging, and lock boundaries. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  createPrematchOptionMock,
  createSaveResultMock,
  createSelectionStateMock
} from '../../../../tests/prematchPowerupLoadoutMocks';
import { PowerupLoadoutPicker } from './PowerupLoadoutPicker';

function invokeReactClick(element: HTMLElement) {
  const reactPropsKey = Object.keys(element).find((key) => key.startsWith('__reactProps$'));
  if (!reactPropsKey) {
    throw new Error('Expected React props to exist on the rendered element.');
  }

  const reactPropsRecord = element as unknown as Record<string, unknown>;
  const reactProps = reactPropsRecord[reactPropsKey] as
    | {
        onClick?: () => void;
      }
    | undefined;

  if (typeof reactProps?.onClick !== 'function') {
    throw new Error('Expected a React onClick handler for this element.');
  }

  act(() => {
    reactProps.onClick?.();
  });
}

describe('PowerupLoadoutPicker', () => {
  it('renders selection state and saves a valid loadout', async () => {
    const user = userEvent.setup();
    const onSaveLoadout = vi.fn().mockResolvedValue(
      createSaveResultMock({
        confirmationMessage: 'Loadout confirmed and saved for this match.',
        selectedPowerupIds: ['powerup-double-down']
      })
    );

    render(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={createSelectionStateMock({
          currentConfirmedLoadout: {
            confirmedAt: '2026-03-27T18:00:00.000Z',
            isIntentionalEmpty: false,
            selectedPowerupIds: ['powerup-double-down'],
            selectionCount: 1
          },
          powerupOptions: [
            createPrematchOptionMock({
              powerupId: 'powerup-double-down'
            })
          ]
        })}
      />
    );

    expect(screen.getByTestId('powerup-loadout-selection-count')).toHaveTextContent('Selected 1 of 2');
    await user.click(screen.getByTestId('powerup-toggle-powerup-double-down'));
    await user.click(screen.getByTestId('powerup-toggle-powerup-double-down'));
    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));

    expect(onSaveLoadout).toHaveBeenCalledWith(['powerup-double-down']);
    expect(screen.getByTestId('loadout-save-status-success')).toHaveTextContent(/confirmed and saved/i);
  });

  it('requires explicit confirmation before saving an empty loadout', async () => {
    const user = userEvent.setup();
    const onSaveLoadout = vi.fn().mockResolvedValue(
      createSaveResultMock({
        confirmationMessage: 'Empty loadout confirmed and saved for this match.',
        isIntentionalEmpty: true,
        selectedPowerupIds: [],
        selectionCount: 0
      })
    );
    render(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={createSelectionStateMock()}
      />
    );

    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));
    expect(onSaveLoadout).not.toHaveBeenCalled();
    expect(screen.getByTestId('loadout-save-status-helper')).toHaveTextContent(/confirm empty loadout again/i);

    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));
    expect(onSaveLoadout).toHaveBeenCalledWith([]);
    expect(screen.getByTestId('loadout-save-status-success')).toHaveTextContent(/empty loadout/i);
  });

  it('blocks over-limit and mode-ineligible selection attempts with clear warning text', async () => {
    const user = userEvent.setup();
    const onSaveLoadout = vi.fn().mockResolvedValue(createSaveResultMock());

    render(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={createSelectionStateMock({
          powerupOptions: [
            createPrematchOptionMock({
              powerupId: 'powerup-double-down'
            }),
            createPrematchOptionMock({
              powerupId: 'powerup-shield'
            }),
            createPrematchOptionMock({
              availabilityState: 'mode_ineligible',
              powerupId: 'powerup-time-warp',
              selectable: false,
              unavailabilityReason: 'Time Warp is unavailable in this mode.'
            })
          ],
          selectionLimit: 1
        })}
      />
    );

    await user.click(screen.getByTestId('powerup-toggle-powerup-double-down'));
    await user.click(screen.getByTestId('powerup-toggle-powerup-shield'));
    expect(screen.getByTestId('loadout-save-status-helper')).toHaveTextContent(/selection limit is 1/i);

    expect(screen.getByTestId('powerup-status-powerup-time-warp')).toHaveTextContent(/time warp is unavailable/i);
    expect(onSaveLoadout).not.toHaveBeenCalled();
  });

  it('renders rejected-invalid, manual-retry, locked, selection-unavailable, and access-denied messaging branches', async () => {
    const user = userEvent.setup();
    const onSaveLoadout = vi
      .fn()
      .mockResolvedValueOnce({
        candidateLoadoutApplied: false,
        currentConfirmedLoadout: null,
        invalidPowerupIds: ['powerup-time-warp'],
        kind: 'rejected_invalid_loadout',
        reasonCode: 'contains_mode_ineligible',
        saveStatus: 'rejected_invalid_loadout',
        selectionLimit: 2,
        warningMessage: 'Time Warp cannot be used in this mode.'
      })
      .mockResolvedValueOnce({
        automaticRetryCount: 1,
        candidateLoadoutApplied: false,
        currentConfirmedLoadout: null,
        currentConfirmedLoadoutRetained: false,
        kind: 'manual_retry_required',
        manualRetryAcceptsEditedSelection: true,
        nextStep: 'retry_manually',
        playerMessage: 'Save is still pending. Retry manually.',
        saveStatus: 'manual_retry_required'
      });
    const baseSelectionState = createSelectionStateMock({
      powerupOptions: [
        createPrematchOptionMock({
          powerupId: 'powerup-double-down'
        })
      ]
    });

    const { rerender } = render(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={baseSelectionState}
      />
    );

    await user.click(screen.getByTestId('powerup-toggle-powerup-double-down'));
    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));
    expect(screen.getByTestId('loadout-save-status-warning')).toHaveTextContent(/cannot be used/i);

    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));
    expect(screen.getByTestId('loadout-save-status-retry')).toHaveTextContent(/retry manually/i);

    rerender(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={createSelectionStateMock({
          setupWindowState: 'locked'
        })}
      />
    );
    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));
    expect(screen.getByTestId('loadout-save-status-locked')).toHaveTextContent(/setup window is locked/i);

    rerender(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={{
          confirmationAllowed: false,
          currentConfirmedLoadout: null,
          kind: 'selection_data_unavailable',
          matchId: 'match-uc12',
          playerMessage: 'Selection data is temporarily unavailable.',
          selectionDataState: 'temporarily_unavailable',
          setupWindowState: 'open'
        }}
      />
    );
    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));
    expect(screen.getByTestId('loadout-save-status-warning')).toHaveTextContent(/temporarily unavailable/i);

    rerender(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={{
          errorCode: 'PREMATCH_POWERUP_ACCESS_DENIED',
          kind: 'access_denied',
          message: 'Access denied.'
        }}
      />
    );
    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));
    expect(screen.getByTestId('loadout-save-status-warning')).toHaveTextContent(/access denied/i);
    expect(screen.getByTestId('powerup-loadout-access-denied-message')).toHaveTextContent(/access denied/i);
  });

  it('maps locked setup-window saves to latest_confirmed when a confirmed loadout exists', async () => {
    const user = userEvent.setup();
    const onSaveLoadout = vi.fn().mockResolvedValue(createSaveResultMock());

    render(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={createSelectionStateMock({
          currentConfirmedLoadout: {
            confirmedAt: '2026-03-27T18:00:00.000Z',
            isIntentionalEmpty: false,
            selectedPowerupIds: ['powerup-double-down'],
            selectionCount: 1
          },
          setupWindowState: 'locked'
        })}
      />
    );

    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));

    expect(onSaveLoadout).not.toHaveBeenCalled();
    expect(screen.getByTestId('loadout-save-status-locked')).toHaveTextContent(/setup window is locked/i);
  });

  it('supports keyboard selection and exposes text feedback without relying on color-only cues', async () => {
    const user = userEvent.setup();
    const onSaveLoadout = vi.fn().mockResolvedValue(
      createSaveResultMock({
        confirmationMessage: 'Loadout confirmed and saved for this match.',
        selectedPowerupIds: ['powerup-double-down']
      })
    );
    render(
      <PowerupLoadoutPicker
        onSaveLoadout={onSaveLoadout}
        selectionState={createSelectionStateMock({
          powerupOptions: [
            createPrematchOptionMock({
              availabilityState: 'mode_ineligible',
              powerupId: 'powerup-time-warp',
              selectable: false,
              unavailabilityReason: 'Time Warp is unavailable in this mode.'
            }),
            createPrematchOptionMock({
              powerupId: 'powerup-double-down'
            })
          ]
        })}
      />
    );

    const selectableToggle = screen.getByTestId('powerup-toggle-powerup-double-down');
    const confirmButton = screen.getByTestId('powerup-loadout-confirm-button');
    expect(screen.getByTestId('powerup-toggle-powerup-time-warp')).toBeDisabled();

    selectableToggle.focus();
    expect(selectableToggle).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(selectableToggle).toHaveAttribute('aria-pressed', 'true');

    await user.click(confirmButton);

    expect(screen.getByText(/time warp is unavailable in this mode/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(onSaveLoadout).toHaveBeenCalledWith(['powerup-double-down']);
    });
    expect(await screen.findByTestId('loadout-save-status-success')).toHaveTextContent(/confirmed and saved/i);
  });

  it('supports duplicate selections with plus/minus controls when duplicate mode is enabled', async () => {
    const user = userEvent.setup();
    const onSaveLoadout = vi.fn().mockResolvedValue(
      createSaveResultMock({
        selectedPowerupIds: ['powerup-double-down', 'powerup-shield'],
        selectionCount: 2
      })
    );

    render(
      <PowerupLoadoutPicker
        allowDuplicateSelections
        onSaveLoadout={onSaveLoadout}
        selectionState={createSelectionStateMock({
          powerupOptions: [
            createPrematchOptionMock({
              powerupId: 'powerup-double-down'
            }),
            createPrematchOptionMock({
              powerupId: 'powerup-shield'
            }),
            createPrematchOptionMock({
              availabilityState: 'mode_ineligible',
              powerupId: 'powerup-time-warp',
              selectable: false,
              unavailabilityReason: undefined
            })
          ],
          selectionLimit: 3
        })}
      />
    );

    await user.click(screen.getByTestId('powerup-add-powerup-double-down'));
    await user.click(screen.getByTestId('powerup-add-powerup-double-down'));
    await user.click(screen.getByTestId('powerup-add-powerup-shield'));

    expect(screen.getByTestId('powerup-count-powerup-double-down')).toHaveTextContent('Selected: 2');
    expect(screen.getByTestId('powerup-count-powerup-shield')).toHaveTextContent('Selected: 1');
    expect(screen.getByTestId('powerup-status-powerup-time-warp')).toHaveTextContent(
      /unavailable in this mode/i
    );

    await user.click(screen.getByTestId('powerup-remove-powerup-double-down'));
    expect(screen.getByTestId('powerup-count-powerup-double-down')).toHaveTextContent('Selected: 1');

    await user.click(screen.getByTestId('powerup-loadout-confirm-button'));

    expect(onSaveLoadout).toHaveBeenCalledWith(['powerup-double-down', 'powerup-shield']);
  });

  it('shows the duplicate-mode over-limit helper when an add is attempted at the selection limit', async () => {
    const user = userEvent.setup();
    const onSaveLoadout = vi.fn().mockResolvedValue(createSaveResultMock());

    render(
      <PowerupLoadoutPicker
        allowDuplicateSelections
        onSaveLoadout={onSaveLoadout}
        selectionState={createSelectionStateMock({
          powerupOptions: [
            createPrematchOptionMock({
              powerupId: 'powerup-double-down'
            }),
            createPrematchOptionMock({
              powerupId: 'powerup-shield'
            })
          ],
          selectionLimit: 1
        })}
      />
    );

    await user.click(screen.getByTestId('powerup-add-powerup-double-down'));
    const disabledAddButton = screen.getByTestId('powerup-add-powerup-shield');
    expect(disabledAddButton).toBeDisabled();

    invokeReactClick(disabledAddButton);

    expect(screen.getByTestId('loadout-save-status-helper')).toHaveTextContent(
      /selection limit is 1/i
    );
  });
});
