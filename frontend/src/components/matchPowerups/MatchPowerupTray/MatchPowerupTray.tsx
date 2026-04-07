/* Purpose: Render UC-13 in-match powerup selection, targeting, and activation controls for active participants. */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { MatchPowerupOption } from '../../../services/matchPowerupTypes';
import { PowerupTargetPicker, type PowerupTargetOption } from '../PowerupTargetPicker/PowerupTargetPicker';

export interface MatchPowerupTrayProps {
  activationInFlight?: boolean;
  blockTargetOptions?: BlockTargetOptions;
  matchStateAllowsPowerups: boolean;
  onActivate: () => void;
  onSelectPowerup: (powerupId: string) => void;
  onSelectTarget: (participantId: string) => void;
  powerups: MatchPowerupOption[];
  selectedPowerupId: string | null;
  selectedTargetParticipantId: string | null;
  targets: PowerupTargetOption[];
}

type BlockTargetCriterionType = 'team' | 'year';

interface BlockTargetOptions {
  team: string[];
  year: string[];
}

function parseBlockTargetSelection(selection: string | null): {
  criterionType: BlockTargetCriterionType;
  criterionValue: string;
} {
  if (typeof selection !== 'string') {
    return {
      criterionType: 'team',
      criterionValue: ''
    };
  }

  const separatorIndex = selection.indexOf(':');
  if (separatorIndex === -1) {
    return {
      criterionType: 'team',
      criterionValue: ''
    };
  }

  const criterionType = selection.slice(0, separatorIndex) === 'year' ? 'year' : 'team';
  return {
    criterionType,
    criterionValue: selection.slice(separatorIndex + 1)
  };
}

function buildBlockTargetSelection(
  criterionType: BlockTargetCriterionType,
  criterionValue: string
) {
  return `${criterionType}:${criterionValue}`;
}

function normalizeSearchValue(value: string) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/['’`-]/gu, ' ')
    .replace(/[^a-z0-9 ]/giu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

function filterBlockTargetOptions(options: string[], query: string) {
  const normalizedQuery = normalizeSearchValue(query);
  if (!normalizedQuery) {
    return options;
  }

  const compactQuery = normalizedQuery.replace(/\s+/gu, '');
  return options.filter((option) => {
    const normalizedOption = normalizeSearchValue(option);
    const compactOption = normalizedOption.replace(/\s+/gu, '');
    return (
      normalizedOption.includes(normalizedQuery) ||
      compactOption.includes(compactQuery)
    );
  });
}

interface BlockTargetPickerProps {
  activationInFlight: boolean;
  blockTargetOptions: BlockTargetOptions;
  onCancel: () => void;
  onConfirm: (participantId: string) => void;
  selectedTargetParticipantId: string | null;
}

function BlockTargetPicker({
  activationInFlight,
  blockTargetOptions,
  onCancel,
  onConfirm,
  selectedTargetParticipantId
}: BlockTargetPickerProps) {
  const blockTargetSelection = parseBlockTargetSelection(selectedTargetParticipantId);
  const criterionType = blockTargetSelection.criterionType;
  const selectedValue = blockTargetSelection.criterionValue;
  const [query, setQuery] = useState(selectedValue);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const availableOptions = blockTargetOptions[criterionType];
  const filteredOptions = filterBlockTargetOptions(availableOptions, query);
  const hasAvailableOptions = availableOptions.length > 0;

  useEffect(() => {
    if (selectedValue) {
      setQuery(selectedValue);
    }
  }, [selectedValue]);

  useEffect(() => {
    function handleDocumentInteraction(event: MouseEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent && event.key === 'Escape') {
        setIsSuggestionsOpen(false);
        return;
      }

      if (!(event instanceof MouseEvent)) {
        return;
      }

      const targetNode = event.target as Node | null;
      if (!targetNode || !containerRef.current) {
        return;
      }

      if (!containerRef.current.contains(targetNode)) {
        setIsSuggestionsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleDocumentInteraction);
    document.addEventListener('keydown', handleDocumentInteraction);
    return () => {
      document.removeEventListener('mousedown', handleDocumentInteraction);
      document.removeEventListener('keydown', handleDocumentInteraction);
    };
  }, []);

  return (
    <div
      className="match-powerup-tray__block-target"
      data-testid="match-powerup-block-target"
      ref={containerRef}
    >
      <label>
        Block by
        <select
          aria-label="Block criterion"
          data-testid="match-powerup-block-criterion"
          disabled={activationInFlight}
          onChange={(event) => {
            const nextCriterionType = event.target.value === 'year' ? 'year' : 'team';
            setQuery('');
            setIsSuggestionsOpen(false);
            onConfirm(buildBlockTargetSelection(nextCriterionType, ''));
          }}
          value={criterionType}
        >
          <option value="team">Team</option>
          <option value="year">Year</option>
        </select>
      </label>

      <label>
        Value
        <div className="match-powerup-tray__block-search">
          <input
            aria-controls="match-powerup-block-suggestions"
            aria-expanded={isSuggestionsOpen && filteredOptions.length > 0}
            aria-label="Block value"
            autoComplete="off"
            data-testid="match-powerup-block-value"
            disabled={activationInFlight || !hasAvailableOptions}
            onChange={(event) => {
              const nextQuery = event.target.value;
              setQuery(nextQuery);
              setIsSuggestionsOpen(true);
            }}
            onFocus={() => {
              if (hasAvailableOptions) {
                setIsSuggestionsOpen(true);
              }
            }}
            placeholder={
              hasAvailableOptions
                ? criterionType === 'year'
                  ? 'Search verified years'
                  : 'Search verified teams'
                : criterionType === 'year'
                  ? 'Use List Teams to load years'
                  : 'Use List Teams to load teams'
            }
            type="search"
            value={query}
          />

          {isSuggestionsOpen && filteredOptions.length > 0 ? (
            <div
              className="match-powerup-tray__block-suggestions"
              data-testid="match-powerup-block-suggestions"
              id="match-powerup-block-suggestions"
              role="listbox"
            >
              {filteredOptions.map((option) => (
                <button
                  className="match-powerup-tray__block-suggestion"
                  data-testid={`match-powerup-block-suggestion-${option}`}
                  disabled={activationInFlight}
                  key={option}
                  onClick={() => {
                    setQuery(option);
                    setIsSuggestionsOpen(false);
                  }}
                  role="option"
                  type="button"
                >
                  {option}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </label>

      {!hasAvailableOptions ? (
        <p
          className="match-powerup-tray__block-helper"
          data-testid="match-powerup-block-helper"
        >
          Verified {criterionType} data is unavailable for the current player right now.
        </p>
      ) : query.trim().length > 0 && filteredOptions.length === 0 ? (
        <p
          className="match-powerup-tray__block-helper"
          data-testid="match-powerup-block-helper"
        >
          No verified {criterionType} matches that search. Pick one of the listed options.
        </p>
      ) : null}

      <div className="match-powerup-tray__block-modal-actions">
        <button
          className="match-powerup-tray__block-modal-cancel"
          data-testid="match-powerup-block-cancel"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
        <button
          className="match-powerup-tray__block-modal-confirm"
          data-testid="match-powerup-block-confirm"
          disabled={activationInFlight || query.trim().length === 0}
          onClick={() => {
            onConfirm(buildBlockTargetSelection(criterionType, query.trim()));
          }}
          type="button"
        >
          Confirm block target
        </button>
      </div>
    </div>
  );
}

function formatAvailabilityLabel(option: MatchPowerupOption) {
  if (option.availabilityState === 'usable') {
    return 'Usable now';
  }

  if (option.availabilityState === 'no_uses_remaining') {
    return 'No uses remaining';
  }

  if (option.availabilityState === 'timing_blocked') {
    return 'Outside timing window';
  }

  return 'Unavailable in current match state';
}

function formatPowerupGlyph(powerupId: string) {
  if (powerupId === 'double_down') {
    return '2X';
  }

  if (powerupId === 'list_teams') {
    return 'LST';
  }

  if (powerupId === 'steal') {
    return 'STL';
  }

  if (powerupId === 'block') {
    return 'BLK';
  }

  return 'PWR';
}

/**
 * Render the player-facing powerup tray for in-match activation attempts.
 */
export function MatchPowerupTray({
  activationInFlight = false,
  blockTargetOptions = {
    team: [],
    year: []
  },
  matchStateAllowsPowerups,
  onActivate,
  onSelectPowerup,
  onSelectTarget,
  powerups,
  selectedPowerupId,
  selectedTargetParticipantId,
  targets
}: MatchPowerupTrayProps) {
  const [blockTargetDraft, setBlockTargetDraft] = useState<string | null>(selectedTargetParticipantId);
  const [isBlockPickerOpen, setIsBlockPickerOpen] = useState(false);
  const selectedPowerup = powerups.find((powerup) => powerup.powerupId === selectedPowerupId) ?? null;

  useEffect(() => {
    if (selectedPowerup?.powerupId !== 'block') {
      setIsBlockPickerOpen(false);
      return;
    }

    setBlockTargetDraft(selectedTargetParticipantId);
  }, [selectedPowerup?.powerupId, selectedTargetParticipantId]);

  function shouldAutoActivate(option: MatchPowerupOption) {
    return (
      matchStateAllowsPowerups &&
      !activationInFlight &&
      option.availabilityState === 'usable' &&
      !option.requiresTarget
    );
  }

  function handlePowerupClick(option: MatchPowerupOption) {
    onSelectPowerup(option.powerupId);

    if (option.powerupId === 'block') {
      setBlockTargetDraft(selectedTargetParticipantId);
      setIsBlockPickerOpen(true);
      return;
    }

    if (shouldAutoActivate(option)) {
      onActivate();
    }
  }

  function handleTargetSelection(nextTargetParticipantId: string) {
    onSelectTarget(nextTargetParticipantId);

    if (
      !selectedPowerup ||
      !matchStateAllowsPowerups ||
      activationInFlight ||
      selectedPowerup.availabilityState !== 'usable' ||
      !selectedPowerup.requiresTarget
    ) {
      return;
    }

    if (selectedPowerup.powerupId === 'block') {
      return;
    }

    if (nextTargetParticipantId.trim().length > 0) {
      onActivate();
    }
  }

  return (
    <section className="match-powerup-tray" data-testid="match-powerup-tray">
      <h3>Powerups</h3>
      <p className="match-powerup-tray__instructions">
        Click a powerup to use it instantly.
      </p>
      <p className="match-powerup-tray__selected-summary" data-testid="match-powerup-selected-summary">
        {selectedPowerup ? `Selected: ${selectedPowerup.displayName}` : 'Selected: none'}
      </p>
      <ul className="match-powerup-tray__list">
        {powerups.map((powerup) => (
          <li
            className="match-powerup-tray__item"
            data-availability={powerup.availabilityState}
            key={powerup.powerupId}
          >
            <button
              aria-label={`${powerup.displayName}. ${powerup.remainingUses} uses remaining. ${formatAvailabilityLabel(powerup)}.`}
              aria-pressed={selectedPowerupId === powerup.powerupId}
              className="match-powerup-tray__option"
              data-testid={`match-powerup-option-${powerup.powerupId}`}
              disabled={activationInFlight}
              onClick={() => handlePowerupClick(powerup)}
              type="button"
            >
              <span className="match-powerup-tray__glyph" aria-hidden="true">
                {formatPowerupGlyph(powerup.powerupId)}
              </span>
              <span className="match-powerup-tray__count">x{powerup.remainingUses}</span>
              <span className="match-powerup-tray__option-name">{powerup.displayName}</span>
            </button>
            <p className="match-powerup-tray__option-meta">{`Uses: ${
              powerup.remainingUses
            } | ${formatAvailabilityLabel(powerup)}${
              powerup.requiresTarget ? ' | Target required' : ''
            }${powerup.requiresGraphValidation ? ' | Graph validated' : ''}`}</p>
          </li>
        ))}
      </ul>

      <div className="match-powerup-tray__actions">
        {selectedPowerup?.requiresTarget && selectedPowerup.powerupId !== 'block' ? (
          <PowerupTargetPicker
            disabled={activationInFlight}
            onSelectTarget={handleTargetSelection}
            selectedTargetParticipantId={selectedTargetParticipantId}
            targets={targets}
          />
        ) : null}
      </div>

      {selectedPowerup?.powerupId === 'block' && isBlockPickerOpen && typeof document !== 'undefined'
        ? createPortal(
            <div className="match-powerup-tray__block-modal-backdrop" data-testid="match-powerup-block-modal">
              <section className="match-powerup-tray__block-modal" role="dialog" aria-modal="true">
                <h4>Choose block target</h4>
                <p>Pick a team or year, then confirm to consume Block.</p>
                <BlockTargetPicker
                  activationInFlight={activationInFlight}
                  blockTargetOptions={blockTargetOptions}
                  onCancel={() => {
                    setIsBlockPickerOpen(false);
                  }}
                  onConfirm={(nextTarget) => {
                    setBlockTargetDraft(nextTarget);
                    const selection = parseBlockTargetSelection(nextTarget);
                    if (selection.criterionValue.trim().length === 0) {
                      return;
                    }

                    onSelectTarget(nextTarget);
                    onActivate();
                    setIsBlockPickerOpen(false);
                  }}
                  selectedTargetParticipantId={blockTargetDraft}
                />
              </section>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
