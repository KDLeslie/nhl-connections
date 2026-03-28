# User Guidance: Single-Player Practice

## Starting a Challenge

- Open `Single-Player Practice` from the landing dashboard.
- You can start practice as either a guest or a registered user.
- Each new challenge shows a Start Player, End Player, Current Player, accepted chain, and current step count.

## Making Submissions

- Enter the next NHL player who is a valid teammate of the Current Player.
- Accepted submissions append to the visible chain in order.
- Each accepted submission advances the Current Player and increases the step count by exactly one.

## Understanding Rejections

- `invalid_player`: the submitted text could not be recognized as a valid NHL player.
- `not_teammate`: the player was recognized but is not a valid teammate of the Current Player.
- `repeated_player`: the player is already present in the current chain.
- `dependency_unavailable`: practice validation is temporarily unavailable; retry the same submission later.

Every rejection confirms that your current player, accepted chain, and step count are unchanged.

## Completion and Exit

- The challenge completes when you submit the End Player through a valid teammate chain.
- Completion results show your total step count and the known shortest-path length.
- The shortest-path length is hidden during active play and is revealed only after completion.
- Exiting an active challenge abandons it without showing completion confirmation.
- Exiting after completion keeps the completed status and visible completion results for the current session.
