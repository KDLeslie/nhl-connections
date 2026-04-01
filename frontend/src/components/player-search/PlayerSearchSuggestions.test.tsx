/* Purpose: Cover the shared player-search suggestion dropdown UI used by multiplayer and practice mode. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PlayerSearchSuggestions } from './PlayerSearchSuggestions';

describe('PlayerSearchSuggestions', () => {
  it('does not render when there are no candidates', () => {
    render(
      <PlayerSearchSuggestions
        candidates={[]}
        onSelect={vi.fn()}
        suggestionsId="player-search-suggestions"
        testId="player-search-suggestions"
      />
    );

    expect(screen.queryByTestId('player-search-suggestions')).not.toBeInTheDocument();
  });

  it('renders candidates without optional meta text and notifies selection', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const candidate = {
      canonicalPlayerId: 'player-alpha',
      displayName: 'Mystery Player'
    };

    render(
      <PlayerSearchSuggestions
        candidates={[candidate]}
        onSelect={onSelect}
        suggestionsId="player-search-suggestions"
        testId="player-search-suggestions"
      />
    );

    const option = screen.getByRole('option', { name: /mystery player/i });
    expect(option).toHaveTextContent('#player-alpha');
    expect(screen.getByAltText('Mystery Player headshot')).toBeInTheDocument();
    expect(screen.queryByText(/edmonton oilers/i)).not.toBeInTheDocument();

    await user.click(option);

    expect(onSelect).toHaveBeenCalledWith(candidate);
  });
});
