/* Purpose: Render UC-12 pre-match powerup selection, empty-confirmation, validation feedback, and save/retry actions. */
import React, { useEffect, useMemo, useState } from 'react';
import type {
  PrematchLoadoutSaveResult,
  PrematchPowerupSelectionResult
} from '../../../services/prematchPowerupLoadoutTypes';
import { LoadoutSaveStatusBanner } from '../LoadoutSaveStatusBanner/LoadoutSaveStatusBanner';
import { PowerupOptionCard } from '../PowerupOptionCard/PowerupOptionCard';

function getInitialSelectedIds(selectionState: PrematchPowerupSelectionResult) {
  if (
    selectionState.kind !== 'selection_state' ||
    !selectionState.currentConfirmedLoadout
  ) {
    return [];
  }

  return [...selectionState.currentConfirmedLoadout.selectedPowerupIds];
}

/**
 * Render the pre-match loadout picker for one participant-scoped setup state.
 */
export function PowerupLoadoutPicker({
  allowDuplicateSelections = false,
  onSaveLoadout,
  selectionState
}: {
  allowDuplicateSelections?: boolean;
  onSaveLoadout: (selectedPowerupIds: string[]) => Promise<PrematchLoadoutSaveResult>;
  selectionState: PrematchPowerupSelectionResult;
}) {
  const [selectedPowerupIds, setSelectedPowerupIds] = useState<string[]>(
    getInitialSelectedIds(selectionState)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [pendingEmptyConfirmation, setPendingEmptyConfirmation] = useState(false);
  const [saveResult, setSaveResult] = useState<PrematchLoadoutSaveResult | null>(null);
  const [helperMessage, setHelperMessage] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPowerupIds(getInitialSelectedIds(selectionState));
    setSaveResult(null);
    setHelperMessage(null);
    setPendingEmptyConfirmation(false);
  }, [selectionState]);

  const selectedCount = selectedPowerupIds.length;
  const selectionLimit = selectionState.kind === 'selection_state' ? selectionState.selectionLimit : 0;
  const canSubmit =
    selectionState.kind === 'selection_state' && selectionState.setupWindowState === 'open';
  const duplicateLimitReachedHelper =
    allowDuplicateSelections && selectedCount > 0 && selectedCount >= selectionLimit
      ? `Selection limit is ${selectionLimit}. The extra choice was not added.`
      : null;
  const resolvedHelperMessage = helperMessage ?? duplicateLimitReachedHelper;

  const selectedPowerupIdSet = useMemo(() => new Set(selectedPowerupIds), [selectedPowerupIds]);
  const selectedCountsByPowerupId = useMemo(() => {
    const counts = new Map<string, number>();
    selectedPowerupIds.forEach((powerupId) => {
      counts.set(powerupId, (counts.get(powerupId) ?? 0) + 1);
    });
    return counts;
  }, [selectedPowerupIds]);

  function removeOneSelection(powerupId: string) {
    setSaveResult(null);
    setSelectedPowerupIds((current) => {
      const next = [...current];
      const removeIndex = next.indexOf(powerupId);
      if (removeIndex >= 0) {
        next.splice(removeIndex, 1);
      }
      return next;
    });
    setHelperMessage(null);
    setPendingEmptyConfirmation(false);
  }

  function addOneSelection(powerupId: string) {
    setSaveResult(null);
    if (selectedPowerupIds.length >= selectionLimit) {
      setHelperMessage(
        `Selection limit is ${selectionLimit}. The extra choice was not added.`
      );
      return;
    }

    setSelectedPowerupIds((current) => [...current, powerupId]);
    setHelperMessage(null);
    setPendingEmptyConfirmation(false);
  }

  function handleToggle(powerupId: string, nextSelected: boolean) {
    setSaveResult(null);
    if (!nextSelected) {
      setSelectedPowerupIds((current) => current.filter((value) => value !== powerupId));
      setHelperMessage(null);
      setPendingEmptyConfirmation(false);
      return;
    }

    if (selectedPowerupIds.length >= selectionLimit) {
      setHelperMessage(
        `Selection limit is ${selectionLimit}. The extra choice was not added.`
      );
      return;
    }

    setSelectedPowerupIds((current) => [...current, powerupId]);
    setHelperMessage(null);
    setPendingEmptyConfirmation(false);
  }

  async function handleConfirmLoadout() {
    if (selectionState.kind === 'access_denied') {
      setSaveResult(selectionState);
      return;
    }

    if (selectionState.kind === 'selection_data_unavailable') {
      setSaveResult({
        candidateLoadoutApplied: false,
        currentConfirmedLoadout: selectionState.currentConfirmedLoadout,
        kind: 'selection_data_unavailable',
        playerMessage: selectionState.playerMessage,
        saveStatus: 'selection_data_unavailable'
      });
      return;
    }

    if (selectionState.setupWindowState !== 'open') {
      setSaveResult({
        candidateLoadoutApplied: false,
        currentConfirmedLoadout: selectionState.currentConfirmedLoadout,
        kind: 'setup_window_locked',
        matchStartLoadoutStatus: selectionState.currentConfirmedLoadout
          ? 'latest_confirmed'
          : 'no_loadout',
        nextStep: 'proceed_to_match_state',
        playerMessage: 'Setup window is locked. New save attempts are not accepted.',
        saveStatus: 'setup_window_locked'
      });
      return;
    }

    if (selectedPowerupIds.length === 0 && !pendingEmptyConfirmation) {
      setPendingEmptyConfirmation(true);
      setHelperMessage('Confirm empty loadout again to save zero selected powerups.');
      return;
    }

    setIsSaving(true);
    setHelperMessage(null);
    try {
      const result = await onSaveLoadout(selectedPowerupIds);
      setSaveResult(result);
      if (result.kind === 'confirmed') {
        setPendingEmptyConfirmation(false);
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section data-testid="powerup-loadout-picker">
      <h3>Pre-Match Powerup Loadout</h3>

      {selectionState.kind === 'selection_state' ? (
        <p data-testid="powerup-loadout-selection-count">
          Selected {selectedCount} of {selectionLimit}
        </p>
      ) : null}

      {selectionState.kind === 'selection_data_unavailable' ? (
        <p data-testid="powerup-loadout-unavailable-message">
          {selectionState.playerMessage}
        </p>
      ) : null}

      {selectionState.kind === 'access_denied' ? (
        <p data-testid="powerup-loadout-access-denied-message">
          {selectionState.message}
        </p>
      ) : null}

      {selectionState.kind === 'selection_state' ? (
        <div>
          {selectionState.powerupOptions.map((option) => {
            if (!allowDuplicateSelections) {
              return (
                <PowerupOptionCard
                  disabled={!canSubmit || isSaving}
                  isSelected={selectedPowerupIdSet.has(option.powerupId)}
                  key={option.powerupId}
                  onToggle={handleToggle}
                  option={option}
                />
              );
            }

            const selectedCountForOption = selectedCountsByPowerupId.get(option.powerupId) ?? 0;

            return (
              <article data-testid={`powerup-option-${option.powerupId}`} key={option.powerupId}>
                <h4>{option.displayName}</h4>
                <p>{option.description}</p>
                <p data-testid={`powerup-count-${option.powerupId}`}>Selected: {selectedCountForOption}</p>
                {option.selectable ? null : (
                  <p data-testid={`powerup-status-${option.powerupId}`}>
                    {option.unavailabilityReason ?? 'Unavailable in this mode.'}
                  </p>
                )}
                <button
                  data-testid={`powerup-remove-${option.powerupId}`}
                  disabled={!canSubmit || isSaving || selectedCountForOption === 0}
                  onClick={() => {
                    removeOneSelection(option.powerupId);
                  }}
                  type="button"
                >
                  -
                </button>
                <button
                  data-testid={`powerup-add-${option.powerupId}`}
                  disabled={!canSubmit || isSaving || !option.selectable || selectedCount >= selectionLimit}
                  onClick={() => {
                    addOneSelection(option.powerupId);
                  }}
                  type="button"
                >
                  +
                </button>
              </article>
            );
          })}
        </div>
      ) : null}

      <button
        data-testid="powerup-loadout-confirm-button"
        disabled={isSaving}
        onClick={handleConfirmLoadout}
        type="button"
      >
        {isSaving ? 'Saving…' : pendingEmptyConfirmation ? 'Confirm Empty Loadout' : 'Confirm Loadout'}
      </button>

      <LoadoutSaveStatusBanner helperMessage={resolvedHelperMessage} saveResult={saveResult} />
    </section>
  );
}
