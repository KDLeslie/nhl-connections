/* Purpose: Define UC-12 frontend-safe types for pre-match powerup selection and loadout save outcomes. */

export const PREMATCH_POWERUP_TYPES_RUNTIME_MARKER = 'prematch_powerup_types_runtime_marker';

export type PrematchSetupWindowState = 'locked' | 'open' | 'started';
export type PrematchSelectionDataState = 'available' | 'temporarily_unavailable';
export type PrematchPowerupAvailabilityState = 'available' | 'mode_ineligible';
export type PrematchMatchStartLoadoutStatus =
  | 'latest_confirmed'
  | 'prior_confirmed_retained'
  | 'no_loadout';

export type PrematchSessionContext =
  | {
      participantId: string;
      playerType: 'registered_user';
      sessionId: string;
    }
  | {
      guestSessionId: string;
      participantId: string;
      playerType: 'guest_user';
    };

export interface PrematchPowerupOption {
  availabilityState: PrematchPowerupAvailabilityState;
  description: string;
  displayName: string;
  powerupId: string;
  selectable: boolean;
  unavailabilityReason: string | null;
}

export interface PrematchConfirmedLoadout {
  confirmedAt: string | null;
  isIntentionalEmpty: boolean;
  selectedPowerupIds: string[];
  selectionCount: number;
}

export interface PrematchSelectionStateResult {
  confirmationAllowed: true;
  currentConfirmedLoadout: PrematchConfirmedLoadout | null;
  currentSavedLoadoutMessage: string;
  defaultAtMatchStartIfUnconfirmed: 'no_powerups';
  kind: 'selection_state';
  matchId: string;
  powerupOptions: PrematchPowerupOption[];
  selectionDataState: 'available';
  selectionLimit: number;
  setupWindowState: PrematchSetupWindowState;
}

export interface PrematchSelectionDataUnavailableResult {
  confirmationAllowed: false;
  currentConfirmedLoadout: PrematchConfirmedLoadout | null;
  kind: 'selection_data_unavailable';
  matchId: string;
  playerMessage: string;
  selectionDataState: 'temporarily_unavailable';
  setupWindowState: PrematchSetupWindowState;
}

export interface PrematchConfirmedSaveResult {
  activeSavedChoice: true;
  confirmationMessage: string;
  confirmedAt: string;
  isIntentionalEmpty: boolean;
  kind: 'confirmed';
  loadoutId: string;
  replacedPreviousLoadout: boolean;
  saveStatus: 'confirmed';
  selectedPowerupIds: string[];
  selectionCount: number;
}

export interface PrematchRejectedInvalidLoadoutResult {
  candidateLoadoutApplied: false;
  currentConfirmedLoadout: PrematchConfirmedLoadout | null;
  invalidPowerupIds: string[];
  kind: 'rejected_invalid_loadout';
  reasonCode: 'contains_mode_ineligible' | 'over_limit';
  saveStatus: 'rejected_invalid_loadout';
  selectionLimit: number;
  warningMessage: string;
}

export interface PrematchManualRetryRequiredResult {
  automaticRetryCount: 1;
  candidateLoadoutApplied: false;
  currentConfirmedLoadout: PrematchConfirmedLoadout | null;
  currentConfirmedLoadoutRetained: boolean;
  kind: 'manual_retry_required';
  manualRetryAcceptsEditedSelection: true;
  nextStep: 'retry_manually';
  playerMessage: string;
  saveStatus: 'manual_retry_required';
}

export interface PrematchSetupWindowLockedResult {
  candidateLoadoutApplied: false;
  currentConfirmedLoadout: PrematchConfirmedLoadout | null;
  kind: 'setup_window_locked';
  matchStartLoadoutStatus: PrematchMatchStartLoadoutStatus;
  nextStep: 'proceed_to_match_state';
  playerMessage: string;
  saveStatus: 'setup_window_locked';
}

export interface PrematchSaveSelectionDataUnavailableResult {
  candidateLoadoutApplied: false;
  currentConfirmedLoadout: PrematchConfirmedLoadout | null;
  kind: 'selection_data_unavailable';
  playerMessage: string;
  saveStatus: 'selection_data_unavailable';
}

export interface PrematchAccessDeniedResult {
  errorCode: string;
  kind: 'access_denied';
  message: string;
}

export type PrematchPowerupSelectionResult =
  | PrematchAccessDeniedResult
  | PrematchSelectionDataUnavailableResult
  | PrematchSelectionStateResult;

export type PrematchLoadoutSaveResult =
  | PrematchAccessDeniedResult
  | PrematchConfirmedSaveResult
  | PrematchManualRetryRequiredResult
  | PrematchRejectedInvalidLoadoutResult
  | PrematchSaveSelectionDataUnavailableResult
  | PrematchSetupWindowLockedResult;
