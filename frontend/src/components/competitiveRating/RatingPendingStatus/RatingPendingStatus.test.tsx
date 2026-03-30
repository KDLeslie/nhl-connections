/* Purpose: Verify RatingPendingStatus renders pending and adjudication states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { RatingPendingStatus } from './RatingPendingStatus';

describe('RatingPendingStatus', () => {
  it('renders a pending headline and message', () => {
    render(<RatingPendingStatus message="Pending review" status="pending" />);
    expect(screen.getByText('Rating Pending')).toBeInTheDocument();
    expect(screen.getByText('Pending review')).toBeInTheDocument();
  });

  it('renders an adjudication headline for under-review status', () => {
    render(<RatingPendingStatus message="Under review" status="under_adjudication" />);
    expect(screen.getByText('Rating Under Review')).toBeInTheDocument();
    expect(screen.getByText('Under review')).toBeInTheDocument();
  });
});
