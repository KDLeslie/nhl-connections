/* Purpose: Verify the UC-40 live-match view renders authoritative status, version, and timer details. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LiveMatchView } from './liveMatchView';

describe('LiveMatchView', () => {
  it('renders the current authoritative match state details', () => {
    render(
      <LiveMatchView
        matchId="match-uc40"
        phase="active_play"
        stateVersion={3}
        timerRemainingMs={4200}
        turnOwnerLabel="Player Guest"
      />
    );

    expect(screen.getByTestId('live-match-view-status')).toHaveTextContent(
      'Live updates connected'
    );
    expect(screen.getByTestId('live-match-view-version')).toHaveTextContent('Version 3');
    expect(screen.getByTestId('live-match-view-turn-owner')).toHaveTextContent(
      'Turn: Player Guest'
    );
    expect(screen.getByTestId('live-match-view-timer')).toHaveTextContent('5s remaining');
  });

  it('renders the paused status when live updates are not active', () => {
    render(
      <LiveMatchView
        isLive={false}
        matchId="match-paused"
        phase="paused"
        stateVersion={4}
        timerRemainingMs={0}
        turnOwnerLabel="Player Host"
      />
    );

    expect(screen.getByTestId('live-match-view-status')).toHaveTextContent('Paused');
    expect(screen.getByTestId('live-match-view-timer')).toHaveTextContent('0s remaining');
  });
});
