/* Purpose: Render the UC-21 user search and add-friend request form with inline search results. */
import React, { useState } from 'react';
import type { FriendSearchResult } from '../../types/friends';

export interface AddFriendFormProps {
  errorMessage?: string | null;
  isSearching?: boolean;
  isSubmitting?: boolean;
  onSearch?: (query: string) => void | Promise<void>;
  onSendRequest?: (username: string) => void | Promise<void>;
  results: FriendSearchResult[];
}

/**
 * Render the add-friend search form and search result actions.
 */
export function AddFriendForm({
  errorMessage = null,
  isSearching = false,
  isSubmitting = false,
  onSearch,
  onSendRequest,
  results
}: AddFriendFormProps) {
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedQuery = query.trim();
    setHasSearched(true);

    if (!normalizedQuery) {
      return;
    }

    void onSearch?.(normalizedQuery);
  }

  return (
    <section className="friends-card" data-testid="add-friend-form">
      <h2>Add Friend</h2>
      <form className="friend-search-form" onSubmit={handleSubmit}>
        <label className="friend-search-form__label" htmlFor="friend-search-query">
          Search by username
        </label>
        <div className="friend-search-form__controls">
          <input
            id="friend-search-query"
            onChange={(event) => {
              setQuery(event.target.value);
            }}
            placeholder="Search registered players"
            type="search"
            value={query}
          />
          <button disabled={isSearching} type="submit">
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </div>
      </form>
      {results.length > 0 ? (
        <ul className="friend-search-results">
          {results.map((result) => (
            <li className="friend-search-results__row" key={result.userId}>
              <span>{result.username}</span>
              <button
                disabled={isSubmitting}
                onClick={() => {
                  void onSendRequest?.(result.username);
                }}
                type="button"
              >
                {isSubmitting ? 'Sending...' : `Add ${result.username}`}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {hasSearched && !isSearching && results.length === 0 ? (
        <p data-testid="friend-search-empty">No matching registered users were found.</p>
      ) : null}
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}

