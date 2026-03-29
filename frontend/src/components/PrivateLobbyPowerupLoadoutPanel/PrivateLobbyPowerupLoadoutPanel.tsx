/* Purpose: Render private-lobby pre-match powerup loadout selection with duplicate-friendly +/- controls. */
import React, { useEffect, useMemo, useState } from 'react';
import type {
  PrivateLobbyLoadoutState,
  PrivateLobbyPowerupId
} from '../../types/lobby';

function arraysEqual(left: string[], right: string[]) {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((value, index) => value === right[index]);
}

function removeOneSelection(selectedPowerupIds: PrivateLobbyPowerupId[], powerupId: PrivateLobbyPowerupId) {
  const next = [...selectedPowerupIds];
  const removeIndex = next.indexOf(powerupId);
  if (removeIndex < 0) {
    return next;
  }

  next.splice(removeIndex, 1);
  return next;
}

/**
 * Render one participant-scoped pre-match loadout editor.
 */
export function PrivateLobbyPowerupLoadoutPanel({
  errorMessage = null,
  initialSelectionLimit,
  isLoading = false,
  isSaving = false,
  loadoutState,
  onRefresh,
  onSave
}: {
  errorMessage?: string | null;
  initialSelectionLimit?: number;
  isLoading?: boolean;
  isSaving?: boolean;
  loadoutState: PrivateLobbyLoadoutState | null;
  onRefresh: () => void | Promise<void>;
  onSave: (selectedPowerupIds: PrivateLobbyPowerupId[]) => void | Promise<void>;
}) {
  const [draftSelectedPowerupIds, setDraftSelectedPowerupIds] = useState<PrivateLobbyPowerupId[]>([]);
  const [helperMessage, setHelperMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraftSelectedPowerupIds(loadoutState ? [...loadoutState.selectedPowerupIds] : []);
    setHelperMessage(null);
  }, [loadoutState]);

  const selectedCountsByPowerupId = useMemo(() => {
    const counts = new Map<PrivateLobbyPowerupId, number>();
    draftSelectedPowerupIds.forEach((powerupId) => {
      counts.set(powerupId, (counts.get(powerupId) ?? 0) + 1);
    });
    return counts;
  }, [draftSelectedPowerupIds]);

  const selectionLimit = loadoutState?.selectionLimit ?? initialSelectionLimit ?? 0;
  const setupLocked = loadoutState?.setupWindowState === 'locked';
  const isDirty = loadoutState
    ? !arraysEqual(draftSelectedPowerupIds, loadoutState.selectedPowerupIds)
    : false;
  const atSelectionLimit = draftSelectedPowerupIds.length > 0 && draftSelectedPowerupIds.length >= selectionLimit;
  const resolvedHelperMessage =
    helperMessage ?? (!setupLocked && atSelectionLimit ? `Selection limit is ${selectionLimit}.` : null);

  function handleAdd(powerupId: PrivateLobbyPowerupId) {
    if (!loadoutState || setupLocked) {
      return;
    }

    if (draftSelectedPowerupIds.length >= selectionLimit) {
      setHelperMessage(`Selection limit is ${selectionLimit}.`);
      return;
    }

    setDraftSelectedPowerupIds((current) => [...current, powerupId]);
    setHelperMessage(null);
  }

  function handleRemove(powerupId: PrivateLobbyPowerupId) {
    if (!loadoutState || setupLocked) {
      return;
    }

    setDraftSelectedPowerupIds((current) => removeOneSelection(current, powerupId));
    setHelperMessage(null);
  }

  async function handleSave() {
    if (!loadoutState || !isDirty || setupLocked) {
      return;
    }

    await onSave(draftSelectedPowerupIds);
  }

  return (
    <section className="private-lobby-card">
      <h2>Powerup Loadout</h2>
      <p>Choose up to {selectionLimit} powerups for this match. Duplicate picks are allowed.</p>
      {!loadoutState ? (
        <button
          disabled={isLoading}
          onClick={() => {
            void onRefresh();
          }}
          type="button"
        >
          {isLoading ? 'Loading Powerups' : 'Open Powerup Loadout'}
        </button>
      ) : null}
      {loadoutState ? (
        <>
          <p>
            Selected {draftSelectedPowerupIds.length} of {selectionLimit}
          </p>
          {setupLocked ? (
            <p role="status">Loadout is locked because gameplay is active.</p>
          ) : null}
          {loadoutState.powerupOptions.map((option) => {
            const count = selectedCountsByPowerupId.get(option.powerupId) ?? 0;

            return (
              <article key={option.powerupId}>
                <h3>{option.displayName}</h3>
                <p>{option.description}</p>
                <p>Selected: {count}</p>
                <button
                  disabled={setupLocked || isSaving || count === 0}
                  onClick={() => {
                    handleRemove(option.powerupId);
                  }}
                  type="button"
                >
                  -
                </button>
                <button
                  disabled={setupLocked || isSaving || draftSelectedPowerupIds.length >= selectionLimit}
                  onClick={() => {
                    handleAdd(option.powerupId);
                  }}
                  type="button"
                >
                  +
                </button>
              </article>
            );
          })}
          <button
            disabled={setupLocked || isSaving || !isDirty}
            onClick={() => {
              void handleSave();
            }}
            type="button"
          >
            {isSaving ? 'Saving Loadout' : 'Save Loadout'}
          </button>
        </>
      ) : null}
      {resolvedHelperMessage ? <p role="status">{resolvedHelperMessage}</p> : null}
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}
