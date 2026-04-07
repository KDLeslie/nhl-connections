/* Purpose: Expose real WebSocket transport for match turn-state events so active gameplay uses pushed updates instead of HTTP polling. */
import crypto from 'node:crypto';

function buildRequestHeaders(url) {
  return {
    'x-guest-session-id': url.searchParams.get('guestSessionId') ?? undefined,
    'x-match-participant-id': url.searchParams.get('participantId') ?? undefined,
    'x-player-role': url.searchParams.get('playerRole') ?? undefined,
    'x-session-id': url.searchParams.get('sessionId') ?? undefined
  };
}

function encodeTextFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  if (payload.length < 126) {
    return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
  }

  if (payload.length < 65_536) {
    const header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(payload.length, 2);
    return Buffer.concat([header, payload]);
  }

  const header = Buffer.alloc(10);
  header[0] = 0x81;
  header[1] = 127;
  header.writeBigUInt64BE(BigInt(payload.length), 2);
  return Buffer.concat([header, payload]);
}

function writeUpgradeError(socket, statusCode, message) {
  socket.write(
    `HTTP/1.1 ${statusCode} ${message}\r\nConnection: close\r\nContent-Type: text/plain\r\nContent-Length: ${Buffer.byteLength(message)}\r\n\r\n${message}`
  );
  socket.destroy();
}

function createSnapshotEvent(turnState) {
  return {
    eventType: 'match.turn.state',
    payload: {
      activePlayerId: turnState.activePlayerId ?? turnState.currentPlayer?.canonicalPlayerId ?? '',
      activePlayerName: turnState.activePlayerName ?? turnState.currentPlayer?.displayName ?? '',
      currentParticipantId: turnState.currentParticipantId,
      matchId: turnState.matchId,
      remainingMs: turnState.remainingMs ?? 0,
      serverTimestamp: turnState.serverTimestamp ?? new Date().toISOString(),
      turnId: turnState.turnId
    }
  };
}

function normalizePathname(pathname) {
  return pathname.replace(/\/+$/u, '');
}

function isObjectLike(value) {
  return value !== null && typeof value === 'object';
}

function includesParticipant(participantIds, participantId) {
  return Array.isArray(participantIds) && participantIds.includes(participantId);
}

function shouldDeliverPowerupEventToParticipant(event, participantId) {
  if (!isObjectLike(event) || typeof event.eventType !== 'string') {
    return false;
  }

  const payload = event.payload;
  if (!isObjectLike(payload)) {
    return false;
  }

  if (event.eventType === 'powerup_activation_rejected') {
    return includesParticipant(payload.recipientParticipantIds, participantId);
  }

  if (
    event.eventType === 'powerup_consumed' ||
    event.eventType === 'powerup_consumption_rolled_back' ||
    event.eventType === 'powerup_state_applied'
  ) {
    return includesParticipant(payload.affectedParticipantIds, participantId);
  }

  if (event.eventType === 'powerup_feedback' || event.eventType === 'opponent_powerup_usage') {
    return payload.recipientParticipantId === participantId;
  }

  if (event.eventType === 'opponent_powerup_reconnect_summary') {
    return payload.participantId === participantId;
  }

  return false;
}

/**
 * Create the real WebSocket bridge for turn-state updates.
 * @param {{
 *   app: import('express').Express
 * }} options
 */
export function createMatchTurnWebSocketServer({ app }) {
  function authenticate(url, matchId) {
    const requestLike = {
      headers: buildRequestHeaders(url),
      params: {
        matchId
      }
    };

    return new Promise((resolve, reject) => {
      app.locals.validationContext.services.matchSubmissionAuthGuard.requireActiveParticipant()(
        requestLike,
        {},
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(requestLike);
        }
      );
    });
  }

  function subscribeSocket({ matchId, requestLike, socket }) {
    const { matchTurnStateService } = app.locals.validationContext.services;
    const { turnChannel } = app.locals.validationContext.realtime;
    const matchPowerupRealtime = app.locals.matchPowerupContext?.realtime;
    const participantId = requestLike.matchParticipant.participantId;

    function sendEvent(event) {
      if (!socket.destroyed) {
        socket.write(encodeTextFrame(JSON.stringify(event)));
      }
    }

    const unsubscribers = [
      turnChannel.subscribe(matchId, (event) => {
        sendEvent(event);
      })
    ];

    if (matchPowerupRealtime?.matchPowerupGateway) {
      unsubscribers.push(
        matchPowerupRealtime.matchPowerupGateway.subscribeMatchUpdates(matchId, (event) => {
          if (shouldDeliverPowerupEventToParticipant(event, participantId)) {
            sendEvent(event);
          }
        })
      );
    }

    if (matchPowerupRealtime?.matchPowerupFeedbackGateway) {
      unsubscribers.push(
        matchPowerupRealtime.matchPowerupFeedbackGateway.subscribeMatchUpdates(matchId, (event) => {
          if (shouldDeliverPowerupEventToParticipant(event, participantId)) {
            sendEvent(event);
          }
        })
      );
    }

    if (matchPowerupRealtime?.opponentPowerupUsageGateway) {
      unsubscribers.push(
        matchPowerupRealtime.opponentPowerupUsageGateway.subscribeMatchUpdates(matchId, (event) => {
          if (shouldDeliverPowerupEventToParticipant(event, participantId)) {
            sendEvent(event);
          }
        })
      );
    }

    try {
      const snapshot = matchTurnStateService.getTurnState({
        actor: requestLike.matchActor,
        matchId,
        participantId: requestLike.matchParticipant.participantId,
        recentLimit: 5
      });
      socket.write(encodeTextFrame(JSON.stringify(createSnapshotEvent(snapshot))));
    } catch {
      // If the initial snapshot fails, the live channel still remains available for future updates.
    }

    const unsubscribeAll = () => {
      for (const unsubscribe of unsubscribers) {
        unsubscribe();
      }
    };

    socket.on('close', unsubscribeAll);
    socket.on('error', unsubscribeAll);
  }

  return {
    async handleUpgrade(request, socket) {
      const host = request.headers.host ?? 'localhost';
      const url = new URL(request.url ?? '/', `http://${host}`);
      const pathname = normalizePathname(url.pathname);
      const match = /^\/ws\/matches\/([^/]+)\/turn-state$/u.exec(pathname);
      if (!match) {
        return false;
      }

      const upgradeHeader = String(request.headers.upgrade ?? '').toLowerCase();
      const websocketKey = request.headers['sec-websocket-key'];
      if (upgradeHeader !== 'websocket' || typeof websocketKey !== 'string') {
        writeUpgradeError(socket, 400, 'Invalid WebSocket upgrade request');
        return true;
      }

      const matchId = decodeURIComponent(match[1]);

      let requestLike;
      try {
        requestLike = await authenticate(url, matchId);
      } catch (error) {
        const statusCode = typeof error?.status === 'number' ? error.status : 401;
        writeUpgradeError(socket, statusCode, error?.message ?? 'Unauthorized');
        return true;
      }

      const acceptKey = crypto
        .createHash('sha1')
        .update(`${websocketKey}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`, 'utf8')
        .digest('base64');

      socket.write(
        [
          'HTTP/1.1 101 Switching Protocols',
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Accept: ${acceptKey}`,
          '\r\n'
        ].join('\r\n')
      );

      subscribeSocket({
        matchId,
        requestLike,
        socket
      });
      return true;
    }
  };
}
