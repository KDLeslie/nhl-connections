/* Purpose: Display rollback-recovery outcomes when a tentative powerup effect is reversed. */
import React from 'react';

export interface PowerupRecoveryBannerProps {
  message: string | null;
}

/**
 * Render a rollback-focused notice when consumption finalization resolves with recovery.
 */
export function PowerupRecoveryBanner({ message }: PowerupRecoveryBannerProps) {
  if (!message) {
    return null;
  }

  return (
    <section className="powerup-recovery-banner" data-testid="powerup-recovery-banner">
      <strong>Recovery notice:</strong> {message}
    </section>
  );
}
