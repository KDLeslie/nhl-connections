/* Purpose: Reuse the multiplayer suggestion dropdown UI wherever a player name search is shown. */
import React from 'react';
import { buildPlayerImageUrl, handlePlayerImageError } from '../../utils/playerHeadshots';
import {
  buildSuggestionMeta,
  formatCandidateId,
  type PlayerSearchCandidateLike
} from './playerSearchPresentation';

export interface PlayerSearchSuggestionsProps<Candidate extends PlayerSearchCandidateLike> {
  candidates: Candidate[];
  disabled?: boolean;
  onSelect: (candidate: Candidate) => void;
  suggestionsId: string;
  testId?: string;
}

export function PlayerSearchSuggestions<Candidate extends PlayerSearchCandidateLike>({
  candidates,
  disabled = false,
  onSelect,
  suggestionsId,
  testId
}: PlayerSearchSuggestionsProps<Candidate>) {
  if (candidates.length === 0) {
    return null;
  }

  return (
    <div
      className="turn-submission-suggestions"
      data-testid={testId}
      id={suggestionsId}
      role="listbox"
    >
      {candidates.map((candidate) => {
        const meta = buildSuggestionMeta(candidate);

        return (
          <button
            className="turn-submission-suggestion"
            disabled={disabled}
            key={candidate.canonicalPlayerId}
            onClick={() => {
              onSelect(candidate);
            }}
            role="option"
            type="button"
          >
            <img
              alt={`${candidate.displayName} headshot`}
              onError={handlePlayerImageError}
              src={buildPlayerImageUrl(candidate.canonicalPlayerId)}
            />
            <span className="turn-submission-suggestion-copy">
              <strong>{candidate.displayName}</strong>
              {meta ? <small>{meta}</small> : null}
              <small className="turn-submission-suggestion-id">
                #{formatCandidateId(candidate.canonicalPlayerId)}
              </small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
