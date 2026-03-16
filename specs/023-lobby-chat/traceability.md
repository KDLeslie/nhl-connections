# UC-23 Traceability

## UC / SC / AT Mapping

| Source | Requirement | Implementation Evidence | Test Evidence |
|---|---|---|---|
| UC-23 | Lobby participants can exchange pre-match chat messages in real time | `backend/src/lobby/chat/chatSendService.js`, `backend/src/realtime/lobby/index.js`, `frontend/src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.tsx` | `backend/tests/contract/lobbyChatWs.contract.test.js`, `frontend/tests/integration/lobbyChatPanel.integration.test.tsx` |
| FR-001 | Server-authoritative ordering and shared delivery sequence | `backend/src/lobby/chat/chatHistoryService.js` | `backend/tests/integration/lobbyChatDelivery.performance.test.js` |
| FR-002 | Late joiners can read the 50 most recent session messages | `backend/src/lobby/chat/chatHistoryService.js`, `frontend/src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.tsx` | `backend/tests/contract/lobbyChatHttp.contract.test.js`, `backend/tests/integration/lobbyChatHistory.performance.test.js` |
| FR-003 | Per-participant rate limiting with cooldown metadata | `backend/src/lobby/chat/chatRateLimiter.js`, `backend/src/api/errors/chatErrorResponse.js` | `backend/tests/contract/lobbyChatHttp.contract.test.js` |
| FR-004 | Idempotent duplicate suppression via `clientMessageId` | `backend/src/lobby/chat/chatIdempotencyStore.js`, `backend/src/lobby/chat/chatSendService.js` | `backend/tests/contract/lobbyChatHttp.contract.test.js`, `backend/tests/contract/lobbyChatWs.contract.test.js` |
| FR-005 | Moderation blocks unsafe content and fails closed when unavailable | `backend/src/lobby/chat/chatModerationService.js`, `backend/src/lobby/chat/chatModerationAuditStore.js` | `backend/tests/integration/lobbyChat.integration.test.js`, `backend/tests/unit/lobby-chat-services.test.js` |
| FR-006 | Muted and banned participant behavior is explicit | `backend/src/lobby/chat/chatPolicy.js`, `frontend/src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.tsx` | `backend/tests/integration/lobbyChat.integration.test.js`, `frontend/src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.test.tsx` |
| FR-007 | Chat locks when the match starts and becomes read-only | `backend/src/lobby/chat/chatSendService.js`, `frontend/src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.tsx` | `backend/tests/contract/lobbyChatWs.contract.test.js`, `frontend/tests/integration/lobbyChatPanel.integration.test.tsx` |
| FR-008 | Reconnect resend preserves at-most-once delivery | `backend/src/lobby/chat/chatSendService.js`, `frontend/src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.tsx` | `backend/tests/integration/lobbyChat.integration.test.js`, `frontend/src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.test.tsx` |

## Storybook Coverage

- `frontend/src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.stories.tsx`
- `frontend/src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.stories.tsx`
- `frontend/src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.stories.tsx`
