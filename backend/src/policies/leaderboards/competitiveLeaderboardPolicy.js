/* Purpose: Validate leaderboard view requests and apply stable ranking-policy ordering for UC-29. */
import { ApiError } from '../../api/error-handler.js';
import {
  COMPETITIVE_LEADERBOARD_DEFAULT_VISIBLE_LIMIT,
  COMPETITIVE_LEADERBOARD_REGIONAL_QUALIFIERS,
  COMPETITIVE_LEADERBOARD_SCOPES,
  COMPETITIVE_LEADERBOARD_SOURCES
} from '../../models/leaderboards/competitiveLeaderboard.js';

/**
 * Normalize one qualifier-like text field.
 * @param {unknown} value
 */
function normalizeText(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

/**
 * Build a deterministic qualifier hash from an account id.
 * @param {string} accountId
 */
function sumCharacterCodes(accountId) {
  return accountId.split('').reduce((sum, character) => sum + character.charCodeAt(0), 0);
}

/**
 * Create ranking and validation helpers for competitive-leaderboard flows.
 * @param {{ visibleLimit?: number }} options
 */
export function createCompetitiveLeaderboardPolicy({
  visibleLimit = COMPETITIVE_LEADERBOARD_DEFAULT_VISIBLE_LIMIT
} = {}) {
  function assertScope(rawScope) {
    const scope = normalizeText(rawScope) || 'global';

    if (!COMPETITIVE_LEADERBOARD_SCOPES.includes(scope)) {
      throw new ApiError({
        errorCode: 'COMPETITIVE_LEADERBOARD_INVALID_SCOPE',
        message: 'scope must be one of global, regional, or seasonal.',
        status: 400
      });
    }

    return /** @type {'global' | 'regional' | 'seasonal'} */ (scope);
  }

  function assertSource(rawSource) {
    const source = normalizeText(rawSource) || 'page_open';

    if (!COMPETITIVE_LEADERBOARD_SOURCES.includes(source)) {
      throw new ApiError({
        errorCode: 'COMPETITIVE_LEADERBOARD_INVALID_SOURCE',
        message: 'source must be one of page_open, view_switch, auto_retry, or manual_retry.',
        status: 400
      });
    }

    return /** @type {'page_open' | 'view_switch' | 'auto_retry' | 'manual_retry'} */ (source);
  }

  function assertQualifier(scope, rawQualifier) {
    const qualifier = normalizeText(rawQualifier);

    if (scope === 'global') {
      if (qualifier) {
        throw new ApiError({
          errorCode: 'COMPETITIVE_LEADERBOARD_QUALIFIER_NOT_ALLOWED',
          message: 'qualifier must be omitted for global scope.',
          status: 400
        });
      }

      return null;
    }

    if (!qualifier) {
      throw new ApiError({
        errorCode: 'COMPETITIVE_LEADERBOARD_QUALIFIER_REQUIRED',
        message: 'qualifier is required for regional and seasonal scopes.',
        status: 400
      });
    }

    if (scope === 'regional' && !COMPETITIVE_LEADERBOARD_REGIONAL_QUALIFIERS.includes(qualifier)) {
      throw new ApiError({
        errorCode: 'COMPETITIVE_LEADERBOARD_INVALID_REGION_QUALIFIER',
        message: 'regional qualifier must be one of na, eu, or apac.',
        status: 400
      });
    }

    return qualifier;
  }

  function deriveRegionalQualifier(accountId) {
    const qualifierIndex = sumCharacterCodes(accountId) % COMPETITIVE_LEADERBOARD_REGIONAL_QUALIFIERS.length;
    return COMPETITIVE_LEADERBOARD_REGIONAL_QUALIFIERS[qualifierIndex];
  }

  function deriveSeasonQualifier(initializedAt) {
    const year = new Date(initializedAt).getUTCFullYear();
    return Number.isInteger(year) ? String(year) : 'unknown';
  }

  function mapRowsToScopedEntries(rows) {
    return rows.map((row) => ({
      ...row,
      regionQualifier: deriveRegionalQualifier(row.accountId),
      seasonQualifier: deriveSeasonQualifier(row.initializedAt)
    }));
  }

  function filterEntriesForView(entries, view) {
    if (view.scope === 'global') {
      return entries;
    }

    if (view.scope === 'regional') {
      return entries.filter((entry) => entry.regionQualifier === view.qualifier);
    }

    return entries.filter((entry) => entry.seasonQualifier === view.qualifier);
  }

  function sortEntries(entries) {
    return [...entries].sort((left, right) => {
      if (left.eloRating !== right.eloRating) {
        return right.eloRating - left.eloRating;
      }

      if (left.winCount !== right.winCount) {
        return right.winCount - left.winCount;
      }

      if (left.lossCount !== right.lossCount) {
        return left.lossCount - right.lossCount;
      }

      const nameOrder = left.playerName.localeCompare(right.playerName, 'en', {
        sensitivity: 'base'
      });

      if (nameOrder !== 0) {
        return nameOrder;
      }

      return left.accountId.localeCompare(right.accountId, 'en', {
        sensitivity: 'base'
      });
    });
  }

  function buildAvailableViewDescriptors(scopedEntries, activeView) {
    const populatedViews = [{ scope: 'global', qualifier: null }];

    const regionalQualifiers = new Set();
    const seasonalQualifiers = new Set();

    scopedEntries.forEach((entry) => {
      regionalQualifiers.add(entry.regionQualifier);
      seasonalQualifiers.add(entry.seasonQualifier);
    });

    [...regionalQualifiers].sort().forEach((qualifier) => {
      populatedViews.push({
        scope: 'regional',
        qualifier
      });
    });

    [...seasonalQualifiers].sort().forEach((qualifier) => {
      populatedViews.push({
        scope: 'seasonal',
        qualifier
      });
    });

    return populatedViews.filter(
      (descriptor) =>
        descriptor.scope !== activeView.scope || (descriptor.qualifier ?? null) !== (activeView.qualifier ?? null)
    );
  }

  return {
    assertSource,
    assertViewRequest({ qualifier, scope }) {
      const normalizedScope = assertScope(scope);
      return {
        qualifier: assertQualifier(normalizedScope, qualifier),
        scope: normalizedScope
      };
    },
    buildAvailableViewDescriptors,
    filterEntriesForView,
    mapRowsToScopedEntries,
    sortEntries,
    visibleLimit: Math.max(1, Math.trunc(visibleLimit) || COMPETITIVE_LEADERBOARD_DEFAULT_VISIBLE_LIMIT)
  };
}
