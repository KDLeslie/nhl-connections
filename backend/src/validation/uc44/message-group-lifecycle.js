/* Purpose: Track UC-44 invalid-message groups so repeated rejections replace the active group deterministically. */

import { randomUUID } from 'node:crypto';
import {
  UC44_MESSAGE_AUTO_DISMISS_MS,
  UC44_MESSAGE_AUTO_DISMISS_SECONDS
} from './policies.js';

function cloneRecord(record) {
  return record ? structuredClone(record) : null;
}

function toParticipantKey(matchId, participantId) {
  return `${matchId}::${participantId}`;
}

/**
 * Create the UC-44 message-group lifecycle helper.
 */
export function createMessageGroupLifecycle() {
  const groupsByParticipant = new Map();

  function clearIfExpired(participantKey, at) {
    const existing = groupsByParticipant.get(participantKey);
    if (!existing) {
      return null;
    }

    if (Date.parse(existing.dismissAt) <= Date.parse(at)) {
      groupsByParticipant.delete(participantKey);
      return null;
    }

    return existing;
  }

  return {
    clear({ matchId, participantId }) {
      groupsByParticipant.delete(toParticipantKey(matchId, participantId));
    },
    getActiveGroup({ matchId, participantId, serverTimestamp }) {
      const participantKey = toParticipantKey(matchId, participantId);
      const activeGroup = clearIfExpired(
        participantKey,
        serverTimestamp ?? new Date().toISOString()
      );
      return cloneRecord(activeGroup);
    },
    registerGroup({ matchId, participantId, serverTimestamp, submissionId, validationStatus }) {
      const participantKey = toParticipantKey(matchId, participantId);
      const priorGroup = clearIfExpired(participantKey, serverTimestamp);
      const nextGroup = {
        dismissalTimerRestarted: true,
        dismissAt: new Date(Date.parse(serverTimestamp) + UC44_MESSAGE_AUTO_DISMISS_MS).toISOString(),
        displayedAt: serverTimestamp,
        matchId,
        messageAutoDismissSeconds: UC44_MESSAGE_AUTO_DISMISS_SECONDS,
        messageGroupId: randomUUID(),
        participantId,
        replacedPriorMessageGroup: Boolean(priorGroup),
        replacedPriorMessageGroupId: priorGroup?.messageGroupId ?? null,
        submissionId,
        validationStatus
      };

      groupsByParticipant.set(participantKey, nextGroup);
      return cloneRecord(nextGroup);
    }
  };
}
