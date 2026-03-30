import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

  it('toggles open and shows loaded team names', async () => {
    const user = userEvent.setup();
    render(
      <ListTeamsPowerupPopup
        listTeamsResult={loadedListTeamsResult}
        selectedPowerupId="list_teams"
      />
    );

    await user.click(screen.getByTestId('list-teams-popup-toggle'));
    expect(screen.getByTestId('list-teams-popup')).toBeInTheDocument();
    expect(screen.getByTestId('list-teams-popup-team-list')).toHaveTextContent(
      'Edmonton Oilers (2023-2024)'
    );
    expect(screen.getByTestId('list-teams-popup-team-list')).toHaveTextContent('AAA-EDM (2013-2014)');

    await user.click(screen.getByTestId('list-teams-popup-toggle'));
    expect(screen.queryByTestId('list-teams-popup')).toBeNull();
  });

  it('shows a pending message when activated data is not available yet', async () => {
    const user = userEvent.setup();
    render(<ListTeamsPowerupPopup listTeamsResult={null} selectedPowerupId="list_teams" />);

    await user.click(screen.getByTestId('list-teams-popup-toggle'));
    expect(screen.getByTestId('list-teams-popup-empty')).toHaveTextContent(
      "Activate List Teams to load the current player's NHL team history."
    );
  });

  it('stays visible after switching away from List Teams when team history is already loaded', async () => {
    const user = userEvent.setup();
    render(
      <ListTeamsPowerupPopup
        listTeamsResult={loadedListTeamsResult}
        selectedPowerupId="block"
      />
    );

    expect(screen.getByTestId('list-teams-popup-toggle')).toBeInTheDocument();
    await user.click(screen.getByTestId('list-teams-popup-toggle'));
    expect(screen.getByTestId('list-teams-popup-team-list')).toHaveTextContent(
      'Edmonton Oilers (2023-2024)'
    );
  });
});
