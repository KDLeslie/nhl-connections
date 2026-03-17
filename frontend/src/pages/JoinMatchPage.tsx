/* Purpose: Render the UC-05 page-level join flow for random and private realtime match entry attempts. */
import React, { useMemo, useState } from 'react';
import { JoinMatchStatus } from '../components/JoinMatchStatus/JoinMatchStatus';
import { joinMatch, type JoinMode, type MatchJoinResult } from '../services/matchJoin';
import type { ProfileSessionContext } from '../services/profileApiClient';

export interface JoinMatchPageProps {
  sessionContext: ProfileSessionContext | null;
}

function createClientSessionId() {
  return `join-${Date.now().toString(36)}`;
}

/**
 * Render one join page with random/private mode controls and result feedback.
 */
export function JoinMatchPage({
  sessionContext
}: JoinMatchPageProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [lobbyCode, setLobbyCode] = useState('');
  const [matchType, setMatchType] = useState<JoinMode>('random');
  const [result, setResult] = useState<MatchJoinResult | null>(null);
  const clientSessionId = useMemo(() => createClientSessionId(), []);

  async function submitJoin() {
    setIsLoading(true);

    try {
      const joinResult = await joinMatch({
        clientSessionId,
        lobbyCode: matchType === 'private' ? lobbyCode : undefined,
        matchType,
        sessionContext
      });
      setResult(joinResult);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section aria-label="Join realtime match">
      <h2>Join Match</h2>
      <p>Choose Random Match or enter a Private Lobby code.</p>

      <fieldset>
        <legend>Match Type</legend>
        <label>
          <input
            checked={matchType === 'random'}
            name="join-mode"
            onChange={() => setMatchType('random')}
            type="radio"
          />
          Random Match
        </label>
        <label>
          <input
            checked={matchType === 'private'}
            name="join-mode"
            onChange={() => setMatchType('private')}
            type="radio"
          />
          Private Lobby
        </label>
      </fieldset>

      {matchType === 'private' ? (
        <label htmlFor="join-lobby-code">
          Lobby code
          <input
            id="join-lobby-code"
            onChange={(event) => setLobbyCode(event.target.value)}
            placeholder="Enter lobby code"
            type="text"
            value={lobbyCode}
          />
        </label>
      ) : null}

      <button
        disabled={isLoading || (matchType === 'private' && lobbyCode.trim().length === 0)}
        onClick={() => void submitJoin()}
        type="button"
      >
        {isLoading ? 'Joining...' : 'Join Match'}
      </button>

      <JoinMatchStatus
        onAction={(action) => {
          if (action === 'retry' || action === 'keep_searching') {
            void submitJoin();
          }
        }}
        result={result}
      />
    </section>
  );
}
