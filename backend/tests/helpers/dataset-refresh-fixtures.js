/* Purpose: Provide reusable UC-38 source, dataset, and request fixtures for backend tests. */

function buildRelationshipId({
  playerAId,
  playerBId,
  supportingGameId,
  supportingGameType,
  supportingSeasonLabel,
  supportingTeamId
}) {
  return [
    playerAId,
    playerBId
  ]
    .sort()
    .concat([
      supportingTeamId,
      supportingSeasonLabel,
      supportingGameId,
      supportingGameType
    ])
    .join('::');
}

export function adminHeaders() {
  return {
    'x-player-role': 'admin'
  };
}

export function backendServiceHeaders() {
  return {
    'x-internal-caller-secret':
      process.env.DATASET_REFRESH_INTERNAL_CALLER_SECRET ?? 'change_me',
    'x-player-role': 'backend_service'
  };
}

export function createSourceRecord(overrides = {}) {
  const playerAId = overrides.playerAId ?? '8477934';
  const playerBId = overrides.playerBId ?? '8478402';
  const supportingGameId = overrides.supportingGameId ?? '2025021042';
  const supportingGameType = overrides.supportingGameType ?? 'regular_season';
  const supportingSeasonLabel = overrides.supportingSeasonLabel ?? '2025-2026';
  const supportingTeamId = overrides.supportingTeamId ?? '22';
  const changedAt = overrides.changedAt ?? '2026-03-15T11:50:00.000Z';

  return {
    availableAt: overrides.availableAt ?? changedAt,
    changedAt,
    playerAId,
    playerBId,
    removed: overrides.removed ?? false,
    relationshipId: buildRelationshipId({
      playerAId,
      playerBId,
      supportingGameId,
      supportingGameType,
      supportingSeasonLabel,
      supportingTeamId
    }),
    supportingGameId,
    supportingGameType,
    supportingSeasonLabel,
    supportingTeamId
  };
}

export function createScheduledRefreshPayload(overrides = {}) {
  const scheduledStartAt = overrides.scheduledStartAt ?? '2026-03-15T12:00:00.000Z';
  return {
    scheduledStartAt,
    sourceCutoffAt: overrides.sourceCutoffAt ?? scheduledStartAt,
    triggerType: overrides.triggerType ?? 'scheduled'
  };
}

export function seedPublishedDataset(context, overrides = {}) {
  const publishedAt = overrides.publishedAt ?? '2026-03-14T00:00:00.000Z';
  const sourceCutoffAt = overrides.sourceCutoffAt ?? publishedAt;
  return context.datasetRefresh.repositories.datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: overrides.datasetVersionId ?? 'dataset-existing',
    publicationStatus: overrides.publicationStatus ?? 'active',
    publishedAt,
    publishedFromRefreshRunId: overrides.publishedFromRefreshRunId ?? 'refresh-existing',
    relationshipSnapshot:
      overrides.relationshipSnapshot ??
      [
        createSourceRecord({
          changedAt: publishedAt,
          supportingGameId: '2025021001'
        })
      ],
    sourceCutoffAt,
    stalenessDeadlineAt:
      overrides.stalenessDeadlineAt ??
      new Date(Date.parse(publishedAt) + (24 * 60 * 60 * 1000)).toISOString()
  });
}
