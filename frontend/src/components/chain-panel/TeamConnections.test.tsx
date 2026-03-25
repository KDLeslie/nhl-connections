/* Purpose: Verify compact team-connection item rendering, strike counts, fallback logo handling, and bundle mapping. */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TeamConnectionBundle } from './TeamConnectionBundle';
import { TeamConnections } from './TeamConnections';
import { DEFAULT_TEAM_LOGO_URL } from './teamLogo';

describe('TeamConnections', () => {
  it('renders strike and non-strike icons from clamped strike counts', () => {
    const { container } = render(
      <TeamConnections
        numStrikes={2}
        teamLogoURL="https://example.com/team.svg"
        teamName="Edmonton Oilers 2025-2026"
      />
    );

    expect(container.querySelectorAll('.strike-icon')).toHaveLength(2);
    expect(container.querySelectorAll('.no-strike-icon')).toHaveLength(1);
  });

  it('falls back to the default team logo when the image fails to load', () => {
    render(
      <TeamConnections
        numStrikes={1}
        teamLogoURL="https://example.com/missing.svg"
        teamName="Fallback Team"
      />
    );

    const image = screen.getByRole('img', { name: /fallback team logo/i }) as HTMLImageElement;
    fireEvent.error(image);
    expect(image.src).toContain(DEFAULT_TEAM_LOGO_URL);
  });
});

describe('TeamConnectionBundle', () => {
  it('renders a row for each connection and supports missing logo urls', () => {
    render(
      <TeamConnectionBundle
        teamConnections={[
          {
            numStrikes: 0,
            teamName: 'No Logo Team 2025-2026'
          },
          {
            numStrikes: 1,
            teamLogoURL: 'https://example.com/with-logo.svg',
            teamName: 'Logo Team 2024-2025'
          }
        ]}
      />
    );

    expect(screen.getAllByTestId('chain-entry-connection-item')).toHaveLength(2);
    expect(screen.getByText(/No Logo Team 2025-2026/i)).toBeInTheDocument();
    expect(screen.getByText(/Logo Team 2024-2025/i)).toBeInTheDocument();
  });
});
