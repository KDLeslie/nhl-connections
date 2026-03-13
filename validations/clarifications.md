## UC-01

## Question 1: What registration rate-limiting policy should apply after repeated failed attempts?

Options

- A: No explicit rate limit for registration attempts
- B: Apply moderate registration throttling (temporary cooldown after repeated failed attempts)
- C: Apply strict throttling (quick lockout after few failed attempts)
- D: Require manual recovery after lockout
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: What password policy should registration enforce?

Options

- A: Minimal rule (no explicit complexity beyond non-empty password)
- B: Standard rule (minimum 8 chars, letters + number)
- C: Strong rule (minimum 12 chars, upper/lower/number/symbol)
- D: Passphrase-only (minimum 14 chars, no composition rules)
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: What account activation state should follow successful registration?

Options

- A: Account becomes active immediately after successful registration (no email verification gate)
- B: Account is created immediately but marked unverified until email verification
- C: Account remains inactive until email verification is completed
- D: Email verification required only for suspicious-risk registrations
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 4: How should email uniqueness be evaluated during registration?

Options

- A: Email uniqueness is case-sensitive
- B: Email uniqueness is case-insensitive
- C: Email is normalized to lowercase before uniqueness check
- D: Email uniqueness handled manually by admin review
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 5: How should repeated identical submissions be handled while a registration request is in progress?

Options

- A: Allow duplicate submissions; rely on user to retry carefully
- B: Reject any second submit while first is processing, but do not guarantee idempotency
- C: Enforce idempotent registration so repeated identical submits create at most one account
- D: Queue all submits and resolve duplicates later
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## UC-02

## Question 1: What guest session data retention policy should apply when a guest session ends?

Options

- A: Keep guest progress across app restarts on the same device
- B: Delete all guest progress when the guest session ends
- C: Keep progress for a short window (e.g., 24 hours), then delete
- D: Keep only non-identifying stats, delete gameplay progress
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: What gameplay mode access should guest users have?

Options

- A: Guests can access all modes, including ranked competitive play
- B: Guests can access only unranked/casual modes
- C: Guests can access only offline/local play
- D: Guests can access one limited trial match type only
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 3: What inactivity timeout should apply to guest sessions?

Options

- A: No inactivity timeout; session lasts until explicit exit
- B: End guest session after 30 minutes of inactivity
- C: End guest session after 10 minutes of inactivity
- D: End guest session after 2 hours of inactivity
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 4: What should happen to a guest session if game session start fails?

Options

- A: Immediately terminate guest session when game start fails
- B: Keep guest session active indefinitely until manual cancel
- C: Keep guest session active for one retry window, then auto-terminate if retry not successful
- D: Always keep guest session active and return to menu without cleanup
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## Question 5: What rate-limiting policy should apply to repeated guest session creation failures?

Options

- A: No rate limit on guest session creation attempts
- B: Moderate throttling after repeated failures (temporary cooldown)
- C: Strict throttling with quick lockout
- D: CAPTCHA challenge after repeated attempts
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-03

## Question 1: What account lockout policy should login enforce after failed attempts?

Options

- A: Lock for 15 minutes after 5 failed attempts
- B: Lock for 15 minutes after 10 failed attempts
- C: Progressive lockout: 5m, 15m, 30m after repeated threshold breaches
- D: No lockout; only warnings
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: Which concurrent-session policy should be the default for login from a second device?

Options

- A: Allow new login and terminate previous active session
- B: Deny new login and keep previous session active
- C: Prompt user to choose which session to keep
- D: Allow both sessions concurrently
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 3: What access level should be granted when profile retrieval is partial after successful authentication?

Options

- A: Deny all game access until full profile is available
- B: Allow gameplay but block profile-dependent features until data is complete
- C: Allow full access with warning banner
- D: Allow read-only account view only
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 4: What session timeout should apply to authenticated inactive sessions?

Options

- A: 15 minutes inactivity timeout
- B: 30 minutes inactivity timeout
- C: 2 hours inactivity timeout
- D: No inactivity timeout
- Short: Provide a different short answer (<=5 words)

#### My response: D

---

## Question 5: What MFA method should this feature require for MFA-enabled accounts?

Options

- A: One-time code MFA only
- B: Support both one-time code and push approval
- C: Support one-time code, push, and backup codes
- D: Keep MFA method unspecified in this feature
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-04

## Question 1: How should profile view handle an invalid or expired session?

Options

- A: Deny profile access and show a clear message prompting re-login (registered) or new guest session
- B: Fall back to guest profile defaults automatically
- C: Show last known profile snapshot in read-only mode
- D: Redirect away silently without an explicit error message
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: How many recent games should be shown for registered players in the profile snapshot?

Options

- A: Show the 3 most recent games
- B: Show the 5 most recent games
- C: Show the 10 most recent games
- D: Show all available recent games
- Short: Provide a different short answer (<=5 words)

#### My response: B; full profile shows all history

---

## UC-05

## Question 1: What timeout should define “no suitable match found” for Random Match?

Options

- A: 30 seconds
- B: 60 seconds
- C: 120 seconds
- D: 300 seconds
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-06

## Question 1: When teammate validation is unavailable, what should happen to submissions during the player’s turn?

Options

- A: Allow submission but mark it provisional until validation returns
- B: Block submissions and keep player on turn until validation recovers
- C: Auto-pass/skip the player’s turn when validation is unavailable
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: What should the system do when a duplicate player is submitted?

Options

- A: Reject and allow immediate resubmit without showing prior occurrence
- B: Reject and show the earlier occurrence reference; player stays on turn
- C: Auto-skip the player’s turn on duplicate submission
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-07

## Question 1: Should the “validating…” indicator appear at 500 ms as written, or use a different threshold?

Options

- A: Keep 500 ms
- B: 1 second
- C: 250 ms
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-08

## Question 1: When the active player disconnects during their turn, should the UI pause or skip?

Options

- A: Pause the turn until reconnect or timeout with a clear waiting message
- B: Skip the turn immediately and advance to the next player
- C: Auto-forfeit the disconnected player and end the match
- D: Keep turn running without any UI change
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: During desync, should the UI show a resyncing state?

Options

- A: Yes, show a visible resyncing state until the snapshot arrives
- B: No, silently resync without showing a UI state
- C: Show a blocking modal until resync completes
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-09

## Question 1: Maximum Chain Display Threshold

Options

- A: 30 entries
- B: 50 entries
- C: 100 entries
- D: No fixed threshold (always show full chain)
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: Who can view the chain history during a match?

Options

- A: All match participants, including spectators
- B: Only active players (no spectators)
- C: Only the current-turn player
- D: Admins only
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-10

## Question 1: Timeout Rule When Timer Expires

Options

- A: Eliminate timed-out player and continue match; end only if winner determined
- B: End the match immediately on any timeout
- C: Pause and require manual adjudication
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: Disconnect Grace Period Policy

Options

- A: No grace period; timer continues normally
- B: Fixed grace period (e.g., 15 seconds) pauses timeout
- C: Grace period only for first disconnect in a match
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-11

## Question 1: Teammate Criteria Scope

Options

- A: NHL-only roster overlap
- B: NHL + AHL
- C: NHL + international leagues
- D: All leagues present in dataset
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: Evidence Stored and Displayed

Options

- A: Store team+season; display to players as tooltip
- B: Store team+season; display only on demand (tooltip)
- C: Store evidence but do not display to players
- D: Do not store evidence (only valid/invalid)
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: Validation Latency Target & Timeout

Options

- A: 95% within 500 ms; timeout 1s
- B: 95% within 1s; timeout 2s
- C: 95% within 2s; timeout 3s
- D: No explicit latency target
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-12

## Question 1: What should happen if a player reaches match start without confirming a pre-match loadout?

Options

- A: Start the match with no powerups if the player never confirms a loadout
- B: Auto-assign a system default loadout when no selection is confirmed
- C: Reuse the player's most recently confirmed loadout automatically
- D: Prevent the match from starting until the player confirms a loadout
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: Is an empty loadout a valid choice?

Options

- A: Player may intentionally confirm zero powerups as a valid loadout
- B: Player must confirm at least one powerup for a loadout to be valid
- C: Empty loadout is allowed only in some modes
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 3: Can a player change a saved loadout before match start?

Options

- A: Player may reopen and resave the loadout until the setup window closes; last confirmed loadout wins
- B: First successful confirmation locks the loadout for that match
- C: Player may edit after confirmation only if the match has not entered a final ready state
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 4: What retry behavior should save failure use?

Options

- A: Automatic retry only
- B: Manual retry only
- C: One automatic retry, then manual retry until setup closes
- D: Repeated automatic retries only until setup closes
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## Question 5: How should mode-ineligible powerups appear in pre-match selection?

Options

- A: Show ineligible powerups, but mark them unavailable and do not allow normal selection
- B: Hide ineligible powerups completely
- C: Show them as normally selectable and reject only at confirmation
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-13

## Question 1: Which rule should resolve nearly simultaneous conflicting powerup activation requests?

Options

- A: First valid activation request received by the authoritative server wins; later conflicting requests are rejected against the updated state
- B: Current-turn player gets priority if requests conflict at nearly the same time
- C: Powerup type priority decides conflicts using a predefined ranking
- D: Conflicting requests are both canceled and neither effect is applied
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: What default timing window should apply to in-match powerups when a specific powerup does not define its own window?

Options

- A: Default window is the player's own active turn before that turn's timer expires, unless a specific powerup explicitly defines a different window
- B: Default window is any time while the match is active, unless a specific powerup explicitly narrows it
- C: Default window is only during turn transitions or after a completed move
- D: Default window is only during the opponent's active turn
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 3: What should reconnecting clients receive after missing a successful powerup update?

Options

- A: Send only the latest authoritative match state needed to resume play
- B: Send the latest authoritative state plus a short list of missed powerup events
- C: Replay all missed powerup events in order before showing current state
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-14

## Question 1: Which final outcome should the system prefer when a powerup effect was tentatively applied but consumption finalization fails?

Options

- A: Roll back the tentative effect and keep the remaining count unchanged
- B: Keep the tentative effect and force the powerup consumption to complete
- C: Pause the match until manual resolution determines the final outcome
- D: Keep the effect temporarily and reconcile inventory later
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-15

## Question 1: After a temporary disconnect, should the player see the original missed powerup feedback or a reconnect-time summary?

Options

- A: Replay the original missed live powerup feedback message when the player reconnects
- B: Show a reconnect-time authoritative summary of the final powerup outcome instead of replaying the original message
- C: Show both the original message and a reconnect summary
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: Which participants should see the explicit powerup feedback message?

Options

- A: Show the explicit feedback message to all active match participants
- B: Show the explicit feedback message only to the initiating player and any directly affected participants
- C: Show the explicit feedback message only to the initiating player
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-16

## Question 1: When a player reconnects after missing an opponent's successful powerup use, what should they receive?

Options

- A: Replay the original missed opponent usage event exactly as it first appeared
- B: Show a reconnect-time summary of the missed opponent usage and its final effect
- C: Do not show a separate notice; rely only on the current match state
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: If multiple successful opponent powerup uses happen close together, how should the receiving player see them?

Options

- A: Show each successful use as a separate notice in accepted-outcome order
- B: Show only the most recent notice and discard earlier ones
- C: Merge close-together uses into one combined summary
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 3: How should `admin` access work for opponent powerup usage visibility?

Options

- A: Admins may receive the same live notices as active match participants
- B: Admins do not receive live notices; they may only access non-live review records through approved review paths
- C: Admins have no access to opponent usage information at all
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-17

## Question 1: Who can create private lobbies?

## Options

- A: Guests and registered users can create private lobbies
- B: Only registered users can create private lobbies
- C: Only registered users can create; guests can only join via invite
- D: Only invited users (no guests at all)

#### My response: B

---

## Question 2: What should happen if the host disconnects before the match starts?

## Options

- A: Immediately close the lobby if the host disconnects
- B: Keep the lobby for a short grace window, then expire if host doesn�t return
- C: Keep the lobby indefinitely until the host returns or manually closes it
- D: Transfer host to another participant if the host disconnects

#### My response: B

---

## Question 3: What is the maximum lobby size for private lobbies?

## Options

- A: 2 players max
- B: 4 players max
- C: 6 players max
- D: 8 players max

#### My response: B

---

## Question 4: What host removal permissions apply before match start?

## Options

- A: Host can�t remove anyone
- B: Host can remove participants before match start only
- C: Host can remove participants any time, including during match
- D: Host removal requires admin approval

#### My response: B

---

## Question 5: What invite regeneration policy applies before match start?

## Options

- A: Invite code/link cannot be regenerated
- B: Host can regenerate invite code/link before match start
- C: Host can regenerate invite code/link any time, including during match
- D: Only admins can regenerate invite code/link

#### My response: B

---

## UC-18

No clarification questions were needed.

---

## UC-19

## Question 1: Who can send lobby invites?

## Options

- A: Only the lobby host can invite
- B: Host and members with invite permission can invite
- C: All lobby members can invite
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: Should invite acceptance reserve a lobby slot?

## Options

- A: No reservation; capacity checked only at join time
- B: Reserve a slot for 2 minutes after invite acceptance
- C: Reserve a slot when invite is sent (expires in 10 minutes)
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: Which notification channels are required for invites?

## Options

- A: In-app only
- B: In-app and push notifications
- C: In-app, push, and email
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-20

## Question 1: What spectator capacity limit should apply?

## Options

- A: No fixed spectator cap
- B: Cap at 10 spectators per match
- C: Cap at 20 spectators per match
- D: Cap at 50 spectators per match
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: Should offline invites be queued?

## Options

- A: No offline queue; fail immediately
- B: Queue offline invites until expiry
- C: Queue for 1 hour only
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: What can spectators see beyond match state?

## Options

- A: Spectators see everything (validation details + private chat)
- B: Spectators see match state only; no validation details or private chat
- C: Spectators see validation details but not private chat
- D: Spectators see private chat only
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-21

## Options

Q1. Should guest users be able to send/receive friend requests?
A) Only registered users can send/receive (Recommended)
B) Guest users can receive only
C) Guest users can send and receive
Answer: A

Q2. What maximum friends list size should be enforced?
A) 500 friends max (Recommended)
B) 1,000 friends max
C) 2,000 friends max
D) No explicit cap
Answer: A

Q3. What is the friend request expiration window?
A) 3 days
B) 7 days (Recommended)
C) 14 days
D) No expiration
Answer: B

---

## UC-22

## Question 1: Spectator Chain Visibility in Restricted Matches

Options ----------------------------------------

- A: Spectators can always view the full chain in all modes
- B: Spectators can view the chain only in unranked/casual matches
- C: Spectators can view the chain only after the match is completed when in restricted modes
- D: Spectators can never view the chain in competitive/anti-cheat restricted modes
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## Question 2: Chain Entry Detail Level for Spectators

Options ----------------------------------------

- A: Show player names only (no additional evidence details)
- B: Show player names plus full evidence details (team + season) for every link
- C: Show player names by default; allow evidence details on demand (expand/tooltip)
- D: Show player names plus timestamps only (no evidence details)
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## Question 3: Maximum Chain Display Threshold for Spectators

Options ----------------------------------------

- A: 30 entries
- B: 50 entries
- C: 100 entries
- D: No fixed threshold (always show full chain)
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 4: Spectator Authentication Requirement

Options ----------------------------------------

- A: Only registered users can spectate matches
- B: Guests and registered users can spectate matches
- C: Guests can spectate only completed matches
- D: Spectating requires admin approval
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-23

## Question 1: Lobby Chat Retention Scope

Options ----------------------------------------

- A: Persist all lobby chat for the full session and keep it after the lobby ends
- B: Keep only recent messages during the lobby session; clear when the lobby ends
- C: Persist chat across lobby and match as a continuous thread
- D: No history at all; only live messages
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: Lobby-to-Match Chat Transition Policy

Options ----------------------------------------

- A: Lobby chat continues during match (same channel)
- B: Lobby chat locks at match start; display a clear locked-state message
- C: Lobby chat switches to in-match chat channel automatically
- D: Chat is disabled entirely once match starts (no new channel)
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: Moderation Fallback When Moderation Service Is Unavailable

Options ----------------------------------------

- A: Allow messages without moderation (fail open)
- B: Block messages and show a temporary-unavailable warning (fail closed)
- C: Queue messages until moderation returns, then deliver if approved
- D: Disable chat for the lobby until moderation is restored
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-24

## Question 1: Should local thread deletion be part of UC-24?

Options

- A: Local thread deletion is out of scope for UC-24.
- B: Local thread deletion is in scope and removes the thread only from the requesting player's view.
- C: Local thread deletion is in scope and permanently deletes the thread for both participants.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 2: What retention period should direct-message history use?

Options

- A: Keep direct-message history indefinitely until a user deletes their account.
- B: Retain direct-message history for 12 months after the last accepted message.
- C: Retain direct-message history for 30 days after the last accepted message.
- D: Retain direct-message history only while both users remain active friends.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 3: Which relationship state should allow direct messaging?

Options

- A: Allow messaging between confirmed friends and pending friend requests.
- B: Allow messaging only between confirmed friends.
- C: Allow messaging between any authenticated players unless blocked.
- D: Allow messaging only between manually whitelisted friends.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## UC-25

## Question 1: Which competitive contexts should display a player's ELO in this feature?

Options

- A: Show ELO in competitive profile, ranked queue, and active ranked match context
- B: Show ELO in competitive profile and ranked queue only, not during the active match
- C: Show ELO only in the competitive profile
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: What should happen if first-time ELO persistence is temporarily unavailable during ranked entry?

Options

- A: Allow ranked entry to continue with a warning, and create ELO later when storage recovers
- B: Block ranked entry until ELO persistence succeeds, and show a temporary-unavailable message
- C: Allow viewing competitive profile, but block ranked queue and ranked match entry until ELO persistence succeeds
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-26

## Question 1: If any participant's current rating cannot be retrieved at match finalization, should the system hold the entire match's ELO update or only that participant's update?

Options

- A: Hold ELO updates for all participants until every participant's current rating state is available
- B: Update participants whose ratings are available, and mark only the missing participant's update as pending
- C: Treat the match result as invalid for rating purposes and never apply ELO changes for that match
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: In post-match results, should players see only their own rating outcome or also their opponent's rating outcome?

Options

- A: Each player sees only their own rating delta and updated ELO in post-match results
- B: Each player sees both their own and their opponent's rating delta and updated ELO
- C: Players see only whether ratings changed, not the numeric delta or new ELO
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 3: If a match is invalidated while rating processing is already underway, should already-applied rating writes be undone so the whole match returns to a non-final state?

Options

- A: Undo or neutralize any already-applied rating writes so the whole match returns to a non-final pending or adjudication state
- B: Keep any successful writes in place, but mark only unfinished participants as pending until adjudication ends
- C: Let the in-progress update finish, then handle any correction only after adjudication completes
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-27

## Question 1: In which match modes should exact opponent ELO be shown?

Options

- A: Show exact opponent ELO in all match modes.
- B: Show exact opponent ELO only in ranked modes; show restricted context in non-ranked or privacy-restricted modes.
- C: Hide opponent rating context entirely outside ranked modes.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 2: What should restricted opponent-rating display show in non-ranked or privacy-restricted modes?

Options

- A: Show a tier label only for restricted displays.
- B: Show a numeric range or band only for restricted displays.
- C: Show only a generic `rating hidden` status for restricted displays.
- D: Show no rating context at all for restricted displays.
- Short: Provide a different short answer (<=5 words).

#### My response: C

---

## Question 3: How should the system recover from temporary opponent-rating retrieval failures?

Options

- A: Automatic retry only.
- B: Manual retry only.
- C: Both automatic and manual retry.
- D: No retry; show temporary notice only.
- Short: Provide a different short answer (<=5 words).

#### My response: C

---

## UC-28

## Question 1: What should happen after match creation fails for players who were already selected?

Options

- A: Automatically return selected players to queue and preserve their current wait progress.
- B: Automatically return selected players to queue but reset their wait progress.
- C: End the failed attempt and require players to rejoin queue manually.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## Question 2: When multiple opponents are available inside the active ELO band, which priority should matchmaking use?

Options

- A: Prefer the closest ELO match, as long as connection quality remains minimally acceptable.
- B: Prefer the best connection-quality match, as long as ELO remains within the active allowed band.
- C: Use a balanced tradeoff that can choose either better ELO or better connection quality depending on overall fit.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 3: How should provisional or unrated players be prioritized during matchmaking?

Options

- A: Prefer matching provisional or unrated players only with other provisional or unrated players until no such opponent is available.
- B: Treat provisional or unrated players the same as established players for matchmaking once they are in queue.
- C: Prefer provisional or unrated opponents first, but allow established opponents under provisional matchmaking rules when needed.
- Short: Provide a different short answer (<=5 words).

#### My response: C

---

## UC-29

## Question 1: Which summary stats should each visible leaderboard entry show?

Options

- A: Show only rank and player name
- B: Show rank, player name, ELO, and win-loss record
- C: Show rank, player name, ELO, win-loss record, and streak
- D: Show rank, player name, and ELO only
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: When leaderboard retrieval fails, what retry behavior should the player get?

Options

- A: Manual retry only
- B: Automatic retry only
- C: Both automatic and manual retry
- D: No retry; show error only
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## Question 3: Which user roles can view leaderboard content versus personalized own-rank context?

Options

- A: Only `registered_user` can view any leaderboard content
- B: `registered_user` and `guest_user` can view leaderboard content; only signed-in players get own-rank context
- C: `registered_user`, `guest_user`, and `admin` all see the same public leaderboard content; only signed-in players get own-rank context
- D: Public leaderboard view with no role restrictions at all
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-30

## Question 1: Should single-player practice attempts persist beyond the current session?

Options

- A: Keep practice attempts session-only; do not persist completion/abandonment history after the session ends.
- B: Persist both completed and abandoned attempts for later retrieval/analytics.
- C: Persist only completed attempts; discard abandoned attempts.
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: When should the known shortest-path length be revealed to the player?

Options

- A: Show the known shortest-path length immediately when the challenge starts.
- B: Show the known shortest-path length only after the challenge is completed.
- C: Let the player reveal shortest-path length mid-attempt as an optional hint.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 3: Should players be allowed to resubmit players already used earlier in the same attempt?

Options

- A: Allow submitting any recognized valid teammate, including players already used in the chain.
- B: Disallow repeated players within the same attempt (including revisiting earlier chain players).
- C: Allow repeats but cap total repeated submissions per attempt (e.g., 2).
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 4: How should repeated random-pair generation failures be handled?

Options

- A: Unlimited retries when challenge generation fails.
- B: Up to 3 automatic retries, then show a stable failure state with a manual "Try Again" action.
- C: Single automatic retry only, then fail.
- D: No automatic retries; manual retry only.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 5: How should slow challenge generation/validation be handled at startup?

Options

- A: Wait indefinitely for validation/path computation before accepting any submission.
- B: Keep accepting submissions optimistically while validation catches up later.
- C: If generation/validation for a new challenge exceeds 5 seconds, fail startup gracefully and show retry flow.
- D: If generation/validation exceeds 15 seconds, fail startup gracefully and show retry flow.
- Short: Provide a different short answer (<=5 words).

#### My response: D

---

## UC-31

## Question 1: What is the maximum acceptable wait time to show step count after the player requests solution details?

Options

- A: Show within 500 ms in normal conditions
- B: Show within 1 second in normal conditions
- C: Show within 2 seconds in normal conditions
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: If step data is not immediately readable right after completion, how should the system handle the request?

Options

- A: Immediately show "step info unavailable" with no retry
- B: Automatically retry briefly, then show result or unavailable message
- C: Keep loading until data appears (no timeout)
- D: Force player to manually retry later
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: What should the maximum automatic retry window be before showing "step info unavailable"?

Options

- A: Retry up to 1 second total
- B: Retry up to 2 seconds total
- C: Retry up to 5 seconds total
- D: Retry only once immediately
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-32

## Question 1: How should unrecognized/non-NHL player input be handled during step submission?

Options

- A: Treat unrecognized/non-NHL submissions as a distinct rejection reason (`unrecognized player`) and keep chain/current player unchanged.
- B: Treat unrecognized/non-NHL submissions as generic `invalid step` (same as non-teammate) and keep state unchanged.
- C: Block submit until a recognized player is selected, so unrecognized input never reaches validation.
- Short: Provide a different short answer (<=5 words)

#### My response: C, only allow recognized players to be selected

---

## Question 2: What validation-feedback latency target should apply?

Options

- A: No explicit validation-feedback latency target in this feature.
- B: Show accept/reject feedback within 2 seconds for at least 95% of submissions in normal operation.
- C: Show accept/reject feedback within 1 second for at least 95% of submissions in normal operation.
- D: Show accept/reject feedback within 3 seconds for at least 99% of submissions in normal operation.
- Short: Provide a different short answer (<=5 words).

#### My response: C

---

## Question 3: How should temporary teammate-data unavailability be handled during validation?

Options

- A: Fail immediately when teammate data is unavailable; show retry guidance and require manual resubmission.
- B: Auto-retry validation for up to 2 seconds, then show temporary-unavailable feedback and require manual resubmission.
- C: Keep retrying until service recovers, then resolve submission without user action.
- D: Queue submission and process later in background while user continues.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 4: Which teammate eligibility rule should validation use?

Options

- A: Count as teammates only if both players were on the same NHL team with overlapping regular-season tenure.
- B: Count as teammates if they were on the same NHL team in any season, even without overlap.
- C: Count as teammates if they were on NHL or non-NHL affiliated teams together (preseason/minors/international).
- D: Rules differ per match (rule profile selected per match).
- Short: Provide a different short answer (<=5 words).

#### My response: D, rules differ per match

---

## Question 5: How should the active teammate-rule profile be communicated to players?

Options

- A: Show the active teammate-rule profile clearly at challenge start and keep it visible during step submission.
- B: Show the active rule only once at challenge start, then hide it during play.
- C: Do not show rule details; players infer behavior from validation outcomes.
- D: Reveal the active rule only after an invalid submission.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## UC-33

## Question 1: What level of per-step detail should be shown in the full connection path?

Options

- A: Show only player names in the full path
- B: Show player name + teammate context (team and overlap season) for each step
- C: Show player name + full stat card for each player
- D: Let player toggle between compact (names only) and detailed (context) view
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: What display-time target should apply when showing a valid full connection path?

Options

- A: No explicit display-time target
- B: Show full path within 2 seconds for at least 95% of valid requests
- C: Show full path within 1 second for at least 95% of valid requests
- D: Show full path within 500 ms for at least 95% of valid requests
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## Question 3: Which completed attempts should be viewable in this feature?

Options

- A: Only the most recent completed attempt can be viewed
- B: Any completed attempt owned by the player can be viewed
- C: Only attempts from the current active session can be viewed
- D: View scope is unspecified in this feature
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 4: How should temporary path-retrieval failures be handled?

Options

- A: Treat retrieval failure the same as invalid/incomplete (single generic unavailable message)
- B: Show a distinct temporary-unavailable message for retrieval failures and allow manual retry
- C: Auto-retry indefinitely until path is shown
- D: Auto-retry once, then treat as invalid/incomplete
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 5: What accessibility baseline should full path view satisfy in this feature?

Options

- A: No explicit accessibility requirement in this feature
- B: Full path view must support keyboard navigation and screen-reader readable ordered content
- C: Accessibility requirement deferred entirely to later phase
- D: Keyboard navigation only (no screen-reader requirement)
- Short: Provide a different short answer (<=5 words)

#### My response: No accessibility requirements needed

---

## UC-34

## Question 1: What completed solo games should be eligible for viewing optimal solution?

Options

- A: Only the most recent completed solo game is eligible
- B: Any completed solo game owned by the player is eligible
- C: Only games completed in the current session are eligible
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: What display-time target should apply when showing an available optimal solution?

Options

- A: No explicit display-time target
- B: Show optimal solution within 1 second for at least 95% of valid requests
- C: Show optimal solution within 2 seconds for at least 95% of valid requests
- D: Show optimal solution within 500 ms for at least 95% of valid requests
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: How should access control apply to optimal-solution requests?

Options

- A: Any authenticated player can view any completed game’s optimal solution
- B: Only the owning player can view optimal solution for their completed games
- C: Owners can view theirs; admins can view all
- D: Access control is unspecified in this feature
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 4: How should temporarily unavailable optimal-solution retrieval be handled?

Options

- A: Use one generic "unavailable" message for all failure causes
- B: Show a distinct temporary-unavailable message and allow manual retry
- C: Auto-retry indefinitely until a solution is shown
- D: Auto-retry once, then show generic unavailable
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 5: For performance measurement, what should "normal operation" mean?

Options

- A: Any environment and load condition, including outages
- B: Owner-authorized requests for existing completed games under baseline load, excluding simulated outages/fault injection/network impairment
- C: Production peak-load conditions only
- D: Leave "normal operation" undefined
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-35

## Question 1: What counts as qualifying teammate overlap for validation?

Options

- A: Count a connection only if both players appeared in the same NHL game for the same team
- B: Count a connection if both players were on the same NHL team roster in the same season, even without appearing in the same game
- C: Count a connection if they were teammates in any professional game context linked to the NHL organization, including non-NHL call-up contexts
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: Which NHL game types count for validation?

Options

- A: Count only regular season and playoff NHL games
- B: Count regular season, playoffs, and preseason NHL games
- C: Count any officially recorded NHL game type, including special-event formats
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-36

## Question 1: Who should see live accepted-connection metadata during the match?

Options

- A: Show live accepted-connection metadata to all active match participants.
- B: Show live accepted-connection metadata only to the submitting player.
- C: Show live accepted-connection metadata only to the non-submitting opponent.
- D: Show live accepted-connection metadata only in match history, not during the live turn result.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## UC-37

## Question 1: Which teammate evidence should the graph store as valid relationship data for UC-37?

Options

- A: Store teammate relationships only for regular season and playoff NHL game overlap.
- B: Store teammate relationships for all NHL game types, including preseason.
- C: Store teammate relationships for any shared NHL team roster membership, even without same-game overlap.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## Question 2: How should the graph handle relationships that are no longer supported by the latest canonical source data?

Options

- A: Latest source is authoritative; unsupported relationships are removed from active query use.
- B: Keep old and new relationships active together if either was ever supported.
- C: Keep unsupported relationships only for audit, but exclude them from active validation queries.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## Question 3: During indexing lag, what relationship data should validation queries use?

Options

- A: Stop all validation queries until indexing fully catches up.
- B: Allow validation to query partially indexed fresh writes even if results may be incomplete.
- C: Continue validation on the last fully query-ready graph state until newer updates become query-ready.
- Short: Provide a different short answer (<=5 words).

#### My response: C

---

## Question 4: When identity conflicts are detected in a batch, should unaffected records continue processing?

Options

- A: Pause the entire ingestion batch until all identity conflicts are resolved.
- B: Continue the batch for unaffected records, and isolate only conflicted records for resolution.
- C: Write conflicted records with a provisional identity and reconcile later.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 5: What diagnostic details should be retained for each failed relationship record?

Options

- A: Log only a generic failure count per batch.
- B: Log batch ID, affected player identities, failure reason, and retry status for each failed record.
- C: Log full raw source payloads for every failed record.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## UC-38

## Question 1: What source-data cutoff should the daily refresh use for same-day changes?

Options

- A: Include all source changes available up to the exact refresh start time
- B: Include only changes available at least 1 hour before refresh start; newer changes wait for the next daily run
- C: Include only changes available by the end of the previous day; all same-day changes wait for the next run
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: What is the maximum acceptable dataset staleness after the last successful published refresh?

Options

- A: Maximum acceptable staleness is 12 hours from the last successful published refresh
- B: Maximum acceptable staleness is 24 hours from the last successful published refresh
- C: Maximum acceptable staleness is 48 hours from the last successful published refresh
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: What should happen when a daily refresh finds no qualifying source changes?

Options

- A: Publish a new dataset version every day, even when the underlying NHL relationship data is unchanged
- B: Keep the current published dataset when no qualifying changes exist, but record the refresh run as successful with no publication change
- C: Mark the refresh as skipped when no qualifying changes exist, with no success record unless an operator reviews it
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-39

## Question 1: What supporting context must every accepted-connection explanation include?

Options

- A: The explanation must name the shared team, season, and game type used to justify the accepted connection.
- B: The explanation must name only the shared team.
- C: The explanation can use any brief evidence summary, with no fixed required fields.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## Question 2: Who can review additional supporting records for an accepted connection during the live match?

Options

- A: All active match participants can review additional supporting records for an accepted connection.
- B: Only the submitting player can review additional supporting records during the live match.
- C: No one can review them live; they are history/admin only.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## UC-40

## Question 1: What disconnection timeout should trigger automatic player removal from an active match?

Options

- A: 30 seconds
- B: 60 seconds
- C: 120 seconds
- D: 300 seconds
- Short: Provide a different short answer (<=5 words)

#### My response: No disconnection timeout

---

## Question 2: Which rule should decide the winner when conflicting actions arrive nearly simultaneously?

Options

- A: First valid action received by the server wins
- B: Current turn owner always wins ties
- C: Earliest client timestamp wins
- D: Random tie-breaker between valid actions
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## UC-41

## Question 1: When capacity is exceeded, what queue processing policy should govern delayed matchmaking requests?

Options

- A: Process queued matchmaking requests strictly first-in, first-out (FIFO)
- B: Prioritize smaller matches first to maximize throughput
- C: Prioritize by player wait-time tiers (aging priority buckets)
- D: Prioritize by player type (e.g., registered over guest)
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 2: How should duplicate matchmaking submissions from the same player/session be handled?

Options

- A: Treat every submission as a new independent matchmaking request
- B: Reject duplicate submissions only while request is processing
- C: Enforce idempotency: one active matchmaking request per player/session
- D: Allow duplicates but merge them later during assignment
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## Question 3: What primary rule should trigger queueing/throttling into capacity mode?

Options

- A: Trigger capacity mode only when hard match-slot limit is reached
- B: Trigger capacity mode when server utilization crosses a defined threshold (before hard limit)
- C: Trigger capacity mode when matchmaking latency exceeds target for a sustained window
- D: Trigger capacity mode only after assignment failures begin
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 4: After a temporary matchmaking outage, how should previously delayed requests be resumed?

Options

- A: Automatically retry queued/throttled requests after outage recovery without user action
- B: Require explicit player retry after outage recovery, with clear prompt/message
- C: Automatically retry once, then require manual retry if it fails
- D: Cancel all pending requests and require a full rematch flow
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 5: What maximum wait time should a queued matchmaking request have before it expires with clear failure feedback?

Options

- A: Keep requests queued indefinitely until matched
- B: Expire queued requests after 2 minutes
- C: Expire queued requests after 5 minutes
- D: Expire queued requests after 10 minutes
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## UC-42

## Question 1: What reconnect policy should apply after a WebSocket disconnect in an active match?

Options

- A: Retry every 1 second indefinitely until connection returns
- B: Retry with exponential backoff for up to 30 seconds, then enter disconnected state
- C: Retry with exponential backoff for up to 60 seconds, then enter disconnected state
- D: Do not auto-retry; require manual reconnect action immediately
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 2: How should clients handle out-of-order turn/timer update messages?

Options

- A: Apply only updates newer than the last applied authoritative sequence/version; ignore older ones
- B: Apply updates strictly in arrival order
- C: Apply all updates, then periodically resync every fixed interval
- D: Freeze UI until missing intermediate updates arrive
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 3: What synchronization observability baseline should this feature require?

Options

- A: No explicit observability requirements in this feature
- B: Track desync incidents, reconnect attempts/outcomes, and sync-recovery time with match-level diagnostics
- C: Track only reconnect success/failure counts
- D: Full distributed tracing for every update event end-to-end
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 4: After the 30-second reconnect window expires, what player interaction policy should apply until resynchronization succeeds?

Options

- A: Keep allowing move submissions even while out-of-sync
- B: Mark player as out-of-sync observer and block move submissions until resync
- C: Immediately remove player from match and end their participation
- D: Auto-forfeit the player’s turns until reconnect succeeds
- Short: Provide a different short answer (<=5 words)

#### My response: Turn timer determines turn outcome.

---

## UC-43

## Question 1: What threshold should classify repeated suspicious/tampered submissions as a high-severity security event for UC-43?

Options

- A: Trigger immediately on first suspicious submission
- B: Trigger after 3 suspicious submissions within 5 minutes per player/session
- C: Trigger after 5 suspicious submissions within 10 minutes per player/session
- D: Keep detection event-only with no thresholded high-severity classification
- Short: Provide a different short answer (<=5 words)

#### My response: C

---

## Question 2: How should the server handle duplicate/replay submissions of the same action from a client within a short window?

Options

- A: Treat every submission independently and re-validate each one
- B: Enforce idempotency by action fingerprint and reject duplicates within a defined replay window
- C: Accept first two duplicates, reject subsequent duplicates
- D: Ignore replay detection for this feature
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: What replay window should define duplicate action rejection for the idempotency rule?

Options

- A: 10 seconds
- B: 30 seconds
- C: 60 seconds
- D: 120 seconds
- Short: Provide a different short answer (<=5 words)

#### My response: 100ms

---

## UC-44

## Question 1: What rule should determine which single error message is shown when multiple invalid conditions are true for the same submission?

Options

- A: Use fixed precedence: database unavailable > player not found > blocked by powerup > duplicate submission > invalid teammate connection
- B: Show all applicable errors in one combined message
- C: Show the first validation failure encountered by processing order (implementation-dependent)
- D: Prioritize strategic/gameplay errors first: blocked > duplicate > invalid teammate > player not found > unavailable
- Short: Provide a different short answer (<=5 words)

#### My response: Show each message, separately

---

## Question 2: How should turn timing behave when a submission is rejected as invalid?

Options

- A: Pause turn timer while error is shown, then resume
- B: Keep turn timer running normally during error handling
- C: Reset turn timer to full duration after each invalid rejection
- D: Apply a fixed time penalty on top of normal timer behavior
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 3: In powerup-blocked errors, how much opponent detail should be shown?

Options

- A: Show opponent display name and that their active powerup caused the block
- B: Show that “an opponent powerup” caused the block, without naming the opponent
- C: Show only that the player is blocked, with no opponent or powerup context
- D: Show full opponent and specific powerup name/effect details
- Short: Provide a different short answer (<=5 words)

#### My response: A

---

## Question 4: If validation services are temporarily unavailable, how long should automatic retry attempts continue before requiring manual retry?

Options

- A: No automatic retry; immediate manual retry only
- B: Auto-retry for up to 30 seconds, then require manual retry
- C: Auto-retry for up to 60 seconds, then require manual retry
- D: Auto-retry indefinitely until service returns
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## Question 5: How should invalid submission messages be dismissed?

Options

- A: Keep messages visible until the player edits/resubmits or manually closes them
- B: Auto-dismiss all messages after 3 seconds
- C: Auto-dismiss all messages after 10 seconds
- D: Keep only the latest message; replace previous ones immediately
- Short: Provide a different short answer (<=5 words)

#### My response: B

---

## UC-45

## Question 1: What identity rule defines a duplicate player submission?

Options

- A: Duplicate check is based on exact submitted text only (case-sensitive string match).
- B: Duplicate check is based on canonical player identity from validation results (name formatting differences treated as same player).
- C: Duplicate check is based on normalized display name only (trim + case-insensitive), without requiring canonical identity mapping.
- D: Duplicate check is mode-dependent (different rule per mode).
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 2: In multiplayer matches, should duplicate checks be shared across participants or tracked per participant?

Options

- A: In multiplayer, duplicate checks apply to all submissions in the match (shared used-player pool across participants).
- B: In multiplayer, duplicate checks apply per participant only (each player has their own used-player pool).
- C: Apply shared pool in ranked modes, per-participant pool in casual modes.
- D: Keep this behavior unspecified for now.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## Question 3: How should near-simultaneous same-player submissions from different participants be resolved?

Options

- A: If two players submit the same unused player nearly simultaneously, the first accepted submission reserves it; later one is rejected as duplicate.
- B: Allow both submissions if they arrive within a short grace window.
- C: Reject both submissions and require both players to retry.
- D: Resolve ties randomly when submissions are near-simultaneous.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## Question 4: What should happen when duplicate-check data is unavailable during submission?

Options

- A: Fail open: accept submission when duplicate-check record is unavailable.
- B: Pause turn and keep retrying automatically until duplicate-check record is available.
- C: Fail closed: reject submission immediately with temporary-unavailable message; player can retry manually.
- D: End the match immediately on duplicate-check unavailability.
- Short: Provide a different short answer (<=5 words).

#### My response: C

---

## Question 5: What latency target should apply to duplicate-rejection feedback?

Options

- A: No explicit response-time target for duplicate rejection feedback.
- B: Duplicate rejection message must be shown within 2 seconds of finalized submission in normal operation.
- C: Duplicate rejection message must be shown within 1 second of finalized submission in normal operation.
- D: Duplicate rejection message must be shown within 5 seconds of finalized submission in normal operation.
- Short: Provide a different short answer (<=5 words).

#### My response: <100ms after submission

---

## UC-46

## Question 1: How should turns behave while a player is disconnected (before the match timer expires)?

Options

- A: Keep turn timing normal; if the disconnected player’s turn time expires, that turn is lost and play continues.
- B: Pause turn progression until the player reconnects or the match timer expires.
- C: Automatically skip all disconnected player turns immediately until they reconnect.
- D: Immediately forfeit the disconnected player as soon as disconnect is detected.
- Short: Provide a different short answer (<=5 words).

#### My response: A

---

## Question 2: What should the match outcome be if both players remain disconnected until the game timer expires?

Options

- A: End the match as no-contest/draw because neither player remained active.
- B: Award win to the player who disconnected last.
- C: Award win to the player with better score at expiry.
- D: Mark both players as timeout losers and record no winner.
- Short: Provide a different short answer (<=5 words).

#### My response: Whoever's turn timer expired first loses

---

## Question 3: What user-visible feedback should be shown to the connected player when an opponent disconnects and reconnects?

Options

- A: No explicit message; only gameplay state changes are visible.
- B: Show status messages for both events: “opponent disconnected” and “opponent reconnected.”
- C: Show only disconnect message; no reconnect confirmation.
- D: Pause gameplay with a modal until reconnect or timeout.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 4: What reconnect success target should define acceptable reliability for this feature?

Options

- A: At least 99% of reconnect attempts within the timer window successfully restore the player.
- B: At least 95% of reconnect attempts within the timer window successfully restore the player.
- C: At least 90% of reconnect attempts within the timer window successfully restore the player.
- D: No explicit reconnect reliability target.
- Short: Provide a different short answer (<=5 words).

#### My response: B

---

## Question 5: How should reconnect identity validation failures be handled?

Options

- A: Allow limited spectator rejoin when identity mismatch is detected.
- B: Reject reconnect attempt and keep player out of match when identity does not match original participant.
- C: Prompt connected opponent to approve reconnect attempt manually.
- D: End the entire match immediately on any reconnect identity mismatch.
- Short: Provide a different short answer (<=5 words).

#### My response: B
