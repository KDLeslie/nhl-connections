/* Purpose: Centralize frontend copy and delivery-channel labels for the UC-19 lobby-invite and UC-20 spectate-invite flows. */

export const lobbyInviteConfig = Object.freeze({
  deliveryChannels: ['In-app', 'Push'],
  emptyStateCopy: 'No registered friends are available to invite right now.',
  incomingEmptyStateCopy: 'No private lobby invites are waiting right now.',
  incomingLoadingCopy: 'Checking for private lobby invites...',
  incomingRefreshIntervalMilliseconds: 3000,
  loadingCopy: 'Loading friend presence...',
  primaryActionLabel: 'Send invites',
  subtitle: 'Select friends, check their presence, and send retry-safe lobby invites.'
});

export const spectateInviteConfig = Object.freeze({
  deliveryChannels: ['In-app', 'Push'],
  emptyStateCopy: 'No friends are currently available to invite as spectators.',
  loadingCopy: 'Loading spectator friend presence...',
  primaryActionLabel: 'Send spectate invites',
  subtitle: 'Select friends, check their presence, and invite them to watch the live match.'
});

export const spectatorModeConfig = Object.freeze({
  connectingCopy: 'Connecting to the live match state. Gameplay inputs stay disabled until sync completes.',
  hiddenFeaturesLabel: 'Hidden from spectators',
  inputLockCopy: 'Gameplay inputs are disabled while spectating.',
  liveCopy: 'You are watching the match in read-only spectator mode.',
  title: 'Spectator Mode'
});
