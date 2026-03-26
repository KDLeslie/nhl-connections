/* Purpose: Expose ranked matchmaking realtime WebSocket updates so queue status can be pushed instead of polled. */
import crypto from 'node:crypto';
import { ROLES } from '../security/roles.js';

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

function normalizePathname(pathname) {
  return pathname.replace(/\/+$/u, '');
}

/**
 * Create the real WebSocket bridge for ranked matchmaking queue events.
 * @param {{
 *   app: import('express').Express
 * }} options
 */
export function createRankedMatchmakingWebSocketServer({ app }) {
  function authenticate(url) {
    const sessionId = String(url.searchParams.get('sessionId') ?? '').trim();
    if (!sessionId) {
      return null;
    }

    const session = app.locals.authContext.models.authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active' || session.role !== ROLES.REGISTERED_USER) {
      return null;
    }

    return {
      accountId: session.accountId
    };
  }

  function subscribeSocket({ playerId, socket }) {
    const { rankedMatchmakingEventPublisher } = app.locals.rankedMatchmakingContext.realtime;
    const unsubscribe = rankedMatchmakingEventPublisher.subscribe(playerId, (event) => {
      if (!socket.destroyed) {
        socket.write(encodeTextFrame(JSON.stringify(event)));
      }
    });

    for (const event of rankedMatchmakingEventPublisher.listEventsForPlayer(playerId)) {
      if (socket.destroyed) {
        break;
      }

      socket.write(encodeTextFrame(JSON.stringify(event)));
    }

    socket.on('close', unsubscribe);
    socket.on('error', unsubscribe);
  }

  return {
    async handleUpgrade(request, socket) {
      const host = request.headers.host ?? 'localhost';
      const url = new URL(request.url ?? '/', `http://${host}`);
      const pathname = normalizePathname(url.pathname);
      if (pathname !== '/ws/matchmaking/ranked/events') {
        return false;
      }

      const upgradeHeader = String(request.headers.upgrade ?? '').toLowerCase();
      const websocketKey = request.headers['sec-websocket-key'];
      if (upgradeHeader !== 'websocket' || typeof websocketKey !== 'string') {
        writeUpgradeError(socket, 400, 'Invalid WebSocket upgrade request');
        return true;
      }

      const actor = authenticate(url);
      if (!actor) {
        writeUpgradeError(socket, 401, 'Unauthorized');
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
        playerId: `account:${actor.accountId}`,
        socket
      });

      return true;
    }
  };
}
