/* Purpose: Mount the UC-18 public matchmaking page inside the frontend demo shell. */
import React from 'react';
import { JoinPublicLobby, type JoinPublicLobbyProps } from '../components/JoinPublicLobby/JoinPublicLobby';

export type MatchmakingPageProps = JoinPublicLobbyProps;

/**
 * Render the page-level public matchmaking experience.
 */
export function MatchmakingPage(props: MatchmakingPageProps) {
  return <JoinPublicLobby {...props} />;
}
