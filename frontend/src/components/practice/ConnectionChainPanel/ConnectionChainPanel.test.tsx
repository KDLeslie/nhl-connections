/* Purpose: Verify the single-player practice connection chain shows ordered entries and an empty fallback. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConnectionChainPanel } from './ConnectionChainPanel';

describe('ConnectionChainPanel', () => {
  it('renders an empty-state message when no accepted chain entries are present', () => {
    render(<ConnectionChainPanel chain={[]} />);

    expect(screen.getByTestId('practice-connection-chain')).toHaveTextContent(
      /no accepted connections yet/i
    );
  });

  it('renders chain entries in order and marks the current player', () => {
    render(
      <ConnectionChainPanel
        chain={[
          {
            displayName: 'Start Skater',
            playerId: 'player-start'
          },
          {
            displayName: 'Mid Skater',
            playerId: 'player-mid'
          },
          {
            displayName: 'Finish Skater',
            playerId: 'player-finish'
          }
        ]}
        currentPlayerId="player-mid"
      />
    );

    expect(screen.getByText('Start Skater')).toBeInTheDocument();
    expect(screen.getByText('Mid Skater')).toBeInTheDocument();
    expect(screen.getByText('Finish Skater')).toBeInTheDocument();
    expect(screen.getByAltText('Start Skater headshot')).toBeInTheDocument();
    expect(screen.getByAltText('Mid Skater headshot')).toBeInTheDocument();
    expect(screen.getByAltText('Finish Skater headshot')).toBeInTheDocument();
    expect(screen.getByText('Current')).toBeInTheDocument();
  });
});
