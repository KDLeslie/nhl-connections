/* Purpose: Render UC-07 cooldown messaging when turn guesses are temporarily rate-limited. */
import React from 'react';

export interface TurnRateLimitNoticeProps {
  cooldownUntil: string | null;
  currentTime?: Date;
  message: string;
}

function calculateSecondsRemaining(cooldownUntil: string, currentTime: Date) {
  const remainingMilliseconds = Date.parse(cooldownUntil) - currentTime.getTime();
  return Math.max(0, Math.ceil(remainingMilliseconds / 1000));
}

/**
 * Render one compact rate-limit notice while cooldown is active.
 */
export function TurnRateLimitNotice(props: TurnRateLimitNoticeProps) {
  if (!props.cooldownUntil) {
    return null;
  }

  const secondsRemaining = calculateSecondsRemaining(
    props.cooldownUntil,
    props.currentTime ?? new Date()
  );
  return (
    <p data-testid="turn-rate-limit-notice" role="status">
      {props.message} Cooldown: {secondsRemaining}s
    </p>
  );
}
