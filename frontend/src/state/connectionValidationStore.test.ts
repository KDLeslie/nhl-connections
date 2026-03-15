/* Purpose: Verify UC-35 store transitions for submissions, realtime results, and evidence-panel loading. */
import { describe, expect, it, vi } from 'vitest';
import { createConnectionValidationStore } from './connectionValidationStore';

const sessionContext = {
  participantId: 'participant-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-1'
};

describe('connectionValidationStore', () => {
  it('stores submission results, realtime updates, and evidence panel success state', async () => {
    const submitConnection = vi.fn().mockResolvedValue({
      canonicalPlayerId: '8477934',
      evidenceSummary: {
        evidenceSource: 'derived_from_nhl_game_records',
        gameType: 'regular_season',
        seasonLabel: '2025-2026',
        teamId: '22'
      },
      kind: 'accepted',
      stateChanged: true,
      submissionId: 'submission-accepted',
      turnAdvanced: true
    });
    const loadEvidenceReference = vi.fn().mockResolvedValue({
      acceptedPlayerId: '8477934',
      evidenceSource: 'derived_from_nhl_game_records',
      gameType: 'regular_season',
      kind: 'evidence_reference',
      recordedAt: '2026-03-15T18:00:00.000Z',
      seasonLabel: '2025-2026',
      submissionId: 'submission-accepted',
      teamDisplayName: 'Edmonton Oilers',
      teamId: '22',
      validationStatus: 'accepted'
    });
    const listener = vi.fn();
    const store = createConnectionValidationStore({
      loadEvidenceReference,
      submitConnection
    });
    const unsubscribe = store.subscribe(listener);

    await store.submit(
      'match-1',
      {
        submissionId: 'submission-accepted',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-1'
      },
      sessionContext
    );
    await store.openEvidencePanel('match-1', 'submission-accepted', sessionContext);
    const realtimeResult = store.applyRealtimeResult({
      participantId: 'participant-1',
      stateChanged: false,
      submissionId: 'submission-rejected',
      turnAdvanced: false,
      validationStatus: 'rejected'
    });

    expect(store.getState().latestResult).toMatchObject({
      kind: 'rejected',
      submissionId: 'submission-rejected'
    });
    expect(store.getState().evidencePanel.evidence).toMatchObject({
      teamDisplayName: 'Edmonton Oilers'
    });
    expect(realtimeResult).toMatchObject({
      kind: 'rejected'
    });

    store.closeEvidencePanel();
    unsubscribe();

    expect(listener).toHaveBeenCalled();
    expect(store.getState().evidencePanel.isOpen).toBe(false);
  });

  it('stores evidence-panel errors when the evidence request is not allowed', async () => {
    const store = createConnectionValidationStore({
      loadEvidenceReference: vi.fn().mockResolvedValue({
        kind: 'forbidden',
        message: 'Forbidden.'
      }),
      submitConnection: vi.fn()
    });

    await store.openEvidencePanel('match-1', 'submission-1', sessionContext);

    expect(store.getState().evidencePanel.errorMessage).toBe('Forbidden.');
    expect(store.getState().evidencePanel.isLoading).toBe(false);
  });
});
