/* Purpose: Verify the UC-21 add-friend form handles blank searches, results, and request submission states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AddFriendForm } from './AddFriendForm';

describe('AddFriendForm', () => {
  it('does not search blank input and shows the empty-search copy', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();

    render(<AddFriendForm onSearch={onSearch} results={[]} />);

    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByTestId('friend-search-empty')).toBeInTheDocument();
  });

  it('submits searches, renders results, and sends requests', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const onSendRequest = vi.fn();

    const { rerender } = render(
      <AddFriendForm
        errorMessage="User search is temporarily unavailable."
        isSubmitting
        onSearch={onSearch}
        onSendRequest={onSendRequest}
        results={[
          {
            userId: 'candidate-1',
            username: 'candidate_one'
          }
        ]}
      />
    );

    await user.type(screen.getByRole('searchbox'), 'candidate');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(onSearch).toHaveBeenCalledWith('candidate');
    expect(screen.getByRole('button', { name: /sending/i })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(/temporarily unavailable/i);

    rerender(
      <AddFriendForm
        onSearch={onSearch}
        onSendRequest={onSendRequest}
        results={[
          {
            userId: 'candidate-1',
            username: 'candidate_one'
          }
        ]}
      />
    );

    await user.click(screen.getByRole('button', { name: /add candidate_one/i }));
    expect(onSendRequest).toHaveBeenCalledWith('candidate_one');
  });
});
