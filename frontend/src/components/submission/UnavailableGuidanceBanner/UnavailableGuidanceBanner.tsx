/* Purpose: Render UC-45 temporary-unavailable guidance for duplicate-check failures. */
import React from 'react';

export interface UnavailableGuidance {
  nextStepText: string;
  reasonText: string;
  stateExpectationText: string;
}

export interface UnavailableGuidanceBannerProps {
  guidance?: UnavailableGuidance | null;
  title?: string;
}

/**
 * Render a compact guidance banner for duplicate-check unavailability.
 */
export function UnavailableGuidanceBanner({
  guidance,
  title = 'Duplicate Check Unavailable'
}: UnavailableGuidanceBannerProps) {
  if (!guidance) {
    return null;
  }

  return (
    <section aria-live="polite" data-testid="submission-unavailable-guidance" role="status">
      <strong>{title}</strong>
      <p>{guidance.reasonText}</p>
      <p>{guidance.nextStepText}</p>
      <p>{guidance.stateExpectationText}</p>
    </section>
  );
}
