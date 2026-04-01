/* Purpose: Render one chain entry row with compact team/year/logo connection cues and newest emphasis. */
import React, { useEffect, useMemo, useState } from 'react';
import type {
  ChainEntryView,
  ChainSupportingExplanationRecord
} from '../../services/chain/chainViewState';
import { TeamConnectionBundle, type TeamConnection } from './TeamConnectionBundle';
import { getTeamDisplayName, getTeamLogoUrl, resolveTeamConnection } from './teamLogo';

export interface ChainEntryRowProps {
  attachmentSlotId?: string;
  entry: ChainEntryView;
  isNewest: boolean;
}

function renderConnectionLabel(record: ChainSupportingExplanationRecord) {
  const teamLabel = getTeamDisplayName(record);
  const seasonLabel = record.seasonLabel ?? 'Unknown year';
  const playoffTag = record.gameType === 'playoff' ? ' (P)' : '';
  return `${teamLabel} ${seasonLabel}${playoffTag}`.trim();
}

function parseSeasonSortValue(seasonLabel: string | null) {
  if (typeof seasonLabel !== 'string') {
    return null;
  }

  const matched = seasonLabel.match(/\d{4}/u);
  return matched ? Number(matched[0]) : null;
}

function normalizeNumStrikes(record: ChainSupportingExplanationRecord) {
  const rawNumStrikes = (record as ChainSupportingExplanationRecord & { numStrikes?: unknown })
    .numStrikes;
  if (Number.isInteger(rawNumStrikes)) {
    return Math.max(0, Math.min(3, Number(rawNumStrikes)));
  }

  return 0;
}

function toSortedTeamConnections(teamConnections: TeamConnection[]) {
  return [...teamConnections].sort((left, right) => {
    const leftSeasonSortValue = parseSeasonSortValue(left.seasonLabel ?? null);
    const rightSeasonSortValue = parseSeasonSortValue(right.seasonLabel ?? null);

    if (
      leftSeasonSortValue !== null &&
      rightSeasonSortValue !== null &&
      leftSeasonSortValue !== rightSeasonSortValue
    ) {
      return rightSeasonSortValue - leftSeasonSortValue;
    }

    if ((leftSeasonSortValue !== null) !== (rightSeasonSortValue !== null)) {
      return Number(leftSeasonSortValue === null) - Number(rightSeasonSortValue === null);
    }

    return (left.sortTeamName ?? '').localeCompare(right.sortTeamName ?? '');
  });
}

function toFallbackTeamConnection(record: ChainSupportingExplanationRecord): TeamConnection {
  const fallbackTeamName = getTeamDisplayName(record);

  return {
    numStrikes: normalizeNumStrikes(record),
    seasonLabel: record.seasonLabel,
    sortTeamName: fallbackTeamName,
    teamLogoURL: getTeamLogoUrl(record),
    teamName: renderConnectionLabel({
      ...record,
      teamDisplayName: fallbackTeamName
    })
  };
}

function normalizeCanonicalPlayerId(canonicalPlayerId?: string | null) {
  if (!canonicalPlayerId || typeof canonicalPlayerId !== 'string') {
    return '';
  }

  return canonicalPlayerId.replace(/\D+/g, '');
}

function buildPlayerImageUrl(canonicalPlayerId?: string | null) {
  const normalizedPlayerId = normalizeCanonicalPlayerId(canonicalPlayerId);
  if (!normalizedPlayerId) {
    return 'https://assets.nhle.com/mugs/nhl/default-skater.png';
  }

  return `https://assets.nhle.com/mugs/nhl/latest/${normalizedPlayerId}.png`;
}

/**
 * Render one read-only chain entry row.
 */
export function ChainEntryRow({
  attachmentSlotId,
  entry,
  isNewest
}: ChainEntryRowProps) {
  const showConnectionBundle = entry.orderIndex > 0;
  const supportingRecords = useMemo(
    () => [...(entry.explanationDetail?.supportingRecords ?? [])],
    [entry.explanationDetail?.supportingRecords]
  );
  const fallbackTeamConnections = useMemo(
    () => toSortedTeamConnections(supportingRecords.map((record) => toFallbackTeamConnection(record))),
    [supportingRecords]
  );
  const [teamConnections, setTeamConnections] = useState<TeamConnection[]>(fallbackTeamConnections);

  useEffect(() => {
    setTeamConnections(fallbackTeamConnections);
  }, [fallbackTeamConnections]);

  useEffect(() => {
    if (supportingRecords.length === 0) {
      return;
    }

    let cancelled = false;

    async function resolveConnections() {
      const resolvedConnections = await Promise.all(
        supportingRecords.map(async (supportingRecord) => {
          const resolvedTeam = await resolveTeamConnection(supportingRecord);

          return {
            numStrikes: normalizeNumStrikes(supportingRecord),
            seasonLabel: supportingRecord.seasonLabel,
            sortTeamName: resolvedTeam.teamDisplayName,
            teamLogoURL: resolvedTeam.teamLogoUrl,
            teamName: renderConnectionLabel({
              ...supportingRecord,
              teamDisplayName: resolvedTeam.teamDisplayName
            })
          };
        })
      );

      if (cancelled) {
        return;
      }

      setTeamConnections(toSortedTeamConnections(resolvedConnections));
    }

    void resolveConnections();

    return () => {
      cancelled = true;
    };
  }, [supportingRecords]);

  return (
    <li
      aria-current={isNewest ? 'true' : undefined}
      className="chain-entry-row"
      data-newest={isNewest ? 'true' : 'false'}
      data-testid="chain-entry-row"
    >
      {showConnectionBundle ? (
        <section className="chain-entry-connection-bundle">
          {teamConnections.length > 0 ? (
            <TeamConnectionBundle teamConnections={teamConnections} />
          ) : null}
          {!entry.explanationDetail || entry.explanationDetail.supportingRecords.length === 0 ? (
            <p className="chain-entry-connection-unavailable" data-testid="chain-entry-connection-unavailable">
              Connection details unavailable.
            </p>
          ) : null}
        </section>
      ) : null}
      <article className="chain-entry-player-card">
        <div className="chain-entry-player-photo">
          <img
            alt={`${entry.displayName} headshot`}
            onError={(event) => {
              event.currentTarget.src = 'https://assets.nhle.com/mugs/nhl/default-skater.png';
            }}
            src={buildPlayerImageUrl(entry.playerId)}
          />
        </div>
        <p className="chain-entry-player-name">
          <strong>{entry.displayName}</strong>
        </p>
        {isNewest ? <p className="chain-entry-player-newest" data-testid="chain-entry-newest-badge">Newest</p> : null}
        {attachmentSlotId ? (
          <div
            className="chain-entry-newest-attachment-slot"
            data-chain-entry-id={entry.entryId}
            data-chain-entry-newest={isNewest ? 'true' : 'false'}
            data-chain-player-id={entry.playerId}
            data-testid="chain-entry-attachment-slot"
            id={attachmentSlotId}
          />
        ) : null}
      </article>
    </li>
  );
}
