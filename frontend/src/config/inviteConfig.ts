/* Purpose: Centralize frontend copy and delivery-channel labels for the UC-19 invite-friends flow. */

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
