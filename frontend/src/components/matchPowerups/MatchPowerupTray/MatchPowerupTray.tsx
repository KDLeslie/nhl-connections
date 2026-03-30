/* Purpose: Render UC-13 in-match powerup selection, targeting, and activation controls for active participants. */
import React, { useEffect, useRef, useState } from 'react';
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
  onSelectTarget: (participantId: string) => void;
  selectedTargetParticipantId: string | null;
}

function BlockTargetPicker({
  activationInFlight,
  blockTargetOptions,
  onSelectTarget,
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
            onSelectTarget(buildBlockTargetSelection(nextCriterionType, ''));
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
              if (selectedValue && nextQuery !== selectedValue) {
                onSelectTarget(buildBlockTargetSelection(criterionType, ''));
              }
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
                    onSelectTarget(buildBlockTargetSelection(criterionType, option));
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
  const selectedPowerup = powerups.find((powerup) => powerup.powerupId === selectedPowerupId) ?? null;
  const blockTargetSelection = parseBlockTargetSelection(selectedTargetParticipantId);
  const blockTargetReady = blockTargetSelection.criterionValue.trim().length > 0;
  const activationBlocked =
    !matchStateAllowsPowerups ||
    !selectedPowerup ||
    selectedPowerup.availabilityState !== 'usable' ||
    activationInFlight ||
    (selectedPowerup.requiresTarget &&
      (selectedPowerup.powerupId === 'block' ? !blockTargetReady : !selectedTargetParticipantId));

  return (
    <section className="match-powerup-tray" data-testid="match-powerup-tray">
      <h3>In-Match Powerups</h3>
      <p>Select a usable powerup and activate it during an allowed timing window.</p>
      <p className="match-powerup-tray__selected-summary" data-testid="match-powerup-selected-summary">
        {selectedPowerup ? `Selected: ${selectedPowerup.displayName}` : 'Selected: none'}
      </p>
      <ul className="match-powerup-tray__list">
        {powerups.map((powerup) => (
          <li className="match-powerup-tray__item" key={powerup.powerupId}>
            <button
              aria-pressed={selectedPowerupId === powerup.powerupId}
              className="match-powerup-tray__option"
              data-testid={`match-powerup-option-${powerup.powerupId}`}
              disabled={activationInFlight}
              onClick={() => onSelectPowerup(powerup.powerupId)}
              type="button"
            >
              {powerup.displayName}
            </button>
            <p className="match-powerup-tray__option-meta">{`Uses: ${
              powerup.remainingUses
            } | ${formatAvailabilityLabel(powerup)}${
              powerup.requiresTarget ? ' | Target required' : ''
            }${powerup.requiresGraphValidation ? ' | Graph validated' : ''}`}</p>
          </li>
        ))}
      </ul>

      {selectedPowerup?.powerupId === 'block' ? (
        <BlockTargetPicker
          activationInFlight={activationInFlight}
          blockTargetOptions={blockTargetOptions}
          onSelectTarget={onSelectTarget}
          selectedTargetParticipantId={selectedTargetParticipantId}
        />
      ) : selectedPowerup?.requiresTarget ? (
        <PowerupTargetPicker
          disabled={activationInFlight}
          onSelectTarget={onSelectTarget}
          selectedTargetParticipantId={selectedTargetParticipantId}
          targets={targets}
        />
      ) : null}

      <button
        data-testid="match-powerup-activate"
        disabled={activationBlocked}
        onClick={onActivate}
        type="button"
      >
        {activationInFlight ? 'Activating...' : 'Activate Powerup'}
      </button>
    </section>
  );
}
