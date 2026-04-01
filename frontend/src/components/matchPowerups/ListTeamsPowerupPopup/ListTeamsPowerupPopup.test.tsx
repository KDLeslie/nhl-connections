import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListTeamsPowerupPopup } from './ListTeamsPowerupPopup';

describe('ListTeamsPowerupPopup', () => {
  const loadedListTeamsResult = {
    currentPlayerDisplayName: 'Connor McDavid',
    currentPlayerId: 'mcdavidco01',
    generatedAt: '2026-03-29T18:00:00.000Z',
    teams: [
      {
        seasonLabel: '2023-2024',
        teamDisplayName: 'Edmonton Oilers',
        teamId: '22'
      },
      {
        seasonLabel: '2013-2014',
        teamDisplayName: null,
        teamId: 'AAA-EDM'
      }
    ]
  };

  it('renders nothing when List Teams is not selected', () => {
    const { container } = render(
      <ListTeamsPowerupPopup listTeamsResult={null} selectedPowerupId="skip" />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders loaded team names inline without a toggle interaction', () => {
    render(
      <ListTeamsPowerupPopup
        listTeamsResult={loadedListTeamsResult}
        selectedPowerupId="list_teams"
      />
    );

    expect(screen.getByTestId('list-teams-popup')).toBeInTheDocument();
    expect(screen.getByTestId('list-teams-popup-team-list')).toHaveTextContent(
      'Edmonton Oilers (2023-2024)'
    );
    expect(screen.getByTestId('list-teams-popup-team-list')).toHaveTextContent('AAA-EDM (2013-2014)');
  });

  it('shows a pending message when activated data is not available yet', () => {
    render(<ListTeamsPowerupPopup listTeamsResult={null} selectedPowerupId="list_teams" />);

    expect(screen.getByTestId('list-teams-popup')).toBeInTheDocument();
    expect(screen.getByTestId('list-teams-popup-empty')).toHaveTextContent(
      "Loading the player's verified team history..."
    );
  });

  it('stays visible after switching away from List Teams when team history is already loaded', () => {
    render(
      <ListTeamsPowerupPopup
        listTeamsResult={loadedListTeamsResult}
        selectedPowerupId="block"
      />
    );

    expect(screen.getByTestId('list-teams-popup')).toBeInTheDocument();
    expect(screen.getByTestId('list-teams-popup-team-list')).toHaveTextContent(
      'Edmonton Oilers (2023-2024)'
    );
  });
});
