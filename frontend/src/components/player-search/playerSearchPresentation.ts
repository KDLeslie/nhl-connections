/* Purpose: Share multiplayer search formatting and exact-match helpers with practice mode. */

export interface PlayerSearchCandidateLike {
  canonicalPlayerId: string;
  displayName: string;
  position?: string;
  seasonLabel?: string;
  teamDisplayName?: string;
}

export function formatCandidateId(canonicalPlayerId: string) {
  return canonicalPlayerId.replace(/\D+/g, '') || canonicalPlayerId;
}

export function buildSuggestionMeta(candidate: PlayerSearchCandidateLike) {
  return [candidate.teamDisplayName, candidate.seasonLabel, candidate.position]
    .filter((value) => typeof value === 'string' && value.trim().length > 0)
    .join(' · ');
}

export function normalizeSearchInput(value: string) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/['’`-]/gu, ' ')
    .replace(/[^a-z0-9 ]/giu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

export function findExactCandidateMatch<Candidate extends PlayerSearchCandidateLike>(
  submittedPlayerText: string,
  candidates: Candidate[]
) {
  const normalizedSubmittedText = normalizeSearchInput(submittedPlayerText);
  if (!normalizedSubmittedText) {
    return null;
  }

  return (
    candidates.find((candidate) => normalizeSearchInput(candidate.displayName) === normalizedSubmittedText) ?? null
  );
}

export function filterCachedCandidates<Candidate extends PlayerSearchCandidateLike>(
  cachedCandidates: Candidate[],
  normalizedQuery: string
) {
  const compactQuery = normalizedQuery.replace(/\s+/gu, '');
  if (!normalizedQuery || !compactQuery) {
    return cachedCandidates;
  }

  return cachedCandidates.filter((candidate) => {
    const normalizedCandidate = normalizeSearchInput(candidate.displayName);
    const compactCandidate = normalizedCandidate.replace(/\s+/gu, '');
    return (
      normalizedCandidate.includes(normalizedQuery) ||
      compactCandidate.includes(compactQuery)
    );
  });
}
