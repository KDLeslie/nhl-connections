/* Purpose: Provide centralized UC-05 join-flow copy and action labels used by join UI components. */

export const JOIN_REASON_COPY: Record<string, string> = Object.freeze({
  connection_failed: 'Could not establish a realtime connection. Retry to join.',
  duplicate_request: 'A duplicate join request is already in progress.',
  invalid_code: 'The private lobby code is invalid or expired.',
  late_join_disallowed: 'This in-progress match does not allow late join.',
  lobby_full: 'That lobby is full right now.',
  timeout: 'No suitable random match was found in time.'
});

export const JOIN_ACTION_COPY: Record<string, string> = Object.freeze({
  change_parameters: 'Change Parameters',
  create_new_lobby: 'Create New Lobby',
  join_another_match: 'Join Another Match',
  join_different_match: 'Join Different Match',
  keep_searching: 'Keep Searching',
  return_to_menu: 'Return To Menu',
  retry: 'Retry',
  retry_code_entry: 'Retry Code Entry',
  wait: 'Wait'
});
