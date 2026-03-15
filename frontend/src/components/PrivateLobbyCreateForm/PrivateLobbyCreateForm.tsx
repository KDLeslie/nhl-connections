/* Purpose: Collect UC-17 private-lobby settings from the host before creating the invite-only lobby. */
import React, { useState } from 'react';
import type { PrivateLobbySettings, PrivateLobbyRuleVariant } from '../../types/lobby';
import { privateLobbyRuleVariants } from '../../types/lobby';

export interface PrivateLobbyCreateFormProps {
  errorMessage?: string | null;
  isSubmitting?: boolean;
  onSubmit: (settings: PrivateLobbySettings) => void | Promise<void>;
}

/**
 * Render the create-private-lobby form with the supported settings fields and rule toggles.
 */
export function PrivateLobbyCreateForm({
  errorMessage = null,
  isSubmitting = false,
  onSubmit
}: PrivateLobbyCreateFormProps) {
  const [matchTimerMinutes, setMatchTimerMinutes] = useState('15');
  const [maxPlayers, setMaxPlayers] = useState('4');
  const [selectedVariants, setSelectedVariants] = useState<PrivateLobbyRuleVariant[]>([]);
  const [turnTimerSeconds, setTurnTimerSeconds] = useState('45');

  function toggleVariant(variant: PrivateLobbyRuleVariant) {
    setSelectedVariants((current) =>
      current.includes(variant)
        ? current.filter((value) => value !== variant)
        : [...current, variant]
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSubmit({
      matchTimerMinutes: Number(matchTimerMinutes),
      maxPlayers: Number(maxPlayers),
      ruleVariants: selectedVariants,
      turnTimerSeconds: Number(turnTimerSeconds)
    });
  }

  return (
    <form className="private-lobby-form" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="private-lobby-max-players">Maximum Players</label>
        <input
          id="private-lobby-max-players"
          inputMode="numeric"
          onChange={(event) => {
            setMaxPlayers(event.target.value);
          }}
          type="number"
          value={maxPlayers}
        />
      </div>

      <div>
        <label htmlFor="private-lobby-turn-timer">Turn Timer</label>
        <input
          id="private-lobby-turn-timer"
          inputMode="numeric"
          onChange={(event) => {
            setTurnTimerSeconds(event.target.value);
          }}
          type="number"
          value={turnTimerSeconds}
        />
      </div>

      <div>
        <label htmlFor="private-lobby-match-timer">Match Timer</label>
        <input
          id="private-lobby-match-timer"
          inputMode="numeric"
          onChange={(event) => {
            setMatchTimerMinutes(event.target.value);
          }}
          type="number"
          value={matchTimerMinutes}
        />
      </div>

      <fieldset className="private-lobby-rule-group">
        <legend>Rule Variants</legend>
        {privateLobbyRuleVariants.map((variant) => (
          <label className="private-lobby-rule-option" key={variant.value}>
            <input
              checked={selectedVariants.includes(variant.value)}
              onChange={() => {
                toggleVariant(variant.value);
              }}
              type="checkbox"
            />
            {variant.label}
          </label>
        ))}
      </fieldset>

      {errorMessage ? <p role="alert">{errorMessage}</p> : null}

      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Creating Lobby' : 'Create Private Lobby'}
      </button>
    </form>
  );
}
