/* Purpose: Verify own-rank summary rendering for highlighted, separate-rank, unranked, and missing states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OwnRankSummary } from './OwnRankSummary';

describe('OwnRankSummary', () => {
  it('renders nothing when own-rank context is unavailable', () => {
    const { container } = render(<OwnRankSummary ownRankContext={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders highlighted-in-view messaging', () => {
    render(
      <OwnRankSummary
        ownRankContext={{
          contextState: 'highlighted_in_view',
          rankPosition: 3
        }}
      />
    );

    expect(screen.getByTestId('own-rank-summary')).toHaveTextContent(/highlighted/i);
  });

  it('renders separate-rank and unranked messaging', () => {
    const { rerender } = render(
      <OwnRankSummary
        ownRankContext={{
          contextState: 'separate_rank_summary',
          rankPosition: 12
        }}
      />
    );

    expect(screen.getByTestId('own-rank-summary')).toHaveTextContent('#12');

    rerender(
      <OwnRankSummary
        ownRankContext={{
          contextState: 'unranked',
          rankPosition: null
        }}
      />
    );

    expect(screen.getByTestId('own-rank-summary')).toHaveTextContent(/unranked/i);
  });

  it('returns null for unknown own-rank context states', () => {
    const { container } = render(
      <OwnRankSummary
        ownRankContext={{
          contextState: 'unexpected_state' as never,
          rankPosition: 1
        }}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });
});
