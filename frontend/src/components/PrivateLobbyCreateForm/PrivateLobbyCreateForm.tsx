/* Purpose: Collect UC-17 private-lobby settings from the host before creating the invite-only lobby. */
import React, { useState } from 'react';
import type { PrivateLobbySettings } from '../../types/lobby';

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
  const [maxPlayers, setMaxPlayers] = useState('4');
  const [powerupSlotsPerPlayer, setPowerupSlotsPerPlayer] = useState('2');
  const [turnTimerSeconds, setTurnTimerSeconds] = useState('45');

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSubmit({
      maxPlayers: Number(maxPlayers),
      powerupSlotsPerPlayer: Number(powerupSlotsPerPlayer),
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
        <label htmlFor="private-lobby-powerup-slots">Powerup Slots Per Player</label>
        <input
          id="private-lobby-powerup-slots"
          inputMode="numeric"
          onChange={(event) => {
            setPowerupSlotsPerPlayer(event.target.value);
          }}
          max={20}
          min={0}
          type="number"
          value={powerupSlotsPerPlayer}
        />
      </div>

      {errorMessage ? <p role="alert">{errorMessage}</p> : null}

      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Creating Lobby' : 'Create Private Lobby'}
      </button>
    </form>
  );
}
