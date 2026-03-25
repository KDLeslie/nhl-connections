/* Purpose: Provide the page-level UC-40 live match view wrapper for gameplay surfaces. */
import React from 'react';
import { LiveMatchView, type LiveMatchViewProps } from '../../components/liveMatchView/liveMatchView';

/**
 * Render the gameplay-page wrapper around the UC-40 live-match panel.
 */
export function GameplayLiveMatchView(props: LiveMatchViewProps) {
  return <LiveMatchView {...props} />;
}
