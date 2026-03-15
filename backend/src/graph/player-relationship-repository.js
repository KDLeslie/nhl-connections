/* Purpose: Provide an in-memory graph repository that mimics the UC-37 Neo4j write and query surface. */

import { TEAMMATE_RELATIONSHIP_STATUSES } from '../models/teammate-relationship-record.js';
import { VALIDATION_READ_MODES } from '../models/relationship-update-batch.js';

function cloneRecord(record) {
  return record ? { ...record } : null;
}

function cloneMapValues(map) {
  return new Map(Array.from(map.entries(), ([key, value]) => [key, cloneRecord(value)]));
}

/**
 * Create the player-relationship repository.
 */
export function createPlayerRelationshipRepository() {
  const canonicalPlayers = new Map();
  const relationships = new Map();
  let queryReadySnapshot = new Map();

  function getRelationshipStore(readMode) {
    return readMode === VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
      ? queryReadySnapshot
      : relationships;
  }

  return {
    commitQueryReadySnapshot({ occurredAt }) {
      queryReadySnapshot = cloneMapValues(
        new Map(
          Array.from(relationships.entries())
            .filter(([, relationship]) => relationship.relationshipStatus === TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE)
            .map(([relationshipId, relationship]) => [
              relationshipId,
              {
                ...relationship,
                lastQueryReadyAt: relationship.lastQueryReadyAt ?? occurredAt
              }
            ])
        )
      );
    },
    deactivateRelationshipsForPlayers({ activeRelationshipIds, occurredAt, playerIds, sourceSnapshotId }) {
      for (const [relationshipId, relationship] of relationships.entries()) {
        const touchesScopedPlayers =
          playerIds.has(relationship.playerAId) && playerIds.has(relationship.playerBId);
        const shouldDeactivate =
          touchesScopedPlayers &&
          relationship.relationshipStatus === TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE &&
          !activeRelationshipIds.has(relationshipId);

        if (shouldDeactivate) {
          relationships.set(relationshipId, {
            ...relationship,
            lastValidatedFromSourceAt: occurredAt,
            relationshipStatus: TEAMMATE_RELATIONSHIP_STATUSES.REMOVED_FROM_ACTIVE_USE,
            sourceSnapshotId: sourceSnapshotId ?? relationship.sourceSnapshotId
          });
        }
      }
    },
    findCanonicalPlayer(canonicalPlayerId) {
      return cloneRecord(canonicalPlayers.get(canonicalPlayerId) ?? null);
    },
    findRelationshipEvidence({ playerAId, playerBId, readMode }) {
      return this
        .listRelationships({
          includeInactive: false,
          readMode
        })
        .filter(
          (relationship) =>
            relationship.playerAId === playerAId &&
            relationship.playerBId === playerBId
        );
    },
    listCanonicalPlayers() {
      return Array.from(canonicalPlayers.values())
        .map(cloneRecord)
        .sort((left, right) => left.canonicalPlayerId.localeCompare(right.canonicalPlayerId));
    },
    listRelationships({
      includeInactive = false,
      readMode = VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
    } = {}) {
      return Array.from(getRelationshipStore(readMode).values())
        .filter(
          (relationship) =>
            includeInactive ||
            relationship.relationshipStatus === TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE
        )
        .map(cloneRecord)
        .sort((left, right) => left.relationshipId.localeCompare(right.relationshipId));
    },
    markRelationshipsQueryReady({ relationshipIds, occurredAt }) {
      relationshipIds.forEach((relationshipId) => {
        const relationship = relationships.get(relationshipId);
        if (!relationship) {
          return;
        }

        relationships.set(relationshipId, {
          ...relationship,
          lastQueryReadyAt: occurredAt
        });
      });
    },
    upsertCanonicalPlayer(record) {
      canonicalPlayers.set(record.canonicalPlayerId, cloneRecord(record));
      return this.findCanonicalPlayer(record.canonicalPlayerId);
    },
    upsertTeammateRelationship(record) {
      relationships.set(record.relationshipId, cloneRecord(record));
      return cloneRecord(relationships.get(record.relationshipId));
    }
  };
}
