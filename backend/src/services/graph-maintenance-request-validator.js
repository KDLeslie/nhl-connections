/* Purpose: Validate UC-37 batch, retry, and query inputs before graph services execute. */

import { ApiError } from '../api/error-handler.js';
import { createNormalizedPlayerRecord } from '../models/normalized-player-record.js';
import { createNormalizedRelationshipEvidenceRecord } from '../models/normalized-relationship-evidence-record.js';

function buildFieldError(field, reason, message) {
  return {
    field,
    message,
    reason
  };
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function throwValidationError(fieldErrors, message) {
  throw new ApiError({
    errorCode: fieldErrors.length === 1 ? fieldErrors[0].reason : 'validation_failed',
    fieldErrors,
    message,
    status: 400
  });
}

/**
 * Create the graph-maintenance request validator.
 */
export function createGraphMaintenanceRequestValidator() {
  return {
    assertBatchId(batchId) {
      if (!isNonEmptyString(batchId)) {
        throwValidationError(
          [buildFieldError('batchId', 'missing_required_field', 'batchId is required.')],
          'The graph-ingestion batch identifier is invalid.'
        );
      }

      return batchId.trim();
    },
    validateBatchSubmission(body) {
      const fieldErrors = [];

      if (!body || typeof body !== 'object') {
        throwValidationError(
          [buildFieldError('body', 'invalid_request_body', 'The request body must be a JSON object.')],
          'The graph-ingestion request is invalid.'
        );
      }

      if (!isNonEmptyString(body.batchId)) {
        fieldErrors.push(buildFieldError('batchId', 'missing_required_field', 'batchId is required.'));
      }

      if (!isNonEmptyString(body.sourceSnapshotId)) {
        fieldErrors.push(
          buildFieldError(
            'sourceSnapshotId',
            'missing_required_field',
            'sourceSnapshotId is required.'
          )
        );
      }

      if (!Array.isArray(body.playerRecords)) {
        fieldErrors.push(
          buildFieldError('playerRecords', 'invalid_array', 'playerRecords must be an array.')
        );
      }

      if (!Array.isArray(body.relationshipRecords)) {
        fieldErrors.push(
          buildFieldError(
            'relationshipRecords',
            'invalid_array',
            'relationshipRecords must be an array.'
          )
        );
      }

      if (fieldErrors.length > 0) {
        throwValidationError(fieldErrors, 'The graph-ingestion request is invalid.');
      }

      const playerRecords = [];
      const relationshipRecords = [];

      body.playerRecords.forEach((playerRecord, index) => {
        try {
          playerRecords.push(createNormalizedPlayerRecord(playerRecord));
        } catch (error) {
          fieldErrors.push(
            buildFieldError(
              `playerRecords[${index}]`,
              'invalid_player_record',
              error instanceof Error ? error.message : 'The player record is invalid.'
            )
          );
        }
      });

      body.relationshipRecords.forEach((relationshipRecord, index) => {
        try {
          relationshipRecords.push(createNormalizedRelationshipEvidenceRecord(relationshipRecord));
        } catch (error) {
          fieldErrors.push(
            buildFieldError(
              `relationshipRecords[${index}]`,
              'invalid_relationship_record',
              error instanceof Error ? error.message : 'The relationship record is invalid.'
            )
          );
        }
      });

      if (fieldErrors.length > 0) {
        throwValidationError(fieldErrors, 'The graph-ingestion request is invalid.');
      }

      return {
        batchId: body.batchId.trim(),
        playerRecords,
        relationshipRecords,
        sourceSnapshotId: body.sourceSnapshotId.trim()
      };
    },
    validateRelationshipQuery(query) {
      const fieldErrors = [];
      const playerAId = query?.playerAId;
      const playerBId = query?.playerBId;

      if (!isNonEmptyString(playerAId)) {
        fieldErrors.push(
          buildFieldError('playerAId', 'missing_required_field', 'playerAId is required.')
        );
      }

      if (!isNonEmptyString(playerBId)) {
        fieldErrors.push(
          buildFieldError('playerBId', 'missing_required_field', 'playerBId is required.')
        );
      }

      if (
        isNonEmptyString(playerAId) &&
        isNonEmptyString(playerBId) &&
        playerAId.trim() === playerBId.trim()
      ) {
        fieldErrors.push(
          buildFieldError(
            'playerPair',
            'duplicate_player_pair',
            'playerAId and playerBId must be different.'
          )
        );
      }

      if (fieldErrors.length > 0) {
        throwValidationError(fieldErrors, 'The player-relationship query is invalid.');
      }

      return {
        playerAId: playerAId.trim(),
        playerBId: playerBId.trim()
      };
    },
    validateRetryRequest(batchId, body) {
      const normalizedBatchId = this.assertBatchId(batchId);
      const fieldErrors = [];
      const retryMode = body?.retryMode;

      if (retryMode !== 'all_pending' && retryMode !== 'selected_records') {
        fieldErrors.push(
          buildFieldError(
            'retryMode',
            'invalid_retry_mode',
            'retryMode must be all_pending or selected_records.'
          )
        );
      }

      if (retryMode === 'selected_records') {
        if (!Array.isArray(body?.failedRecordIds) || body.failedRecordIds.length === 0) {
          fieldErrors.push(
            buildFieldError(
              'failedRecordIds',
              'missing_failed_record_ids',
              'failedRecordIds is required when retryMode=selected_records.'
            )
          );
        } else if (body.failedRecordIds.some((value) => !isNonEmptyString(value))) {
          fieldErrors.push(
            buildFieldError(
              'failedRecordIds',
              'invalid_failed_record_ids',
              'failedRecordIds must contain only non-empty strings.'
            )
          );
        }
      }

      if (fieldErrors.length > 0) {
        throwValidationError(fieldErrors, 'The graph-retry request is invalid.');
      }

      return {
        batchId: normalizedBatchId,
        failedRecordIds:
          retryMode === 'selected_records'
            ? body.failedRecordIds.map((value) => value.trim())
            : [],
        retryMode
      };
    }
  };
}
