/* Purpose: Render UC-12 save, warning, retry, and lock feedback messaging in one text-first status banner. */
import React from 'react';
import type { PrematchLoadoutSaveResult } from '../../../services/prematchPowerupLoadoutTypes';

function resolveBannerState({
  helperMessage,
  saveResult
}: {
  helperMessage: string | null;
  saveResult: PrematchLoadoutSaveResult | null;
}) {
  if (saveResult?.kind === 'confirmed') {
    return {
      message: saveResult.confirmationMessage,
      role: 'status',
      tone: 'success'
    } as const;
  }

  if (saveResult?.kind === 'manual_retry_required') {
    return {
      message: saveResult.playerMessage,
      role: 'alert',
      tone: 'retry'
    } as const;
  }

  if (saveResult?.kind === 'setup_window_locked') {
    return {
      message: saveResult.playerMessage,
      role: 'alert',
      tone: 'locked'
    } as const;
  }

  if (saveResult?.kind === 'rejected_invalid_loadout') {
    return {
      message: saveResult.warningMessage,
      role: 'alert',
      tone: 'warning'
    } as const;
  }

  if (saveResult?.kind === 'selection_data_unavailable') {
    return {
      message: saveResult.playerMessage,
      role: 'alert',
      tone: 'warning'
    } as const;
  }

  if (saveResult?.kind === 'access_denied') {
    return {
      message: saveResult.message,
      role: 'alert',
      tone: 'warning'
    } as const;
  }

  if (helperMessage) {
    return {
      message: helperMessage,
      role: 'status',
      tone: 'helper'
    } as const;
  }

  return null;
}

/**
 * Render one status banner for pre-match save outcomes and in-flow helper warnings.
 */
export function LoadoutSaveStatusBanner({
  helperMessage = null,
  saveResult = null
}: {
  helperMessage?: string | null;
  saveResult?: PrematchLoadoutSaveResult | null;
}) {
  const bannerState = resolveBannerState({
    helperMessage,
    saveResult
  });
  if (!bannerState) {
    return null;
  }

  return (
    <section
      aria-live={bannerState.role === 'alert' ? 'assertive' : 'polite'}
      data-testid={`loadout-save-status-${bannerState.tone}`}
      role={bannerState.role}
    >
      <p>{bannerState.message}</p>
    </section>
  );
}
