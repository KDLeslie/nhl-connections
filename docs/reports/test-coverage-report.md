
> test:coverage
> npm run coverage -w backend && npm run coverage -w frontend


> coverage
> c8 --check-coverage --branches 100 --functions 100 --lines 100 --statements 100 node --test tests/*/*.test.js tests/*/*/*.test.js ../tests/contract/*.test.js ../tests/contract/*/*.test.js ../tests/contract/test_disconnect_handling_contract.js ../tests/integration/*.test.js ../tests/integration/*/*.test.js ../tests/integration/disconnect-handling/*.js

TAP version 13
# Subtest: AT-03-01 logs in successfully without remember me
ok 1 - AT-03-01 logs in successfully without remember me
  ---
  duration_ms: 63.218746
  ...
# Subtest: AT-03-02 preserves access through remember me across a simulated restart
ok 2 - AT-03-02 preserves access through remember me across a simulated restart
  ---
  duration_ms: 26.501036
  ...
# Subtest: AT-03-03 shows invalid-credential error and succeeds on retry
ok 3 - AT-03-03 shows invalid-credential error and succeeds on retry
  ---
  duration_ms: 16.030083
  ...
# Subtest: AT-03-04 and AT-03-05 enforce lockout and allow recovery after expiry
ok 4 - AT-03-04 and AT-03-05 enforce lockout and allow recovery after expiry
  ---
  duration_ms: 79.899074
  ...
# Subtest: AT-03-06 and AT-03-07 require MFA and reject invalid codes before a valid code succeeds
ok 5 - AT-03-06 and AT-03-07 require MFA and reject invalid codes before a valid code succeeds
  ---
  duration_ms: 22.435474
  ...
# Subtest: AT-03-08 replaces the previous session on concurrent login
ok 6 - AT-03-08 replaces the previous session on concurrent login
  ---
  duration_ms: 19.817608
  ...
# Subtest: AT-03-10 and AT-03-11 deny access when profile retrieval fails or is partial
ok 7 - AT-03-10 and AT-03-11 deny access when profile retrieval fails or is partial
  ---
  duration_ms: 12.03142
  ...
# Subtest: AT-03-12 keeps inactive sessions valid until explicit logout or revocation per clarified spec
ok 8 - AT-03-12 keeps inactive sessions valid until explicit logout or revocation per clarified spec
  ---
  duration_ms: 35.950581
  ...
# Subtest: AT-43-01 and AT-43-06 accept valid actions only through the server and broadcast the update
ok 9 - AT-43-01 and AT-43-06 accept valid actions only through the server and broadcast the update
  ---
  duration_ms: 83.259416
  ...
# Subtest: AT-43-02 blocks local-only mutation from becoming authoritative
ok 10 - AT-43-02 blocks local-only mutation from becoming authoritative
  ---
  duration_ms: 9.855871
  ...
# Subtest: AT-43-03, AT-43-04, AT-43-05, and AT-43-08 reject invalid, out-of-turn, and suspicious actions without partial updates
ok 11 - AT-43-03, AT-43-04, AT-43-05, and AT-43-08 reject invalid, out-of-turn, and suspicious actions without partial updates
  ---
  duration_ms: 21.574853
  ...
# Subtest: AT-43-07 preserves authoritative state through disconnect and reconnect resync
ok 12 - AT-43-07 preserves authoritative state through disconnect and reconnect resync
  ---
  duration_ms: 19.928408
  ...
# Subtest: AT-09-01 displays the chain in chronological order with no duplicates
ok 13 - AT-09-01 displays the chain in chronological order with no duplicates
  ---
  duration_ms: 77.241091
  ...
# Subtest: AT-09-02 appends a valid move exactly once for all connected participants
ok 14 - AT-09-02 appends a valid move exactly once for all connected participants
  ---
  duration_ms: 102.76386
  ...
# Subtest: AT-09-03 keeps long chains ordered and navigable for earliest and latest entries
ok 15 - AT-09-03 keeps long chains ordered and navigable for earliest and latest entries
  ---
  duration_ms: 20.304465
  ...
# Subtest: AT-09-04 preserves all data for chains beyond the collapse threshold
ok 16 - AT-09-04 preserves all data for chains beyond the collapse threshold
  ---
  duration_ms: 24.129299
  ...
# Subtest: AT-09-05 resynchronizes stale clients to the authoritative server chain snapshot
ok 17 - AT-09-05 resynchronizes stale clients to the authoritative server chain snapshot
  ---
  duration_ms: 17.772881
  ...
# Subtest: AT-09-06 exposes validation detail context when available and keeps chain state unchanged
ok 18 - AT-09-06 exposes validation detail context when available and keeps chain state unchanged
  ---
  duration_ms: 17.818283
  ...
# Subtest: AT-09-07 keeps chain accessible for spectators while gameplay continues
ok 19 - AT-09-07 keeps chain accessible for spectators while gameplay continues
  ---
  duration_ms: 49.658909
  ...
# Subtest: AT-39-01 shows a human-readable accepted explanation in live and history contexts
ok 20 - AT-39-01 shows a human-readable accepted explanation in live and history contexts
  ---
  duration_ms: 133.61529
  ...
# Subtest: AT-39-02 rejects invalid submissions and does not display a valid-connection explanation
ok 21 - AT-39-02 rejects invalid submissions and does not display a valid-connection explanation
  ---
  duration_ms: 19.791006
  ...
# Subtest: AT-39-03 shows one primary explanation and allows review of additional supporting records
ok 22 - AT-39-03 shows one primary explanation and allows review of additional supporting records
  ---
  duration_ms: 28.480893
  ...
# Subtest: AT-39-04 keeps accepted moves authoritative when explanation retrieval is incomplete or unavailable
ok 23 - AT-39-04 keeps accepted moves authoritative when explanation retrieval is incomplete or unavailable
  ---
  duration_ms: 30.935633
  ...
# Subtest: AT-36-01 displays team, season, and game type for an accepted connection and stores the same snapshot in history
ok 24 - AT-36-01 displays team, season, and game type for an accepted connection and stores the same snapshot in history
  ---
  duration_ms: 104.259504
  ...
# Subtest: AT-36-02 exposes additional valid contexts without changing the accepted primary record
ok 25 - AT-36-02 exposes additional valid contexts without changing the accepted primary record
  ---
  duration_ms: 20.360262
  ...
# Subtest: AT-36-03 keeps incomplete metadata accepted, shows a transparency notice, and records a review flag
ok 26 - AT-36-03 keeps incomplete metadata accepted, shows a transparency notice, and records a review flag
  ---
  duration_ms: 18.020606
  ...
# Subtest: AT-36-04 replays the same metadata snapshot later from match history
ok 27 - AT-36-04 replays the same metadata snapshot later from match history
  ---
  duration_ms: 28.383442
  ...
# Subtest: AT-38-01 publishes a new validated dataset after a successful scheduled refresh
ok 28 - AT-38-01 publishes a new validated dataset after a successful scheduled refresh
  ---
  duration_ms: 77.287653
  ...
# Subtest: AT-38-02 retries fetch failures and keeps the last known good dataset active
ok 29 - AT-38-02 retries fetch failures and keeps the last known good dataset active
  ---
  duration_ms: 15.659464
  ...
# Subtest: AT-38-03 blocks publication when integrity checks fail
ok 30 - AT-38-03 blocks publication when integrity checks fail
  ---
  duration_ms: 16.233563
  ...
# Subtest: AT-38-04 keeps ongoing matches on one version while new matches can adopt a newer published dataset
ok 31 - AT-38-04 keeps ongoing matches on one version while new matches can adopt a newer published dataset
  ---
  duration_ms: 87.652848
  ...
# Subtest: AT-02-01 start and play as guest successfully
ok 32 - AT-02-01 start and play as guest successfully
  ---
  duration_ms: 60.475474
  ...
# Subtest: AT-02-02 guest session creation failure
ok 33 - AT-02-02 guest session creation failure
  ---
  duration_ms: 13.919353
  ...
# Subtest: AT-02-03 game session fails to start after guest session created
ok 34 - AT-02-03 game session fails to start after guest session created
  ---
  duration_ms: 33.007935
  ...
# Subtest: AT-02-04 retry after guest session creation failure succeeds once the transient issue clears
ok 35 - AT-02-04 retry after guest session creation failure succeeds once the transient issue clears
  ---
  duration_ms: 13.798516
  ...
# Subtest: AT-02-05 exit terminates the guest session and blocks reuse
ok 36 - AT-02-05 exit terminates the guest session and blocks reuse
  ---
  duration_ms: 19.448
  ...
# Subtest: AT-44-01 returns a clear error for an unrecognized player and prompts correction
ok 37 - AT-44-01 returns a clear error for an unrecognized player and prompts correction
  ---
  duration_ms: 95.196568
  ...
# Subtest: AT-44-02 displays invalid-submission feedback promptly
ok 38 - AT-44-02 displays invalid-submission feedback promptly
  ---
  duration_ms: 18.790902
  ...
# Subtest: AT-44-03 rejects invalid submissions without advancing or corrupting match state
ok 39 - AT-44-03 rejects invalid submissions without advancing or corrupting match state
  ---
  duration_ms: 38.538949
  ...
# Subtest: AT-44-04 allows the player to correct an invalid submission and continue gameplay
ok 40 - AT-44-04 allows the player to correct an invalid submission and continue gameplay
  ---
  duration_ms: 44.652333
  ...
# Subtest: AT-44-05 reports temporary validation unavailability with a clear retry step
ok 41 - AT-44-05 reports temporary validation unavailability with a clear retry step
  ---
  duration_ms: 26.801419
  ...
# Subtest: AT-44-06 cancels an active submission flow without mutating match state
ok 42 - AT-44-06 cancels an active submission flow without mutating match state
  ---
  duration_ms: 22.285466
  ...
# Subtest: AT-44-07 keeps invalid-player wording understandable and action oriented
ok 43 - AT-44-07 keeps invalid-player wording understandable and action oriented
  ---
  duration_ms: 24.31069
  ...
# Subtest: AT-44-08 shows a specific invalid-teammate message that names both players
ok 44 - AT-44-08 shows a specific invalid-teammate message that names both players
  ---
  duration_ms: 53.246978
  ...
# Subtest: AT-44-09 shows a specific duplicate-player message that names the duplicate player
ok 45 - AT-44-09 shows a specific duplicate-player message that names the duplicate player
  ---
  duration_ms: 20.745518
  ...
# Subtest: AT-44-10 shows a specific powerup-blocked message with player and opponent details
ok 46 - AT-44-10 shows a specific powerup-blocked message with player and opponent details
  ---
  duration_ms: 17.002141
  ...
# Subtest: AT-05-01 joins a random match successfully with a single slot assignment and synchronized state readiness
ok 47 - AT-05-01 joins a random match successfully with a single slot assignment and synchronized state readiness
  ---
  duration_ms: 96.773957
  ...
# Subtest: AT-05-02 joins a private lobby successfully with synchronized placement state
ok 48 - AT-05-02 joins a private lobby successfully with synchronized placement state
  ---
  duration_ms: 63.588293
  ...
# Subtest: AT-05-03 rejects an invalid or expired lobby code with a clear rejected outcome
ok 49 - AT-05-03 rejects an invalid or expired lobby code with a clear rejected outcome
  ---
  duration_ms: 53.007526
  ...
# Subtest: AT-05-04 recovers from invalid code by retrying with a valid private lobby code
ok 50 - AT-05-04 recovers from invalid code by retrying with a valid private lobby code
  ---
  duration_ms: 54.901285
  ...
# Subtest: AT-05-05 rejects join attempts when the target lobby is full
ok 51 - AT-05-05 rejects join attempts when the target lobby is full
  ---
  duration_ms: 66.76611
  ...
# Subtest: AT-05-06 returns connection_failed when realtime setup cannot be completed during join
ok 52 - AT-05-06 returns connection_failed when realtime setup cannot be completed during join
  ---
  duration_ms: 18.711839
  ...
# Subtest: AT-05-07 succeeds on retry after an initial realtime connection failure
ok 53 - AT-05-07 succeeds on retry after an initial realtime connection failure
  ---
  duration_ms: 20.551846
  ...
# Subtest: AT-05-08 reports timeout when no suitable random match is found
ok 54 - AT-05-08 reports timeout when no suitable random match is found
  ---
  duration_ms: 17.167958
  ...
# Subtest: AT-05-09 supports continue-search retry by succeeding once a compatible random match appears
ok 55 - AT-05-09 supports continue-search retry by succeeding once a compatible random match appears
  ---
  duration_ms: 23.940206
  ...
# Subtest: AT-05-10 rejects late join attempts for in-progress matches that disallow late join
ok 56 - AT-05-10 rejects late join attempts for in-progress matches that disallow late join
  ---
  duration_ms: 43.445417
  ...
# Subtest: AT-15-01: successful powerup usage shows clear feedback, updates state, and records history
ok 57 - AT-15-01: successful powerup usage shows clear feedback, updates state, and records history
  ---
  duration_ms: 74.201176
  ...
# Subtest: AT-15-02: missed real-time feedback is restored via reconnect-time authoritative summary
ok 58 - AT-15-02: missed real-time feedback is restored via reconnect-time authoritative summary
  ---
  duration_ms: 16.929949
  ...
# Subtest: AT-15-03: partial-effect outcomes explicitly distinguish applied versus unapplied effects
ok 59 - AT-15-03: partial-effect outcomes explicitly distinguish applied versus unapplied effects
  ---
  duration_ms: 13.863053
  ...
# Subtest: AT-15-04: malformed or incomplete feedback payloads trigger fallback notice and authoritative refresh
ok 60 - AT-15-04: malformed or incomplete feedback payloads trigger fallback notice and authoritative refresh
  ---
  duration_ms: 27.346082
  ...
# Subtest: AT-13-01 activates a valid powerup and applies authoritative effect state
ok 61 - AT-13-01 activates a valid powerup and applies authoritative effect state
  ---
  duration_ms: 71.714486
  ...
# Subtest: AT-13-02 rejects activation when no uses remain
ok 62 - AT-13-02 rejects activation when no uses remain
  ---
  duration_ms: 16.164497
  ...
# Subtest: AT-13-03 rejects activation outside the timing window
ok 63 - AT-13-03 rejects activation outside the timing window
  ---
  duration_ms: 13.381822
  ...
# Subtest: AT-13-04 rejects invalid target submissions
ok 64 - AT-13-04 rejects invalid target submissions
  ---
  duration_ms: 18.110229
  ...
# Subtest: AT-13-05 reconnecting client receives latest authoritative snapshot after missing a live update
ok 65 - AT-13-05 reconnecting client receives latest authoritative snapshot after missing a live update
  ---
  duration_ms: 18.67472
  ...
# Subtest: AT-14-01 successful use applies effect and decrements inventory exactly once
ok 66 - AT-14-01 successful use applies effect and decrements inventory exactly once
  ---
  duration_ms: 79.395123
  ...
# Subtest: AT-14-02 rejects activation when powerup is exhausted
ok 67 - AT-14-02 rejects activation when powerup is exhausted
  ---
  duration_ms: 18.450354
  ...
# Subtest: AT-14-03 handles inventory update failure after effect application via rollback recovery
ok 68 - AT-14-03 handles inventory update failure after effect application via rollback recovery
  ---
  duration_ms: 42.053912
  ...
# Subtest: AT-14-04 apply-time validation failure does not consume powerup
ok 69 - AT-14-04 apply-time validation failure does not consume powerup
  ---
  duration_ms: 26.90609
  ...
# Subtest: AT-16-01: opponent powerup usage is broadcast and displayed to non-activating players
ok 70 - AT-16-01: opponent powerup usage is broadcast and displayed to non-activating players
  ---
  duration_ms: 76.386435
  ...
# Subtest: AT-16-02: temporarily disconnected receiver regains missed opponent usage on reconnect
ok 71 - AT-16-02: temporarily disconnected receiver regains missed opponent usage on reconnect
  ---
  duration_ms: 21.131734
  ...
# Subtest: AT-16-03: text fallback appears when rich rendering is unavailable for a receiving client
ok 72 - AT-16-03: text fallback appears when rich rendering is unavailable for a receiving client
  ---
  duration_ms: 15.690642
  ...
# Subtest: AT-16-04: no successful opponent usage event is emitted when activation is rejected
ok 73 - AT-16-04: no successful opponent usage event is emitted when activation is rejected
  ---
  duration_ms: 36.023072
  ...
# Subtest: AT-12-01 selects and saves a valid pre-match loadout that becomes the match-start assignment
ok 74 - AT-12-01 selects and saves a valid pre-match loadout that becomes the match-start assignment
  ---
  duration_ms: 117.494103
  ...
# Subtest: AT-12-02 blocks over-selection beyond the configured limit and keeps the prior valid count unchanged
ok 75 - AT-12-02 blocks over-selection beyond the configured limit and keeps the prior valid count unchanged
  ---
  duration_ms: 19.716268
  ...
# Subtest: AT-12-03 rejects mode-ineligible loadouts and identifies the invalid powerup before final save
ok 76 - AT-12-03 rejects mode-ineligible loadouts and identifies the invalid powerup before final save
  ---
  duration_ms: 20.501267
  ...
# Subtest: AT-12-04 handles transient save failure with retry semantics and no false confirmation
ok 77 - AT-12-04 handles transient save failure with retry semantics and no false confirmation
  ---
  duration_ms: 34.861176
  ...
# Subtest: AT-45-01 rejects duplicate submissions with clear messaging
ok 78 - AT-45-01 rejects duplicate submissions with clear messaging
  ---
  duration_ms: 107.513515
  ...
# Subtest: AT-45-02 accepts non-duplicate submissions and advances state
ok 79 - AT-45-02 accepts non-duplicate submissions and advances state
  ---
  duration_ms: 67.074345
  ...
# Subtest: AT-45-03 duplicate rejection leaves chain and current player unchanged
ok 80 - AT-45-03 duplicate rejection leaves chain and current player unchanged
  ---
  duration_ms: 24.934485
  ...
# Subtest: AT-45-04 duplicate rejection message is clear and actionable
ok 81 - AT-45-04 duplicate rejection message is clear and actionable
  ---
  duration_ms: 30.16004
  ...
# Subtest: AT-45-05 unavailable duplicate record fails closed with guidance
ok 82 - AT-45-05 unavailable duplicate record fails closed with guidance
  ---
  duration_ms: 19.773451
  ...
# Subtest: AT-45-06 cancels pending submissions without duplicate validation
ok 83 - AT-45-06 cancels pending submissions without duplicate validation
  ---
  duration_ms: 23.325109
  ...
# Subtest: AT-45-07 duplicate checking persists across multiple moves
ok 84 - AT-45-07 duplicate checking persists across multiple moves
  ---
  duration_ms: 17.114254
  ...
# Subtest: AT-04-01 returns a registered player snapshot with current ELO, win-loss, and recent games
ok 85 - AT-04-01 returns a registered player snapshot with current ELO, win-loss, and recent games
  ---
  duration_ms: 60.312167
  ...
# Subtest: AT-04-02 returns the limited guest snapshot payload
ok 86 - AT-04-02 returns the limited guest snapshot payload
  ---
  duration_ms: 11.920655
  ...
# Subtest: AT-04-03 and AT-04-04 keep the open snapshot stable and update it only on the next explicit request
ok 87 - AT-04-03 and AT-04-04 keep the open snapshot stable and update it only on the next explicit request
  ---
  duration_ms: 11.032505
  ...
# Subtest: AT-04-05 returns clear unavailable and invalid-session responses
ok 88 - AT-04-05 returns clear unavailable and invalid-session responses
  ---
  duration_ms: 9.743059
  ...
# Subtest: AT-04-06 returns partial data with explicit missing-field indicators for registered players
ok 89 - AT-04-06 returns partial data with explicit missing-field indicators for registered players
  ---
  duration_ms: 19.349724
  ...
# Subtest: AT-40 automated acceptance coverage
    # Subtest: AT-40-01 and AT-40-02 propagate ordered updates to connected players
    ok 1 - AT-40-01 and AT-40-02 propagate ordered updates to connected players
      ---
      duration_ms: 75.394804
      ...
    # Subtest: AT-40-03 and AT-40-04 resync to the current authoritative state
    ok 2 - AT-40-03 and AT-40-04 resync to the current authoritative state
      ---
      duration_ms: 16.63128
      ...
    # Subtest: AT-40-05 through AT-40-07 surface degraded/outage reliability and recovery data
    ok 3 - AT-40-05 through AT-40-07 surface degraded/outage reliability and recovery data
      ---
      duration_ms: 14.425121
      ...
    # Subtest: AT-40-10 through AT-40-14 preserve batching, conflict handling, and timer-loss boundaries
    ok 4 - AT-40-10 through AT-40-14 preserve batching, conflict handling, and timer-loss boundaries
      ---
      duration_ms: 17.20656
      ...
    1..4
ok 90 - AT-40 automated acceptance coverage
  ---
  duration_ms: 126.44228
  ...
# Subtest: AT-01-01 creates an account successfully with ELO and match-history tracking
ok 91 - AT-01-01 creates an account successfully with ELO and match-history tracking
  ---
  duration_ms: 68.861918
  ...
# Subtest: AT-01-02 rejects missing required fields
ok 92 - AT-01-02 rejects missing required fields
  ---
  duration_ms: 15.329369
  ...
# Subtest: AT-01-03 rejects invalid field formats
ok 93 - AT-01-03 rejects invalid field formats
  ---
  duration_ms: 11.282355
  ...
# Subtest: AT-01-04 allows correction and successful resubmission after validation failure
ok 94 - AT-01-04 allows correction and successful resubmission after validation failure
  ---
  duration_ms: 13.398129
  ...
# Subtest: AT-01-05 rejects duplicate username or email values
ok 95 - AT-01-05 rejects duplicate username or email values
  ---
  duration_ms: 13.353058
  ...
# Subtest: AT-01-06 preserves no partial account when creation fails
ok 96 - AT-01-06 preserves no partial account when creation fails
  ---
  duration_ms: 11.002934
  ...
# Subtest: AT-01-07 succeeds after retry once a transient system error is resolved
ok 97 - AT-01-07 succeeds after retry once a transient system error is resolved
  ---
  duration_ms: 12.422562
  ...
# Subtest: AT-01 throttle behavior exposes explicit retry timing during repeated failures
ok 98 - AT-01 throttle behavior exposes explicit retry timing during repeated failures
  ---
  duration_ms: 16.78365
  ...
# Subtest: AT-11-01 validates and commits a valid teammate exactly once
ok 99 - AT-11-01 validates and commits a valid teammate exactly once
  ---
  duration_ms: 107.434147
  ...
# Subtest: AT-11-02 rejects invalid teammate relationships without changing chain state
ok 100 - AT-11-02 rejects invalid teammate relationships without changing chain state
  ---
  duration_ms: 15.162326
  ...
# Subtest: AT-11-03 requires disambiguation before teammate validation proceeds
ok 101 - AT-11-03 requires disambiguation before teammate validation proceeds
  ---
  duration_ms: 21.695055
  ...
# Subtest: AT-11-04 returns validation unavailable when the dataset query fails
ok 102 - AT-11-04 returns validation unavailable when the dataset query fails
  ---
  duration_ms: 11.068799
  ...
# Subtest: AT-11-05 rejects teammates that only overlap in an unsupported league
ok 103 - AT-11-05 rejects teammates that only overlap in an unsupported league
  ---
  duration_ms: 12.130126
  ...
# Subtest: AT-11-06 rate limits rapid repeated submissions and logs suspicious activity
ok 104 - AT-11-06 rate limits rapid repeated submissions and logs suspicious activity
  ---
  duration_ms: 19.361692
  ...
# Subtest: AT-11-07 validation stays deterministic across identical isolated runs
ok 105 - AT-11-07 validation stays deterministic across identical isolated runs
  ---
  duration_ms: 31.638263
  ...
# Subtest: AT-11-08 failures do not publish chain-update broadcasts or mutate match chain state
ok 106 - AT-11-08 failures do not publish chain-update broadcasts or mutate match chain state
  ---
  duration_ms: 11.000095
  ...
# Subtest: AT-07-01 allows multiple invalid guesses without elimination
ok 107 - AT-07-01 allows multiple invalid guesses without elimination
  ---
  duration_ms: 103.929284
  ...
# Subtest: AT-07-02 accepts valid guess before timer expiry and advances turn
ok 108 - AT-07-02 accepts valid guess before timer expiry and advances turn
  ---
  duration_ms: 28.420789
  ...
# Subtest: AT-07-03 shows validating indicator during slow validation while timer keeps running
ok 109 - AT-07-03 shows validating indicator during slow validation while timer keeps running
  ---
  duration_ms: 666.205669
  ...
# Subtest: AT-07-04 applies rate limiting on rapid submissions and recovers after cooldown
ok 110 - AT-07-04 applies rate limiting on rapid submissions and recovers after cooldown
  ---
  duration_ms: 45.886807
  ...
# Subtest: AT-07-05 uses compact warning for repeated identical invalid submissions
ok 111 - AT-07-05 uses compact warning for repeated identical invalid submissions
  ---
  duration_ms: 23.390181
  ...
# Subtest: AT-07-06 resolves near-expiry submissions by server timestamp ordering
ok 112 - AT-07-06 resolves near-expiry submissions by server timestamp ordering
  ---
  duration_ms: 40.745647
  ...
# Subtest: AT-08-01 displays the active player indicator and countdown timer for all participants
ok 113 - AT-08-01 displays the active player indicator and countdown timer for all participants
  ---
  duration_ms: 70.365805
  ...
# Subtest: AT-08-02 advances turn state in realtime and updates all clients consistently
ok 114 - AT-08-02 advances turn state in realtime and updates all clients consistently
  ---
  duration_ms: 53.543211
  ...
# Subtest: AT-08-03 synchronizes reconnecting participants to the authoritative turn snapshot
ok 115 - AT-08-03 synchronizes reconnecting participants to the authoritative turn snapshot
  ---
  duration_ms: 15.010865
  ...
# Subtest: AT-08-04 replaces stale local state through resynchronization after missed updates
ok 116 - AT-08-04 replaces stale local state through resynchronization after missed updates
  ---
  duration_ms: 14.048226
  ...
# Subtest: AT-08-05 reflects paused turn policy messaging when disconnects block advancement
ok 117 - AT-08-05 reflects paused turn policy messaging when disconnects block advancement
  ---
  duration_ms: 17.238374
  ...
# Subtest: AT-08-06 allows spectator visibility of turn state while blocking gameplay interaction
ok 118 - AT-08-06 allows spectator visibility of turn state while blocking gameplay interaction
  ---
  duration_ms: 13.401844
  ...
# Subtest: AT-06-01 submit valid teammate successfully
ok 119 - AT-06-01 submit valid teammate successfully
  ---
  duration_ms: 94.193802
  ...
# Subtest: AT-06-02 reject ambiguous name until disambiguation is selected
ok 120 - AT-06-02 reject ambiguous name until disambiguation is selected
  ---
  duration_ms: 20.170556
  ...
# Subtest: AT-06-03 reject invalid input format and keep player on turn
ok 121 - AT-06-03 reject invalid input format and keep player on turn
  ---
  duration_ms: 12.84822
  ...
# Subtest: AT-06-04 reject non-teammate submission
ok 122 - AT-06-04 reject non-teammate submission
  ---
  duration_ms: 11.695676
  ...
# Subtest: AT-06-05 reject duplicate player with prior chain reference
ok 123 - AT-06-05 reject duplicate player with prior chain reference
  ---
  duration_ms: 14.987291
  ...
# Subtest: AT-06-06 block submissions when validation service is unavailable
ok 124 - AT-06-06 block submissions when validation service is unavailable
  ---
  duration_ms: 15.011724
  ...
# Subtest: AT-06-07 skip disconnected next players on turn advance
ok 125 - AT-06-07 skip disconnected next players on turn advance
  ---
  duration_ms: 13.030341
  ...
# Subtest: AT-10-01 applies timeout loss at expiry, records result, broadcasts outcome, and blocks further submissions
ok 126 - AT-10-01 applies timeout loss at expiry, records result, broadcasts outcome, and blocks further submissions
  ---
  duration_ms: 82.597445
  ...
# Subtest: AT-10-02 accepts valid submissions received before authoritative expiry
ok 127 - AT-10-02 accepts valid submissions received before authoritative expiry
  ---
  duration_ms: 38.213358
  ...
# Subtest: AT-10-03 rejects valid submissions after expiry and enforces exactly one timeout state transition
ok 128 - AT-10-03 rejects valid submissions after expiry and enforces exactly one timeout state transition
  ---
  duration_ms: 14.981971
  ...
# Subtest: AT-10-04 enforces server-authoritative timeout when client timer is desynchronized and supports resync
ok 129 - AT-10-04 enforces server-authoritative timeout when client timer is desynchronized and supports resync
  ---
  duration_ms: 14.955774
  ...
# Subtest: AT-10-05 applies timeout while active player is disconnected and blocks retroactive submissions after reconnect
ok 130 - AT-10-05 applies timeout while active player is disconnected and blocks retroactive submissions after reconnect
  ---
  duration_ms: 16.316816
  ...
# Subtest: AT-10-06 ends the match and declares a winner when timeout leaves one active participant
ok 131 - AT-10-06 ends the match and declares a winner when timeout leaves one active participant
  ---
  duration_ms: 11.807222
  ...
# Subtest: AT-10-07 ignores duplicate timeout events and keeps a single terminal timeout resolution
ok 132 - AT-10-07 ignores duplicate timeout events and keeps a single terminal timeout resolution
  ---
  duration_ms: 15.70076
  ...
# Subtest: invalid credentials return 401 with remaining-attempt metadata
ok 133 - invalid credentials return 401 with remaining-attempt metadata
  ---
  duration_ms: 65.593184
  ...
# Subtest: accounts return 423 with lockout timing once the threshold is reached
ok 134 - accounts return 423 with lockout timing once the threshold is reached
  ---
  duration_ms: 69.067253
  ...
# Subtest: POST /api/auth/login returns the documented success payload and remember-me token
ok 135 - POST /api/auth/login returns the documented success payload and remember-me token
  ---
  duration_ms: 64.353368
  ...
# Subtest: POST /api/auth/login rotates remember-me tokens on automatic sign-in
ok 136 - POST /api/auth/login rotates remember-me tokens on automatic sign-in
  ---
  duration_ms: 15.021268
  ...
# Subtest: POST /api/auth/logout terminates the active session with a 204 response
ok 137 - POST /api/auth/logout terminates the active session with a 204 response
  ---
  duration_ms: 73.78649
  ...
# Subtest: MFA-enabled accounts return 202 and complete login after a valid one-time code
ok 138 - MFA-enabled accounts return 202 and complete login after a valid one-time code
  ---
  duration_ms: 62.170254
  ...
# Subtest: invalid MFA codes remain retryable until the challenge limit is reached
ok 139 - invalid MFA codes remain retryable until the challenge limit is reached
  ---
  duration_ms: 15.249462
  ...
# Subtest: auth observability logs capture event types while redacting secrets
ok 140 - auth observability logs capture event types while redacting secrets
  ---
  duration_ms: 70.542919
  ...
# Subtest: profile-unavailable responses include required field groups and retry guidance
ok 141 - profile-unavailable responses include required field groups and retry guidance
  ---
  duration_ms: 70.063876
  ...
# Subtest: invalid remember-me tokens return a deterministic re-authentication contract
ok 142 - invalid remember-me tokens return a deterministic re-authentication contract
  ---
  duration_ms: 92.767122
  ...
# Subtest: logout invalidates remember-me tokens for subsequent automatic sign-in attempts
ok 143 - logout invalidates remember-me tokens for subsequent automatic sign-in attempts
  ---
  duration_ms: 33.902156
  ...
# Subtest: protected gameplay routes deny unauthenticated, guest, and admin access while allowing registered_user
ok 144 - protected gameplay routes deny unauthenticated, guest, and admin access while allowing registered_user
  ---
  duration_ms: 64.893674
  ...
# Subtest: protected gameplay routes return distinct validity errors for terminated, revoked, and superseded sessions
ok 145 - protected gameplay routes return distinct validity errors for terminated, revoked, and superseded sessions
  ---
  duration_ms: 55.745845
  ...
# Subtest: chain.updated event payload includes required fields from authoritative snapshot
ok 146 - chain.updated event payload includes required fields from authoritative snapshot
  ---
  duration_ms: 100.996324
  ...
# Subtest: chain resync lifecycle events include required reason and error fields
ok 147 - chain resync lifecycle events include required reason and error fields
  ---
  duration_ms: 10.907696
  ...
# Subtest: chain snapshot response includes required contract fields
ok 148 - chain snapshot response includes required contract fields
  ---
  duration_ms: 98.432815
  ...
# Subtest: chain snapshot endpoint enforces unauthorized, forbidden, and not-found contracts
ok 149 - chain snapshot endpoint enforces unauthorized, forbidden, and not-found contracts
  ---
  duration_ms: 15.561371
  ...
# Subtest: backend_service callers can inspect the active dataset for new and active match contexts
ok 150 - backend_service callers can inspect the active dataset for new and active match contexts
  ---
  duration_ms: 56.149153
  ...
# Subtest: invalid dataset-selection queries and unprivileged callers receive explicit contract errors
ok 151 - invalid dataset-selection queries and unprivileged callers receive explicit contract errors
  ---
  duration_ms: 13.818128
  ...
# Subtest: failed fetch status exposes fallback visibility and alert state
ok 152 - failed fetch status exposes fallback visibility and alert state
  ---
  duration_ms: 66.398481
  ...
# Subtest: unknown refresh runs return 404, backend_service calls need the internal secret, and unprivileged callers are rejected
ok 153 - unknown refresh runs return 404, backend_service calls need the internal secret, and unprivileged callers are rejected
  ---
  duration_ms: 23.386823
  ...
# Subtest: scheduled refresh start returns 202 Accepted and status exposes the published-run contract
ok 154 - scheduled refresh start returns 202 Accepted and status exposes the published-run contract
  ---
  duration_ms: 72.906589
  ...
# Subtest: manual recovery requests are accepted for backend_service callers and validated for cutoff mismatches
ok 155 - manual recovery requests are accepted for backend_service callers and validated for cutoff mismatches
  ---
  duration_ms: 27.129625
  ...
# Subtest: scheduled trigger rejects duplicate slot starts with a conflict response
ok 156 - scheduled trigger rejects duplicate slot starts with a conflict response
  ---
  duration_ms: 12.142786
  ...
# Subtest: dataset-refresh contract suite is discoverable
ok 157 - dataset-refresh contract suite is discoverable
  ---
  duration_ms: 1.792788
  ...
# Subtest: direct-message moderation contract exposes blocked-send audit metadata to admins only
ok 158 - direct-message moderation contract exposes blocked-send audit metadata to admins only
  ---
  duration_ms: 78.026649
  ...
# Subtest: direct-message realtime contract emits online delivery, pending-delivery, hidden-thread, and dedupe-safe payloads
ok 159 - direct-message realtime contract emits online delivery, pending-delivery, hidden-thread, and dedupe-safe payloads
  ---
  duration_ms: 86.215761
  ...
# Subtest: direct-message send contract returns the accepted message, duplicate metadata, and rate-limit headers
ok 160 - direct-message send contract returns the accepted message, duplicate metadata, and rate-limit headers
  ---
  duration_ms: 101.955649
  ...
# Subtest: direct-message send contract returns validation failures without storing a message
ok 161 - direct-message send contract returns validation failures without storing a message
  ---
  duration_ms: 15.193753
  ...
# Subtest: direct-message thread contract loads an eligible friend thread and supports local hide plus reopen
ok 162 - direct-message thread contract loads an eligible friend thread and supports local hide plus reopen
  ---
  duration_ms: 76.462391
  ...
# Subtest: direct-message thread contract rejects unauthenticated and non-friend thread access
ok 163 - direct-message thread contract rejects unauthenticated and non-friend thread access
  ---
  duration_ms: 27.803869
  ...
# Subtest: friends list returns the documented summary payload shape
ok 164 - friends list returns the documented summary payload shape
  ---
  duration_ms: 70.022961
  ...
# Subtest: friends list rejects non-registered sessions
ok 165 - friends list rejects non-registered sessions
  ---
  duration_ms: 15.815475
  ...
# Subtest: friends realtime events publish for create, accept, decline, and expiry transitions
ok 166 - friends realtime events publish for create, accept, decline, and expiry transitions
  ---
  duration_ms: 105.888517
  ...
# Subtest: friend removal returns the documented removal payload shape
ok 167 - friend removal returns the documented removal payload shape
  ---
  duration_ms: 123.22292
  ...
# Subtest: friend request create returns the documented request payload and replays idempotent retries
ok 168 - friend request create returns the documented request payload and replays idempotent retries
  ---
  duration_ms: 88.153459
  ...
# Subtest: friend request accept returns the documented friendship payload shape
ok 169 - friend request accept returns the documented friendship payload shape
  ---
  duration_ms: 82.31424
  ...
# Subtest: friend request decline returns the documented request payload shape
ok 170 - friend request decline returns the documented request payload shape
  ---
  duration_ms: 14.483046
  ...
# Subtest: friend search returns the documented result payload shape
ok 171 - friend search returns the documented result payload shape
  ---
  duration_ms: 77.316309
  ...
# Subtest: DELETE /api/guest/sessions/:guestSessionId returns 204 on success
ok 172 - DELETE /api/guest/sessions/:guestSessionId returns 204 on success
  ---
  duration_ms: 69.967559
  ...
# Subtest: terminated guest sessions cannot be reused for gameplay access
ok 173 - terminated guest sessions cannot be reused for gameplay access
  ---
  duration_ms: 14.938198
  ...
# Subtest: guest-session endpoints reject non-guest callers and mismatched guest credentials
ok 174 - guest-session endpoints reject non-guest callers and mismatched guest credentials
  ---
  duration_ms: 74.08277
  ...
# Subtest: cooldown responses always include retryAfterSeconds for guest-session creation attempts
ok 175 - cooldown responses always include retryAfterSeconds for guest-session creation attempts
  ---
  duration_ms: 13.29648
  ...
# Subtest: POST /api/guest/sessions/:guestSessionId/retry-start returns 200 on retry success
ok 176 - POST /api/guest/sessions/:guestSessionId/retry-start returns 200 on retry success
  ---
  duration_ms: 78.339249
  ...
# Subtest: POST /api/guest/sessions/:guestSessionId/retry-start returns 503 when the single retry fails
ok 177 - POST /api/guest/sessions/:guestSessionId/retry-start returns 503 when the single retry fails
  ---
  duration_ms: 19.91694
  ...
# Subtest: POST /api/guest/sessions/:guestSessionId/retry-start returns 410 after session termination or expiry
ok 178 - POST /api/guest/sessions/:guestSessionId/retry-start returns 410 after session termination or expiry
  ---
  duration_ms: 15.693057
  ...
# Subtest: POST /api/guest/sessions returns the documented 201 success payload
ok 179 - POST /api/guest/sessions returns the documented 201 success payload
  ---
  duration_ms: 65.98077
  ...
# Subtest: POST /api/guest/sessions returns the documented creation failure payload
ok 180 - POST /api/guest/sessions returns the documented creation failure payload
  ---
  duration_ms: 13.533396
  ...
# Subtest: POST /api/guest/sessions returns 429 with retryAfterSeconds when cooldown activates
ok 181 - POST /api/guest/sessions returns 429 with retryAfterSeconds when cooldown activates
  ---
  duration_ms: 14.058662
  ...
# Subtest: POST /api/guest/sessions returns the documented safe-retry state after initial start failure
ok 182 - POST /api/guest/sessions returns the documented safe-retry state after initial start failure
  ---
  duration_ms: 10.876695
  ...
# Subtest: join-match returns an accepted payload for random join requests
ok 183 - join-match returns an accepted payload for random join requests
  ---
  duration_ms: 75.891156
  ...
# Subtest: join-match returns a 400 rejected payload for invalid private lobby codes
ok 184 - join-match returns a 400 rejected payload for invalid private lobby codes
  ---
  duration_ms: 11.481067
  ...
# Subtest: join-match returns a 409 rejected payload when a target lobby is full
ok 185 - join-match returns a 409 rejected payload when a target lobby is full
  ---
  duration_ms: 22.823931
  ...
# Subtest: lobby-chat HTTP contract returns history, delivered messages, duplicate suppression, and rate-limit metadata
ok 186 - lobby-chat HTTP contract returns history, delivered messages, duplicate suppression, and rate-limit metadata
  ---
  duration_ms: 78.635146
  ...
# Subtest: lobby-chat HTTP contract rejects unauthenticated and banned history requests and returns structured validation failures
ok 187 - lobby-chat HTTP contract rejects unauthenticated and banned history requests and returns structured validation failures
  ---
  duration_ms: 15.538814
  ...
# Subtest: lobby-chat realtime publisher emits message, history, duplicate, error, and locked payloads
ok 188 - lobby-chat realtime publisher emits message, history, duplicate, error, and locked payloads
  ---
  duration_ms: 60.346404
  ...
# Subtest: lobby invite accept returns the documented join payload shape
ok 189 - lobby invite accept returns the documented join payload shape
  ---
  duration_ms: 86.777093
  ...
# Subtest: lobby invite create returns the documented invite payload shape
ok 190 - lobby invite create returns the documented invite payload shape
  ---
  duration_ms: 82.947673
  ...
# Subtest: lobby invite realtime publisher emits sent, delivered, and accepted payloads
ok 191 - lobby invite realtime publisher emits sent, delivered, and accepted payloads
  ---
  duration_ms: 89.358223
  ...
# Subtest: lobby invite realtime publisher emits join_failed payloads for retryable realtime failures
ok 192 - lobby invite realtime publisher emits join_failed payloads for retryable realtime failures
  ---
  duration_ms: 26.215318
  ...
# Subtest: POST /api/matches/:matchId/powerups/activations finalizes consumed outcomes and GET inventory reflects the decrement
ok 193 - POST /api/matches/:matchId/powerups/activations finalizes consumed outcomes and GET inventory reflects the decrement
  ---
  duration_ms: 81.308633
  ...
# Subtest: powerup routes deny admin, non-participant, inactive-session, and unauthenticated access
ok 194 - powerup routes deny admin, non-participant, inactive-session, and unauthenticated access
  ---
  duration_ms: 15.332549
  ...
# Subtest: powerup routes accept canonical participant ids and reject spoofed participant headers
ok 195 - powerup routes accept canonical participant ids and reject spoofed participant headers
  ---
  duration_ms: 13.163615
  ...
# Subtest: powerup bootstrap maps private-lobby selected loadout ids into in-match powerup availability
ok 196 - powerup bootstrap maps private-lobby selected loadout ids into in-match powerup availability
  ---
  duration_ms: 16.848793
  ...
# Subtest: activation returns rejected_no_uses when the selected powerup is exhausted and inventory remains unchanged
ok 197 - activation returns rejected_no_uses when the selected powerup is exhausted and inventory remains unchanged
  ---
  duration_ms: 87.301028
  ...
# Subtest: activation returns rejected_apply_validation when apply-time validation fails and inventory remains unchanged
ok 198 - activation returns rejected_apply_validation when apply-time validation fails and inventory remains unchanged
  ---
  duration_ms: 14.580887
  ...
# Subtest: rolled_back_after_failure response includes unchanged inventory and emits rollback realtime payload
ok 199 - rolled_back_after_failure response includes unchanged inventory and emits rollback realtime payload
  ---
  duration_ms: 88.443715
  ...
# Subtest: duplicate activationRequestId replay reuses the original consumed outcome without a second decrement
ok 200 - duplicate activationRequestId replay reuses the original consumed outcome without a second decrement
  ---
  duration_ms: 37.073496
  ...
# Subtest: GET /api/matchmaking/operational-summary returns quality and operational fields for admins
ok 201 - GET /api/matchmaking/operational-summary returns quality and operational fields for admins
  ---
  duration_ms: 80.555957
  ...
# Subtest: GET /api/matchmaking/policy-profile returns the documented policy profile for admins
ok 202 - GET /api/matchmaking/policy-profile returns the documented policy profile for admins
  ---
  duration_ms: 55.692298
  ...
# Subtest: GET /api/matchmaking/requests/:requestId returns lifecycle fields for queued requests
ok 203 - GET /api/matchmaking/requests/:requestId returns lifecycle fields for queued requests
  ---
  duration_ms: 75.033908
  ...
# Subtest: GET /api/matchmaking/requests/:requestId returns match metadata and permits admin reads
ok 204 - GET /api/matchmaking/requests/:requestId returns match metadata and permits admin reads
  ---
  duration_ms: 15.290006
  ...
# Subtest: POST /api/matchmaking/requests returns the canonical active request for a duplicate submission
ok 205 - POST /api/matchmaking/requests returns the canonical active request for a duplicate submission
  ---
  duration_ms: 71.417628
  ...
# Subtest: POST /api/matchmaking/requests accepts guest-user sessions
ok 206 - POST /api/matchmaking/requests accepts guest-user sessions
  ---
  duration_ms: 19.466276
  ...
# Subtest: POST /api/matchmaking/requests returns the documented outage payload when matchmaking is unavailable
ok 207 - POST /api/matchmaking/requests returns the documented outage payload when matchmaking is unavailable
  ---
  duration_ms: 11.470999
  ...
# Subtest: POST /api/matchmaking/requests/:requestId/retry accepts eligible outage requests
ok 208 - POST /api/matchmaking/requests/:requestId/retry accepts eligible outage requests
  ---
  duration_ms: 76.730943
  ...
# Subtest: POST /api/matchmaking/requests/:requestId/retry returns 410 after the retry window closes
ok 209 - POST /api/matchmaking/requests/:requestId/retry returns 410 after the retry window closes
  ---
  duration_ms: 14.476577
  ...
# Subtest: non-admin callers cannot read admin-only matchmaking endpoints
ok 210 - non-admin callers cannot read admin-only matchmaking endpoints
  ---
  duration_ms: 60.804242
  ...
# Subtest: players cannot read another player request status
ok 211 - players cannot read another player request status
  ---
  duration_ms: 25.91114
  ...
# Subtest: service recovery publishes retry-prompt events with the required payload fields
ok 212 - service recovery publishes retry-prompt events with the required payload fields
  ---
  duration_ms: 70.896493
  ...
# Subtest: capacity-controlled throttling returns the documented response schema
ok 213 - capacity-controlled throttling returns the documented response schema
  ---
  duration_ms: 66.006465
  ...
# Subtest: batch status reports isolated identity conflicts while unaffected relationships remain queryable
ok 214 - batch status reports isolated identity conflicts while unaffected relationships remain queryable
  ---
  duration_ms: 77.850396
  ...
# Subtest: batch submission accepts valid records and exposes validation-safe query results once query-ready
ok 215 - batch submission accepts valid records and exposes validation-safe query results once query-ready
  ---
  duration_ms: 78.740161
  ...
# Subtest: failed relationship writes stay operator-visible and can be retried to completion
ok 216 - failed relationship writes stay operator-visible and can be retried to completion
  ---
  duration_ms: 73.450046
  ...
# Subtest: lagged batches expose last-query-ready status until indexing catch-up completes
ok 217 - lagged batches expose last-query-ready status until indexing catch-up completes
  ---
  duration_ms: 30.384091
  ...
# Subtest: GET /api/matches/:matchId/pre-match/powerups returns participant-scoped selection state for registered and guest actors
ok 218 - GET /api/matches/:matchId/pre-match/powerups returns participant-scoped selection state for registered and guest actors
  ---
  duration_ms: 54.953778
  ...
# Subtest: PUT /api/matches/:matchId/pre-match/powerups/loadout confirms valid, intentional-empty, and replacement saves
ok 219 - PUT /api/matches/:matchId/pre-match/powerups/loadout confirms valid, intentional-empty, and replacement saves
  ---
  duration_ms: 39.510418
  ...
# Subtest: pre-match powerup routes deny admin, non-participant, inactive-session, and unauthenticated access
ok 220 - pre-match powerup routes deny admin, non-participant, inactive-session, and unauthenticated access
  ---
  duration_ms: 13.57556
  ...
# Subtest: PUT loadout returns over_limit when the candidate selection exceeds the configured limit
ok 221 - PUT loadout returns over_limit when the candidate selection exceeds the configured limit
  ---
  duration_ms: 81.525591
  ...
# Subtest: PUT loadout returns contains_mode_ineligible when validation detects unavailable powerups at confirmation time
ok 222 - PUT loadout returns contains_mode_ineligible when validation detects unavailable powerups at confirmation time
  ---
  duration_ms: 18.972601
  ...
# Subtest: GET and PUT return selection-data-unavailable semantics when current option data is unavailable
ok 223 - GET and PUT return selection-data-unavailable semantics when current option data is unavailable
  ---
  duration_ms: 12.803915
  ...
# Subtest: PUT loadout returns manual_retry_required after one automatic retry when transient persistence failure remains unresolved
ok 224 - PUT loadout returns manual_retry_required after one automatic retry when transient persistence failure remains unresolved
  ---
  duration_ms: 81.945144
  ...
# Subtest: PUT loadout returns setup_window_locked when setup is no longer open for save/retry
ok 225 - PUT loadout returns setup_window_locked when setup is no longer open for save/retry
  ---
  duration_ms: 16.432092
  ...
# Subtest: private-lobby close returns 204 with an empty body
ok 226 - private-lobby close returns 204 with an empty body
  ---
  duration_ms: 74.252941
  ...
# Subtest: private-lobby connect returns the documented active-lobby payload
ok 227 - private-lobby connect returns the documented active-lobby payload
  ---
  duration_ms: 87.076158
  ...
# Subtest: private-lobby creation returns the documented invite-only payload shape
ok 228 - private-lobby creation returns the documented invite-only payload shape
  ---
  duration_ms: 64.84564
  ...
# Subtest: private-lobby realtime events follow the documented payload contracts
ok 229 - private-lobby realtime events follow the documented payload contracts
  ---
  duration_ms: 91.445836
  ...
# Subtest: invite regeneration returns the documented replacement invite payload
ok 230 - invite regeneration returns the documented replacement invite payload
  ---
  duration_ms: 86.7828
  ...
# Subtest: private-lobby invite join returns the documented lobby snapshot payload
ok 231 - private-lobby invite join returns the documented lobby snapshot payload
  ---
  duration_ms: 87.303296
  ...
# Subtest: private-lobby loadout allows duplicate powerups, enforces slot limit, and locks after match start
ok 232 - private-lobby loadout allows duplicate powerups, enforces slot limit, and locks after match start
  ---
  duration_ms: 87.046555
  ...
# Subtest: participant removal returns 204 with an empty body after host moderation
ok 233 - participant removal returns 204 with an empty body after host moderation
  ---
  duration_ms: 78.988371
  ...
# Subtest: private-lobby start-match returns a started lobby payload for the host
ok 234 - private-lobby start-match returns a started lobby payload for the host
  ---
  duration_ms: 87.954461
  ...
# Subtest: private-lobby state returns the latest roster snapshot for the host participant
ok 235 - private-lobby state returns the latest roster snapshot for the host participant
  ---
  duration_ms: 78.859578
  ...
# Subtest: registered profile summary and history follow the documented success contract
ok 236 - registered profile summary and history follow the documented success contract
  ---
  duration_ms: 56.155159
  ...
# Subtest: guest profile summary succeeds while guest full-history requests are forbidden
ok 237 - guest profile summary succeeds while guest full-history requests are forbidden
  ---
  duration_ms: 12.256673
  ...
# Subtest: partial, unavailable, invalid-session, and post-expiry refresh responses match the documented contract
ok 238 - partial, unavailable, invalid-session, and post-expiry refresh responses match the documented contract
  ---
  duration_ms: 18.36587
  ...
# Subtest: public-lobby create returns an assignment payload and makes the lobby discoverable to future joins
ok 239 - public-lobby create returns an assignment payload and makes the lobby discoverable to future joins
  ---
  duration_ms: 75.08964
  ...
# Subtest: public-lobby state returns the latest participant list for an assigned player and validates participant identity
ok 240 - public-lobby state returns the latest participant list for an assigned player and validates participant identity
  ---
  duration_ms: 21.28504
  ...
# Subtest: public-lobby participants can leave their assigned lobby and release capacity for the remaining players
ok 241 - public-lobby participants can leave their assigned lobby and release capacity for the remaining players
  ---
  duration_ms: 20.530847
  ...
# Subtest: public-lobby create returns the documented error payload when creation fails unexpectedly
ok 242 - public-lobby create returns the documented error payload when creation fails unexpectedly
  ---
  duration_ms: 19.187509
  ...
# Subtest: public-lobby join returns the documented assignment payload for a compatible lobby
ok 243 - public-lobby join returns the documented assignment payload for a compatible lobby
  ---
  duration_ms: 76.219906
  ...
# Subtest: public-lobby join returns the documented no-lobby payload when matchmaking has no compatible lobby
ok 244 - public-lobby join returns the documented no-lobby payload when matchmaking has no compatible lobby
  ---
  duration_ms: 14.760357
  ...
# Subtest: public-lobby join publishes assigned and state-sync events with the documented payload shape
ok 245 - public-lobby join publishes assigned and state-sync events with the documented payload shape
  ---
  duration_ms: 83.465505
  ...
# Subtest: public-lobby join publishes documented no-lobby and connection-failed events for retry flows
ok 246 - public-lobby join publishes documented no-lobby and connection-failed events for retry flows
  ---
  duration_ms: 33.726011
  ...
# Subtest: successful join publishes match.join.accepted followed by match.state.sync
ok 247 - successful join publishes match.join.accepted followed by match.state.sync
  ---
  duration_ms: 91.689202
  ...
# Subtest: rejected join publishes match.join.rejected with reason and message
ok 248 - rejected join publishes match.join.rejected with reason and message
  ---
  duration_ms: 12.248095
  ...
# Subtest: creation failures return a 503 ACCOUNT_CREATION_FAILED response
ok 249 - creation failures return a 503 ACCOUNT_CREATION_FAILED response
  ---
  duration_ms: 77.711754
  ...
# Subtest: identical registration replays return 200 with the original account outcome
ok 250 - identical registration replays return 200 with the original account outcome
  ---
  duration_ms: 73.708695
  ...
# Subtest: POST /api/players/register returns the documented 201 success payload
ok 251 - POST /api/players/register returns the documented 201 success payload
  ---
  duration_ms: 73.519543
  ...
# Subtest: the fifth failed submission triggers a 429 response with retry guidance
ok 252 - the fifth failed submission triggers a 429 response with retry guidance
  ---
  duration_ms: 82.420054
  ...
# Subtest: validation payloads classify each failure into a stable category
ok 253 - validation payloads classify each failure into a stable category
  ---
  duration_ms: 77.313278
  ...
# Subtest: validation failures return field-specific details with 400 and 409 responses
ok 254 - validation failures return field-specific details with 400 and 409 responses
  ---
  duration_ms: 93.448282
  ...
# Subtest: spectate invite accept returns the documented spectator join payload shape
ok 255 - spectate invite accept returns the documented spectator join payload shape
  ---
  duration_ms: 94.034818
  ...
# Subtest: spectate invite create returns the documented invite payload shape
ok 256 - spectate invite create returns the documented invite payload shape
  ---
  duration_ms: 86.09012
  ...
# Subtest: spectate invite realtime publisher emits sent and accepted payloads
ok 257 - spectate invite realtime publisher emits sent and accepted payloads
  ---
  duration_ms: 81.43147
  ...
# Subtest: spectate invite realtime publisher emits join_failed payloads for retryable realtime failures
ok 258 - spectate invite realtime publisher emits join_failed payloads for retryable realtime failures
  ---
  duration_ms: 18.217274
  ...
# Subtest: timeout realtime contract publishes timer.resync and timeout.resolved payloads with deterministic shape
ok 259 - timeout realtime contract publishes timer.resync and timeout.resolved payloads with deterministic shape
  ---
  duration_ms: 86.577946
  ...
# Subtest: POST /api/matches/:matchId/timeout returns timeout result payload with required contract fields
ok 260 - POST /api/matches/:matchId/timeout returns timeout result payload with required contract fields
  ---
  duration_ms: 80.581086
  ...
# Subtest: POST /api/matches/:matchId/timeout returns 409 while the authoritative timer is still running
ok 261 - POST /api/matches/:matchId/timeout returns 409 while the authoritative timer is still running
  ---
  duration_ms: 18.310167
  ...
# Subtest: resolve-ambiguity endpoint accepts candidate selection and finalizes submission
ok 262 - resolve-ambiguity endpoint accepts candidate selection and finalizes submission
  ---
  duration_ms: 113.391881
  ...
# Subtest: resolve-ambiguity endpoint rejects empty candidate identifiers
ok 263 - resolve-ambiguity endpoint rejects empty candidate identifiers
  ---
  duration_ms: 21.102831
  ...
# Subtest: turn guess realtime events include accepted, rejected, pending, rate-limited, and timer tick payloads
ok 264 - turn guess realtime events include accepted, rejected, pending, rate-limited, and timer tick payloads
  ---
  duration_ms: 805.298136
  ...
# Subtest: guess endpoint returns accepted/rejected payloads with required contract fields
ok 265 - guess endpoint returns accepted/rejected payloads with required contract fields
  ---
  duration_ms: 126.766155
  ...
# Subtest: guess endpoint returns 429 rate-limit payload with cooldown metadata
ok 266 - guess endpoint returns 429 rate-limit payload with cooldown metadata
  ---
  duration_ms: 28.81266
  ...
# Subtest: guess endpoint enforces inputText requirement
ok 267 - guess endpoint enforces inputText requirement
  ---
  duration_ms: 27.616674
  ...
# Subtest: accepted submissions publish validation, turn state, and turn advance realtime events
ok 268 - accepted submissions publish validation, turn state, and turn advance realtime events
  ---
  duration_ms: 100.998299
  ...
# Subtest: rejected submissions publish only submission_validation_result
ok 269 - rejected submissions publish only submission_validation_result
  ---
  duration_ms: 16.567426
  ...
# Subtest: turn-state realtime events include authoritative state and pause payload fields
ok 270 - turn-state realtime events include authoritative state and pause payload fields
  ---
  duration_ms: 115.363027
  ...
# Subtest: turn-state realtime events include desync and resync-failed payload fields
ok 271 - turn-state realtime events include desync and resync-failed payload fields
  ---
  duration_ms: 10.193275
  ...
# Subtest: turn-state snapshot returns required contract fields for active participants
ok 272 - turn-state snapshot returns required contract fields for active participants
  ---
  duration_ms: 57.253986
  ...
# Subtest: turn-state snapshot returns 503 unavailable payload when snapshot access is blocked
ok 273 - turn-state snapshot returns 503 unavailable payload when snapshot access is blocked
  ---
  duration_ms: 16.764817
  ...
# Subtest: submit endpoint returns 202 accepted payload with evidence and turn advancement fields
ok 274 - submit endpoint returns 202 accepted payload with evidence and turn advancement fields
  ---
  duration_ms: 97.52986
  ...
# Subtest: submit endpoint returns 409 rejected payload for invalid text format
ok 275 - submit endpoint returns 409 rejected payload for invalid text format
  ---
  duration_ms: 22.611799
  ...
# Subtest: submit endpoint returns 503 unavailable payload while validation dependency is down
ok 276 - submit endpoint returns 503 unavailable payload while validation dependency is down
  ---
  duration_ms: 14.842331
  ...
# Subtest: UC-32 active challenge state returns owner-scoped chain data and blocks non-owner access
ok 277 - UC-32 active challenge state returns owner-scoped chain data and blocks non-owner access
  ---
  duration_ms: 78.710363
  ...
# Subtest: UC-32 accepted submissions return progressed chain state for the practice owner
ok 278 - UC-32 accepted submissions return progressed chain state for the practice owner
  ---
  duration_ms: 88.388155
  ...
# Subtest: UC-32 invalid teammate submissions preserve progress and provide corrective guidance
ok 279 - UC-32 invalid teammate submissions preserve progress and provide corrective guidance
  ---
  duration_ms: 82.992168
  ...
# Subtest: UC-32 unrecognized player submissions return recognition guidance without mutating progress
ok 280 - UC-32 unrecognized player submissions return recognition guidance without mutating progress
  ---
  duration_ms: 97.874397
  ...
# Subtest: UC-32 dependency-unavailable submissions recover automatically when authoritative validation returns before the boundary
ok 281 - UC-32 dependency-unavailable submissions recover automatically when authoritative validation returns before the boundary
  ---
  duration_ms: 86.54718
  ...
# Subtest: UC-32 dependency-unavailable submissions finalize at the retry-window boundary without mutating practice state
ok 282 - UC-32 dependency-unavailable submissions finalize at the retry-window boundary without mutating practice state
  ---
  duration_ms: 18.57041
  ...
# Subtest: connection-state feedback events include explicit sync-loss semantics
ok 283 - connection-state feedback events include explicit sync-loss semantics
  ---
  duration_ms: 6.460639
  ...
# Subtest: resync snapshots and connection-state feedback expose contract-required fields
ok 284 - resync snapshots and connection-state feedback expose contract-required fields
  ---
  duration_ms: 7.070534
  ...
# Subtest: sync diagnostics and incidents endpoints return the documented payload fields
ok 285 - sync diagnostics and incidents endpoints return the documented payload fields
  ---
  duration_ms: 11.432143
  ...
# Subtest: sync diagnostics and incidents reject unauthorized or forbidden requests
ok 286 - sync diagnostics and incidents reject unauthorized or forbidden requests
  ---
  duration_ms: 14.907962
  ...
# Subtest: sync channel registration rejects non-participants
ok 287 - sync channel registration rejects non-participants
  ---
  duration_ms: 1.660881
  ...
# Subtest: turn_changed and timer_updated events expose the required contract fields
ok 288 - turn_changed and timer_updated events expose the required contract fields
  ---
  duration_ms: 6.66447
  ...
# Subtest: registered and guest participants can submit actions while admin-only audit review stays restricted
ok 289 - registered and guest participants can submit actions while admin-only audit review stays restricted
  ---
  duration_ms: 85.593501
  ...
# Subtest: resync responses include the authoritative snapshot and in-sync status fields
ok 290 - resync responses include the authoritative snapshot and in-sync status fields
  ---
  duration_ms: 91.892375
  ...
# Subtest: accepted action responses expose authoritative broadcast completion
ok 291 - accepted action responses expose authoritative broadcast completion
  ---
  duration_ms: 73.625542
  ...
# Subtest: invalid action rejections include explicit guidance and stable no-partial-update fields
ok 292 - invalid action rejections include explicit guidance and stable no-partial-update fields
  ---
  duration_ms: 71.408279
  ...
# Subtest: replayed duplicate actions return rejected_replay inside the fixed replay window
ok 293 - replayed duplicate actions return rejected_replay inside the fixed replay window
  ---
  duration_ms: 89.0953
  ...
# Subtest: suspicious audit summary and feed expose threshold and record metadata
ok 294 - suspicious audit summary and feed expose threshold and record metadata
  ---
  duration_ms: 85.863975
  ...
# Subtest: validate-teammate resolve contract finalizes an ambiguous submission after candidate selection
ok 295 - validate-teammate resolve contract finalizes an ambiguous submission after candidate selection
  ---
  duration_ms: 115.450992
  ...
# Subtest: validate-teammate resolve contract rejects invalid candidate selections with stable error fields
ok 296 - validate-teammate resolve contract rejects invalid candidate selections with stable error fields
  ---
  duration_ms: 16.749479
  ...
# Subtest: validate-teammate contract returns accepted payload with evidence metadata
ok 297 - validate-teammate contract returns accepted payload with evidence metadata
  ---
  duration_ms: 108.616019
  ...
# Subtest: validate-teammate contract returns unsupported league rejection without mutating state
ok 298 - validate-teammate contract returns unsupported league rejection without mutating state
  ---
  duration_ms: 18.696166
  ...
# Subtest: validate-teammate contract returns 429 with retry guidance after repeated submissions
ok 299 - validate-teammate contract returns 429 with retry guidance after repeated submissions
  ---
  duration_ms: 25.895999
  ...
# Subtest: validation events contract publishes accepted result with evidence summary exactly once
ok 300 - validation events contract publishes accepted result with evidence summary exactly once
  ---
  duration_ms: 117.696398
  ...
# Subtest: validation events contract publishes rate-limited payload with retry metadata
ok 301 - validation events contract publishes rate-limited payload with retry metadata
  ---
  duration_ms: 21.758925
  ...
# Subtest: a second successful login replaces the previous session and invalidates its gameplay access
ok 302 - a second successful login replaces the previous session and invalidates its gameplay access
  ---
  duration_ms: 81.153864
  ...
# Subtest: login succeeds again after the lockout window has elapsed
ok 303 - login succeeds again after the lockout window has elapsed
  ---
  duration_ms: 86.129076
  ...
# Subtest: invalid credentials trigger a 15-minute lockout after the tenth failure
ok 304 - invalid credentials trigger a 15-minute lockout after the tenth failure
  ---
  duration_ms: 77.918974
  ...
# Subtest: valid login creates an active registered-user session and clears failure state
ok 305 - valid login creates an active registered-user session and clears failure state
  ---
  duration_ms: 68.173114
  ...
# Subtest: invalid MFA submissions do not increment password lockout counters and a fresh challenge can still succeed
ok 306 - invalid MFA submissions do not increment password lockout counters and a fresh challenge can still succeed
  ---
  duration_ms: 81.543336
  ...
# Subtest: auth event emission covers security flows and redacts sensitive values
ok 307 - auth event emission covers security flows and redacts sensitive values
  ---
  duration_ms: 92.652262
  ...
# Subtest: login can be retried successfully after profile data is restored
ok 308 - login can be retried successfully after profile data is restored
  ---
  duration_ms: 73.336133
  ...
# Subtest: remember-me automatic sign-in rotates tokens and active sessions persist through inactivity
ok 309 - remember-me automatic sign-in rotates tokens and active sessions persist through inactivity
  ---
  duration_ms: 66.76974
  ...
# Subtest: expired remember-me tokens are rejected and require credentials again
ok 310 - expired remember-me tokens are rejected and require credentials again
  ---
  duration_ms: 91.899066
  ...
# Subtest: protected gameplay denies unauthenticated and guest sessions
ok 311 - protected gameplay denies unauthenticated and guest sessions
  ---
  duration_ms: 61.812334
  ...
# Subtest: server-authoritative session validation denies superseded and revoked sessions
ok 312 - server-authoritative session validation denies superseded and revoked sessions
  ---
  duration_ms: 79.987576
  ...
# Subtest: valid submissions publish one chain.updated event with ordered snapshot payload
ok 313 - valid submissions publish one chain.updated event with ordered snapshot payload
  ---
  duration_ms: 117.89545
  ...
# Subtest: resync failures publish chain.resync_required followed by chain.resync_failed for the same match
ok 314 - resync failures publish chain.resync_required followed by chain.resync_failed for the same match
  ---
  duration_ms: 12.099494
  ...
# Subtest: chain snapshot returns authoritative ordered entries and includes accepted submission metadata
ok 315 - chain snapshot returns authoritative ordered entries and includes accepted submission metadata
  ---
  duration_ms: 123.37645
  ...
# Subtest: chain snapshot with resync request context emits chain.resync_required realtime events
ok 316 - chain snapshot with resync request context emits chain.resync_required realtime events
  ---
  duration_ms: 25.479631
  ...
# Subtest: fetch retry exhaustion keeps the last known good dataset active and raises an alert
ok 317 - fetch retry exhaustion keeps the last known good dataset active and raises an alert
  ---
  duration_ms: 73.006241
  ...
# Subtest: malformed source records fail the run before publication and preserve the prior dataset
ok 318 - malformed source records fail the run before publication and preserve the prior dataset
  ---
  duration_ms: 15.099133
  ...
# Subtest: integrity-blocked candidates are not published and the previous dataset remains authoritative
ok 319 - integrity-blocked candidates are not published and the previous dataset remains authoritative
  ---
  duration_ms: 25.633698
  ...
# Subtest: dataset-refresh integration suite is discoverable
ok 320 - dataset-refresh integration suite is discoverable
  ---
  duration_ms: 4.689813
  ...
# Subtest: file-backed SQLite keeps active dataset and refresh-run records across app recreation
ok 321 - file-backed SQLite keeps active dataset and refresh-run records across app recreation
  ---
  duration_ms: 122.888338
  ...
# Subtest: existing matches keep their bound version while new matches adopt the newly published dataset
ok 322 - existing matches keep their bound version while new matches adopt the newly published dataset
  ---
  duration_ms: 88.076731
  ...
# Subtest: successful publication includes only changes eligible at refresh start and makes the new dataset authoritative
ok 323 - successful publication includes only changes eligible at refresh start and makes the new dataset authoritative
  ---
  duration_ms: 105.589719
  ...
# Subtest: no-change runs complete successfully without creating a replacement dataset version
ok 324 - no-change runs complete successfully without creating a replacement dataset version
  ---
  duration_ms: 14.012818
  ...
# Subtest: direct-message inbox only returns pending offline messages
ok 325 - direct-message inbox only returns pending offline messages
  ---
  duration_ms: 85.719401
  ...
# Subtest: direct-message flow treats stale active sessions as offline for delivery state
ok 326 - direct-message flow treats stale active sessions as offline for delivery state
  ---
  duration_ms: 13.082309
  ...
# Subtest: direct-message flow stores online sends and presents offline messages after reconnect
ok 327 - direct-message flow stores online sends and presents offline messages after reconnect
  ---
  duration_ms: 20.12748
  ...
# Subtest: direct-message flow keeps write-path sends available during history outages and rolls back storage failures safely
ok 328 - direct-message flow keeps write-path sends available during history outages and rolls back storage failures safely
  ---
  duration_ms: 34.678033
  ...
# Subtest: direct-message timing samples stay within SC-001, SC-002, and SC-003 thresholds
ok 329 - direct-message timing samples stay within SC-001, SC-002, and SC-003 thresholds
  ---
  duration_ms: 87.51605
  ...
# Subtest: direct-message retention purges expired threads and supports earlier removal
ok 330 - direct-message retention purges expired threads and supports earlier removal
  ---
  duration_ms: 102.614343
  ...
# Subtest: friends list responds within the two-second latency budget
ok 331 - friends list responds within the two-second latency budget
  ---
  duration_ms: 66.980844
  ...
# Subtest: registered users can load friends with online and offline presence plus an empty request inbox
ok 332 - registered users can load friends with online and offline presence plus an empty request inbox
  ---
  duration_ms: 96.987755
  ...
# Subtest: friends with stale active sessions are reported as offline
ok 333 - friends with stale active sessions are reported as offline
  ---
  duration_ms: 13.148175
  ...
# Subtest: removing a friend updates both lists and repeat removals return not-friends
ok 334 - removing a friend updates both lists and repeat removals return not-friends
  ---
  duration_ms: 116.886975
  ...
# Subtest: sending and accepting a friend request adds both users to each others lists
ok 335 - sending and accepting a friend request adds both users to each others lists
  ---
  duration_ms: 101.93902
  ...
# Subtest: friend request retries replay with the same key and reject duplicate pending requests otherwise
ok 336 - friend request retries replay with the same key and reject duplicate pending requests otherwise
  ---
  duration_ms: 91.993037
  ...
# Subtest: friends request validation surfaces user-not-found, already-friends, and self-add errors
ok 337 - friends request validation surfaces user-not-found, already-friends, and self-add errors
  ---
  duration_ms: 87.868023
  ...
# Subtest: declined and expired requests do not create friendships and expired pairs can resend
ok 338 - declined and expired requests do not create friendships and expired pairs can resend
  ---
  duration_ms: 97.701287
  ...
# Subtest: friend request creation responds within the five-second delivery budget
ok 339 - friend request creation responds within the five-second delivery budget
  ---
  duration_ms: 76.690994
  ...
# Subtest: friends service failures return a retryable unavailable response
ok 340 - friends service failures return a retryable unavailable response
  ---
  duration_ms: 64.716445
  ...
# Subtest: AT-02-01 starts a guest session, enters gameplay, and exits cleanly
ok 341 - AT-02-01 starts a guest session, enters gameplay, and exits cleanly
  ---
  duration_ms: 65.014625
  ...
# Subtest: AT-02-02 creation failure returns a retryable error and creates no gameplay state
ok 342 - AT-02-02 creation failure returns a retryable error and creates no gameplay state
  ---
  duration_ms: 74.833751
  ...
# Subtest: AT-02-03 initial game start failure returns safe retry state and cleans partial game state
ok 343 - AT-02-03 initial game start failure returns safe retry state and cleans partial game state
  ---
  duration_ms: 71.843273
  ...
# Subtest: AT-02-04 retry succeeds within the guest retry window
ok 344 - AT-02-04 retry succeeds within the guest retry window
  ---
  duration_ms: 77.496324
  ...
# Subtest: AT-02-05 exit terminates the guest session and requires a new start before gameplay reuse
ok 345 - AT-02-05 exit terminates the guest session and requires a new start before gameplay reuse
  ---
  duration_ms: 75.396418
  ...
# Subtest: guest sessions can enter ranked mode and expose all enabled gameplay modes
ok 346 - guest sessions can enter ranked mode and expose all enabled gameplay modes
  ---
  duration_ms: 67.588335
  ...
# Subtest: guest multiplayer entry records server-authoritative and deterministic resync metadata
ok 347 - guest multiplayer entry records server-authoritative and deterministic resync metadata
  ---
  duration_ms: 78.753219
  ...
# Subtest: active guest sessions remain valid across long idle periods until explicit exit
ok 348 - active guest sessions remain valid across long idle periods until explicit exit
  ---
  duration_ms: 67.676245
  ...
# Subtest: guest flow emits create-failed, cooldown, retry-expired, and reuse-attempt events without secrets
ok 349 - guest flow emits create-failed, cooldown, retry-expired, and reuse-attempt events without secrets
  ---
  duration_ms: 79.535316
  ...
# Subtest: cooldown blocks guest-session creation until expiry and then allows a new start immediately
ok 350 - cooldown blocks guest-session creation until expiry and then allows a new start immediately
  ---
  duration_ms: 72.083039
  ...
# Subtest: safe retry state is prepared within five seconds after initial game-start failure detection
ok 351 - safe retry state is prepared within five seconds after initial game-start failure detection
  ---
  duration_ms: 72.276123
  ...
# Subtest: join flow rejects invalid private codes, full lobbies, timeout, and late join disallowed outcomes
ok 352 - join flow rejects invalid private codes, full lobbies, timeout, and late join disallowed outcomes
  ---
  duration_ms: 85.142913
  ...
# Subtest: join flow returns connection_failed when realtime setup fails and preserves no duplicate slot assignment
ok 353 - join flow returns connection_failed when realtime setup fails and preserves no duplicate slot assignment
  ---
  duration_ms: 21.432771
  ...
# Subtest: join flow rejects duplicate client session ids when payloads conflict
ok 354 - join flow rejects duplicate client session ids when payloads conflict
  ---
  duration_ms: 15.459154
  ...
# Subtest: join metrics stay within SC-001..SC-004 thresholds for success, failures, and duplicate submissions
ok 355 - join metrics stay within SC-001..SC-004 thresholds for success, failures, and duplicate submissions
  ---
  duration_ms: 84.457866
  ...
# Subtest: private join accepts a valid lobby code and returns synchronized placement for guest players
ok 356 - private join accepts a valid lobby code and returns synchronized placement for guest players
  ---
  duration_ms: 78.402473
  ...
# Subtest: random join assigns exactly one slot and replays the same accepted response for duplicate submissions
ok 357 - random join assigns exactly one slot and replays the same accepted response for duplicate submissions
  ---
  duration_ms: 83.988928
  ...
# Subtest: moderation blocks configured content, records audits, and preserves empty history
ok 358 - moderation blocks configured content, records audits, and preserves empty history
  ---
  duration_ms: 75.123222
  ...
# Subtest: disconnect queues one resend and reconnect delivers at most one message
ok 359 - disconnect queues one resend and reconnect delivers at most one message
  ---
  duration_ms: 18.076046
  ...
# Subtest: muted participants can read but not send, while banned participants can do neither
ok 360 - muted participants can read but not send, while banned participants can do neither
  ---
  duration_ms: 19.213678
  ...
# Subtest: history dependency failures surface retryable unavailable responses
ok 361 - history dependency failures surface retryable unavailable responses
  ---
  duration_ms: 11.125081
  ...
# Subtest: delivery samples remain under 1 second and preserve server-authored ordering
ok 362 - delivery samples remain under 1 second and preserve server-authored ordering
  ---
  duration_ms: 87.891681
  ...
# Subtest: late-join history reads return the most recent 50 messages within 2 seconds
ok 363 - late-join history reads return the most recent 50 messages within 2 seconds
  ---
  duration_ms: 151.088652
  ...
# Subtest: accepted invites add the friend to the lobby and remain idempotent on repeat acceptance
ok 364 - accepted invites add the friend to the lobby and remain idempotent on repeat acceptance
  ---
  duration_ms: 96.449132
  ...
# Subtest: invite acceptance is rejected when the lobby is already full
ok 365 - invite acceptance is rejected when the lobby is already full
  ---
  duration_ms: 16.236477
  ...
# Subtest: invite acceptance opens spectator mode when a live lobby no longer accepts additional players
ok 366 - invite acceptance opens spectator mode when a live lobby no longer accepts additional players
  ---
  duration_ms: 14.797107
  ...
# Subtest: realtime join failures preserve the reservation window so the invitee can retry successfully
ok 367 - realtime join failures preserve the reservation window so the invitee can retry successfully
  ---
  duration_ms: 16.359509
  ...
# Subtest: hosts can list friends with presence and send online/offline invites with deterministic statuses
ok 368 - hosts can list friends with presence and send online/offline invites with deterministic statuses
  ---
  duration_ms: 90.534593
  ...
# Subtest: delivery failures are retryable without creating duplicate invite records
ok 369 - delivery failures are retryable without creating duplicate invite records
  ---
  duration_ms: 17.781629
  ...
# Subtest: invited friends can read their actionable private-lobby invite inbox without refreshing lobby state manually
ok 370 - invited friends can read their actionable private-lobby invite inbox without refreshing lobby state manually
  ---
  duration_ms: 17.035447
  ...
# Subtest: friend presence dependency failures surface as retryable errors and succeed on retry
ok 371 - friend presence dependency failures surface as retryable errors and succeed on retry
  ---
  duration_ms: 87.725925
  ...
# Subtest: friend list dependency failures surface a retryable error and recover cleanly
ok 372 - friend list dependency failures surface a retryable error and recover cleanly
  ---
  duration_ms: 14.855761
  ...
# Subtest: lobby invite create and accept complete within the documented UC-19 thresholds
ok 373 - lobby invite create and accept complete within the documented UC-19 thresholds
  ---
  duration_ms: 98.835957
  ...
# Subtest: private-lobby powerups publish actor usernames for skip, list teams, block, add time, and speed up
ok 374 - private-lobby powerups publish actor usernames for skip, list teams, block, add time, and speed up
  ---
  duration_ms: 164.372065
  ...
# Subtest: at least 95% of consumed events dispatch within 2s and 100% within 5s under deterministic in-memory conditions
ok 375 - at least 95% of consumed events dispatch within 2s and 100% within 5s under deterministic in-memory conditions
  ---
  duration_ms: 129.111411
  ...
# Subtest: add_time resets the active turn timer to the full configured duration
ok 376 - add_time resets the active turn timer to the full configured duration
  ---
  duration_ms: 83.923008
  ...
# Subtest: speed_up is usable on the opponent turn and caps the authoritative timer at 10 seconds
ok 377 - speed_up is usable on the opponent turn and caps the authoritative timer at 10 seconds
  ---
  duration_ms: 16.512977
  ...
# Subtest: block prevents the active player from submitting a teammate whose evidence matches the blocked team
ok 378 - block prevents the active player from submitting a teammate whose evidence matches the blocked team
  ---
  duration_ms: 40.50929
  ...
# Subtest: skip powerup consumption advances the turn in match runtime and publishes turn updates
ok 379 - skip powerup consumption advances the turn in match runtime and publishes turn updates
  ---
  duration_ms: 91.821828
  ...
# Subtest: successful activation decrements exactly once, records one log entry, and replays the same outcome on retry/resync
ok 380 - successful activation decrements exactly once, records one log entry, and replays the same outcome on retry/resync
  ---
  duration_ms: 82.347897
  ...
# Subtest: exhausted and apply-time-invalid rejections preserve inventory and avoid state-version changes
ok 381 - exhausted and apply-time-invalid rejections preserve inventory and avoid state-version changes
  ---
  duration_ms: 87.242464
  ...
# Subtest: post-apply failure rolls back effect, keeps inventory unchanged, records one incident, and dispatches one operator alert
ok 382 - post-apply failure rolls back effect, keeps inventory unchanged, records one incident, and dispatches one operator alert
  ---
  duration_ms: 78.714951
  ...
# Subtest: existing matched requests remain intact while new matchmaking is unavailable
ok 383 - existing matched requests remain intact while new matchmaking is unavailable
  ---
  duration_ms: 79.631573
  ...
# Subtest: capacity mode enters at two >=85% samples and exits after two <70% samples
ok 384 - capacity mode enters at two >=85% samples and exits after two <70% samples
  ---
  duration_ms: 54.395701
  ...
# Subtest: 100 concurrent requests complete without crashes and within the declared envelope
ok 385 - 100 concurrent requests complete without crashes and within the declared envelope
  ---
  duration_ms: 155.848828
  ...
# Subtest: concurrent request bursts produce independent matched pairs without cross-match leakage
ok 386 - concurrent request bursts produce independent matched pairs without cross-match leakage
  ---
  duration_ms: 94.206395
  ...
# Subtest: disconnect and reconnect outcomes are deterministic around the 60-second boundary
ok 387 - disconnect and reconnect outcomes are deterministic around the 60-second boundary
  ---
  duration_ms: 79.58503
  ...
# Subtest: a near-expiry queued request is matched when selection happens before expiry evaluation
ok 388 - a near-expiry queued request is matched when selection happens before expiry evaluation
  ---
  duration_ms: 71.970854
  ...
# Subtest: the earliest queued request is matched first when a later request enables queue drain
ok 389 - the earliest queued request is matched first when a later request enables queue drain
  ---
  duration_ms: 84.692788
  ...
# Subtest: outage-failed requests transition to closed_no_retry after the retry window is missed
ok 390 - outage-failed requests transition to closed_no_retry after the retry window is missed
  ---
  duration_ms: 81.553222
  ...
# Subtest: players can retry an outage-failed request after recovery and get matched
ok 391 - players can retry an outage-failed request after recovery and get matched
  ---
  duration_ms: 106.685589
  ...
# Subtest: a duplicate submitted during terminal reflection returns the same matched request outcome
ok 392 - a duplicate submitted during terminal reflection returns the same matched request outcome
  ---
  duration_ms: 94.636207
  ...
# Subtest: valid ingestion updates canonical players, teammate edges, and validation queries together
ok 393 - valid ingestion updates canonical players, teammate edges, and validation queries together
  ---
  duration_ms: 110.06744
  ...
# Subtest: conflicted identities stay out of the active graph and unaffected writes remain available
ok 394 - conflicted identities stay out of the active graph and unaffected writes remain available
  ---
  duration_ms: 80.187218
  ...
# Subtest: partial write recovery preserves successful edges and restores failed ones after retry
ok 395 - partial write recovery preserves successful edges and restores failed ones after retry
  ---
  duration_ms: 97.458518
  ...
# Subtest: indexing lag keeps validation pinned to the last query-ready snapshot until monitoring resolves it
ok 396 - indexing lag keeps validation pinned to the last query-ready snapshot until monitoring resolves it
  ---
  duration_ms: 15.940798
  ...
# Subtest: giving up reveals the optimal solution path and blocks further submissions
ok 397 - giving up reveals the optimal solution path and blocks further submissions
  ---
  duration_ms: 113.380587
  ...
# Subtest: non-owners cannot read another session's optimal-solution review payload
ok 398 - non-owners cannot read another session's optimal-solution review payload
  ---
  duration_ms: 14.200308
  ...
# Subtest: pre-match confirmed save returns clear confirmation within 2 seconds
ok 399 - pre-match confirmed save returns clear confirmation within 2 seconds
  ---
  duration_ms: 78.082715
  ...
# Subtest: valid save and replacement save produce one latest confirmed match-start loadout assignment
ok 400 - valid save and replacement save produce one latest confirmed match-start loadout assignment
  ---
  duration_ms: 89.438722
  ...
# Subtest: intentional empty loadout can be confirmed and remains distinct from default no-loadout assignment
ok 401 - intentional empty loadout can be confirmed and remains distinct from default no-loadout assignment
  ---
  duration_ms: 22.399431
  ...
# Subtest: registered and guest participants can access their own setup while admin, non-participant, and inactive callers are denied
ok 402 - registered and guest participants can access their own setup while admin, non-participant, and inactive callers are denied
  ---
  duration_ms: 11.848848
  ...
# Subtest: over-limit save attempts are rejected and corrected loadouts can then be confirmed
ok 403 - over-limit save attempts are rejected and corrected loadouts can then be confirmed
  ---
  duration_ms: 74.677579
  ...
# Subtest: confirmation-time validation catches options that become mode-ineligible after initial display
ok 404 - confirmation-time validation catches options that become mode-ineligible after initial display
  ---
  duration_ms: 14.333507
  ...
# Subtest: one automatic retry can recover a transient first-attempt save failure
ok 405 - one automatic retry can recover a transient first-attempt save failure
  ---
  duration_ms: 72.877063
  ...
# Subtest: manual retry accepts unchanged or edited selections after automatic retry is exhausted
ok 406 - manual retry accepts unchanged or edited selections after automatic retry is exhausted
  ---
  duration_ms: 20.072375
  ...
# Subtest: failed replacement keeps prior confirmed loadout and reports retained match-start outcome after setup lock
ok 407 - failed replacement keeps prior confirmed loadout and reports retained match-start outcome after setup lock
  ---
  duration_ms: 14.836889
  ...
# Subtest: host can retry lobby connection without losing the original lobby after a realtime failure
ok 408 - host can retry lobby connection without losing the original lobby after a realtime failure
  ---
  duration_ms: 82.448544
  ...
# Subtest: private-lobby creation stores a host-owned invite-only lobby that stays off public listings
ok 409 - private-lobby creation stores a host-owned invite-only lobby that stays off public listings
  ---
  duration_ms: 70.603914
  ...
# Subtest: host disconnect grace windows expire the lobby when reconnection does not happen in time
ok 410 - host disconnect grace windows expire the lobby when reconnection does not happen in time
  ---
  duration_ms: 82.930213
  ...
# Subtest: private-lobby creation recovers from ID collisions and replays identical idempotent creates
ok 411 - private-lobby creation recovers from ID collisions and replays identical idempotent creates
  ---
  duration_ms: 81.28509
  ...
# Subtest: invite regeneration invalidates the previous private-lobby invite and replaces it
ok 412 - invite regeneration invalidates the previous private-lobby invite and replaces it
  ---
  duration_ms: 81.397476
  ...
# Subtest: private-lobby invite join stores a guest participant once and reuses the same participant on retry
ok 413 - private-lobby invite join stores a guest participant once and reuses the same participant on retry
  ---
  duration_ms: 88.323329
  ...
# Subtest: private-lobby state polling and invite-friend reads remain available after host creation and connect
ok 414 - private-lobby state polling and invite-friend reads remain available after host creation and connect
  ---
  duration_ms: 101.71852
  ...
# Subtest: private-lobby pre-match powerup setup is available in-lobby and seeds starter defaults for slow players
ok 415 - private-lobby pre-match powerup setup is available in-lobby and seeds starter defaults for slow players
  ---
  duration_ms: 93.553334
  ...
# Subtest: host can remove an invited participant before match start
ok 416 - host can remove an invited participant before match start
  ---
  duration_ms: 83.624053
  ...
# Subtest: an invited guest can leave a private lobby and the host can later stop hosting it
ok 417 - an invited guest can leave a private lobby and the host can later stop hosting it
  ---
  duration_ms: 113.938735
  ...
# Subtest: private-lobby start-match rejects non-host callers and unready lobbies
ok 418 - private-lobby start-match rejects non-host callers and unready lobbies
  ---
  duration_ms: 104.939943
  ...
# Subtest: private-lobby start-match prefers a relationship-backed starting player when default seed is unavailable
ok 419 - private-lobby start-match prefers a relationship-backed starting player when default seed is unavailable
  ---
  duration_ms: 30.043138
  ...
# Subtest: private-lobby creation rejects invalid setting bounds
ok 420 - private-lobby creation rejects invalid setting bounds
  ---
  duration_ms: 74.928752
  ...
# Subtest: registered profile snapshots stay unchanged until the next explicit request and then return updated data
ok 421 - registered profile snapshots stay unchanged until the next explicit request and then return updated data
  ---
  duration_ms: 60.936762
  ...
# Subtest: guest profile summaries always return default values with no recent games
ok 422 - guest profile summaries always return default values with no recent games
  ---
  duration_ms: 8.332633
  ...
# Subtest: registered profile integrations surface unavailable and partial states without leaking stale payloads
ok 423 - registered profile integrations surface unavailable and partial states without leaking stale payloads
  ---
  duration_ms: 10.282342
  ...
# Subtest: public-lobby players can access and save pre-match powerups with a three-slot limit
ok 424 - public-lobby players can access and save pre-match powerups with a three-slot limit
  ---
  duration_ms: 91.080947
  ...
# Subtest: public-lobby confirmed loadouts are carried into match powerup availability at game start
ok 425 - public-lobby confirmed loadouts are carried into match powerup availability at game start
  ---
  duration_ms: 26.195539
  ...
# Subtest: public-lobby join returns a retryable service-unavailable error and succeeds on the next retry
ok 426 - public-lobby join returns a retryable service-unavailable error and succeeds on the next retry
  ---
  duration_ms: 88.07106
  ...
# Subtest: registered and guest players can join a compatible public lobby and receive synchronized state
ok 427 - registered and guest players can join a compatible public lobby and receive synchronized state
  ---
  duration_ms: 74.689545
  ...
# Subtest: guest players can create a public lobby that another session can join
ok 428 - guest players can create a public lobby that another session can join
  ---
  duration_ms: 15.396713
  ...
# Subtest: players already in a public lobby can fetch a refreshed snapshot after another player joins
ok 429 - players already in a public lobby can fetch a refreshed snapshot after another player joins
  ---
  duration_ms: 18.776301
  ...
# Subtest: players already in a public lobby see the count decrement when another participant leaves and the leaver can rejoin cleanly
ok 430 - players already in a public lobby see the count decrement when another participant leaves and the leaver can rejoin cleanly
  ---
  duration_ms: 29.893731
  ...
# Subtest: public-lobby join surfaces no-lobby, full-race retrying, and late-join-denied outcomes
ok 431 - public-lobby join surfaces no-lobby, full-race retrying, and late-join-denied outcomes
  ---
  duration_ms: 39.930734
  ...
# Subtest: public-lobby join denies invalid auth and removes ghost participants after realtime connection failures
ok 432 - public-lobby join denies invalid auth and removes ghost participants after realtime connection failures
  ---
  duration_ms: 43.086113
  ...
# Subtest: public lobbies start a resettable countdown at two players and auto-start after the countdown expires
ok 433 - public lobbies start a resettable countdown at two players and auto-start after the countdown expires
  ---
  duration_ms: 19.267641
  ...
# Subtest: public-lobby join completes within the documented join and state-sync thresholds
ok 434 - public-lobby join completes within the documented join and state-sync thresholds
  ---
  duration_ms: 68.897904
  ...
# Subtest: two hundred concurrent attempts maintain replay and uniqueness guarantees without partial writes
ok 435 - two hundred concurrent attempts maintain replay and uniqueness guarantees without partial writes
  ---
  duration_ms: 302.2573
  ...
# Subtest: concurrent duplicate submissions return one create and replay the rest
ok 436 - concurrent duplicate submissions return one create and replay the rest
  ---
  duration_ms: 84.084122
  ...
# Subtest: system failures do not leave usable partial account, profile, or idempotency records
ok 437 - system failures do not leave usable partial account, profile, or idempotency records
  ---
  duration_ms: 82.089248
  ...
# Subtest: invalid and throttled submissions do not increment registration_success metrics
ok 438 - invalid and throttled submissions do not increment registration_success metrics
  ---
  duration_ms: 83.266263
  ...
# Subtest: metrics aggregate validation, throttle, idempotent, and failure events by minute
ok 439 - metrics aggregate validation, throttle, idempotent, and failure events by minute
  ---
  duration_ms: 93.718943
  ...
# Subtest: stored credentials are hashed and can be verified without storing plaintext
ok 440 - stored credentials are hashed and can be verified without storing plaintext
  ---
  duration_ms: 190.526179
  ...
# Subtest: password policy rejects too-short, no-letter, and no-number passwords
ok 441 - password policy rejects too-short, no-letter, and no-number passwords
  ---
  duration_ms: 87.542171
  ...
# Subtest: a player can retry after transient failure and complete registration exactly once
ok 442 - a player can retry after transient failure and complete registration exactly once
  ---
  duration_ms: 95.6037
  ...
# Subtest: security event payloads redact password data for validation, throttle, and failure events
ok 443 - security event payloads redact password data for validation, throttle, and failure events
  ---
  duration_ms: 118.135766
  ...
# Subtest: a valid registration creates one active account with competitive tracking enabled
ok 444 - a valid registration creates one active account with competitive tracking enabled
  ---
  duration_ms: 69.955668
  ...
# Subtest: five failures in ten minutes trigger cooldown and the player can retry after it expires
ok 445 - five failures in ten minutes trigger cooldown and the player can retry after it expires
  ---
  duration_ms: 84.30722
  ...
# Subtest: missing-field validation failures do not create an account and allow corrected resubmission
ok 446 - missing-field validation failures do not create an account and allow corrected resubmission
  ---
  duration_ms: 78.661349
  ...
# Subtest: spectate invite acceptance completes within the documented latency threshold
ok 447 - spectate invite acceptance completes within the documented latency threshold
  ---
  duration_ms: 90.905041
  ...
# Subtest: spectate invite acceptance is rejected when spectator capacity is already full
ok 448 - spectate invite acceptance is rejected when spectator capacity is already full
  ---
  duration_ms: 103.028485
  ...
# Subtest: spectate invite creation completes within the documented latency threshold
ok 449 - spectate invite creation completes within the documented latency threshold
  ---
  duration_ms: 78.236689
  ...
# Subtest: delivery failures surface retryable errors and reuse the same invite record on retry
ok 450 - delivery failures surface retryable errors and reuse the same invite record on retry
  ---
  duration_ms: 86.169187
  ...
# Subtest: duplicate active spectate invites are rejected deterministically
ok 451 - duplicate active spectate invites are rejected deterministically
  ---
  duration_ms: 99.413725
  ...
# Subtest: friends who are already spectating cannot be invited again
ok 452 - friends who are already spectating cannot be invited again
  ---
  duration_ms: 18.950698
  ...
# Subtest: spectate invite acceptance is rejected when the match has already ended
ok 453 - spectate invite acceptance is rejected when the match has already ended
  ---
  duration_ms: 106.403748
  ...
# Subtest: offline spectate invites queue until the friend logs in and the queue worker delivers them
ok 454 - offline spectate invites queue until the friend logs in and the queue worker delivers them
  ---
  duration_ms: 89.104456
  ...
# Subtest: queued spectate invites expire cleanly before the offline friend reconnects
ok 455 - queued spectate invites expire cleanly before the offline friend reconnects
  ---
  duration_ms: 18.676779
  ...
# Subtest: active participants can invite online friends to spectate, and accepted spectators are input blocked
ok 456 - active participants can invite online friends to spectate, and accepted spectators are input blocked
  ---
  duration_ms: 110.669816
  ...
# Subtest: realtime spectator join failures can be retried with the same invite
ok 457 - realtime spectator join failures can be retried with the same invite
  ---
  duration_ms: 120.14899
  ...
# Subtest: spectate invite creation requires an active registered session
ok 458 - spectate invite creation requires an active registered session
  ---
  duration_ms: 78.629775
  ...
# Subtest: spectate invite creation is forbidden for non-participants in the match
ok 459 - spectate invite creation is forbidden for non-participants in the match
  ---
  duration_ms: 16.519302
  ...
# Subtest: ambiguous submissions keep the chain unchanged until resolution and then commit the selected identity
ok 460 - ambiguous submissions keep the chain unchanged until resolution and then commit the selected identity
  ---
  duration_ms: 121.621303
  ...
# Subtest: replaying the same submission id returns the original response and does not broadcast twice
ok 461 - replaying the same submission id returns the original response and does not broadcast twice
  ---
  duration_ms: 123.181834
  ...
# Subtest: submission rate limiting enforces cooldown and logs a suspicious activity event
ok 462 - submission rate limiting enforces cooldown and logs a suspicious activity event
  ---
  duration_ms: 111.656249
  ...
# Subtest: submission rate limiting resets on the next turn for the same participant
ok 463 - submission rate limiting resets on the next turn for the same participant
  ---
  duration_ms: 22.094404
  ...
# Subtest: validation dependency failures reject with validation_unavailable and do not modify chain state
ok 464 - validation dependency failures reject with validation_unavailable and do not modify chain state
  ---
  duration_ms: 93.231477
  ...
# Subtest: valid teammate submission commits once, invalid submissions preserve state, and unsupported league is rejected
ok 465 - valid teammate submission commits once, invalid submissions preserve state, and unsupported league is rejected
  ---
  duration_ms: 108.696046
  ...
# Subtest: late submission is rejected based on authoritative server timer and returns a timeout result
ok 466 - late submission is rejected based on authoritative server timer and returns a timeout result
  ---
  duration_ms: 93.418595
  ...
# Subtest: submission received before authoritative expiry is accepted with no timeout result
ok 467 - submission received before authoritative expiry is accepted with no timeout result
  ---
  duration_ms: 101.914404
  ...
# Subtest: submission received after authoritative expiry is rejected and timeout is applied exactly once
ok 468 - submission received after authoritative expiry is rejected and timeout is applied exactly once
  ---
  duration_ms: 32.034895
  ...
# Subtest: duplicate timeout events keep elimination state single-application and return duplicate metadata
ok 469 - duplicate timeout events keep elimination state single-application and return duplicate metadata
  ---
  duration_ms: 89.937264
  ...
# Subtest: timeout resolution broadcasts within one second of authoritative expiry in deterministic harness timing
ok 470 - timeout resolution broadcasts within one second of authoritative expiry in deterministic harness timing
  ---
  duration_ms: 87.925511
  ...
# Subtest: completed timeout updates both registered participants once and suppresses duplicate replay writes
ok 471 - completed timeout updates both registered participants once and suppresses duplicate replay writes
  ---
  duration_ms: 83.641095
  ...
# Subtest: completed timeout updates guest session profile stats and the registered opponent profile
ok 472 - completed timeout updates guest session profile stats and the registered opponent profile
  ---
  duration_ms: 16.664676
  ...
# Subtest: completed timeout does not change ELO for private matches
ok 473 - completed timeout does not change ELO for private matches
  ---
  duration_ms: 14.247768
  ...
# Subtest: timeout resolution eliminates the active participant, advances turn, and publishes timeout.resolved
ok 474 - timeout resolution eliminates the active participant, advances turn, and publishes timeout.resolved
  ---
  duration_ms: 81.127993
  ...
# Subtest: duplicate timeout resolution requests for the same turn return the existing authoritative result
ok 475 - duplicate timeout resolution requests for the same turn return the existing authoritative result
  ---
  duration_ms: 18.794596
  ...
# Subtest: resync snapshot timestamps stay within two seconds of server clock progression in deterministic replay
ok 476 - resync snapshot timestamps stay within two seconds of server clock progression in deterministic replay
  ---
  duration_ms: 73.660492
  ...
# Subtest: timer resync snapshot returns authoritative timer values and increments version
ok 477 - timer resync snapshot returns authoritative timer values and increments version
  ---
  duration_ms: 78.630373
  ...
# Subtest: timer resync includes timeout result after authoritative timeout resolution
ok 478 - timer resync includes timeout result after authoritative timeout resolution
  ---
  duration_ms: 36.073992
  ...
# Subtest: turn advancement skips disconnected participants in seating order
ok 479 - turn advancement skips disconnected participants in seating order
  ---
  duration_ms: 102.035344
  ...
# Subtest: turn advancement pauses when no connected participants remain
ok 480 - turn advancement pauses when no connected participants remain
  ---
  duration_ms: 17.851907
  ...
# Subtest: submission before expiry boundary is accepted
ok 481 - submission before expiry boundary is accepted
  ---
  duration_ms: 136.365087
  ...
# Subtest: submission at expiry boundary is rejected deterministically
ok 482 - submission at expiry boundary is rejected deterministically
  ---
  duration_ms: 19.138948
  ...
# Subtest: multiple invalid guesses keep player on turn and expose compact repeated-warning behavior
ok 483 - multiple invalid guesses keep player on turn and expose compact repeated-warning behavior
  ---
  duration_ms: 112.333536
  ...
# Subtest: rate limit blocks after threshold and allows guesses again after cooldown expires
ok 484 - rate limit blocks after threshold and allows guesses again after cooldown expires
  ---
  duration_ms: 99.342716
  ...
# Subtest: valid guess before expiry advances turn and appends chain state once
ok 485 - valid guess before expiry advances turn and appends chain state once
  ---
  duration_ms: 113.830996
  ...
# Subtest: valid guess succeeds when server delay control falls back with undefined testControls
ok 486 - valid guess succeeds when server delay control falls back with undefined testControls
  ---
  duration_ms: 18.89129
  ...
# Subtest: slow validation publishes pending indicator before final rejection outcome
ok 487 - slow validation publishes pending indicator before final rejection outcome
  ---
  duration_ms: 749.476341
  ...
# Subtest: turn indicator snapshots update active participant and avoid duplicate highlights after turn advance
ok 488 - turn indicator snapshots update active participant and avoid duplicate highlights after turn advance
  ---
  duration_ms: 101.593776
  ...
# Subtest: turn snapshots expose paused status and waiting message when active turn cannot advance due disconnects
ok 489 - turn snapshots expose paused status and waiting message when active turn cannot advance due disconnects
  ---
  duration_ms: 98.894094
  ...
# Subtest: turn indicator snapshot exposes active player identity, timer, and one highlighted participant
ok 490 - turn indicator snapshot exposes active player identity, timer, and one highlighted participant
  ---
  duration_ms: 67.520798
  ...
# Subtest: reconnecting participant receives current authoritative turn state after being disconnected
ok 491 - reconnecting participant receives current authoritative turn state after being disconnected
  ---
  duration_ms: 90.68589
  ...
# Subtest: turn snapshots expose resyncing and failed states, then return to idle after recovery
ok 492 - turn snapshots expose resyncing and failed states, then return to idle after recovery
  ---
  duration_ms: 64.687492
  ...
# Subtest: spectators can read turn-state snapshots but cannot submit gameplay actions
ok 493 - spectators can read turn-state snapshots but cannot submit gameplay actions
  ---
  duration_ms: 97.453495
  ...
# Subtest: SC-001 valid submissions complete within 2 seconds in integration mode
ok 494 - SC-001 valid submissions complete within 2 seconds in integration mode
  ---
  duration_ms: 104.343443
  ...
# Subtest: SC-002 invalid submissions return rejection reason within 1 second
ok 495 - SC-002 invalid submissions return rejection reason within 1 second
  ---
  duration_ms: 17.832203
  ...
# Subtest: turn-state returns player full names and reflects accepted submissions for all participants
ok 496 - turn-state returns player full names and reflects accepted submissions for all participants
  ---
  duration_ms: 110.29872
  ...
# Subtest: player-search returns fuzzy full-name suggestions and excludes already used chain players
ok 497 - player-search returns fuzzy full-name suggestions and excludes already used chain players
  ---
  duration_ms: 19.945364
  ...
# Subtest: ambiguous submissions keep chain unchanged until resolution then accept selected candidate
ok 498 - ambiguous submissions keep chain unchanged until resolution then accept selected candidate
  ---
  duration_ms: 102.668089
  ...
# Subtest: duplicate canonical player submissions are rejected with prior chain metadata
ok 499 - duplicate canonical player submissions are rejected with prior chain metadata
  ---
  duration_ms: 118.384189
  ...
# Subtest: invalid format returns rejected guidance and preserves turn state
ok 500 - invalid format returns rejected guidance and preserves turn state
  ---
  duration_ms: 85.070135
  ...
# Subtest: non-teammate submission returns no-link rejection and keeps chain unchanged
ok 501 - non-teammate submission returns no-link rejection and keeps chain unchanged
  ---
  duration_ms: 30.930901
  ...
# Subtest: validation outages block follow-up submissions and allow recovery retries
ok 502 - validation outages block follow-up submissions and allow recovery retries
  ---
  duration_ms: 106.279572
  ...
# Subtest: valid submission updates chain once and replays the same response for idempotent retries
ok 503 - valid submission updates chain once and replays the same response for idempotent retries
  ---
  duration_ms: 114.423173
  ...
# Subtest: UC-32 invalid and unauthorized submissions keep practice state unchanged until a valid correction is accepted
ok 504 - UC-32 invalid and unauthorized submissions keep practice state unchanged until a valid correction is accepted
  ---
  duration_ms: 91.809902
  ...
# Subtest: UC-32 valid consecutive submissions update the current player and accepted chain in order
ok 505 - UC-32 valid consecutive submissions update the current player and accepted chain in order
  ---
  duration_ms: 93.147776
  ...
# Subtest: stale out-of-order updates are ignored and persistent desync is observable
ok 506 - stale out-of-order updates are ignored and persistent desync is observable
  ---
  duration_ms: 9.597258
  ...
# Subtest: expired reconnect window publishes explicit disconnected sync-loss feedback semantics
ok 507 - expired reconnect window publishes explicit disconnected sync-loss feedback semantics
  ---
  duration_ms: 6.740614
  ...
# Subtest: reconnect flow returns a current resync snapshot inside the 30-second recovery window
ok 508 - reconnect flow returns a current resync snapshot inside the 30-second recovery window
  ---
  duration_ms: 6.786841
  ...
# Subtest: timer expiry resolves the turn as turn_lost_on_timeout even when reconnect state is still active
ok 509 - timer expiry resolves the turn as turn_lost_on_timeout even when reconnect state is still active
  ---
  duration_ms: 6.653461
  ...
# Subtest: multi-turn turn/timer broadcasts stay aligned across observed turn boundaries
ok 510 - multi-turn turn/timer broadcasts stay aligned across observed turn boundaries
  ---
  duration_ms: 7.860012
  ...
# Subtest: match isolation prevents cross-match sync leakage
ok 511 - match isolation prevents cross-match sync leakage
  ---
  duration_ms: 1.062054
  ...
# Subtest: valid actions apply authoritative state and broadcast convergence to subscribers
ok 512 - valid actions apply authoritative state and broadcast convergence to subscribers
  ---
  duration_ms: 86.500048
  ...
# Subtest: invalid and suspicious actions preserve stable authoritative state and unaffected clients
ok 513 - invalid and suspicious actions preserve stable authoritative state and unaffected clients
  ---
  duration_ms: 22.353212
  ...
# Subtest: duplicate submissions outside the replay window are re-evaluated against the new authoritative state
ok 514 - duplicate submissions outside the replay window are re-evaluated against the new authoritative state
  ---
  duration_ms: 16.120618
  ...
# Subtest: disconnect continuity, resync snapshots, and deterministic timeout outcomes remain server authoritative
ok 515 - disconnect continuity, resync snapshots, and deterministic timeout outcomes remain server authoritative
  ---
  duration_ms: 15.213014
  ...
# Subtest: UC-43 data-boundary ownership remains split across runtime state, SQLite-backed sessions, and graph validation
ok 516 - UC-43 data-boundary ownership remains split across runtime state, SQLite-backed sessions, and graph validation
  ---
  duration_ms: 12.978086
  ...
# Subtest: auth controller covers invalid request, gameplay access, and logout error branches
ok 517 - auth controller covers invalid request, gameplay access, and logout error branches
  ---
  duration_ms: 6.403937
  ...
# Subtest: auth models cover empty lookups and list/update branches
ok 518 - auth models cover empty lookups and list/update branches
  ---
  duration_ms: 10.030469
  ...
# Subtest: session replacement service covers no-session and deny-new policy branches
ok 519 - session replacement service covers no-session and deny-new policy branches
  ---
  duration_ms: 1.222179
  ...
# Subtest: login service covers missing-account, locked-account, remember-me profile denial, and missing logout session branches
ok 520 - login service covers missing-account, locked-account, remember-me profile denial, and missing logout session branches
  ---
  duration_ms: 4.17451
  ...
# Subtest: lockout policy covers missing lockout timestamps and immediate lockout triggering
ok 521 - lockout policy covers missing lockout timestamps and immediate lockout triggering
  ---
  duration_ms: 0.642884
  ...
# Subtest: mfa verification service covers missing, expired, terminal-failure, and success branches
ok 522 - mfa verification service covers missing, expired, terminal-failure, and success branches
  ---
  duration_ms: 1.272382
  ...
# Subtest: auth policy parses environment overrides and falls back to defaults
ok 523 - auth policy parses environment overrides and falls back to defaults
  ---
  duration_ms: 5.158092
  ...
# Subtest: auth schemas validate missing fields and remember-me requests
ok 524 - auth schemas validate missing fields and remember-me requests
  ---
  duration_ms: 0.532484
  ...
# Subtest: auth metadata redaction and event logging hide secrets
ok 525 - auth metadata redaction and event logging hide secrets
  ---
  duration_ms: 0.611659
  ...
# Subtest: profile completeness service and error response helpers cover complete and partial profiles
ok 526 - profile completeness service and error response helpers cover complete and partial profiles
  ---
  duration_ms: 0.991547
  ...
# Subtest: role access and session validity guard reject missing, invalid, and wrong-role sessions
ok 527 - role access and session validity guard reject missing, invalid, and wrong-role sessions
  ---
  duration_ms: 1.244257
  ...
# Subtest: session presence service covers fallback timestamps, online windows, and heartbeat throttling
ok 528 - session presence service covers fallback timestamps, online windows, and heartbeat throttling
  ---
  duration_ms: 0.664924
  ...
# Subtest: request policy rejects invalid guest, invalid registered, and non-registered active sessions
ok 529 - request policy rejects invalid guest, invalid registered, and non-registered active sessions
  ---
  duration_ms: 3.368572
  ...
# Subtest: access service covers ranked-match restriction and storage-unavailable read messaging
ok 530 - access service covers ranked-match restriction and storage-unavailable read messaging
  ---
  duration_ms: 0.641374
  ...
# Subtest: ensure service rethrows unexpected repository errors
ok 531 - ensure service rethrows unexpected repository errors
  ---
  duration_ms: 0.440363
  ...
# Subtest: read service handles storage failures and rethrows unknown read failures
ok 532 - read service handles storage failures and rethrows unknown read failures
  ---
  duration_ms: 0.560794
  ...
# Subtest: operational event model clear removes all stored events
ok 533 - operational event model clear removes all stored events
  ---
  duration_ms: 2.142072
  ...
# Subtest: submitConnection uses submittedCanonicalPlayerId when selected resolution succeeds
ok 534 - submitConnection uses submittedCanonicalPlayerId when selected resolution succeeds
  ---
  duration_ms: 7.56024
  ...
# Subtest: submitConnection publishes a default 30-second turn timer when runtime turnTimerSeconds is invalid
ok 535 - submitConnection publishes a default 30-second turn timer when runtime turnTimerSeconds is invalid
  ---
  duration_ms: 0.98035
  ...
# Subtest: submitConnection falls back to the clock timestamp when the timer state omits serverTimestamp
ok 536 - submitConnection falls back to the clock timestamp when the timer state omits serverTimestamp
  ---
  duration_ms: 0.912858
  ...
# Subtest: resolveAmbiguousSubmission throws when submission does not exist
ok 537 - resolveAmbiguousSubmission throws when submission does not exist
  ---
  duration_ms: 0.852618
  ...
# Subtest: resolveAmbiguousSubmission replays existing non-ambiguous outcomes unchanged
ok 538 - resolveAmbiguousSubmission replays existing non-ambiguous outcomes unchanged
  ---
  duration_ms: 0.400424
  ...
# Subtest: resolveAmbiguousSubmission rejects when the selected candidate does not exist in disambiguation
ok 539 - resolveAmbiguousSubmission rejects when the selected candidate does not exist in disambiguation
  ---
  duration_ms: 1.137492
  ...
# Subtest: resolveAmbiguousSubmission accepts a selected candidate and finalizes the submission
ok 540 - resolveAmbiguousSubmission accepts a selected candidate and finalizes the submission
  ---
  duration_ms: 1.982294
  ...
# Subtest: resolveAmbiguousSubmission returns a rate-limited response before candidate resolution
ok 541 - resolveAmbiguousSubmission returns a rate-limited response before candidate resolution
  ---
  duration_ms: 0.781456
  ...
# Subtest: submitConnection uses the default observability logger when a submission is rate-limited
ok 542 - submitConnection uses the default observability logger when a submission is rate-limited
  ---
  duration_ms: 0.438487
  ...
# Subtest: submitConnection uses default rate-limit fallback values when cooldown and state are absent
ok 543 - submitConnection uses default rate-limit fallback values when cooldown and state are absent
  ---
  duration_ms: 0.417368
  ...
# Subtest: submitConnection rejects unsupported-league-only evidence with the documented reason code
ok 544 - submitConnection rejects unsupported-league-only evidence with the documented reason code
  ---
  duration_ms: 2.100613
  ...
# Subtest: submitConnection rejects with no-evidence when unsupported-league candidates are omitted
ok 545 - submitConnection rejects with no-evidence when unsupported-league candidates are omitted
  ---
  duration_ms: 0.496444
  ...
# Subtest: submitConnection keeps accepted gameplay results even when spectator fan-out fails
ok 546 - submitConnection keeps accepted gameplay results even when spectator fan-out fails
  ---
  duration_ms: 0.530382
  ...
# Subtest: submitConnection returns timeout conflict when timer has already expired using default timeout resolution fallback
ok 547 - submitConnection returns timeout conflict when timer has already expired using default timeout resolution fallback
  ---
  duration_ms: 0.371239
  ...
# Subtest: submitConnection publishes timeout resolution when expiry handling returns a non-duplicate timeout result
ok 548 - submitConnection publishes timeout resolution when expiry handling returns a non-duplicate timeout result
  ---
  duration_ms: 0.438911
  ...
# Subtest: submitConnection tolerates timeout publish calls through the default timeout realtime fallback
ok 549 - submitConnection tolerates timeout publish calls through the default timeout realtime fallback
  ---
  duration_ms: 0.37768
  ...
# Subtest: submitConnection falls back to resolvePlayerIdentity when selected canonical resolver is not implemented
ok 550 - submitConnection falls back to resolvePlayerIdentity when selected canonical resolver is not implemented
  ---
  duration_ms: 0.509383
  ...
# Subtest: conflict precedence policy handles nullish timestamps and tie-breakers
ok 551 - conflict precedence policy handles nullish timestamps and tie-breakers
  ---
  duration_ms: 12.877831
  ...
# Subtest: conflict precedence policy orders by timestamp when available
ok 552 - conflict precedence policy orders by timestamp when available
  ---
  duration_ms: 0.372776
  ...
# Subtest: conflict precedence comparison handles both timestamps parsing correctly
ok 553 - conflict precedence comparison handles both timestamps parsing correctly
  ---
  duration_ms: 0.238556
  ...
# Subtest: conflict precedence winner fallback uses else branch and reports tieBreak false
ok 554 - conflict precedence winner fallback uses else branch and reports tieBreak false
  ---
  duration_ms: 0.245336
  ...
# Subtest: conflict precedence selectWinner takes right branch when left comparison loses
ok 555 - conflict precedence selectWinner takes right branch when left comparison loses
  ---
  duration_ms: 0.231467
  ...
# Subtest: conflict precedence comparison uses fallback when timestamps fail to parse
ok 556 - conflict precedence comparison uses fallback when timestamps fail to parse
  ---
  duration_ms: 0.200912
  ...
# Subtest: match progress snapshot service hashes undefined chains and guards null snapshots
ok 557 - match progress snapshot service hashes undefined chains and guards null snapshots
  ---
  duration_ms: 0.336891
  ...
# Subtest: match progress snapshot service recognizes identical captures and detects differences
ok 558 - match progress snapshot service recognizes identical captures and detects differences
  ---
  duration_ms: 0.243951
  ...
# Subtest: match progress snapshot service returns false when after snapshot is missing
ok 559 - match progress snapshot service returns false when after snapshot is missing
  ---
  duration_ms: 0.161876
  ...
# Subtest: match progress snapshot service returns false when both snapshots are missing
ok 560 - match progress snapshot service returns false when both snapshots are missing
  ---
  duration_ms: 0.157054
  ...
# Subtest: join attempt service uses realtime participant owner when active turn missing
ok 561 - join attempt service uses realtime participant owner when active turn missing
  ---
  duration_ms: 2.158189
  ...
# Subtest: join attempt service falls back to lobby participant owner when realtime participant id missing
ok 562 - join attempt service falls back to lobby participant owner when realtime participant id missing
  ---
  duration_ms: 0.413011
  ...
# Subtest: join attempt service honors match active turn participant id when provided
ok 563 - join attempt service honors match active turn participant id when provided
  ---
  duration_ms: 0.339269
  ...
# Subtest: join attempt service clamps negative timer remaining to zero
ok 564 - join attempt service clamps negative timer remaining to zero
  ---
  duration_ms: 0.335718
  ...
# Subtest: join attempt service defaults timer when override supplies null
ok 565 - join attempt service defaults timer when override supplies null
  ---
  duration_ms: 0.368206
  ...
# Subtest: join attempt service falls back to lobby participant id when realtime participant id is undefined
ok 566 - join attempt service falls back to lobby participant id when realtime participant id is undefined
  ---
  duration_ms: 0.372431
  ...
# Subtest: submission validation service normalizes non-string input and falls back to submitted canonical ids
ok 567 - submission validation service normalizes non-string input and falls back to submitted canonical ids
  ---
  duration_ms: 1.16706
  ...
# Subtest: submission validation service maps invalid input errors and populates default message fields
ok 568 - submission validation service maps invalid input errors and populates default message fields
  ---
  duration_ms: 0.715581
  ...
# Subtest: submission validation service fills rejected-event defaults when timer metadata is missing
ok 569 - submission validation service fills rejected-event defaults when timer metadata is missing
  ---
  duration_ms: 0.504136
  ...
# Subtest: submission validation service handles duplicate reservations without a blocking policy
ok 570 - submission validation service handles duplicate reservations without a blocking policy
  ---
  duration_ms: 1.624047
  ...
# Subtest: submission validation service adds blocked-powerup error for participant-specific policies
ok 571 - submission validation service adds blocked-powerup error for participant-specific policies
  ---
  duration_ms: 0.775894
  ...
# Subtest: submission validation service appends powerup blocked errors and prior chain context
ok 572 - submission validation service appends powerup blocked errors and prior chain context
  ---
  duration_ms: 0.570539
  ...
# Subtest: submission validation service publishes unavailable events with default metadata
ok 573 - submission validation service publishes unavailable events with default metadata
  ---
  duration_ms: 0.547907
  ...
# Subtest: submission validation service honors canonical resolver unavailable outcomes
ok 574 - submission validation service honors canonical resolver unavailable outcomes
  ---
  duration_ms: 0.493732
  ...
# Subtest: submission validation service releases reservation when validation throws
ok 575 - submission validation service releases reservation when validation throws
  ---
  duration_ms: 0.838568
  ...
# Subtest: submission validation service returns unavailable when reservation cannot be obtained
ok 576 - submission validation service returns unavailable when reservation cannot be obtained
  ---
  duration_ms: 0.409744
  ...
# Subtest: submission validation service releases reservation when connection returns non-accepted status
ok 577 - submission validation service releases reservation when connection returns non-accepted status
  ---
  duration_ms: 0.39511
  ...
# Subtest: submission validation service reuses stored responses and sets serverAcceptedAt when missing
ok 578 - submission validation service reuses stored responses and sets serverAcceptedAt when missing
  ---
  duration_ms: 0.3751
  ...
# Subtest: submission validation service populates serverAcceptedAt for new accepted results
ok 579 - submission validation service populates serverAcceptedAt for new accepted results
  ---
  duration_ms: 0.39506
  ...
# Subtest: connection state policy keeps timeout loss eligibility when marking unresponsive
ok 580 - connection state policy keeps timeout loss eligibility when marking unresponsive
  ---
  duration_ms: 0.697992
  ...
# Subtest: reconnect service rejects reconnects when timer metadata is missing
ok 581 - reconnect service rejects reconnects when timer metadata is missing
  ---
  duration_ms: 0.539508
  ...
# Subtest: timeout outcome resolver handles both-disconnected paths with missing turn owners
ok 582 - timeout outcome resolver handles both-disconnected paths with missing turn owners
  ---
  duration_ms: 0.744132
  ...
# Subtest: timeout result delivery service skips delivery when no participants exist
ok 583 - timeout result delivery service skips delivery when no participants exist
  ---
  duration_ms: 3.148722
  ...
# Subtest: match runtime service covers creation defaults and submission transitions
ok 584 - match runtime service covers creation defaults and submission transitions
  ---
  duration_ms: 2.591548
  ...
# Subtest: conflict precedence policy evaluates timestamp differences before submission ids
ok 585 - conflict precedence policy evaluates timestamp differences before submission ids
  ---
  duration_ms: 0.216481
  ...
# Subtest: match progress snapshot compares snapshots across every field
ok 586 - match progress snapshot compares snapshots across every field
  ---
  duration_ms: 0.227322
  ...
# Subtest: join attempt runtime helper skips realtime setup when runtime already exists
ok 587 - join attempt runtime helper skips realtime setup when runtime already exists
  ---
  duration_ms: 0.365718
  ...
# Subtest: private lobby start reuses existing match runtime without recreating metadata
ok 588 - private lobby start reuses existing match runtime without recreating metadata
  ---
  duration_ms: 0.853134
  ...
# Subtest: conflict precedence policy applies tie-break when timestamps parse equal
ok 589 - conflict precedence policy applies tie-break when timestamps parse equal
  ---
  duration_ms: 0.203652
  ...
# Subtest: match progress snapshot hashes provided chain player ids
ok 590 - match progress snapshot hashes provided chain player ids
  ---
  duration_ms: 0.180145
  ...
# Subtest: join attempt runtime helper creates runtime when realtime match is missing
ok 591 - join attempt runtime helper creates runtime when realtime match is missing
  ---
  duration_ms: 0.388975
  ...
# Subtest: private lobby start creates new runtime and realtime match when none exist
ok 592 - private lobby start creates new runtime and realtime match when none exist
  ---
  duration_ms: 0.929461
  ...
# Subtest: private lobby start skips realtime sync when realtime service is unavailable
ok 593 - private lobby start skips realtime sync when realtime service is unavailable
  ---
  duration_ms: 2.062937
  ...
# Subtest: private lobby start clears timers when the existing match is completed
ok 594 - private lobby start clears timers when the existing match is completed
  ---
  duration_ms: 0.456076
  ...
# Subtest: private lobby start keeps runtime owner when active turn missing but participants have ids
ok 595 - private lobby start keeps runtime owner when active turn missing but participants have ids
  ---
  duration_ms: 0.389549
  ...
# Subtest: private lobby start falls back to host turn owner when match participants lack ids
ok 596 - private lobby start falls back to host turn owner when match participants lack ids
  ---
  duration_ms: 0.406268
  ...
# Subtest: turn timer authority retains owner when participants list absent
ok 597 - turn timer authority retains owner when participants list absent
  ---
  duration_ms: 0.350022
  ...
# Subtest: turn timer authority cycles owner when timer expires and participants available
ok 598 - turn timer authority cycles owner when timer expires and participants available
  ---
  duration_ms: 0.247696
  ...
# Subtest: turn timer authority retains owner when participants list is empty
ok 599 - turn timer authority retains owner when participants list is empty
  ---
  duration_ms: 0.232061
  ...
# Subtest: turn timer authority selects first participant when turn owner no longer exists
ok 600 - turn timer authority selects first participant when turn owner no longer exists
  ---
  duration_ms: 0.233304
  ...
# Subtest: turn timer authority retains owner when next participant id is missing
ok 601 - turn timer authority retains owner when next participant id is missing
  ---
  duration_ms: 0.249973
  ...
# Subtest: uc44 helper utilities cover fallback branches for guidance, normalization, retry, and lifecycle defaults
ok 602 - uc44 helper utilities cover fallback branches for guidance, normalization, retry, and lifecycle defaults
  ---
  duration_ms: 4.106216
  ...
# Subtest: operational signal service ignores rejection errors that do not provide a reason category
ok 603 - operational signal service ignores rejection errors that do not provide a reason category
  ---
  duration_ms: 3.077219
  ...
# Subtest: submission validation service uses clock defaults when server timestamps are omitted and handles empty errors
ok 604 - submission validation service uses clock defaults when server timestamps are omitted and handles empty errors
  ---
  duration_ms: 5.068353
  ...
# Subtest: spectator input guard resolves spectator identity from guest session id when account id is absent
ok 605 - spectator input guard resolves spectator identity from guest session id when account id is absent
  ---
  duration_ms: 0.533778
  ...
# Subtest: validation latency metrics summarize includes rejected_no_evidence outcomes in threshold calculations
ok 606 - validation latency metrics summarize includes rejected_no_evidence outcomes in threshold calculations
  ---
  duration_ms: 0.469082
  ...
# Subtest: match runtime service applies blocked player policy updates including null-safe resets
ok 607 - match runtime service applies blocked player policy updates including null-safe resets
  ---
  duration_ms: 0.992708
  ...
# Subtest: player identity resolution returns null display name for blank canonical ids without reading repository data
ok 608 - player identity resolution returns null display name for blank canonical ids without reading repository data
  ---
  duration_ms: 4.491241
  ...
# Subtest: submission validation service covers not-found, forbidden, and non-cancelable error branches
ok 609 - submission validation service covers not-found, forbidden, and non-cancelable error branches
  ---
  duration_ms: 1.763269
  ...
# Subtest: submission validation service reuses retry windows and marks recovered terminal state
ok 610 - submission validation service reuses retry windows and marks recovered terminal state
  ---
  duration_ms: 0.740529
  ...
# Subtest: connection validation service rethrows unexpected teammate lookup errors
ok 611 - connection validation service rethrows unexpected teammate lookup errors
  ---
  duration_ms: 1.513775
  ...
# Subtest: connection validation service evidence reference guards reject non-accepted and missing-evidence submissions
ok 612 - connection validation service evidence reference guards reject non-accepted and missing-evidence submissions
  ---
  duration_ms: 0.89273
  ...
# Subtest: connection validation default uc44 fallback sets message and reason code to null when no primary error is present
ok 613 - connection validation default uc44 fallback sets message and reason code to null when no primary error is present
  ---
  duration_ms: 0.755538
  ...
# Subtest: connection validation applies timerBehavior fallback when custom uc44 responses omit timerBehavior
ok 614 - connection validation applies timerBehavior fallback when custom uc44 responses omit timerBehavior
  ---
  duration_ms: 0.677028
  ...
# Subtest: connection validation uses default disambiguation resolver and blocked-policy fallback names
ok 615 - connection validation uses default disambiguation resolver and blocked-policy fallback names
  ---
  duration_ms: 1.383193
  ...
# Subtest: connection validation resolves blocking policy when blocked-player policies are absent on the match object
ok 616 - connection validation resolves blocking policy when blocked-player policies are absent on the match object
  ---
  duration_ms: 0.372966
  ...
# Subtest: connection validation ignores unsupported or out-of-scope blocking policies
ok 617 - connection validation ignores unsupported or out-of-scope blocking policies
  ---
  duration_ms: 0.81768
  ...
# Subtest: connection validation ignores matching unsupported and empty blocking criteria
ok 618 - connection validation ignores matching unsupported and empty blocking criteria
  ---
  duration_ms: 0.604853
  ...
# Subtest: connection validation rejects exact team-id and matching year blocking policies
ok 619 - connection validation rejects exact team-id and matching year blocking policies
  ---
  duration_ms: 0.620354
  ...
# Subtest: notification publisher clones payloads, caps replay history, multicasts, unsubscribes, and clears state
ok 620 - notification publisher clones payloads, caps replay history, multicasts, unsubscribes, and clears state
  ---
  duration_ms: 5.250111
  ...
# Subtest: notification websocket server handles wrong paths, invalid upgrades, unauthorized requests, and missing realtime configuration
ok 621 - notification websocket server handles wrong paths, invalid upgrades, unauthorized requests, and missing realtime configuration
  ---
  duration_ms: 2.806072
  ...
# Subtest: notification websocket server rejects inactive and guest sessions during authentication
ok 622 - notification websocket server rejects inactive and guest sessions during authentication
  ---
  duration_ms: 0.444804
  ...
# Subtest: notification websocket server uses default host and rejects missing upgrade headers and missing notification context
ok 623 - notification websocket server uses default host and rejects missing upgrade headers and missing notification context
  ---
  duration_ms: 0.486738
  ...
# Subtest: notification websocket server replays recent events with short, medium, and long frames and stops replay when the socket disconnects
ok 624 - notification websocket server replays recent events with short, medium, and long frames and stops replay when the socket disconnects
  ---
  duration_ms: 2.206076
  ...
# Subtest: mfa code hasher produces stable hashes and verifies matching and non-matching codes
ok 625 - mfa code hasher produces stable hashes and verifies matching and non-matching codes
  ---
  duration_ms: 0.323277
  ...
# Subtest: direct-message controller forwards inbox loading failures to next()
ok 626 - direct-message controller forwards inbox loading failures to next()
  ---
  duration_ms: 0.455576
  ...
# Subtest: direct-message controller defaults the inbox limit when the query limit is invalid
ok 627 - direct-message controller defaults the inbox limit when the query limit is invalid
  ---
  duration_ms: 0.58484
  ...
# Subtest: direct-message repository preserves null inbox rows from storage adapters
ok 628 - direct-message repository preserves null inbox rows from storage adapters
  ---
  duration_ms: 0.668691
  ...
# Subtest: spectate invite router maps received invites and forwards list failures through error middleware
ok 629 - spectate invite router maps received invites and forwards list failures through error middleware
  ---
  duration_ms: 35.382191
  ...
# Subtest: spectate invite service lists received invites with sender-name resolution, expiry filtering, and fallback labels
ok 630 - spectate invite service lists received invites with sender-name resolution, expiry filtering, and fallback labels
  ---
  duration_ms: 1.728417
  ...
# Subtest: spectate invite service sorts received invites by updatedAt and falls back to createdAt when updatedAt is missing
ok 631 - spectate invite service sorts received invites by updatedAt and falls back to createdAt when updatedAt is missing
  ---
  duration_ms: 0.478666
  ...
# Subtest: spectate invite service sorts received invites by createdAt when compared invites both omit updatedAt
ok 632 - spectate invite service sorts received invites by createdAt when compared invites both omit updatedAt
  ---
  duration_ms: 0.423482
  ...
# Subtest: spectate invite service falls back to the registered-player label when received-invite sender lookups throw
ok 633 - spectate invite service falls back to the registered-player label when received-invite sender lookups throw
  ---
  duration_ms: 0.335005
  ...
# Subtest: match-powerup models and services omit empty initiating display names from review and reconnect payloads
ok 634 - match-powerup models and services omit empty initiating display names from review and reconnect payloads
  ---
  duration_ms: 1.506963
  ...
# Subtest: registration validator reports MFA-specific missing and format errors
ok 635 - registration validator reports MFA-specific missing and format errors
  ---
  duration_ms: 0.692232
  ...
# Subtest: registration transaction service stores hashed MFA codes only for enabled registrations
ok 636 - registration transaction service stores hashed MFA codes only for enabled registrations
  ---
  duration_ms: 0.964358
  ...
# Subtest: join attempt service omits blank participant display names when projecting lobby participants into a started match
ok 637 - join attempt service omits blank participant display names when projecting lobby participants into a started match
  ---
  duration_ms: 5.012343
  ...
# Subtest: private lobby start service preserves trimmed display names when projecting participants into a started match
ok 638 - private lobby start service preserves trimmed display names when projecting participants into a started match
  ---
  duration_ms: 1.533692
  ...
# Subtest: source normalization resolves fallback player name fields when display-name aliases are absent
ok 639 - source normalization resolves fallback player name fields when display-name aliases are absent
  ---
  duration_ms: 13.685289
  ...
# Subtest: candidate dataset service merges display names by quality and emits a sorted context snapshot
ok 640 - candidate dataset service merges display names by quality and emits a sorted context snapshot
  ---
  duration_ms: 4.285093
  ...
# Subtest: candidate dataset service replaces initial-style names when full names are available
ok 641 - candidate dataset service replaces initial-style names when full names are available
  ---
  duration_ms: 0.837225
  ...
# Subtest: join attempt service falls back to the first relationship candidate when random starter selection is invalid
ok 642 - join attempt service falls back to the first relationship candidate when random starter selection is invalid
  ---
  duration_ms: 6.215662
  ...
# Subtest: join attempt service falls back to the first relationship candidate when no random implementation is provided
ok 643 - join attempt service falls back to the first relationship candidate when no random implementation is provided
  ---
  duration_ms: 8.897766
  ...
# Subtest: private lobby start service falls back to the first relationship candidate when random starter selection is invalid
ok 644 - private lobby start service falls back to the first relationship candidate when random starter selection is invalid
  ---
  duration_ms: 1.664378
  ...
# Subtest: join attempt service preserves ranked mode when a ranked public lobby starts
ok 645 - join attempt service preserves ranked mode when a ranked public lobby starts
  ---
  duration_ms: 1.345673
  ...
# Subtest: dataset publication service exposes active/fallback accessors and rejects failed candidates
ok 646 - dataset publication service exposes active/fallback accessors and rejects failed candidates
  ---
  duration_ms: 1.477497
  ...
# Subtest: dataset publication service updates canonical players, preserves better names, and replaces active relationships
ok 647 - dataset publication service updates canonical players, preserves better names, and replaces active relationships
  ---
  duration_ms: 1.963647
  ...
# Subtest: dataset publication service appends scheduled relationships without replacing existing ones
ok 648 - dataset publication service appends scheduled relationships without replacing existing ones
  ---
  duration_ms: 0.57395
  ...
# Subtest: dataset publication service ignores blank canonical ids in relationship snapshots before downstream failures
ok 649 - dataset publication service ignores blank canonical ids in relationship snapshots before downstream failures
  ---
  duration_ms: 0.553958
  ...
# Subtest: dataset publication service uses candidate changed-player hints to avoid full snapshot player scans
ok 650 - dataset publication service uses candidate changed-player hints to avoid full snapshot player scans
  ---
  duration_ms: 0.533212
  ...
# Subtest: private lobby rematch handler returns mapped payload and forwards service errors
ok 651 - private lobby rematch handler returns mapped payload and forwards service errors
  ---
  duration_ms: 2.626324
  ...
# Subtest: chat history service leaves ended streams ended when activate is requested
ok 652 - chat history service leaves ended streams ended when activate is requested
  ---
  duration_ms: 1.844779
  ...
# Subtest: guest summary snapshot normalizes non-array recent games
ok 653 - guest summary snapshot normalizes non-array recent games
  ---
  duration_ms: 1.044163
  ...
# Subtest: profile summary service uses default guest session model fallback
ok 654 - profile summary service uses default guest session model fallback
  ---
  duration_ms: 0.525575
  ...
# Subtest: turn timer service clears only matching scopes and preserves other matches
ok 655 - turn timer service clears only matching scopes and preserves other matches
  ---
  duration_ms: 0.755556
  ...
# Subtest: timer service clear falls back when turn timer clear API is unavailable
ok 656 - timer service clear falls back when turn timer clear API is unavailable
  ---
  duration_ms: 0.280108
  ...
# Subtest: timeout resolution clearForMatch removes latest and scoped timeout entries
ok 657 - timeout resolution clearForMatch removes latest and scoped timeout entries
  ---
  duration_ms: 1.313531
  ...
# Subtest: private lobby rematch service covers not-found, forbidden, guest ownership transfer block, and null host account transfer
ok 658 - private lobby rematch service covers not-found, forbidden, guest ownership transfer block, and null host account transfer
  ---
  duration_ms: 2.765134
  ...
# Subtest: private lobby lifecycle service allows host leave only after completed match runtime
ok 659 - private lobby lifecycle service allows host leave only after completed match runtime
  ---
  duration_ms: 0.858237
  ...
# Subtest: private lobby start service clears stale timers when an already-started lobby runtime is completed
ok 660 - private lobby start service clears stale timers when an already-started lobby runtime is completed
  ---
  duration_ms: 1.396577
  ...
# Subtest: private lobby start service finalizes prematch setup using account fallback identities and skips identity-less participants
ok 661 - private lobby start service finalizes prematch setup using account fallback identities and skips identity-less participants
  ---
  duration_ms: 1.033883
  ...
# Subtest: match outcome profile sync service covers empty active lists and guest fallback updates
ok 662 - match outcome profile sync service covers empty active lists and guest fallback updates
  ---
  duration_ms: 1.280874
  ...
# Subtest: match outcome profile sync service covers label mapping, default ratings, and guest win/loss profile updates
ok 663 - match outcome profile sync service covers label mapping, default ratings, and guest win/loss profile updates
  ---
  duration_ms: 1.198955
  ...
# Subtest: match outcome profile sync service covers profile-create fallback and stale dynamic participant identifiers
ok 664 - match outcome profile sync service covers profile-create fallback and stale dynamic participant identifiers
  ---
  duration_ms: 0.749208
  ...
# Subtest: match outcome profile sync service covers non-array participant inputs and fallback rating/integer branches
ok 665 - match outcome profile sync service covers non-array participant inputs and fallback rating/integer branches
  ---
  duration_ms: 0.481874
  ...
# Subtest: match outcome profile sync service keeps ratings unchanged for non-ranked matches
ok 666 - match outcome profile sync service keeps ratings unchanged for non-ranked matches
  ---
  duration_ms: 0.538084
  ...
# Subtest: chain snapshot service skips accepted submissions without ids and de-duplicates alternate usage keys
ok 667 - chain snapshot service skips accepted submissions without ids and de-duplicates alternate usage keys
  ---
  duration_ms: 4.667398
  ...
# Subtest: dataset version repository exposes metadata helpers and clones list results
ok 668 - dataset version repository exposes metadata helpers and clones list results
  ---
  duration_ms: 2.277822
  ...
# Subtest: dataset version metadata helpers throw when no published dataset rows remain
ok 669 - dataset version metadata helpers throw when no published dataset rows remain
  ---
  duration_ms: 7.169977
  ...
# Subtest: sqlite dataset version repository serializes malformed cloned snapshots as empty arrays
ok 670 - sqlite dataset version repository serializes malformed cloned snapshots as empty arrays
  ---
  duration_ms: 4.120001
  ...
# Subtest: chain snapshot service treats non-array alternate contexts as empty while still counting snapshot usage
ok 671 - chain snapshot service treats non-array alternate contexts as empty while still counting snapshot usage
  ---
  duration_ms: 0.601169
  ...
# Subtest: connection validation matches exact blocked seasons and ignores unrelated year-like strings
ok 672 - connection validation matches exact blocked seasons and ignores unrelated year-like strings
  ---
  duration_ms: 3.776997
  ...
# Subtest: connection validation reports plural exhausted team-year links and ignores null or non-array context records
ok 673 - connection validation reports plural exhausted team-year links and ignores null or non-array context records
  ---
  duration_ms: 20.605587
  ...
# Subtest: connection validation ignores missing metadata usage records and blank blocked-season candidates
ok 674 - connection validation ignores missing metadata usage records and blank blocked-season candidates
  ---
  duration_ms: 1.202872
  ...
# Subtest: match runtime service keeps the active participant when turn advancement pauses the match
ok 675 - match runtime service keeps the active participant when turn advancement pauses the match
  ---
  duration_ms: 2.289695
  ...
# Subtest: powerup feedback reconnect summary accepts snapshot input even when stateVersion is not an integer
ok 676 - powerup feedback reconnect summary accepts snapshot input even when stateVersion is not an integer
  ---
  duration_ms: 0.96593
  ...
# Subtest: connection validation publishTurnState resolves active player labels from playerLabel when displayName is blank
ok 677 - connection validation publishTurnState resolves active player labels from playerLabel when displayName is blank
  ---
  duration_ms: 0.844054
  ...
# Subtest: connection validation publishTurnState defaults active player name when match participants are missing
ok 678 - connection validation publishTurnState defaults active player name when match participants are missing
  ---
  duration_ms: 0.629217
  ...
# Subtest: refresh authorization accepts array-form role and secret headers
ok 679 - refresh authorization accepts array-form role and secret headers
  ---
  duration_ms: 2.506211
  ...
# Subtest: dataset refresh scheduler env parses booleans, defaults, and explicit overrides
ok 680 - dataset refresh scheduler env parses booleans, defaults, and explicit overrides
  ---
  duration_ms: 1.69289
  ...
# Subtest: external scheduler handles disabled catchup, non-retryable failures, and next-slot calculations
ok 681 - external scheduler handles disabled catchup, non-retryable failures, and next-slot calculations
  ---
  duration_ms: 2.221973
  ...
# Subtest: external scheduler skips overlapping ticks and duplicate-slot outcomes
ok 682 - external scheduler skips overlapping ticks and duplicate-slot outcomes
  ---
  duration_ms: 0.729555
  ...
# Subtest: external scheduler start and stop manage interval lifecycle and alert-delivery failures
ok 683 - external scheduler start and stop manage interval lifecycle and alert-delivery failures
  ---
  duration_ms: 15.78349
  ...
# Subtest: external scheduler covers defensive parsing, retry edge cases, and non-Error failures
ok 684 - external scheduler covers defensive parsing, retry edge cases, and non-Error failures
  ---
  duration_ms: 1.725718
  ...
# Subtest: join-attempt service initializes public match runtime with account, guest, and fallback participant mappings
ok 685 - join-attempt service initializes public match runtime with account, guest, and fallback participant mappings
  ---
  duration_ms: 7.076624
  ...
# Subtest: join-attempt service uses relationship-backed random starters with fallback defaults when relationships are unavailable
ok 686 - join-attempt service uses relationship-backed random starters with fallback defaults when relationships are unavailable
  ---
  duration_ms: 4.100728
  ...
# Subtest: join-attempt service skips runtime creation when a match already exists or fewer than two active participants remain
ok 687 - join-attempt service skips runtime creation when a match already exists or fewer than two active participants remain
  ---
  duration_ms: 1.451361
  ...
# Subtest: private-lobby start service covers not-found and already-started runtime branches
ok 688 - private-lobby start service covers not-found and already-started runtime branches
  ---
  duration_ms: 1.521578
  ...
# Subtest: private-lobby start service maps fallback guest participants and resolves default seeded starters
ok 689 - private-lobby start service maps fallback guest participants and resolves default seeded starters
  ---
  duration_ms: 1.082244
  ...
# Subtest: join-attempt and private-lobby start services normalize fallback participant identities and seeded starter selection
ok 690 - join-attempt and private-lobby start services normalize fallback participant identities and seeded starter selection
  ---
  duration_ms: 1.757588
  ...
# Subtest: join-attempt prefers a trimmed random canonical starter and private-lobby start falls back when randomIntImplementation is unavailable
ok 691 - join-attempt prefers a trimmed random canonical starter and private-lobby start falls back when randomIntImplementation is unavailable
  ---
  duration_ms: 1.153563
  ...
# Subtest: refresh-run audit service blocks overlapping run creation and delegates in-progress lookup
ok 692 - refresh-run audit service blocks overlapping run creation and delegates in-progress lookup
  ---
  duration_ms: 0.611355
  ...
# Subtest: refresh-run audit service no-change branch uses legacy dataset getter when metadata getter is unavailable
ok 693 - refresh-run audit service no-change branch uses legacy dataset getter when metadata getter is unavailable
  ---
  duration_ms: 0.433525
  ...
# Subtest: sqlite-backed dataset-version repository covers missing rows, candidate updates, listing, and current-row failures
ok 694 - sqlite-backed dataset-version repository covers missing rows, candidate updates, listing, and current-row failures
  ---
  duration_ms: 11.837801
  ...
# Subtest: sqlite-backed dataset-version repository publishCandidate falls back to empty snapshot when candidate lookup returns null at publish time
ok 695 - sqlite-backed dataset-version repository publishCandidate falls back to empty snapshot when candidate lookup returns null at publish time
  ---
  duration_ms: 3.787701
  ...
# Subtest: sqlite-backed dataset-version repository can keep refresh snapshots out of SQLite while hydrating the active dataset from the graph snapshot provider
ok 696 - sqlite-backed dataset-version repository can keep refresh snapshots out of SQLite while hydrating the active dataset from the graph snapshot provider
  ---
  duration_ms: 4.134663
  ...
# Subtest: sqlite-backed dataset-version repository falls back safely when current-graph snapshot provider is missing or throws
ok 697 - sqlite-backed dataset-version repository falls back safely when current-graph snapshot provider is missing or throws
  ---
  duration_ms: 3.872663
  ...
# Subtest: sqlite-backed dataset-version repository clone snapshot fallback branch tolerates non-array detection outcomes
ok 698 - sqlite-backed dataset-version repository clone snapshot fallback branch tolerates non-array detection outcomes
  ---
  duration_ms: 3.302014
  ...
# Subtest: sqlite and in-memory refresh-run repositories cover uniqueness, listing, and in-progress branches
ok 699 - sqlite and in-memory refresh-run repositories cover uniqueness, listing, and in-progress branches
  ---
  duration_ms: 5.448624
  ...
# Subtest: conflict precedence tieBreakApplied true when right wins with equal timestamps
ok 700 - conflict precedence tieBreakApplied true when right wins with equal timestamps
  ---
  duration_ms: 13.191029
  ...
# Subtest: conflict precedence tieBreakApplied false when right wins with different timestamps
ok 701 - conflict precedence tieBreakApplied false when right wins with different timestamps
  ---
  duration_ms: 0.345377
  ...
# Subtest: conflict precedence handles comparing both invalid timestamps (fallback to ID compare)
ok 702 - conflict precedence handles comparing both invalid timestamps (fallback to ID compare)
  ---
  duration_ms: 0.240104
  ...
# Subtest: conflict precedence left wins branch with equal timestamps (tiebreaker applies)
ok 703 - conflict precedence left wins branch with equal timestamps (tiebreaker applies)
  ---
  duration_ms: 0.236137
  ...
# Subtest: conflict precedence handles mixed valid/invalid timestamps on left side
ok 704 - conflict precedence handles mixed valid/invalid timestamps on left side
  ---
  duration_ms: 0.227949
  ...
# Subtest: conflict precedence handles mixed valid/invalid timestamps on right side
ok 705 - conflict precedence handles mixed valid/invalid timestamps on right side
  ---
  duration_ms: 0.19704
  ...
# Subtest: conflict precedence executes right-wins tie-break branch when timestamps match
ok 706 - conflict precedence executes right-wins tie-break branch when timestamps match
  ---
  duration_ms: 0.184637
  ...
# Subtest: conflict precedence tieBreakApplied calculation with Date.parse comparison
ok 707 - conflict precedence tieBreakApplied calculation with Date.parse comparison
  ---
  duration_ms: 0.193341
  ...
# Subtest: conflict precedence right branch uses nullish timestamp fallback in tieBreakApplied
ok 708 - conflict precedence right branch uses nullish timestamp fallback in tieBreakApplied
  ---
  duration_ms: 0.20056
  ...
# Subtest: join attempt service handles realtimeMatchService.getMatch throwing exception
ok 709 - join attempt service handles realtimeMatchService.getMatch throwing exception
  ---
  duration_ms: 0.555452
  ...
# Subtest: join attempt service skips realtime match create when realtime runtime already exists
ok 710 - join attempt service skips realtime match create when realtime runtime already exists
  ---
  duration_ms: 1.408773
  ...
# Subtest: join attempt service uses participant fallback and default timer for realtime runtime
ok 711 - join attempt service uses participant fallback and default timer for realtime runtime
  ---
  duration_ms: 0.555759
  ...
# Subtest: match progress snapshot hashes empty array chain
ok 712 - match progress snapshot hashes empty array chain
  ---
  duration_ms: 0.30611
  ...
# Subtest: match progress snapshot defaults missing chainPlayerIds to empty hash
ok 713 - match progress snapshot defaults missing chainPlayerIds to empty hash
  ---
  duration_ms: 0.196498
  ...
# Subtest: match progress snapshot hashes single-player chain
ok 714 - match progress snapshot hashes single-player chain
  ---
  duration_ms: 0.174731
  ...
# Subtest: match progress snapshot hashes multi-player chain with separator
ok 715 - match progress snapshot hashes multi-player chain with separator
  ---
  duration_ms: 0.170804
  ...
# Subtest: match progress snapshot isUnchanged detects chain state differences
ok 716 - match progress snapshot isUnchanged detects chain state differences
  ---
  duration_ms: 0.221021
  ...
# Subtest: match progress snapshot isUnchanged detects current player context differences
ok 717 - match progress snapshot isUnchanged detects current player context differences
  ---
  duration_ms: 0.19
  ...
# Subtest: match progress snapshot isUnchanged detects score hash differences
ok 718 - match progress snapshot isUnchanged detects score hash differences
  ---
  duration_ms: 0.189469
  ...
# Subtest: private lobby start resolves starting player from relationship repository
ok 719 - private lobby start resolves starting player from relationship repository
  ---
  duration_ms: 0.381188
  ...
# Subtest: private lobby start realtime runtime uses default timer when turnTimerSeconds is missing
ok 720 - private lobby start realtime runtime uses default timer when turnTimerSeconds is missing
  ---
  duration_ms: 0.873931
  ...
# Subtest: private lobby start uses listRelationships when getRandomCanonicalPlayerId unavailable
ok 721 - private lobby start uses listRelationships when getRandomCanonicalPlayerId unavailable
  ---
  duration_ms: 0.337791
  ...
# Subtest: private lobby start returns DEFAULT_ID when no relationships available
ok 722 - private lobby start returns DEFAULT_ID when no relationships available
  ---
  duration_ms: 0.287118
  ...
# Subtest: private lobby start handles random selection with multiple candidates
ok 723 - private lobby start handles random selection with multiple candidates
  ---
  duration_ms: 0.275456
  ...
# Subtest: private lobby start handles randomInt returning invalid index
ok 724 - private lobby start handles randomInt returning invalid index
  ---
  duration_ms: 0.243258
  ...
# Subtest: private lobby start handles randomInt not being a function
ok 725 - private lobby start handles randomInt not being a function
  ---
  duration_ms: 0.220681
  ...
# Subtest: private lobby start resolveStartingPlayerId with whitespace-only player ID
ok 726 - private lobby start resolveStartingPlayerId with whitespace-only player ID
  ---
  duration_ms: 0.294767
  ...
# Subtest: private lobby start resolveStartingPlayerId trims returned player ID
ok 727 - private lobby start resolveStartingPlayerId trims returned player ID
  ---
  duration_ms: 0.271821
  ...
# Subtest: private lobby start resolveStartingPlayerId handles empty relationships array properly
ok 728 - private lobby start resolveStartingPlayerId handles empty relationships array properly
  ---
  duration_ms: 0.274482
  ...
# Subtest: private lobby start resolveStartingPlayerId filters out null/empty player IDs
ok 729 - private lobby start resolveStartingPlayerId filters out null/empty player IDs
  ---
  duration_ms: 0.213089
  ...
# Subtest: private lobby start creates realtime runtime when none exists
ok 730 - private lobby start creates realtime runtime when none exists
  ---
  duration_ms: 1.278068
  ...
# Subtest: turn timer authority handles non-array participants gracefully
ok 731 - turn timer authority handles non-array participants gracefully
  ---
  duration_ms: 3.126439
  ...
# Subtest: turn timer authority calculates next owner when current is at end of list
ok 732 - turn timer authority calculates next owner when current is at end of list
  ---
  duration_ms: 0.265589
  ...
# Subtest: turn timer authority wraps turn owner at end of participant list
ok 733 - turn timer authority wraps turn owner at end of participant list
  ---
  duration_ms: 0.223285
  ...
# Subtest: turn timer authority handles middle turn owner cycling correctly
ok 734 - turn timer authority handles middle turn owner cycling correctly
  ---
  duration_ms: 0.216808
  ...
# Subtest: turn timer authority handles when currentOwner is not in participants list
ok 735 - turn timer authority handles when currentOwner is not in participants list
  ---
  duration_ms: 0.204218
  ...
# Subtest: turn timer authority decays timer correctly when not expired
ok 736 - turn timer authority decays timer correctly when not expired
  ---
  duration_ms: 0.211699
  ...
# Subtest: turn timer authority preserves state object when not initialized
ok 737 - turn timer authority preserves state object when not initialized
  ---
  duration_ms: 0.383934
  ...
# Subtest: turn timer authority handles null currentOwner in nextTurnOwner calculation
ok 738 - turn timer authority handles null currentOwner in nextTurnOwner calculation
  ---
  duration_ms: 0.2008
  ...
# Subtest: turn timer authority handles participant without participantId (missing property)
ok 739 - turn timer authority handles participant without participantId (missing property)
  ---
  duration_ms: 0.18872
  ...
# Subtest: turn timer authority with missing next participant ID falls back to current owner
ok 740 - turn timer authority with missing next participant ID falls back to current owner
  ---
  duration_ms: 0.17828
  ...
# Subtest: turn timer authority falls back to null when next participant id and owner are both nullish
ok 741 - turn timer authority falls back to null when next participant id and owner are both nullish
  ---
  duration_ms: 0.157489
  ...
# Subtest: turn timer authority returns next participant with double-digit index
ok 742 - turn timer authority returns next participant with double-digit index
  ---
  duration_ms: 0.520023
  ...
# Subtest: turn timer authority wraps from last to first participant
ok 743 - turn timer authority wraps from last to first participant
  ---
  duration_ms: 0.260058
  ...
# Subtest: turn timer authority continues when timer does not expire
ok 744 - turn timer authority continues when timer does not expire
  ---
  duration_ms: 0.24224
  ...
# Subtest: turn timer authority nextTurnOwner returns exact fallback when participantId is missing (line 14)
ok 745 - turn timer authority nextTurnOwner returns exact fallback when participantId is missing (line 14)
  ---
  duration_ms: 0.197821
  ...
# Subtest: turn timer authority fallback chain: participantId missing, currentOwner exists (line 14 fallback)
ok 746 - turn timer authority fallback chain: participantId missing, currentOwner exists (line 14 fallback)
  ---
  duration_ms: 0.199615
  ...
# Subtest: turn timer authority with only currentOwner fallback when next participantId and currentOwner exist
ok 747 - turn timer authority with only currentOwner fallback when next participantId and currentOwner exist
  ---
  duration_ms: 0.186855
  ...
# Subtest: turn timer authority handles current owner with missing participantId and next also missing
ok 748 - turn timer authority handles current owner with missing participantId and next also missing
  ---
  duration_ms: 0.190436
  ...
# Subtest: turn timer authority with participants array containing undefined at critical index
ok 749 - turn timer authority with participants array containing undefined at critical index
  ---
  duration_ms: 0.186038
  ...
# Subtest: turn timer authority returns null when single participant has no id
ok 750 - turn timer authority returns null when single participant has no id
  ---
  duration_ms: 0.180001
  ...
# Subtest: conflict precedence left wins with different timestamps (tieBreakApplied false)
ok 751 - conflict precedence left wins with different timestamps (tieBreakApplied false)
  ---
  duration_ms: 0.180599
  ...
# Subtest: conflict precedence right wins with same exact timestamps (second return branch)
ok 752 - conflict precedence right wins with same exact timestamps (second return branch)
  ---
  duration_ms: 0.181503
  ...
# Subtest: conflict precedence right wins due to ID when timestamps equal (line 49 tieBreak true)
ok 753 - conflict precedence right wins due to ID when timestamps equal (line 49 tieBreak true)
  ---
  duration_ms: 0.178536
  ...
# Subtest: conflict precedence right wins due to earlier timestamp (line 49 tieBreak false)
ok 754 - conflict precedence right wins due to earlier timestamp (line 49 tieBreak false)
  ---
  duration_ms: 0.207099
  ...
# Subtest: join attempt service registers realtime match when none exists but match runtime exists
ok 755 - join attempt service registers realtime match when none exists but match runtime exists
  ---
  duration_ms: 0.269687
  ...
# Subtest: join attempt service handles realtime match params calculation with zero timer seconds
ok 756 - join attempt service handles realtime match params calculation with zero timer seconds
  ---
  duration_ms: 0.291891
  ...
# Subtest: join attempt service ensureRealtimeMatchRuntime with match throw (line 320 catch)
ok 757 - join attempt service ensureRealtimeMatchRuntime with match throw (line 320 catch)
  ---
  duration_ms: 0.367214
  ...
# Subtest: join attempt service realtime creation with explicit timerSeconds calculation (line 594)
ok 758 - join attempt service realtime creation with explicit timerSeconds calculation (line 594)
  ---
  duration_ms: 0.237777
  ...
# Subtest: private lobby start handles existing match without participants array (line 193 fallback)
ok 759 - private lobby start handles existing match without participants array (line 193 fallback)
  ---
  duration_ms: 0.566289
  ...
# Subtest: private lobby start handles existing match with participants array (no fallback)
ok 760 - private lobby start handles existing match with participants array (no fallback)
  ---
  duration_ms: 0.492784
  ...
# Subtest: private lobby start with falsy participants (line 193 fallback invoked)
ok 761 - private lobby start with falsy participants (line 193 fallback invoked)
  ---
  duration_ms: 0.459304
  ...
# Subtest: conflict precedence with invalid timestamps (NaN case for line 9-10)
ok 762 - conflict precedence with invalid timestamps (NaN case for line 9-10)
  ---
  duration_ms: 0.166805
  ...
# Subtest: conflict precedence tieBreakApplied calculation with NaN dates
ok 763 - conflict precedence tieBreakApplied calculation with NaN dates
  ---
  duration_ms: 0.155088
  ...
# Subtest: join attempt ensureRealtimeMatchRuntime error handling for getMatch throws
ok 764 - join attempt ensureRealtimeMatchRuntime error handling for getMatch throws
  ---
  duration_ms: 0.478824
  ...
# Subtest: private lobby start matches when existingMatch.participants is falsy (line 193 fallback)
ok 765 - private lobby start matches when existingMatch.participants is falsy (line 193 fallback)
  ---
  duration_ms: 0.442892
  ...
# Subtest: private lobby start when existingMatch.participants is undefined (line 193 ?? right side)
ok 766 - private lobby start when existingMatch.participants is undefined (line 193 ?? right side)
  ---
  duration_ms: 0.252979
  ...
# Subtest: turn timer authority when current owner not in participants list (index === -1)
ok 767 - turn timer authority when current owner not in participants list (index === -1)
  ---
  duration_ms: 1.453965
  ...
# Subtest: turn timer authority when first participant has no participantId
ok 768 - turn timer authority when first participant has no participantId
  ---
  duration_ms: 0.188707
  ...
# Subtest: turn timer authority when nextIndex participant has no ID and currentOwner is null
ok 769 - turn timer authority when nextIndex participant has no ID and currentOwner is null
  ---
  duration_ms: 0.171633
  ...
# Subtest: turn timer authority fallback to currentOwner when nextIndex has no participantId
ok 770 - turn timer authority fallback to currentOwner when nextIndex has no participantId
  ---
  duration_ms: 0.16742
  ...
# Subtest: turn timer authority triple ?? cascade (nextIndex=falsy, currentOwner=null)
ok 771 - turn timer authority triple ?? cascade (nextIndex=falsy, currentOwner=null)
  ---
  duration_ms: 0.159376
  ...
# Subtest: turn timer authority line 14 when nextIndex has valid participantId
ok 772 - turn timer authority line 14 when nextIndex has valid participantId
  ---
  duration_ms: 0.147798
  ...
# Subtest: turn timer authority returns null when all alternatives exhaust
ok 773 - turn timer authority returns null when all alternatives exhaust
  ---
  duration_ms: 0.14116
  ...
# Subtest: conflict precedence compareTimestamps with valid left and NaN right
ok 774 - conflict precedence compareTimestamps with valid left and NaN right
  ---
  duration_ms: 0.168543
  ...
# Subtest: join attempt service handles realtimeMatchService without required methods
ok 775 - join attempt service handles realtimeMatchService without required methods
  ---
  duration_ms: 0.240497
  ...
# Subtest: sqlite connection creates file-backed databases and runs migrations
ok 776 - sqlite connection creates file-backed databases and runs migrations
  ---
  duration_ms: 37.441977
  ...
# Subtest: player account and profile models return null for missing records and support false flags
ok 777 - player account and profile models return null for missing records and support false flags
  ---
  duration_ms: 6.753724
  ...
# Subtest: registration metrics expose empty buckets and snapshots
ok 778 - registration metrics expose empty buckets and snapshots
  ---
  duration_ms: 1.11412
  ...
# Subtest: security event logger sanitizes arrays and can reset recorded events
ok 779 - security event logger sanitizes arrays and can reset recorded events
  ---
  duration_ms: 0.670361
  ...
# Subtest: registration validation service covers available and duplicate states
ok 780 - registration validation service covers available and duplicate states
  ---
  duration_ms: 1.077484
  ...
# Subtest: registration validator reports missing required values for non-string payload fields
ok 781 - registration validator reports missing required values for non-string payload fields
  ---
  duration_ms: 1.133354
  ...
# Subtest: registration create service covers replay hydration failures and duplicate race resolution
ok 782 - registration create service covers replay hydration failures and duplicate race resolution
  ---
  duration_ms: 1.674926
  ...
# Subtest: registration transaction service covers replay, duplicate conflict, and wrapped failures
ok 783 - registration transaction service covers replay, duplicate conflict, and wrapped failures
  ---
  duration_ms: 5.444517
  ...
# Subtest: throttle formatting and failure recording cover seconds-only and default-category paths
ok 784 - throttle formatting and failure recording cover seconds-only and default-category paths
  ---
  duration_ms: 0.687211
  ...
# Subtest: registration routes cover duplicate-email validation and custom invalid categories
ok 785 - registration routes cover duplicate-email validation and custom invalid categories
  ---
  duration_ms: 46.675014
  ...
# Subtest: registration routes return the replay success payload when register resolves an idempotent replay
ok 786 - registration routes return the replay success payload when register resolves an idempotent replay
  ---
  duration_ms: 3.751014
  ...
# Subtest: createApp, startServer, and runCliEntry cover bootstrapping branches
ok 787 - createApp, startServer, and runCliEntry cover bootstrapping branches
  ---
  duration_ms: 93.219133
  ...
# Subtest: createApp applies positive direct-message environment overrides
ok 788 - createApp applies positive direct-message environment overrides
  ---
  duration_ms: 9.527208
  ...
# Subtest: createApp honors explicit dataset snapshot persistence override from environment
ok 789 - createApp honors explicit dataset snapshot persistence override from environment
  ---
  duration_ms: 10.712693
  ...
# Subtest: createApp inline authoritative validator rejects gameplay and canonical failures
ok 790 - createApp inline authoritative validator rejects gameplay and canonical failures
  ---
  duration_ms: 10.789396
  ...
# Subtest: createApp turn-duration resolver falls back when runtime match data is missing or invalid
ok 791 - createApp turn-duration resolver falls back when runtime match data is missing or invalid
  ---
  duration_ms: 9.608319
  ...
# Subtest: createApp hydrates active dataset snapshots from graph state when SQLite snapshot persistence is disabled
ok 792 - createApp hydrates active dataset snapshots from graph state when SQLite snapshot persistence is disabled
  ---
  duration_ms: 10.407716
  ...
# Subtest: current match controller returns 204, payload defaults, and forwards errors
ok 793 - current match controller returns 204, payload defaults, and forwards errors
  ---
  duration_ms: 4.992203
  ...
# Subtest: disconnect diagnostics controller returns summaries and forwards errors
ok 794 - disconnect diagnostics controller returns summaries and forwards errors
  ---
  duration_ms: 0.555558
  ...
# Subtest: reconnect controller uses body and participant fallbacks and forwards errors
ok 795 - reconnect controller uses body and participant fallbacks and forwards errors
  ---
  duration_ms: 0.645389
  ...
# Subtest: match runtime service finds the latest active match for registered and guest actors
ok 796 - match runtime service finds the latest active match for registered and guest actors
  ---
  duration_ms: 1.493572
  ...
# Subtest: match runtime service falls back to newest non-active match and returns clones
ok 797 - match runtime service falls back to newest non-active match and returns clones
  ---
  duration_ms: 0.439091
  ...
# Subtest: match runtime service sorts active matches ahead of non-active matches regardless of insertion order
ok 798 - match runtime service sorts active matches ahead of non-active matches regardless of insertion order
  ---
  duration_ms: 2.112975
  ...
# Subtest: daily snapshot pruning job returns service result and logs success
ok 799 - daily snapshot pruning job returns service result and logs success
  ---
  duration_ms: 3.552412
  ...
# Subtest: daily snapshot pruning job logs thrown Error details and rethrows
ok 800 - daily snapshot pruning job logs thrown Error details and rethrows
  ---
  duration_ms: 1.46794
  ...
# Subtest: daily snapshot pruning job stringifies non-Error failures and preserves undefined stack
ok 801 - daily snapshot pruning job stringifies non-Error failures and preserves undefined stack
  ---
  duration_ms: 0.446062
  ...
# Subtest: refresh mappers expose generic errors, multi-field validation, and fetching accepted responses
ok 802 - refresh mappers expose generic errors, multi-field validation, and fetching accepted responses
  ---
  duration_ms: 2.705563
  ...
# Subtest: start controller returns mapped validation and generic runtime errors
ok 803 - start controller returns mapped validation and generic runtime errors
  ---
  duration_ms: 1.196761
  ...
# Subtest: status controller validates missing refreshRunId values before reaching the repository
ok 804 - status controller validates missing refreshRunId values before reaching the repository
  ---
  duration_ms: 0.467071
  ...
# Subtest: start controller forwards overlap conflicts when another refresh run is still in progress
ok 805 - start controller forwards overlap conflicts when another refresh run is still in progress
  ---
  duration_ms: 0.404328
  ...
# Subtest: dataset refresh env reads defaults and environment overrides
ok 806 - dataset refresh env reads defaults and environment overrides
  ---
  duration_ms: 4.250775
  ...
# Subtest: daily refresh runs enforce failed-run and no-change validation rules
ok 807 - daily refresh runs enforce failed-run and no-change validation rules
  ---
  duration_ms: 1.246976
  ...
# Subtest: candidate, published, binding, and alert models reject invalid inputs
ok 808 - candidate, published, binding, and alert models reject invalid inputs
  ---
  duration_ms: 1.637351
  ...
# Subtest: dataset-refresh models also reject missing required strings and isolated enum failures
ok 809 - dataset-refresh models also reject missing required strings and isolated enum failures
  ---
  duration_ms: 2.349606
  ...
# Subtest: scheduler computes daily slots at fixed UTC hour boundaries
ok 810 - scheduler computes daily slots at fixed UTC hour boundaries
  ---
  duration_ms: 2.660334
  ...
# Subtest: scheduler uses the default clock fallback when no clock is provided
ok 811 - scheduler uses the default clock fallback when no clock is provided
  ---
  duration_ms: 0.5988
  ...
# Subtest: scheduler log formatter supports plain and detailed messages
ok 812 - scheduler log formatter supports plain and detailed messages
  ---
  duration_ms: 0.260257
  ...
# Subtest: startup catch-up triggers the most recent slot and inspects run outcome
ok 813 - startup catch-up triggers the most recent slot and inspects run outcome
  ---
  duration_ms: 2.406012
  ...
# Subtest: scheduler skips overlapping slots, alerts once, and does not repeat the same slot
ok 814 - scheduler skips overlapping slots, alerts once, and does not repeat the same slot
  ---
  duration_ms: 0.737882
  ...
# Subtest: scheduler retries trigger failures with backoff and alerts after retry exhaustion
ok 815 - scheduler retries trigger failures with backoff and alerts after retry exhaustion
  ---
  duration_ms: 0.795805
  ...
# Subtest: scheduler default waiter executes during retry backoff
ok 816 - scheduler default waiter executes during retry backoff
  ---
  duration_ms: 13.644453
  ...
# Subtest: scheduler covers non-retryable message mapping and missing logger.error branch
ok 817 - scheduler covers non-retryable message mapping and missing logger.error branch
  ---
  duration_ms: 1.166282
  ...
# Subtest: scheduler alerts when a triggered run finishes with a terminal failed status
ok 818 - scheduler alerts when a triggered run finishes with a terminal failed status
  ---
  duration_ms: 0.484392
  ...
# Subtest: scheduler logs pruning completion warnings when cleanup reports non-fatal errors
ok 819 - scheduler logs pruning completion warnings when cleanup reports non-fatal errors
  ---
  duration_ms: 0.567338
  ...
# Subtest: scheduler handles pruning failure and alert-delivery failure without throwing
ok 820 - scheduler handles pruning failure and alert-delivery failure without throwing
  ---
  duration_ms: 0.601285
  ...
# Subtest: scheduler skips second same-day prune when tick runs again for an already-handled slot
ok 821 - scheduler skips second same-day prune when tick runs again for an already-handled slot
  ---
  duration_ms: 0.541114
  ...
# Subtest: scheduler handles prune failure with Error when pruning alert integration is disabled
ok 822 - scheduler handles prune failure with Error when pruning alert integration is disabled
  ---
  duration_ms: 0.408509
  ...
# Subtest: scheduler stringifies Error-based pruning alert delivery failures
ok 823 - scheduler stringifies Error-based pruning alert delivery failures
  ---
  duration_ms: 1.57278
  ...
# Subtest: scheduler catches synchronous pruning-alert notifier failures
ok 824 - scheduler catches synchronous pruning-alert notifier failures
  ---
  duration_ms: 0.450121
  ...
# Subtest: source ingestion filters by cutoff, supports live NHL payloads, and source normalization rejects malformed payloads
ok 825 - source ingestion filters by cutoff, supports live NHL payloads, and source normalization rejects malformed payloads
  ---
  duration_ms: 20.25298
  ...
# Subtest: source normalization canonicalizes player ordering while keeping names bound to ids
ok 826 - source normalization canonicalizes player ordering while keeping names bound to ids
  ---
  duration_ms: 0.358854
  ...
# Subtest: live NHL source ingestion covers bootstrap lookbacks, nested roster payloads, and error branches
ok 827 - live NHL source ingestion covers bootstrap lookbacks, nested roster payloads, and error branches
  ---
  duration_ms: 2.589752
  ...
# Subtest: live NHL source ingestion skips completed games that do not expose a usable timestamp
ok 828 - live NHL source ingestion skips completed games that do not expose a usable timestamp
  ---
  duration_ms: 0.633089
  ...
# Subtest: live NHL source ingestion supports direct game arrays, gameId fallback, and sparse gameWeek entries
ok 829 - live NHL source ingestion supports direct game arrays, gameId fallback, and sparse gameWeek entries
  ---
  duration_ms: 0.951827
  ...
# Subtest: live NHL source ingestion reads skaters from playerByGameStats while preserving team metadata
ok 830 - live NHL source ingestion reads skaters from playerByGameStats while preserving team metadata
  ---
  duration_ms: 1.114465
  ...
# Subtest: live NHL source ingestion prefers landing full names and falls back when landing lookup times out
ok 831 - live NHL source ingestion prefers landing full names and falls back when landing lookup times out
  ---
  duration_ms: 27.020184
  ...
# Subtest: live NHL source ingestion prefers personId over id and ignores id-only roster entries
ok 832 - live NHL source ingestion prefers personId over id and ignores id-only roster entries
  ---
  duration_ms: 1.732651
  ...
# Subtest: refresh retry policy retries operations and failure classifier maps all supported outcomes
ok 833 - refresh retry policy retries operations and failure classifier maps all supported outcomes
  ---
  duration_ms: 0.681918
  ...
# Subtest: dataset repositories and binding service cover not-found, fallback, and binding-preservation branches
ok 834 - dataset repositories and binding service cover not-found, fallback, and binding-preservation branches
  ---
  duration_ms: 6.578483
  ...
# Subtest: in-memory dataset repository and binding models cover release and active-update branches
ok 835 - in-memory dataset repository and binding models cover release and active-update branches
  ---
  duration_ms: 0.487503
  ...
# Subtest: dataset binding service and repository cover active-match creation and released-binding lookup paths
ok 836 - dataset binding service and repository cover active-match creation and released-binding lookup paths
  ---
  duration_ms: 0.328098
  ...
# Subtest: dataset refresh metrics report completed and in-progress run timing correctly
ok 837 - dataset refresh metrics report completed and in-progress run timing correctly
  ---
  duration_ms: 0.331426
  ...
# Subtest: candidate dataset service removes records from the inherited snapshot and can flag forced integrity failures
ok 838 - candidate dataset service removes records from the inherited snapshot and can flag forced integrity failures
  ---
  duration_ms: 1.335715
  ...
# Subtest: candidate dataset service consolidates per-game duplicates into one context-level relationship
ok 839 - candidate dataset service consolidates per-game duplicates into one context-level relationship
  ---
  duration_ms: 0.544259
  ...
# Subtest: candidate dataset service preserves id-to-name mapping when record orientation changes
ok 840 - candidate dataset service preserves id-to-name mapping when record orientation changes
  ---
  duration_ms: 1.033557
  ...
# Subtest: candidate dataset service prefers newer source names when incompatible strong names conflict
ok 841 - candidate dataset service prefers newer source names when incompatible strong names conflict
  ---
  duration_ms: 0.422302
  ...
# Subtest: player relationship repository can replace the active snapshot with defaulted relationship metadata
ok 842 - player relationship repository can replace the active snapshot with defaulted relationship metadata
  ---
  duration_ms: 5.824216
  ...
# Subtest: player relationship repository helper utilities cover equivalence and chunking branches
ok 843 - player relationship repository helper utilities cover equivalence and chunking branches
  ---
  duration_ms: 0.441007
  ...
# Subtest: player relationship repository replacement handles removed relationship ids during diffing
ok 844 - player relationship repository replacement handles removed relationship ids during diffing
  ---
  duration_ms: 0.502588
  ...
# Subtest: dataset metadata and audit helpers fall back to legacy repository methods when metadata helpers are absent
ok 845 - dataset metadata and audit helpers fall back to legacy repository methods when metadata helpers are absent
  ---
  duration_ms: 1.331478
  ...
# Subtest: direct-message error presenter, access guard, and permission service cover forbidden and not-found branches
ok 846 - direct-message error presenter, access guard, and permission service cover forbidden and not-found branches
  ---
  duration_ms: 4.1338
  ...
# Subtest: direct-message moderation, rate-limit, and retention services cover validation, blocking, and expiry branches
ok 847 - direct-message moderation, rate-limit, and retention services cover validation, blocking, and expiry branches
  ---
  duration_ms: 4.522285
  ...
# Subtest: direct-message realtime helpers clone events and publish pending reconnect deliveries on subscribe
ok 848 - direct-message realtime helpers clone events and publish pending reconnect deliveries on subscribe
  ---
  duration_ms: 0.967376
  ...
# Subtest: direct-message controller, repositories, and service edge branches stay stable
ok 849 - direct-message controller, repositories, and service edge branches stay stable
  ---
  duration_ms: 23.200155
  ...
# Subtest: toErrorResponse preserves ApiError details
ok 850 - toErrorResponse preserves ApiError details
  ---
  duration_ms: 3.267457
  ...
# Subtest: toErrorResponse hides unexpected error internals
ok 851 - toErrorResponse hides unexpected error internals
  ---
  duration_ms: 0.375679
  ...
# Subtest: friends limit policy and search service cover nullish and cap branches
ok 852 - friends limit policy and search service cover nullish and cap branches
  ---
  duration_ms: 4.354176
  ...
# Subtest: friends list service filters inactive friends and falls back to ids for missing account lookups
ok 853 - friends list service filters inactive friends and falls back to ids for missing account lookups
  ---
  duration_ms: 12.181866
  ...
# Subtest: friend request service fails fast for unavailable backends and blank usernames
ok 854 - friend request service fails fast for unavailable backends and blank usernames
  ---
  duration_ms: 1.007655
  ...
# Subtest: friend request service falls back to the requester id when the sender account lookup misses
ok 855 - friend request service falls back to the requester id when the sender account lookup misses
  ---
  duration_ms: 1.353608
  ...
# Subtest: friend request response service expires stale requests and rejects invalid accept states
ok 856 - friend request response service expires stale requests and rejects invalid accept states
  ---
  duration_ms: 3.345324
  ...
# Subtest: friend request response service can fail fast before loading the request
ok 857 - friend request response service can fail fast before loading the request
  ---
  duration_ms: 0.38779
  ...
# Subtest: friend request response service falls back to the recipient id in decline notifications
ok 858 - friend request response service falls back to the recipient id in decline notifications
  ---
  duration_ms: 0.490964
  ...
# Subtest: friend remove service exposes temporary unavailability before deleting friendships
ok 859 - friend remove service exposes temporary unavailability before deleting friendships
  ---
  duration_ms: 0.369717
  ...
# Subtest: friends router forwards accept and decline failures through error middleware
ok 860 - friends router forwards accept and decline failures through error middleware
  ---
  duration_ms: 21.864384
  ...
# Subtest: friends router forwards search failures through error middleware
ok 861 - friends router forwards search failures through error middleware
  ---
  duration_ms: 3.352162
  ...
# Subtest: friend helpers normalize expiry defaults, canonical ordering, and privacy-safe presence
ok 862 - friend helpers normalize expiry defaults, canonical ordering, and privacy-safe presence
  ---
  duration_ms: 15.94344
  ...
# Subtest: friends realtime publisher and notifier expose replayable, redacted events
ok 863 - friends realtime publisher and notifier expose replayable, redacted events
  ---
  duration_ms: 1.161593
  ...
# Subtest: friendship and request repositories persist, query, expire, and remove records
ok 864 - friendship and request repositories persist, query, expire, and remove records
  ---
  duration_ms: 8.182838
  ...
# Subtest: friends idempotency service replays stored responses and rejects key reuse
ok 865 - friends idempotency service replays stored responses and rejects key reuse
  ---
  duration_ms: 5.856972
  ...
# Subtest: friends metrics, search service, expiry worker, presence service, and response service cover direct branches
ok 866 - friends metrics, search service, expiry worker, presence service, and response service cover direct branches
  ---
  duration_ms: 45.43695
  ...
# Subtest: graph maintenance config reads defaults and parses explicit environment overrides
ok 867 - graph maintenance config reads defaults and parses explicit environment overrides
  ---
  duration_ms: 3.619413
  ...
# Subtest: graph model helpers normalize NHL API shapes and reject invalid identity or evidence input
ok 868 - graph model helpers normalize NHL API shapes and reject invalid identity or evidence input
  ---
  duration_ms: 2.906058
  ...
# Subtest: graph batch, lag, failure, player, and teammate models expose stable lifecycle data
ok 869 - graph batch, lag, failure, player, and teammate models expose stable lifecycle data
  ---
  duration_ms: 2.017589
  ...
# Subtest: repository and observability services keep current and query-ready graph state separate
ok 870 - repository and observability services keep current and query-ready graph state separate
  ---
  duration_ms: 14.693884
  ...
# Subtest: repository teammate upsert derives storage keys from fallback field values when relationshipId is blank
ok 871 - repository teammate upsert derives storage keys from fallback field values when relationshipId is blank
  ---
  duration_ms: 0.375476
  ...
# Subtest: repository hydration from Neo4j snapshot keeps only active query-ready relationships
ok 872 - repository hydration from Neo4j snapshot keeps only active query-ready relationships
  ---
  duration_ms: 2.381565
  ...
# Subtest: repository listTeamYearOptions and random-player selection cover single-player and extracted-year branches
ok 873 - repository listTeamYearOptions and random-player selection cover single-player and extracted-year branches
  ---
  duration_ms: 0.768286
  ...
# Subtest: repository team-season and team-year queries skip inactive rows by default and include them when requested
ok 874 - repository team-season and team-year queries skip inactive rows by default and include them when requested
  ---
  duration_ms: 0.67261
  ...
# Subtest: request validator and identity resolver enforce malformed-input and duplicate-identity rules
ok 875 - request validator and identity resolver enforce malformed-input and duplicate-identity rules
  ---
  duration_ms: 2.610589
  ...
# Subtest: ingestion, recovery, jobs, and query services cover duplicate, missing-player, lag, and retry branches
ok 876 - ingestion, recovery, jobs, and query services cover duplicate, missing-player, lag, and retry branches
  ---
  duration_ms: 7.073741
  ...
# Subtest: graph routes reject unauthorized callers and surface request-validation errors
ok 877 - graph routes reject unauthorized callers and surface request-validation errors
  ---
  duration_ms: 90.316797
  ...
# Subtest: player relationship repository covers fallback storage-key normalization and random-id fallback branches
ok 878 - player relationship repository covers fallback storage-key normalization and random-id fallback branches
  ---
  duration_ms: 0.511737
  ...
# Subtest: player relationship repository explicitly covers nullish season-year extraction and random-index fallbacks
ok 879 - player relationship repository explicitly covers nullish season-year extraction and random-index fallbacks
  ---
  duration_ms: 0.364272
  ...
# Subtest: ApiError details merge into the serialized response body
ok 880 - ApiError details merge into the serialized response body
  ---
  duration_ms: 3.184538
  ...
# Subtest: guest authz guard allows anonymous create and rejects non-guest retry credentials
ok 881 - guest authz guard allows anonymous create and rejects non-guest retry credentials
  ---
  duration_ms: 0.696384
  ...
# Subtest: guest models support missing, saved, updated, and redacted states
ok 882 - guest models support missing, saved, updated, and redacted states
  ---
  duration_ms: 1.676017
  ...
# Subtest: guest operational event service records provided timestamps and resets stored events
ok 883 - guest operational event service records provided timestamps and resets stored events
  ---
  duration_ms: 0.505885
  ...
# Subtest: retry window policy opens, describes, and expires quantified retry windows
ok 884 - retry window policy opens, describes, and expires quantified retry windows
  ---
  duration_ms: 0.896109
  ...
# Subtest: cooldown policy covers active cooldowns, expiry cleanup, and threshold activation
ok 885 - cooldown policy covers active cooldowns, expiry cleanup, and threshold activation
  ---
  duration_ms: 1.159383
  ...
# Subtest: guest session manager rejects invalid modes, expires retry windows, and logs reuse attempts
ok 886 - guest session manager rejects invalid modes, expires retry windows, and logs reuse attempts
  ---
  duration_ms: 2.704479
  ...
# Subtest: guest realtime integrity service covers failure, cleanup, success, and exit branches
ok 887 - guest realtime integrity service covers failure, cleanup, success, and exit branches
  ---
  duration_ms: 1.007157
  ...
# Subtest: guest start flow handles generic failures without partial session ids
ok 888 - guest start flow handles generic failures without partial session ids
  ---
  duration_ms: 0.858675
  ...
# Subtest: guest start-flow service covers safe-retry success, timeout guardrail, retry success, and retry failure
ok 889 - guest start-flow service covers safe-retry success, timeout guardrail, retry success, and retry failure
  ---
  duration_ms: 1.088552
  ...
# Subtest: guest session router forwards unexpected create failures to the error handler
ok 890 - guest session router forwards unexpected create failures to the error handler
  ---
  duration_ms: 22.20308
  ...
# Subtest: guest session router forwards unexpected delete failures to the error handler
ok 891 - guest session router forwards unexpected delete failures to the error handler
  ---
  duration_ms: 5.395377
  ...
# Subtest: join error helpers create known errors and normalize unknown failures
ok 892 - join error helpers create known errors and normalize unknown failures
  ---
  duration_ms: 2.639146
  ...
# Subtest: join match env loader reads defaults and honors explicit env overrides
ok 893 - join match env loader reads defaults and honors explicit env overrides
  ---
  duration_ms: 0.476314
  ...
# Subtest: session auth middleware resolves registered and guest sessions and rejects invalid access
ok 894 - session auth middleware resolves registered and guest sessions and rejects invalid access
  ---
  duration_ms: 0.918102
  ...
# Subtest: session auth middleware covers guest fallback alias, invalid guest headers, and fully missing auth headers
ok 895 - session auth middleware covers guest fallback alias, invalid guest headers, and fully missing auth headers
  ---
  duration_ms: 0.357454
  ...
# Subtest: session auth middleware falls back to the original registered session when presence refresh returns null
ok 896 - session auth middleware falls back to the original registered session when presence refresh returns null
  ---
  duration_ms: 0.278794
  ...
# Subtest: session auth middleware uses the default player-account model when none is provided
ok 897 - session auth middleware uses the default player-account model when none is provided
  ---
  duration_ms: 0.19574
  ...
# Subtest: join validation service normalizes valid requests and rejects invalid payloads
ok 898 - join validation service normalizes valid requests and rejects invalid payloads
  ---
  duration_ms: 1.12928
  ...
# Subtest: join deduplication service reuses matching requests and rejects conflicting payloads
ok 899 - join deduplication service reuses matching requests and rejects conflicting payloads
  ---
  duration_ms: 0.702476
  ...
# Subtest: join placement service covers private placement success, mapped private errors, and stale snapshots
ok 900 - join placement service covers private placement success, mapped private errors, and stale snapshots
  ---
  duration_ms: 4.093289
  ...
# Subtest: join placement service falls back to a visibility-only private ruleset when lobby settings are absent
ok 901 - join placement service falls back to a visibility-only private ruleset when lobby settings are absent
  ---
  duration_ms: 0.394191
  ...
# Subtest: join placement service covers random success and random rejection mappings
ok 902 - join placement service covers random success and random rejection mappings
  ---
  duration_ms: 1.731903
  ...
# Subtest: join placement service covers active/paused status mappings and random lobby-full api errors
ok 903 - join placement service covers active/paused status mappings and random lobby-full api errors
  ---
  duration_ms: 0.602809
  ...
# Subtest: join placement service uses the default clock when one is not provided
ok 904 - join placement service uses the default clock when one is not provided
  ---
  duration_ms: 0.371062
  ...
# Subtest: join match controller validates undefined request bodies as empty payload objects
ok 905 - join match controller validates undefined request bodies as empty payload objects
  ---
  duration_ms: 0.672855
  ...
# Subtest: join match controller uses the default clock when one is not provided
ok 906 - join match controller uses the default clock when one is not provided
  ---
  duration_ms: 0.600653
  ...
# Subtest: join flow logger and match channel support record/list/reset and event subscriptions
ok 907 - join flow logger and match channel support record/list/reset and event subscriptions
  ---
  duration_ms: 0.699248
  ...
# Subtest: snapshot staleness helper reports stale and fresh values
ok 908 - snapshot staleness helper reports stale and fresh values
  ---
  duration_ms: 0.197653
  ...
# Subtest: chat utility edge cases cover unsupported payloads, cleanup helpers, and explicit role inference
ok 909 - chat utility edge cases cover unsupported payloads, cleanup helpers, and explicit role inference
  ---
  duration_ms: 5.66134
  ...
# Subtest: requireLobbyParticipant resolves account and guest participants and rejects missing auth, lobbies, and participants
ok 910 - requireLobbyParticipant resolves account and guest participants and rejects missing auth, lobbies, and participants
  ---
  duration_ms: 47.836435
  ...
# Subtest: requireLobbyParticipant uses the default player-account model when none is provided
ok 911 - requireLobbyParticipant uses the default player-account model when none is provided
  ---
  duration_ms: 10.682843
  ...
# Subtest: chat send service returns duplicate reconnect results when a message was already delivered
ok 912 - chat send service returns duplicate reconnect results when a message was already delivered
  ---
  duration_ms: 3.180715
  ...
# Subtest: chat send service flush marks failed retries and emits resend diagnostics when replay delivery errors
ok 913 - chat send service flush marks failed retries and emits resend diagnostics when replay delivery errors
  ---
  duration_ms: 1.058484
  ...
# Subtest: chat send service falls back to accountId and participantId sender identities and records unknown resend failures
ok 914 - chat send service falls back to accountId and participantId sender identities and records unknown resend failures
  ---
  duration_ms: 1.848573
  ...
# Subtest: chat send service falls back to Unknown player display labels when participant identity labels are missing
ok 915 - chat send service falls back to Unknown player display labels when participant identity labels are missing
  ---
  duration_ms: 0.496918
  ...
# Subtest: chat send service defaults support disabled-chat rejections and lobby cleanup
ok 916 - chat send service defaults support disabled-chat rejections and lobby cleanup
  ---
  duration_ms: 1.002398
  ...
# Subtest: chat send service reuses locked streams and clears expired lobby history during sync
ok 917 - chat send service reuses locked streams and clears expired lobby history during sync
  ---
  duration_ms: 1.008501
  ...
# Subtest: chat send service reactivates locked streams when the authoritative match is completed
ok 918 - chat send service reactivates locked streams when the authoritative match is completed
  ---
  duration_ms: 0.541879
  ...
# Subtest: chat send service reports missing participants and rethrows unexpected history failures
ok 919 - chat send service reports missing participants and rethrows unexpected history failures
  ---
  duration_ms: 0.785275
  ...
# Subtest: chat controller duplicate responses omit existingMessage when replay metadata is unavailable
ok 920 - chat controller duplicate responses omit existingMessage when replay metadata is unavailable
  ---
  duration_ms: 1.054195
  ...
# Subtest: lobby chat socket publishes structured errors for history failures before rethrowing
ok 921 - lobby chat socket publishes structured errors for history failures before rethrowing
  ---
  duration_ms: 0.604035
  ...
# Subtest: chat policy service exposes defaults, resolves participant state, and rejects unsupported permissions
ok 922 - chat policy service exposes defaults, resolves participant state, and rejects unsupported permissions
  ---
  duration_ms: 4.839678
  ...
# Subtest: chat rate limiter opens new windows, enforces cooldown, and resets after expiry
ok 923 - chat rate limiter opens new windows, enforces cooldown, and resets after expiry
  ---
  duration_ms: 0.9703
  ...
# Subtest: chat idempotency store queues retries and updates sent, failed, and expired states
ok 924 - chat idempotency store queues retries and updates sent, failed, and expired states
  ---
  duration_ms: 2.207022
  ...
# Subtest: chat history service appends ordered messages, enforces limits, and simulates history failures
ok 925 - chat history service appends ordered messages, enforces limits, and simulates history failures
  ---
  duration_ms: 1.019474
  ...
# Subtest: chat moderation service validates payloads, blocks configured terms, and fails closed when unavailable
ok 926 - chat moderation service validates payloads, blocks configured terms, and fails closed when unavailable
  ---
  duration_ms: 1.082536
  ...
# Subtest: chat error helpers and realtime publisher expose stable cloned contracts
ok 927 - chat error helpers and realtime publisher expose stable cloned contracts
  ---
  duration_ms: 0.886781
  ...
# Subtest: lobby invite router omits deliveryChannel when no delivery attempts have been recorded
ok 928 - lobby invite router omits deliveryChannel when no delivery attempts have been recorded
  ---
  duration_ms: 21.563069
  ...
# Subtest: lobby invite router exposes the received-invite inbox for the active account
ok 929 - lobby invite router exposes the received-invite inbox for the active account
  ---
  duration_ms: 1.559285
  ...
# Subtest: lobby invite router forwards received-invite inbox failures through error middleware
ok 930 - lobby invite router forwards received-invite inbox failures through error middleware
  ---
  duration_ms: 1.635697
  ...
# Subtest: invite models expose stable expiry, reservation, delivery, and presence helpers
ok 931 - invite models expose stable expiry, reservation, delivery, and presence helpers
  ---
  duration_ms: 3.967504
  ...
# Subtest: invite realtime publisher replays events to subscribers and supports clear operations
ok 932 - invite realtime publisher replays events to subscribers and supports clear operations
  ---
  duration_ms: 0.804115
  ...
# Subtest: friend presence service lists online and offline friends and honors failure counters
ok 933 - friend presence service lists online and offline friends and honors failure counters
  ---
  duration_ms: 59.37959
  ...
# Subtest: invite delivery service queues offline invites, records delivery failures, and preserves retry attempt counts
ok 934 - invite delivery service queues offline invites, records delivery failures, and preserves retry attempt counts
  ---
  duration_ms: 1.765999
  ...
# Subtest: lobby invite service allows invite-enabled teammates and rejects unauthorized or invalid requests
ok 935 - lobby invite service allows invite-enabled teammates and rejects unauthorized or invalid requests
  ---
  duration_ms: 14.132671
  ...
# Subtest: invite delivery service supports in-app-only delivery when realtime publishing is unavailable
ok 936 - invite delivery service supports in-app-only delivery when realtime publishing is unavailable
  ---
  duration_ms: 0.549117
  ...
# Subtest: lobby repository returns null when updating an invite that does not exist
ok 937 - lobby repository returns null when updating an invite that does not exist
  ---
  duration_ms: 1.074691
  ...
# Subtest: lobby invite service covers dependency guards, duplicate invite detection, and unresolved friends
ok 938 - lobby invite service covers dependency guards, duplicate invite detection, and unresolved friends
  ---
  duration_ms: 18.391488
  ...
# Subtest: lobby invite service maps friend-list states for available, invited, retryable, and in-lobby players
ok 939 - lobby invite service maps friend-list states for available, invited, retryable, and in-lobby players
  ---
  duration_ms: 10.930268
  ...
# Subtest: lobby invite service lists actionable received invites with current invite-link metadata
ok 940 - lobby invite service lists actionable received invites with current invite-link metadata
  ---
  duration_ms: 11.412603
  ...
# Subtest: lobby invite service marks live-match inbox entries as spectator opens when late player joins are closed
ok 941 - lobby invite service marks live-match inbox entries as spectator opens when late player joins are closed
  ---
  duration_ms: 10.155923
  ...
# Subtest: lobby invite service keeps live-match inbox entries in player mode when late joins are allowed and space remains
ok 942 - lobby invite service keeps live-match inbox entries in player mode when late joins are allowed and space remains
  ---
  duration_ms: 9.65828
  ...
# Subtest: lobby invite service keeps only the newest received invite for a lobby inbox entry
ok 943 - lobby invite service keeps only the newest received invite for a lobby inbox entry
  ---
  duration_ms: 8.762087
  ...
# Subtest: lobby invite service omits received invites when the invitee is already in the lobby
ok 944 - lobby invite service omits received invites when the invitee is already in the lobby
  ---
  duration_ms: 9.496664
  ...
# Subtest: lobby invite service omits failed and expired received invites from the inbox
ok 945 - lobby invite service omits failed and expired received invites from the inbox
  ---
  duration_ms: 10.16364
  ...
# Subtest: lobby invite service omits received invites that reference a missing lobby
ok 946 - lobby invite service omits received invites that reference a missing lobby
  ---
  duration_ms: 15.992873
  ...
# Subtest: lobby invite service omits received invites when the current lobby invite credential is inactive
ok 947 - lobby invite service omits received invites when the current lobby invite credential is inactive
  ---
  duration_ms: 10.305271
  ...
# Subtest: lobby invite service omits received invites when the current lobby invite credential is missing
ok 948 - lobby invite service omits received invites when the current lobby invite credential is missing
  ---
  duration_ms: 9.909988
  ...
# Subtest: lobby invite service falls back to the inviter account id when presence lookup fails for inbox display
ok 949 - lobby invite service falls back to the inviter account id when presence lookup fails for inbox display
  ---
  duration_ms: 8.997111
  ...
# Subtest: lobby invite service falls back to the inviter account id when presence lookup returns no display name
ok 950 - lobby invite service falls back to the inviter account id when presence lookup returns no display name
  ---
  duration_ms: 11.403645
  ...
# Subtest: lobby invite acceptance succeeds without invite realtime publishing and falls back to the account id when presence lookup fails
ok 951 - lobby invite acceptance succeeds without invite realtime publishing and falls back to the account id when presence lookup fails
  ---
  duration_ms: 9.401761
  ...
# Subtest: lobby invite acceptance falls back to spectator mode when the live private match is already running
ok 952 - lobby invite acceptance falls back to spectator mode when the live private match is already running
  ---
  duration_ms: 11.506807
  ...
# Subtest: lobby invite acceptance surfaces spectator realtime failures so the invitee can retry
ok 953 - lobby invite acceptance surfaces spectator realtime failures so the invitee can retry
  ---
  duration_ms: 10.455806
  ...
# Subtest: lobby invite acceptance falls back to the default realtime failure code when spectator join throws a generic error
ok 954 - lobby invite acceptance falls back to the default realtime failure code when spectator join throws a generic error
  ---
  duration_ms: 9.381368
  ...
# Subtest: lobby invite acceptance still rejects late joins when spectator services are unavailable
ok 955 - lobby invite acceptance still rejects late joins when spectator services are unavailable
  ---
  duration_ms: 9.041028
  ...
# Subtest: expired invites are rejected before lobby join begins
ok 956 - expired invites are rejected before lobby join begins
  ---
  duration_ms: 8.550018
  ...
# Subtest: joined invitees do not consume reservation capacity when a later invite is accepted
ok 957 - joined invitees do not consume reservation capacity when a later invite is accepted
  ---
  duration_ms: 21.165718
  ...
# Subtest: already joined invitees receive a fallback reservation window when the invite was never accepted
ok 958 - already joined invitees receive a fallback reservation window when the invite was never accepted
  ---
  duration_ms: 10.619372
  ...
# Subtest: expired invites become replaceable and no longer appear as active friend-list statuses
ok 959 - expired invites become replaceable and no longer appear as active friend-list statuses
  ---
  duration_ms: 9.232106
  ...
# Subtest: createLobbyParticipant falls back to an empty powerup selection when selectedPowerupIds is not an array
ok 960 - createLobbyParticipant falls back to an empty powerup selection when selectedPowerupIds is not an array
  ---
  duration_ms: 2.988407
  ...
# Subtest: createTurnState omits turnDurationSeconds when the supplied value is not a positive integer
ok 961 - createTurnState omits turnDurationSeconds when the supplied value is not a positive integer
  ---
  duration_ms: 0.380495
  ...
# Subtest: match powerup models and small services cover validation, defaults, and cloning branches
ok 962 - match powerup models and small services cover validation, defaults, and cloning branches
  ---
  duration_ms: 22.313197
  ...
# Subtest: match powerup controller covers request validation, success handlers, and error forwarding
ok 963 - match powerup controller covers request validation, success handlers, and error forwarding
  ---
  duration_ms: 5.526472
  ...
# Subtest: feedback and opponent usage access middleware reject malformed guest authentication headers
ok 964 - feedback and opponent usage access middleware reject malformed guest authentication headers
  ---
  duration_ms: 1.326732
  ...
# Subtest: match powerup participant middleware covers trust, runtime seeding, invalid loadouts, and denial paths
ok 965 - match powerup participant middleware covers trust, runtime seeding, invalid loadouts, and denial paths
  ---
  duration_ms: 3.945849
  ...
# Subtest: match powerup participant middleware seeds runtime when debug snapshots are unavailable and selectedPowerupIds are malformed
ok 966 - match powerup participant middleware seeds runtime when debug snapshots are unavailable and selectedPowerupIds are malformed
  ---
  duration_ms: 0.618505
  ...
# Subtest: app-backed match powerup validation checks graph flags, relationship lookup, and default pass-through
ok 967 - app-backed match powerup validation checks graph flags, relationship lookup, and default pass-through
  ---
  duration_ms: 53.428731
  ...
# Subtest: match powerup activation rejects missing participants and unknown powerups
ok 968 - match powerup activation rejects missing participants and unknown powerups
  ---
  duration_ms: 14.571748
  ...
# Subtest: match powerup activation, feedback, and opponent usage services cover remaining small branches
ok 969 - match powerup activation, feedback, and opponent usage services cover remaining small branches
  ---
  duration_ms: 1.806797
  ...
# Subtest: feedback and opponent usage controllers cover snapshot fallbacks and participant validation
ok 970 - feedback and opponent usage controllers cover snapshot fallbacks and participant validation
  ---
  duration_ms: 1.052641
  ...
# Subtest: match turn websocket server relays feedback and opponent usage events and handles large payloads
ok 971 - match turn websocket server relays feedback and opponent usage events and handles large payloads
  ---
  duration_ms: 8.58303
  ...
# Subtest: app-level block target catalog resolver skips malformed optimized team/year entries
ok 972 - app-level block target catalog resolver skips malformed optimized team/year entries
  ---
  duration_ms: 13.150245
  ...
# Subtest: app-level block target catalog resolver falls back to relationship scans when optimized options are empty
ok 973 - app-level block target catalog resolver falls back to relationship scans when optimized options are empty
  ---
  duration_ms: 12.497584
  ...
# Subtest: app-level block target catalog resolver covers nullish year fallbacks in optimized and relationship-scan paths
ok 974 - app-level block target catalog resolver covers nullish year fallbacks in optimized and relationship-scan paths
  ---
  duration_ms: 23.235511
  ...
# Subtest: app-level powerup list team resolver returns sorted unique team-season options for the current player
ok 975 - app-level powerup list team resolver returns sorted unique team-season options for the current player
  ---
  duration_ms: 8.585606
  ...
# Subtest: powerup helper services cover state-version defaults, reconnect updates, and history ordering
ok 976 - powerup helper services cover state-version defaults, reconnect updates, and history ordering
  ---
  duration_ms: 2.660363
  ...
# Subtest: match powerup edge helpers cover default validation, fallback records, missing participants, and conflict defaults
ok 977 - match powerup edge helpers cover default validation, fallback records, missing participants, and conflict defaults
  ---
  duration_ms: 0.845222
  ...
# Subtest: app-level list teams resolver falls back to relationship scans and string team-id ordering
ok 978 - app-level list teams resolver falls back to relationship scans and string team-id ordering
  ---
  duration_ms: 7.795782
  ...
# Subtest: app-level list teams resolver uses optimized empty-result fallback and filters duplicates or unrelated relationships
ok 979 - app-level list teams resolver uses optimized empty-result fallback and filters duplicates or unrelated relationships
  ---
  duration_ms: 8.698717
  ...
# Subtest: app-level list teams resolver ignores invalid optimized pairs and returns null without a current player id
ok 980 - app-level list teams resolver ignores invalid optimized pairs and returns null without a current player id
  ---
  duration_ms: 9.084702
  ...
# Subtest: app-level list teams resolver uses default player name fallback and skips relationships with missing team ids in both fallback paths
ok 981 - app-level list teams resolver uses default player name fallback and skips relationships with missing team ids in both fallback paths
  ---
  duration_ms: 8.04436
  ...
# Subtest: app-level list teams resolver falls back to the current player id when no canonical/default name exists
ok 982 - app-level list teams resolver falls back to the current player id when no canonical/default name exists
  ---
  duration_ms: 10.762008
  ...
# Subtest: match powerup activation clones list-teams resolver output into runtime state and response payloads
ok 983 - match powerup activation clones list-teams resolver output into runtime state and response payloads
  ---
  duration_ms: 12.394362
  ...
# Subtest: match powerup activation rejects malformed block targets and returns conflict payloads for near-simultaneous requests
ok 984 - match powerup activation rejects malformed block targets and returns conflict payloads for near-simultaneous requests
  ---
  duration_ms: 11.616876
  ...
# Subtest: match powerup activation supports target-driven post-apply rollback and clearMatch invalid-id guard
ok 985 - match powerup activation supports target-driven post-apply rollback and clearMatch invalid-id guard
  ---
  duration_ms: 8.512368
  ...
# Subtest: powerup feedback reconnect summary defaults missing snapshots and non-integer versions
ok 986 - powerup feedback reconnect summary defaults missing snapshots and non-integer versions
  ---
  duration_ms: 0.429162
  ...
# Subtest: match powerup activation covers malformed block targets, forced apply-validation failure, and block-policy updates
ok 987 - match powerup activation covers malformed block targets, forced apply-validation failure, and block-policy updates
  ---
  duration_ms: 1.160853
  ...
# Subtest: match powerup activation covers skip-turn publish guards and paused-turn pause notifications
ok 988 - match powerup activation covers skip-turn publish guards and paused-turn pause notifications
  ---
  duration_ms: 1.380423
  ...
# Subtest: match powerup activation covers runtime-map fallbacks, timer fallbacks, replay cloning, and partial-effect defaults
ok 989 - match powerup activation covers runtime-map fallbacks, timer fallbacks, replay cloning, and partial-effect defaults
  ---
  duration_ms: 2.811117
  ...
# Subtest: match powerup activation covers sync and publish early-return guards when runtime/timer channels are partially wired
ok 990 - match powerup activation covers sync and publish early-return guards when runtime/timer channels are partially wired
  ---
  duration_ms: 0.963876
  ...
# Subtest: match powerup activation initializes missing realtime-state entries for connection and accepted-delivery paths
ok 991 - match powerup activation initializes missing realtime-state entries for connection and accepted-delivery paths
  ---
  duration_ms: 0.823097
  ...
# Subtest: advanceTurnWithoutSubmission advances to the next participant and increments turn identifiers
ok 992 - advanceTurnWithoutSubmission advances to the next participant and increments turn identifiers
  ---
  duration_ms: 4.577442
  ...
# Subtest: advanceTurnWithoutSubmission rejects requests from non-active participants
ok 993 - advanceTurnWithoutSubmission rejects requests from non-active participants
  ---
  duration_ms: 0.939697
  ...
# Subtest: advanceTurnWithoutSubmission rejects eliminated participants before turn advancement
ok 994 - advanceTurnWithoutSubmission rejects eliminated participants before turn advancement
  ---
  duration_ms: 0.392068
  ...
# Subtest: matchRatingRepository helpers
    # Subtest: returns zero when the map-like input is missing or unsupported
    ok 1 - returns zero when the map-like input is missing or unsupported
      ---
      duration_ms: 2.560194
      ...
    # Subtest: reads from Map entries and treats missing keys as zero
    ok 2 - reads from Map entries and treats missing keys as zero
      ---
      duration_ms: 0.249727
      ...
    # Subtest: reads from arrays and objects
    ok 3 - reads from arrays and objects
      ---
      duration_ms: 0.25867
      ...
    # Subtest: decrements map entries and map-reports missing keys
    ok 4 - decrements map entries and map-reports missing keys
      ---
      duration_ms: 0.301105
      ...
    # Subtest: decrements array entries and normalizes undefined values
    ok 5 - decrements array entries and normalizes undefined values
      ---
      duration_ms: 0.248248
      ...
    # Subtest: decrements object entries and initializes missing keys
    ok 6 - decrements object entries and initializes missing keys
      ---
      duration_ms: 0.23446
      ...
    # Subtest: no-ops when decrementing a missing map-like structure
    ok 7 - no-ops when decrementing a missing map-like structure
      ---
      duration_ms: 0.292626
      ...
    1..7
ok 995 - matchRatingRepository helpers
  ---
  duration_ms: 6.207315
  type: 'suite'
  ...
# Subtest: matchRatingRepository storage helpers
    # Subtest: returns the first processing request for duplicate matches
    ok 1 - returns the first processing request for duplicate matches
      ---
      duration_ms: 1.966868
      ...
    # Subtest: findProcessingRequestByMatchId returns null when missing and returns stored records
    ok 2 - findProcessingRequestByMatchId returns null when missing and returns stored records
      ---
      duration_ms: 0.352146
      ...
    # Subtest: getProcessingRequest returns null when missing and clones stored records
    ok 3 - getProcessingRequest returns null when missing and clones stored records
      ---
      duration_ms: 0.338189
      ...
    # Subtest: returns the first processing request when the id is duplicated
    ok 4 - returns the first processing request when the id is duplicated
      ---
      duration_ms: 0.283869
      ...
    # Subtest: updateProcessingRequest returns null when the request is missing
    ok 5 - updateProcessingRequest returns null when the request is missing
      ---
      duration_ms: 0.500632
      ...
    # Subtest: lists processing requests and creates repository ids
    ok 6 - lists processing requests and creates repository ids
      ---
      duration_ms: 0.924285
      ...
    # Subtest: listParticipantAccounts handles empty and populated states
    ok 7 - listParticipantAccounts handles empty and populated states
      ---
      duration_ms: 0.494579
      ...
    # Subtest: saveParticipantRatingState accumulates multiple states for a request
    ok 8 - saveParticipantRatingState accumulates multiple states for a request
      ---
      duration_ms: 0.405475
      ...
    # Subtest: listParticipantRatingStates returns empty when no states exist and clones stored values
    ok 9 - listParticipantRatingStates returns empty when no states exist and clones stored values
      ---
      duration_ms: 0.328452
      ...
    # Subtest: listPersistenceAttempts returns the saved attempts
    ok 10 - listPersistenceAttempts returns the saved attempts
      ---
      duration_ms: 0.387028
      ...
    # Subtest: listRatingDeltaComputations returns empty when no computations exist
    ok 11 - listRatingDeltaComputations returns empty when no computations exist
      ---
      duration_ms: 0.297049
      ...
    # Subtest: accumulates persistence attempts per computation
    ok 12 - accumulates persistence attempts per computation
      ---
      duration_ms: 1.242205
      ...
    # Subtest: accumulates rating computations per request
    ok 13 - accumulates rating computations per request
      ---
      duration_ms: 0.524693
      ...
    # Subtest: manages reconciliation items and pending lists
    ok 14 - manages reconciliation items and pending lists
      ---
      duration_ms: 4.064053
      ...
    # Subtest: tracks post-match rating outcomes and applied updates
    ok 15 - tracks post-match rating outcomes and applied updates
      ---
      duration_ms: 1.328221
      ...
    # Subtest: handles rating read/update failure paths
    ok 16 - handles rating read/update failure paths
      ---
      duration_ms: 1.041547
      ...
    1..16
ok 996 - matchRatingRepository storage helpers
  ---
  duration_ms: 15.275521
  type: 'suite'
  ...
# Subtest: operational signal repository handles empty and existing match buckets without sharing references
ok 997 - operational signal repository handles empty and existing match buckets without sharing references
  ---
  duration_ms: 4.23374
  ...
# Subtest: hashPassword produces a non-plaintext hash that verifies correctly
ok 998 - hashPassword produces a non-plaintext hash that verifies correctly
  ---
  duration_ms: 157.831237
  ...
# Subtest: prematch powerup loadout controller handles get and put success/error branches
ok 999 - prematch powerup loadout controller handles get and put success/error branches
  ---
  duration_ms: 4.422698
  ...
# Subtest: requireMatchParticipant guard rejects non-participant roles and invalid guest credentials while allowing valid participant access
ok 1000 - requireMatchParticipant guard rejects non-participant roles and invalid guest credentials while allowing valid participant access
  ---
  duration_ms: 0.935175
  ...
# Subtest: private-lobby access guard covers registered, guest, fallback, and unauthorized branches
    # Subtest: private-lobby access guard uses the default player-account model when none is provided
    ok 1 - private-lobby access guard uses the default player-account model when none is provided
      ---
      duration_ms: 2.954028
      ...
    1..1
ok 1001 - private-lobby access guard covers registered, guest, fallback, and unauthorized branches
  ---
  duration_ms: 5.651757
  ...
# Subtest: private-lobby close and join handlers forward service failures to next
ok 1002 - private-lobby close and join handlers forward service failures to next
  ---
  duration_ms: 0.543381
  ...
# Subtest: private-lobby participant service removes invited participants and publishes the removal event
ok 1003 - private-lobby participant service removes invited participants and publishes the removal event
  ---
  duration_ms: 1.315398
  ...
# Subtest: private-lobby join service covers invite validation, repeat joins, late joins, full lobbies, and guest joins
ok 1004 - private-lobby join service covers invite validation, repeat joins, late joins, full lobbies, and guest joins
  ---
  duration_ms: 3.321755
  ...
# Subtest: private-lobby lifecycle service covers close, host removal, participant self-leave, and forbidden leave branches
ok 1005 - private-lobby lifecycle service covers close, host removal, participant self-leave, and forbidden leave branches
  ---
  duration_ms: 1.923103
  ...
# Subtest: private-lobby state service validates participant ids, authorization, and account fallback matches
ok 1006 - private-lobby state service validates participant ids, authorization, and account fallback matches
  ---
  duration_ms: 0.871483
  ...
# Subtest: private lobby powerup loadout service covers get/save success and validation errors
ok 1007 - private lobby powerup loadout service covers get/save success and validation errors
  ---
  duration_ms: 7.087489
  ...
# Subtest: private lobby powerup loadout service covers not-found, account fallback identity matching, locked state, and default selection limits
ok 1008 - private lobby powerup loadout service covers not-found, account fallback identity matching, locked state, and default selection limits
  ---
  duration_ms: 0.697939
  ...
# Subtest: private lobby powerup loadout handler forwards service errors for get and put operations
ok 1009 - private lobby powerup loadout handler forwards service errors for get and put operations
  ---
  duration_ms: 0.520314
  ...
# Subtest: rematch request resets matchStartedAt and transfers host when original host has left
ok 1010 - rematch request resets matchStartedAt and transfers host when original host has left
  ---
  duration_ms: 3.445568
  ...
# Subtest: rematch request keeps existing host when the owner is still active
ok 1011 - rematch request keeps existing host when the owner is still active
  ---
  duration_ms: 1.513222
  ...
# Subtest: rematch request rejects attempts before the active match is completed
ok 1012 - rematch request rejects attempts before the active match is completed
  ---
  duration_ms: 2.774956
  ...
# Subtest: rematch request reseeds prematch setup for active participants and skips participants without identity
ok 1013 - rematch request reseeds prematch setup for active participants and skips participants without identity
  ---
  duration_ms: 0.826364
  ...
# Subtest: require-role middleware rejects missing and incorrect sessions before allowing a registered host
ok 1014 - require-role middleware rejects missing and incorrect sessions before allowing a registered host
  ---
  duration_ms: 2.894325
  ...
# Subtest: idempotency middleware normalizes provided keys and falls back to null when missing
ok 1015 - idempotency middleware normalizes provided keys and falls back to null when missing
  ---
  duration_ms: 0.416992
  ...
# Subtest: lobby rate limiting emits retry metadata once the configured window is exhausted
ok 1016 - lobby rate limiting emits retry metadata once the configured window is exhausted
  ---
  duration_ms: 0.702736
  ...
# Subtest: lobby models and default middleware paths normalize optional values safely
ok 1017 - lobby models and default middleware paths normalize optional values safely
  ---
  duration_ms: 1.238365
  ...
# Subtest: lobby id and invite services generate unique values and enforce expiry semantics
ok 1018 - lobby id and invite services generate unique values and enforce expiry semantics
  ---
  duration_ms: 2.046137
  ...
# Subtest: lobby repository and publisher clone values, track public visibility, and replay published events
ok 1019 - lobby repository and publisher clone values, track public visibility, and replay published events
  ---
  duration_ms: 1.73519
  ...
# Subtest: lobby connection service records failures, disconnect grace windows, and eventual expiration
ok 1020 - lobby connection service records failures, disconnect grace windows, and eventual expiration
  ---
  duration_ms: 1.888671
  ...
# Subtest: create-app falls back to generated lobby ids after the seeded sequence is exhausted
ok 1021 - create-app falls back to generated lobby ids after the seeded sequence is exhausted
  ---
  duration_ms: 45.981317
  ...
# Subtest: lobby create service replays matching fingerprints and maps lobby-id collisions
ok 1022 - lobby create service replays matching fingerprints and maps lobby-id collisions
  ---
  duration_ms: 1.708847
  ...
# Subtest: lobby create service returns collision when invite credentials cannot be made unique
ok 1023 - lobby create service returns collision when invite credentials cannot be made unique
  ---
  duration_ms: 0.878049
  ...
# Subtest: lobby connect service rejects unknown lobbies before delegating to the connection service
ok 1024 - lobby connect service rejects unknown lobbies before delegating to the connection service
  ---
  duration_ms: 0.317856
  ...
# Subtest: lobby invite and participant services cover host-only and pre-match guard branches
ok 1025 - lobby invite and participant services cover host-only and pre-match guard branches
  ---
  duration_ms: 2.037916
  ...
# Subtest: lobby invite service returns collision when invite regeneration cannot allocate a unique code
ok 1026 - lobby invite service returns collision when invite regeneration cannot allocate a unique code
  ---
  duration_ms: 0.942521
  ...
# Subtest: lobby error catalog rejects unknown codes and route handlers forward service failures
ok 1027 - lobby error catalog rejects unknown codes and route handlers forward service failures
  ---
  duration_ms: 0.457959
  ...
# Subtest: startMatch clears stale timeout and timer state before creating a new runtime match
ok 1028 - startMatch clears stale timeout and timer state before creating a new runtime match
  ---
  duration_ms: 6.180093
  ...
# Subtest: profile summary builders create the expected payloads and win-loss totals
ok 1029 - profile summary builders create the expected payloads and win-loss totals
  ---
  duration_ms: 3.444985
  ...
# Subtest: profile summary builders normalize unknown, blank, registered, and passthrough opponent labels
ok 1030 - profile summary builders normalize unknown, blank, registered, and passthrough opponent labels
  ---
  duration_ms: 0.615517
  ...
# Subtest: profile data access service returns complete, partial, failed, and full-history outcomes
ok 1031 - profile data access service returns complete, partial, failed, and full-history outcomes
  ---
  duration_ms: 50.124391
  ...
# Subtest: profile summary service maps guest, complete, partial, and failed branches
ok 1032 - profile summary service maps guest, complete, partial, and failed branches
  ---
  duration_ms: 0.85298
  ...
# Subtest: profile error state service returns consistent response payloads
ok 1033 - profile error state service returns consistent response payloads
  ---
  duration_ms: 0.479618
  ...
# Subtest: profile session validation service accepts valid registered and guest sessions and rejects invalid ones
ok 1034 - profile session validation service accepts valid registered and guest sessions and rejects invalid ones
  ---
  duration_ms: 12.704527
  ...
# Subtest: profile router forwards history-route exceptions to the shared error handler
ok 1035 - profile router forwards history-route exceptions to the shared error handler
  ---
  duration_ms: 16.021926
  ...
# Subtest: public-lobby runtime creation copies confirmed prematch loadouts into selectedPowerupIds
ok 1036 - public-lobby runtime creation copies confirmed prematch loadouts into selectedPowerupIds
  ---
  duration_ms: 10.61726
  ...
# Subtest: public-lobby models normalize preferences, construct snapshots, and reject invalid input branches
ok 1037 - public-lobby models normalize preferences, construct snapshots, and reject invalid input branches
  ---
  duration_ms: 6.898988
  ...
# Subtest: public-lobby state service returns current snapshots and rejects missing or stale participant lookups
ok 1038 - public-lobby state service returns current snapshots and rejects missing or stale participant lookups
  ---
  duration_ms: 1.642688
  ...
# Subtest: public-lobby leave service removes the player, reopens capacity, and clears stale join outcomes
ok 1039 - public-lobby leave service removes the player, reopens capacity, and clears stale join outcomes
  ---
  duration_ms: 6.083135
  ...
# Subtest: public-lobby auth guard accepts registered or guest sessions and rate limits guest retries separately
ok 1040 - public-lobby auth guard accepts registered or guest sessions and rate limits guest retries separately
  ---
  duration_ms: 1.633895
  ...
# Subtest: public lobby auth guard uses the default player-account model when none is provided
ok 1041 - public lobby auth guard uses the default player-account model when none is provided
  ---
  duration_ms: 0.430931
  ...
# Subtest: public-lobby events publisher and matchmaking service cover listener, compatibility, retry, and denial branches
ok 1042 - public-lobby events publisher and matchmaking service cover listener, compatibility, retry, and denial branches
  ---
  duration_ms: 1.641183
  ...
# Subtest: join-attempt service deduplicates successful joins, rejects mismatched idempotency keys, and cleans up failures
ok 1043 - join-attempt service deduplicates successful joins, rejects mismatched idempotency keys, and cleans up failures
  ---
  duration_ms: 4.409137
  ...
# Subtest: join-attempt service falls back to the default clock when no override is supplied
ok 1044 - join-attempt service falls back to the default clock when no override is supplied
  ---
  duration_ms: 0.50983
  ...
# Subtest: join-attempt service falls back to default prematch slot limits when lobby settings are invalid
ok 1045 - join-attempt service falls back to default prematch slot limits when lobby settings are invalid
  ---
  duration_ms: 1.29655
  ...
# Subtest: join-attempt service gracefully handles cleanup races when failed-assignment lobby updates return null
ok 1046 - join-attempt service gracefully handles cleanup races when failed-assignment lobby updates return null
  ---
  duration_ms: 0.962245
  ...
# Subtest: join-attempt service continues assignment when post-assignment lifecycle sync update returns null
ok 1047 - join-attempt service continues assignment when post-assignment lifecycle sync update returns null
  ---
  duration_ms: 0.861529
  ...
# Subtest: join-attempt service creates runtime snapshots with empty settings payloads
ok 1048 - join-attempt service creates runtime snapshots with empty settings payloads
  ---
  duration_ms: 1.465164
  ...
# Subtest: join-attempt service creates ranked runtime matches for ranked-tagged public lobbies
ok 1049 - join-attempt service creates ranked runtime matches for ranked-tagged public lobbies
  ---
  duration_ms: 1.017556
  ...
# Subtest: join-attempt lifecycle synchronization covers missing maxPlayers fallback and random join without explicit preferences
ok 1050 - join-attempt lifecycle synchronization covers missing maxPlayers fallback and random join without explicit preferences
  ---
  duration_ms: 1.231354
  ...
# Subtest: public-lobby create service creates joinable lobbies, replays fresh idempotent requests, and rejects mismatches
ok 1051 - public-lobby create service creates joinable lobbies, replays fresh idempotent requests, and rejects mismatches
  ---
  duration_ms: 2.109842
  ...
# Subtest: public-lobby create service reports service-unavailable errors when lobby creation cannot complete
ok 1052 - public-lobby create service reports service-unavailable errors when lobby creation cannot complete
  ---
  duration_ms: 0.556047
  ...
# Subtest: public-lobby create service falls back to the default clock when no override is supplied
ok 1053 - public-lobby create service falls back to the default clock when no override is supplied
  ---
  duration_ms: 0.334995
  ...
# Subtest: public-lobby create service falls back to default selection limit for prematch setup when lobby settings are missing
ok 1054 - public-lobby create service falls back to default selection limit for prematch setup when lobby settings are missing
  ---
  duration_ms: 0.402428
  ...
# Subtest: public-lobby leave service preserves countdown fields and keeps filling status when two participants remain
ok 1055 - public-lobby leave service preserves countdown fields and keeps filling status when two participants remain
  ---
  duration_ms: 0.455786
  ...
# Subtest: public-lobby leave service keeps null countdown fields when two participants remain after leave
ok 1056 - public-lobby leave service keeps null countdown fields when two participants remain after leave
  ---
  duration_ms: 0.584329
  ...
# Subtest: realtime controllers normalize inputs, describe subscriptions, and forward failures
ok 1057 - realtime controllers normalize inputs, describe subscriptions, and forward failures
  ---
  duration_ms: 4.757644
  ...
# Subtest: post match action controller maps accepted, conflict, invalid, and thrown outcomes
ok 1058 - post match action controller maps accepted, conflict, invalid, and thrown outcomes
  ---
  duration_ms: 0.739399
  ...
# Subtest: match session guard covers registered, guest, admin, and error forwarding paths
ok 1059 - match session guard covers registered, guest, admin, and error forwarding paths
  ---
  duration_ms: 1.485747
  ...
# Subtest: realtime models and default service fallbacks cover remaining invalid and defensive branches
ok 1060 - realtime models and default service fallbacks cover remaining invalid and defensive branches
  ---
  duration_ms: 4.166434
  ...
# Subtest: realtime helper services cover ordering, validation, channel, batching, and summary branches
ok 1061 - realtime helper services cover ordering, validation, channel, batching, and summary branches
  ---
  duration_ms: 9.092474
  ...
# Subtest: realtime match service covers authorization, lifecycle, invalid actions, conflicts, and outage signals
ok 1062 - realtime match service covers authorization, lifecycle, invalid actions, conflicts, and outage signals
  ---
  duration_ms: 5.871719
  ...
# Subtest: realtime match service covers default create-match and submit-action fallback paths
ok 1063 - realtime match service covers default create-match and submit-action fallback paths
  ---
  duration_ms: 1.173919
  ...
# Subtest: realtime match service maps evaluator-only invalid and out-of-turn rejections
ok 1064 - realtime match service maps evaluator-only invalid and out-of-turn rejections
  ---
  duration_ms: 0.683787
  ...
# Subtest: realtime match service covers outage action-id fallback and empty evaluator-reason fallback
ok 1065 - realtime match service covers outage action-id fallback and empty evaluator-reason fallback
  ---
  duration_ms: 1.357058
  ...
# Subtest: registered player display name resolves username and defaults to account id
ok 1066 - registered player display name resolves username and defaults to account id
  ---
  duration_ms: 2.236338
  ...
# Subtest: registered player display name falls back when account lookups throw
ok 1067 - registered player display name falls back when account lookups throw
  ---
  duration_ms: 0.38953
  ...
# Subtest: registered player display name returns Unknown player when account id and fallback are blank
ok 1068 - registered player display name returns Unknown player when account id and fallback are blank
  ---
  duration_ms: 0.220402
  ...
# Subtest: registration metrics group counts by minute and category
ok 1069 - registration metrics group counts by minute and category
  ---
  duration_ms: 3.679906
  ...
# Subtest: normalizeRegistrationInput trims values and canonicalizes email
ok 1070 - normalizeRegistrationInput trims values and canonicalizes email
  ---
  duration_ms: 2.992062
  ...
# Subtest: validateRegistrationInput reports missing and invalid fields
ok 1071 - validateRegistrationInput reports missing and invalid fields
  ---
  duration_ms: 1.225992
  ...
# Subtest: validateRegistrationInput accepts valid input and fingerprints case-insensitive email
ok 1072 - validateRegistrationInput accepts valid input and fingerprints case-insensitive email
  ---
  duration_ms: 0.374494
  ...
# Subtest: role helpers identify guests and promote them on success
ok 1073 - role helpers identify guests and promote them on success
  ---
  duration_ms: 3.5758
  ...
# Subtest: promoteGuestToRegistered rejects invalid source roles
ok 1074 - promoteGuestToRegistered rejects invalid source roles
  ---
  duration_ms: 0.715169
  ...
# Subtest: scheduled refresh job runs publish flow when waitForActiveSnapshot uses the default implementation
ok 1075 - scheduled refresh job runs publish flow when waitForActiveSnapshot uses the default implementation
  ---
  duration_ms: 3.785371
  ...
# Subtest: scheduled refresh job blocks unsafe scheduled snapshot states before fetch begins
ok 1076 - scheduled refresh job blocks unsafe scheduled snapshot states before fetch begins
  ---
  duration_ms: 1.011922
  ...
# Subtest: scheduled refresh job blocks unsafe manual recovery snapshot states before fetch begins
ok 1077 - scheduled refresh job blocks unsafe manual recovery snapshot states before fetch begins
  ---
  duration_ms: 0.520827
  ...
# Subtest: scheduled refresh job treats missing dataset ids and non-array snapshots as unsafe when Neo4j already has active relationships
ok 1078 - scheduled refresh job treats missing dataset ids and non-array snapshots as unsafe when Neo4j already has active relationships
  ---
  duration_ms: 0.477644
  ...
# Subtest: scheduled refresh job treats blank dataset ids as unknown in ratio-based integrity failures
ok 1079 - scheduled refresh job treats blank dataset ids as unknown in ratio-based integrity failures
  ---
  duration_ms: 0.446809
  ...
# Subtest: scheduled refresh job treats nullish dataset ids as unknown in empty-snapshot integrity failures
ok 1080 - scheduled refresh job treats nullish dataset ids as unknown in empty-snapshot integrity failures
  ---
  duration_ms: 0.420502
  ...
# Subtest: security event logger redacts nested password and secret metadata
ok 1081 - security event logger redacts nested password and secret metadata
  ---
  duration_ms: 3.209591
  ...
# Subtest: prune removes only eligible candidate/published snapshots and keeps protected rows
ok 1082 - prune removes only eligible candidate/published snapshots and keeps protected rows
  ---
  duration_ms: 37.110391
  ...
# Subtest: prune uses default thresholds and reports no-op pruning when nothing is eligible
ok 1083 - prune uses default thresholds and reports no-op pruning when nothing is eligible
  ---
  duration_ms: 5.980595
  ...
# Subtest: prune tolerates cleanup failures and surfaces aggregated errors
ok 1084 - prune tolerates cleanup failures and surfaces aggregated errors
  ---
  duration_ms: 0.721383
  ...
# Subtest: prune reports reclaimed storage when used bytes decrease
ok 1085 - prune reports reclaimed storage when used bytes decrease
  ---
  duration_ms: 0.855028
  ...
# Subtest: prune reports compaction when total bytes shrink without used-byte reclamation
ok 1086 - prune reports compaction when total bytes shrink without used-byte reclamation
  ---
  duration_ms: 0.39253
  ...
# Subtest: prune stringifies non-Error cleanup failures and uses percentage fallback denominator
ok 1087 - prune stringifies non-Error cleanup failures and uses percentage fallback denominator
  ---
  duration_ms: 0.718562
  ...
# Subtest: prune tolerates missing logger warn/error methods while stats collection fails with non-Error values
ok 1088 - prune tolerates missing logger warn/error methods while stats collection fails with non-Error values
  ---
  duration_ms: 0.379218
  ...
# Subtest: prune supports logger objects without info handlers (info fallback no-op)
ok 1089 - prune supports logger objects without info handlers (info fallback no-op)
  ---
  duration_ms: 6.302973
  ...
# Subtest: prune supports default clock fallback when no clock override is provided
ok 1090 - prune supports default clock fallback when no clock override is provided
  ---
  duration_ms: 6.537694
  ...
# Subtest: spectate invite router maps friend-list, create, and accept responses and enforces registered-user gating
ok 1091 - spectate invite router maps friend-list, create, and accept responses and enforces registered-user gating
  ---
  duration_ms: 24.499346
  ...
# Subtest: spectate invite router forwards friend-list, create, and accept failures to error middleware
ok 1092 - spectate invite router forwards friend-list, create, and accept failures to error middleware
  ---
  duration_ms: 7.204254
  ...
# Subtest: spectate invite models and error helpers expose stable defaults and activity rules
ok 1093 - spectate invite models and error helpers expose stable defaults and activity rules
  ---
  duration_ms: 5.395114
  ...
# Subtest: spectate notifier, realtime publisher, retry policy, metrics, state filter, and presence adapter cover delivery branches
ok 1094 - spectate notifier, realtime publisher, retry policy, metrics, state filter, and presence adapter cover delivery branches
  ---
  duration_ms: 2.566527
  ...
# Subtest: spectate invite repository and spectator input guard cover duplicate, update, lookup, and blocking branches
ok 1095 - spectate invite repository and spectator input guard cover duplicate, update, lookup, and blocking branches
  ---
  duration_ms: 2.254137
  ...
# Subtest: spectate invite RBAC guard rejects missing or unauthorized matches and clones successful authorization context
ok 1096 - spectate invite RBAC guard rejects missing or unauthorized matches and clones successful authorization context
  ---
  duration_ms: 0.978106
  ...
# Subtest: spectate realtime join service handles existing sessions, missing matches, ended matches, realtime failures, and successful sync
ok 1097 - spectate realtime join service handles existing sessions, missing matches, ended matches, realtime failures, and successful sync
  ---
  duration_ms: 1.340795
  ...
# Subtest: spectate invite service lists actionable friends, expires stale invites, queues offline delivery, retries failed invites, and rejects invalid targets
ok 1098 - spectate invite service lists actionable friends, expires stale invites, queues offline delivery, retries failed invites, and rejects invalid targets
  ---
  duration_ms: 3.722083
  ...
# Subtest: spectate invite queue worker expires stale queued invites and delivers online queued invites
ok 1099 - spectate invite queue worker expires stale queued invites and delivers online queued invites
  ---
  duration_ms: 1.153263
  ...
# Subtest: spectate invite queue worker falls back to the registered-player label when sender presence is unavailable
ok 1100 - spectate invite queue worker falls back to the registered-player label when sender presence is unavailable
  ---
  duration_ms: 0.494023
  ...
# Subtest: spectate invite acceptance service covers not found, expiry, authorization, existing sessions, capacity, match end, realtime failures, and success
ok 1101 - spectate invite acceptance service covers not found, expiry, authorization, existing sessions, capacity, match end, realtime failures, and success
  ---
  duration_ms: 2.175537
  ...
# Subtest: spectator access guard authorizes registered and guest spectators and rejects invalid access
ok 1102 - spectator access guard authorizes registered and guest spectators and rejects invalid access
  ---
  duration_ms: 4.069643
  ...
# Subtest: spectator access guard forwards missing-header, guest-session, and identity-free failures
ok 1103 - spectator access guard forwards missing-header, guest-session, and identity-free failures
  ---
  duration_ms: 1.119107
  ...
# Subtest: spectator chain policy, metrics, retry policy, and ordering helpers cover edge branches
ok 1104 - spectator chain policy, metrics, retry policy, and ordering helpers cover edge branches
  ---
  duration_ms: 1.949029
  ...
# Subtest: spectator controllers forward explicit limit parsing and service failures
ok 1105 - spectator controllers forward explicit limit parsing and service failures
  ---
  duration_ms: 2.065074
  ...
# Subtest: spectator snapshot and resync helpers cover fallback evidence and error branches
ok 1106 - spectator snapshot and resync helpers cover fallback evidence and error branches
  ---
  duration_ms: 3.351859
  ...
# Subtest: spectator chain update publisher returns null for restricted, empty, and single-entry snapshots
ok 1107 - spectator chain update publisher returns null for restricted, empty, and single-entry snapshots
  ---
  duration_ms: 49.081136
  ...
# Subtest: spectator chain evidence uses authoritative validation-detail season and team fallbacks when primary records are missing
ok 1108 - spectator chain evidence uses authoritative validation-detail season and team fallbacks when primary records are missing
  ---
  duration_ms: 0.45177
  ...
# Subtest: spectator chain evidence derives team and season from primary-record fallbacks when one side is missing
ok 1109 - spectator chain evidence derives team and season from primary-record fallbacks when one side is missing
  ---
  duration_ms: 0.521291
  ...
# Subtest: spectator chain snapshot, resync, realtime, and controllers expose authoritative read-only data
ok 1110 - spectator chain snapshot, resync, realtime, and controllers expose authoritative read-only data
  ---
  duration_ms: 96.757588
  ...
# Subtest: GET /api/matches/:matchId/timeout returns turn-scoped timeout results when turnId is provided
ok 1111 - GET /api/matches/:matchId/timeout returns turn-scoped timeout results when turnId is provided
  ---
  duration_ms: 11.443605
  ...
# Subtest: GET /api/matches/:matchId/timeout returns latest timeout result when turnId is omitted
ok 1112 - GET /api/matches/:matchId/timeout returns latest timeout result when turnId is omitted
  ---
  duration_ms: 1.35716
  ...
# Subtest: GET /api/matches/:matchId/timeout returns timeout_result_not_found when no timeout exists
ok 1113 - GET /api/matches/:matchId/timeout returns timeout_result_not_found when no timeout exists
  ---
  duration_ms: 1.095482
  ...
# Subtest: GET /api/matches/:matchId/timeout/resync returns match_not_found when snapshot creation fails
ok 1114 - GET /api/matches/:matchId/timeout/resync returns match_not_found when snapshot creation fails
  ---
  duration_ms: 6.936505
  ...
# Subtest: timeout type helpers validate required fields and build deterministic idempotency keys
ok 1115 - timeout type helpers validate required fields and build deterministic idempotency keys
  ---
  duration_ms: 3.092065
  ...
# Subtest: timeout event mapper and realtime service emit timeout and timer-resync event payloads
ok 1116 - timeout event mapper and realtime service emit timeout and timer-resync event payloads
  ---
  duration_ms: 0.531287
  ...
# Subtest: timer service wrapper exposes authoritative expiry checks and timer snapshots
ok 1117 - timer service wrapper exposes authoritative expiry checks and timer snapshots
  ---
  duration_ms: 1.35563
  ...
# Subtest: timeout resolution service enforces not-found and not-expired branches
ok 1118 - timeout resolution service enforces not-found and not-expired branches
  ---
  duration_ms: 1.734826
  ...
# Subtest: timeout resolution service resolves elimination, deduplicates repeats, and enforces stale-turn conflicts
ok 1119 - timeout resolution service resolves elimination, deduplicates repeats, and enforces stale-turn conflicts
  ---
  duration_ms: 1.784094
  ...
# Subtest: timeout resolution service ends the match when one active participant remains
ok 1120 - timeout resolution service ends the match when one active participant remains
  ---
  duration_ms: 0.466397
  ...
# Subtest: match runtime timeout loss supports null winner completion and paused fallback when no connected replacement exists
ok 1121 - match runtime timeout loss supports null winner completion and paused fallback when no connected replacement exists
  ---
  duration_ms: 0.545348
  ...
# Subtest: match runtime timeout loss rejects non-active and already-eliminated participants
ok 1122 - match runtime timeout loss rejects non-active and already-eliminated participants
  ---
  duration_ms: 0.636924
  ...
# Subtest: timeout resolution service exposes deterministic lookup helpers and auto-creates missing timers
ok 1123 - timeout resolution service exposes deterministic lookup helpers and auto-creates missing timers
  ---
  duration_ms: 0.556179
  ...
# Subtest: timeout resolution service clearForMatch removes latest and scoped records for only the requested match
ok 1124 - timeout resolution service clearForMatch removes latest and scoped records for only the requested match
  ---
  duration_ms: 0.756841
  ...
# Subtest: timer resync service returns null for unknown matches and emits incrementing resync snapshots
ok 1125 - timer resync service returns null for unknown matches and emits incrementing resync snapshots
  ---
  duration_ms: 0.630894
  ...
# Subtest: timer resync service works without an explicit realtime publisher dependency
ok 1126 - timer resync service works without an explicit realtime publisher dependency
  ---
  duration_ms: 0.349377
  ...
# Subtest: timeout authz middleware supports registered visibility, admin resolution bypass, and active-participant enforcement
ok 1127 - timeout authz middleware supports registered visibility, admin resolution bypass, and active-participant enforcement
  ---
  duration_ms: 3.018654
  ...
# Subtest: turnGuessesController submits valid payloads and forwards status/body to the response
ok 1128 - turnGuessesController submits valid payloads and forwards status/body to the response
  ---
  duration_ms: 3.467612
  ...
# Subtest: turnGuessesController rejects missing inputText and forwards service errors to next
ok 1129 - turnGuessesController rejects missing inputText and forwards service errors to next
  ---
  duration_ms: 0.792637
  ...
# Subtest: requireSession delegates turn guess session checks to the shared match auth guard
ok 1130 - requireSession delegates turn guess session checks to the shared match auth guard
  ---
  duration_ms: 0.308345
  ...
# Subtest: UC-07 models validate required fields and normalize optional values
ok 1131 - UC-07 models validate required fields and normalize optional values
  ---
  duration_ms: 3.594199
  ...
# Subtest: rate-limit service enforces window threshold and cooldown reset behavior
ok 1132 - rate-limit service enforces window threshold and cooldown reset behavior
  ---
  duration_ms: 0.974719
  ...
# Subtest: turn timer service creates timers, supports overrides, and compares expiry ordering
ok 1133 - turn timer service creates timers, supports overrides, and compares expiry ordering
  ---
  duration_ms: 0.854663
  ...
# Subtest: validation feedback service maps full-screen, compact, and validating payloads
ok 1134 - validation feedback service maps full-screen, compact, and validating payloads
  ---
  duration_ms: 0.405377
  ...
# Subtest: turn event builders and publisher preserve event types and payload contracts
ok 1135 - turn event builders and publisher preserve event types and payload contracts
  ---
  duration_ms: 1.877291
  ...
# Subtest: turn guess service handles accepted, repeated invalid, rate-limited, and expired branches
ok 1136 - turn guess service handles accepted, repeated invalid, rate-limited, and expired branches
  ---
  duration_ms: 24.573518
  ...
# Subtest: turn guess service supports message and default rejection fallbacks when validation payloads are sparse
ok 1137 - turn guess service supports message and default rejection fallbacks when validation payloads are sparse
  ---
  duration_ms: 0.873903
  ...
# Subtest: turn guess service publishes accepted events with null next player when validation omits next participant
ok 1138 - turn guess service publishes accepted events with null next player when validation omits next participant
  ---
  duration_ms: 0.46627
  ...
# Subtest: turn guess service calls the default observability logger during rate-limit activation
ok 1139 - turn guess service calls the default observability logger during rate-limit activation
  ---
  duration_ms: 0.644466
  ...
# Subtest: turn guess service uses the default timeout realtime publisher for resolved non-duplicate expiries
ok 1140 - turn guess service uses the default timeout realtime publisher for resolved non-duplicate expiries
  ---
  duration_ms: 0.477098
  ...
# Subtest: turn guess service rejects non-string guesses after normalization path executes
ok 1141 - turn guess service rejects non-string guesses after normalization path executes
  ---
  duration_ms: 0.649168
  ...
# Subtest: turn-state event factories map payload fields to the expected event contracts
ok 1142 - turn-state event factories map payload fields to the expected event contracts
  ---
  duration_ms: 3.35408
  ...
# Subtest: turn-state publisher forwards state, desync, resync-failed, and pause events through turn channel
ok 1143 - turn-state publisher forwards state, desync, resync-failed, and pause events through turn channel
  ---
  duration_ms: 0.630068
  ...
# Subtest: turn submission controller forwards schema errors through next with ApiError metadata
ok 1144 - turn submission controller forwards schema errors through next with ApiError metadata
  ---
  duration_ms: 4.248572
  ...
# Subtest: turn submission controller returns service responses for valid submissions
ok 1145 - turn submission controller returns service responses for valid submissions
  ---
  duration_ms: 1.120967
  ...
# Subtest: turn submission controller forwards optional submittedCanonicalPlayerId to the validation service
ok 1146 - turn submission controller forwards optional submittedCanonicalPlayerId to the validation service
  ---
  duration_ms: 0.458276
  ...
# Subtest: turn submission controller forwards service exceptions through next
ok 1147 - turn submission controller forwards service exceptions through next
  ---
  duration_ms: 0.464334
  ...
# Subtest: turn submission controller resolves timeout for expired submissions and returns 409 timeout payload
ok 1148 - turn submission controller resolves timeout for expired submissions and returns 409 timeout payload
  ---
  duration_ms: 0.455115
  ...
# Subtest: turn disambiguate controller rejects missing or non-string candidate ids
ok 1149 - turn disambiguate controller rejects missing or non-string candidate ids
  ---
  duration_ms: 0.410708
  ...
# Subtest: turn disambiguate controller trims candidate ids and returns service response
ok 1150 - turn disambiguate controller trims candidate ids and returns service response
  ---
  duration_ms: 0.258899
  ...
# Subtest: turn disambiguate controller forwards service failures through next
ok 1151 - turn disambiguate controller forwards service failures through next
  ---
  duration_ms: 0.195336
  ...
# Subtest: turn error helpers build stable rejected and unavailable response payloads
ok 1152 - turn error helpers build stable rejected and unavailable response payloads
  ---
  duration_ms: 2.645004
  ...
# Subtest: turn models validate required fields and normalize optional metadata
ok 1153 - turn models validate required fields and normalize optional metadata
  ---
  duration_ms: 4.803669
  ...
# Subtest: turn input service validates text format and builds disambiguation payloads
ok 1154 - turn input service validates text format and builds disambiguation payloads
  ---
  duration_ms: 2.404773
  ...
# Subtest: duplicate and teammate wrappers return repository-backed outcomes
ok 1155 - duplicate and teammate wrappers return repository-backed outcomes
  ---
  duration_ms: 0.594039
  ...
# Subtest: availability service tracks blocked state, alert threshold, and recovery logs
ok 1156 - availability service tracks blocked state, alert threshold, and recovery logs
  ---
  duration_ms: 0.575524
  ...
# Subtest: availability service defaults are safe when no logger is provided
ok 1157 - availability service defaults are safe when no logger is provided
  ---
  duration_ms: 0.220002
  ...
# Subtest: turn advance service handles connected, skipped, and paused outcomes
ok 1158 - turn advance service handles connected, skipped, and paused outcomes
  ---
  duration_ms: 0.463266
  ...
# Subtest: chain service and turn channel create stable entries and realtime event feeds
ok 1159 - chain service and turn channel create stable entries and realtime event feeds
  ---
  duration_ms: 0.875114
  ...
# Subtest: turn submission logger records numeric blocked durations and resets cleanly
ok 1160 - turn submission logger records numeric blocked durations and resets cleanly
  ---
  duration_ms: 0.448687
  ...
# Subtest: chain type builders normalize fields and enforce required constraints
ok 1161 - chain type builders normalize fields and enforce required constraints
  ---
  duration_ms: 4.153861
  ...
# Subtest: chain snapshot service maps authoritative entries and validates actor scope
ok 1162 - chain snapshot service maps authoritative entries and validates actor scope
  ---
  duration_ms: 1.765608
  ...
# Subtest: chain snapshot service includes all stored UC-39 supporting explanation records inline
ok 1163 - chain snapshot service includes all stored UC-39 supporting explanation records inline
  ---
  duration_ms: 0.943589
  ...
# Subtest: chain snapshot service tolerates missing connection metadata records for accepted submissions
ok 1164 - chain snapshot service tolerates missing connection metadata records for accepted submissions
  ---
  duration_ms: 0.420133
  ...
# Subtest: chain snapshot service annotates supporting records with per-match connection strike counts
ok 1165 - chain snapshot service annotates supporting records with per-match connection strike counts
  ---
  duration_ms: 0.559001
  ...
# Subtest: chain snapshot service falls back to live explanation payload plus alternate metadata contexts
ok 1166 - chain snapshot service falls back to live explanation payload plus alternate metadata contexts
  ---
  duration_ms: 0.578158
  ...
# Subtest: chain snapshot service skips invalid order indices and keeps metadata optional when unavailable
ok 1167 - chain snapshot service skips invalid order indices and keeps metadata optional when unavailable
  ---
  duration_ms: 0.822664
  ...
# Subtest: chain snapshot service falls back to match createdAt when accepted submission timestamps are blank
ok 1168 - chain snapshot service falls back to match createdAt when accepted submission timestamps are blank
  ---
  duration_ms: 0.372625
  ...
# Subtest: chain snapshot service handles missing chain arrays by returning an empty normalized snapshot
ok 1169 - chain snapshot service handles missing chain arrays by returning an empty normalized snapshot
  ---
  duration_ms: 2.403907
  ...
# Subtest: chain snapshot service handles matches without a submissions object
ok 1170 - chain snapshot service handles matches without a submissions object
  ---
  duration_ms: 0.343149
  ...
# Subtest: chain snapshot service tolerates accepted submissions that omit response payloads
ok 1171 - chain snapshot service tolerates accepted submissions that omit response payloads
  ---
  duration_ms: 0.387536
  ...
# Subtest: chain snapshot service ignores empty stored explanations and tolerates explanation-store failures
ok 1172 - chain snapshot service ignores empty stored explanations and tolerates explanation-store failures
  ---
  duration_ms: 0.460051
  ...
# Subtest: chain snapshot service supports generated explanation text fallbacks and warning-only stored records
ok 1173 - chain snapshot service supports generated explanation text fallbacks and warning-only stored records
  ---
  duration_ms: 0.521914
  ...
# Subtest: chain realtime service publishes typed events and mapper fallback values
ok 1174 - chain realtime service publishes typed events and mapper fallback values
  ---
  duration_ms: 0.613534
  ...
# Subtest: chain resync service only emits realtime lifecycle events for resync contexts
ok 1175 - chain resync service only emits realtime lifecycle events for resync contexts
  ---
  duration_ms: 0.61287
  ...
# Subtest: chain routes forward unexpected resync errors to shared error middleware
ok 1176 - chain routes forward unexpected resync errors to shared error middleware
  ---
  duration_ms: 28.29505
  ...
# Subtest: UC-12 models enforce expected invariants and state guards
ok 1177 - UC-12 models enforce expected invariants and state guards
  ---
  duration_ms: 4.266197
  ...
# Subtest: UC-12 model constructors reject missing payload roots and key required identifiers
ok 1178 - UC-12 model constructors reject missing payload roots and key required identifiers
  ---
  duration_ms: 1.620054
  ...
# Subtest: UC-12 models cover remaining validation guards for required fields and enum/state mismatches
ok 1179 - UC-12 models cover remaining validation guards for required fields and enum/state mismatches
  ---
  duration_ms: 3.087167
  ...
# Subtest: UC-12 validation service covers locked, unavailable, over-limit, invalid-option, and valid branches
ok 1180 - UC-12 validation service covers locked, unavailable, over-limit, invalid-option, and valid branches
  ---
  duration_ms: 1.209989
  ...
# Subtest: UC-12 save recovery covers immediate success, temporary retry success, manual retry required, lock failure, and non-temporary throw branches
ok 1181 - UC-12 save recovery covers immediate success, temporary retry success, manual retry required, lock failure, and non-temporary throw branches
  ---
  duration_ms: 1.854852
  ...
# Subtest: UC-12 orchestration service handles missing sessions, deduplicated selections, locked outcomes, and no-loadout match start records
ok 1182 - UC-12 orchestration service handles missing sessions, deduplicated selections, locked outcomes, and no-loadout match start records
  ---
  duration_ms: 3.830922
  ...
# Subtest: UC-12 orchestration service records failed_window_locked attempts when recovery reports setup-window closure
ok 1183 - UC-12 orchestration service records failed_window_locked attempts when recovery reports setup-window closure
  ---
  duration_ms: 0.823242
  ...
# Subtest: UC-12 orchestration service returns missing-session and validation-locked save outcomes
ok 1184 - UC-12 orchestration service returns missing-session and validation-locked save outcomes
  ---
  duration_ms: 0.443718
  ...
# Subtest: UC-12 orchestration service rejects non-array selectedPowerupIds payloads during save normalization
ok 1185 - UC-12 orchestration service rejects non-array selectedPowerupIds payloads during save normalization
  ---
  duration_ms: 0.4008
  ...
# Subtest: UC-12 orchestration service falls back to empty option catalogs after interrupted session seeding
ok 1186 - UC-12 orchestration service falls back to empty option catalogs after interrupted session seeding
  ---
  duration_ms: 0.58559
  ...
# Subtest: UC-12 orchestration service propagates pending-retry source ids to match-start assignment and exposes missing snapshots safely
ok 1187 - UC-12 orchestration service propagates pending-retry source ids to match-start assignment and exposes missing snapshots safely
  ---
  duration_ms: 0.645004
  ...
# Subtest: UC-12 orchestration service treats undefined setup-window state as locked during recovery checks
ok 1188 - UC-12 orchestration service treats undefined setup-window state as locked during recovery checks
  ---
  duration_ms: 0.586224
  ...
# Subtest: UC-12 orchestration service reuses retry source ids across manual retries and locked outcomes
ok 1189 - UC-12 orchestration service reuses retry source ids across manual retries and locked outcomes
  ---
  duration_ms: 0.925133
  ...
# Subtest: UC-12 orchestration confirmed responses use selection-count fallback when persistence layer returns no confirmed loadout view
ok 1190 - UC-12 orchestration confirmed responses use selection-count fallback when persistence layer returns no confirmed loadout view
  ---
  duration_ms: 0.433613
  ...
# Subtest: UC-12 orchestration service supersedes prior confirmed loadouts even when prior confirmedAt is null
ok 1191 - UC-12 orchestration service supersedes prior confirmed loadouts even when prior confirmedAt is null
  ---
  duration_ms: 0.514203
  ...
# Subtest: UC-12 orchestration service updates option availability for missing sessions and mode-ineligible reason variants
ok 1192 - UC-12 orchestration service updates option availability for missing sessions and mode-ineligible reason variants
  ---
  duration_ms: 0.661744
  ...
# Subtest: UC-12 orchestration service treats dangling currentConfirmedLoadoutId values as no confirmed loadout
ok 1193 - UC-12 orchestration service treats dangling currentConfirmedLoadoutId values as no confirmed loadout
  ---
  duration_ms: 0.307943
  ...
# Subtest: UC-12 ensureSetupSession supports zero selection limits by seeding an intentionally empty starter default
ok 1194 - UC-12 ensureSetupSession supports zero selection limits by seeding an intentionally empty starter default
  ---
  duration_ms: 0.657672
  ...
# Subtest: UC-12 ensureSetupSession falls back to default option blueprints and selection limit for invalid inputs
ok 1195 - UC-12 ensureSetupSession falls back to default option blueprints and selection limit for invalid inputs
  ---
  duration_ms: 0.473615
  ...
# Subtest: UC-12 ensureSetupSession returns null when invoked with a custom receiver that does not seed state
ok 1196 - UC-12 ensureSetupSession returns null when invoked with a custom receiver that does not seed state
  ---
  duration_ms: 0.282011
  ...
# Subtest: UC-15 access middleware enforces authentication and participant restrictions
ok 1197 - UC-15 access middleware enforces authentication and participant restrictions
  ---
  duration_ms: 3.344602
  ...
# Subtest: UC-15 access middleware supports registered, guest, and admin review callers
ok 1198 - UC-15 access middleware supports registered, guest, and admin review callers
  ---
  duration_ms: 2.232648
  ...
# Subtest: UC-15 controller returns history, reconnect summary, and fallback recovery responses
ok 1199 - UC-15 controller returns history, reconnect summary, and fallback recovery responses
  ---
  duration_ms: 1.746577
  ...
# Subtest: UC-15 controller reports validation and not-found errors through next()
ok 1200 - UC-15 controller reports validation and not-found errors through next()
  ---
  duration_ms: 0.662977
  ...
# Subtest: UC-15 models validate required branches and normalize successful inputs
ok 1201 - UC-15 models validate required branches and normalize successful inputs
  ---
  duration_ms: 3.674222
  ...
# Subtest: UC-15 realtime gateway publishes, logs, and clears match-scoped events
ok 1202 - UC-15 realtime gateway publishes, logs, and clears match-scoped events
  ---
  duration_ms: 1.498779
  ...
# Subtest: UC-15 audience, reconnect-sync, fallback-recovery, and feedback orchestration services cover integration branches
ok 1203 - UC-15 audience, reconnect-sync, fallback-recovery, and feedback orchestration services cover integration branches
  ---
  duration_ms: 15.186015
  ...
# Subtest: UC-15 reconnect sync skips irrelevant records and still emits sorted summaries
ok 1204 - UC-15 reconnect sync skips irrelevant records and still emits sorted summaries
  ---
  duration_ms: 0.476039
  ...
# Subtest: UC-15 feedback runtime keeps default state version for invalid seeds and ignores older snapshots
ok 1205 - UC-15 feedback runtime keeps default state version for invalid seeds and ignores older snapshots
  ---
  duration_ms: 0.440376
  ...
# Subtest: UC-16 models validate required branches and normalize successful records
ok 1206 - UC-16 models validate required branches and normalize successful records
  ---
  duration_ms: 3.890114
  ...
# Subtest: UC-16 realtime gateway publishes, logs, subscribes, and clears match-scoped events
ok 1207 - UC-16 realtime gateway publishes, logs, subscribes, and clears match-scoped events
  ---
  duration_ms: 1.336541
  ...
# Subtest: UC-16 audience, presentation, review, reconnect, and orchestration services cover success and branch paths
ok 1208 - UC-16 audience, presentation, review, reconnect, and orchestration services cover success and branch paths
  ---
  duration_ms: 15.577129
  ...
# Subtest: UC-16 reconnect service skips irrelevant delivery records while preserving sorted summaries
ok 1209 - UC-16 reconnect service skips irrelevant delivery records while preserving sorted summaries
  ---
  duration_ms: 0.504736
  ...
# Subtest: UC-16 access middleware enforces authentication and participant restrictions
ok 1210 - UC-16 access middleware enforces authentication and participant restrictions
  ---
  duration_ms: 2.708326
  ...
# Subtest: UC-16 access middleware supports registered, guest, and admin-review callers
ok 1211 - UC-16 access middleware supports registered, guest, and admin-review callers
  ---
  duration_ms: 1.652287
  ...
# Subtest: UC-16 controller returns review records and reconnect summary responses
ok 1212 - UC-16 controller returns review records and reconnect summary responses
  ---
  duration_ms: 1.077409
  ...
# Subtest: UC-16 controller routes validation and service failures through next()
ok 1213 - UC-16 controller routes validation and service failures through next()
  ---
  duration_ms: 0.325546
  ...
# Subtest: rating delta computation model validates required values and optional withheld status
ok 1214 - rating delta computation model validates required values and optional withheld status
  ---
  duration_ms: 3.311638
  ...
# Subtest: processing request and persistence attempt models validate enum and numeric fields
ok 1215 - processing request and persistence attempt models validate enum and numeric fields
  ---
  duration_ms: 1.270154
  ...
# Subtest: post match rating outcome model enforces status and pending reason consistency
ok 1216 - post match rating outcome model enforces status and pending reason consistency
  ---
  duration_ms: 2.688532
  ...
# Subtest: reconciliation and participant state models validate required fields
ok 1217 - reconciliation and participant state models validate required fields
  ---
  duration_ms: 1.230405
  ...
# Subtest: operational event model defaults ids and supports clearing
ok 1218 - operational event model defaults ids and supports clearing
  ---
  duration_ms: 1.748705
  ...
# Subtest: match rating repository tracks processing requests and participant accounts
ok 1219 - match rating repository tracks processing requests and participant accounts
  ---
  duration_ms: 12.58733
  ...
# Subtest: match rating repository updates reconciliation items within existing request lists
ok 1220 - match rating repository updates reconciliation items within existing request lists
  ---
  duration_ms: 3.611132
  ...
# Subtest: match rating repository applies persistence failure controls for map and object types
ok 1221 - match rating repository applies persistence failure controls for map and object types
  ---
  duration_ms: 7.260903
  ...
# Subtest: match rating repository covers array failure control and neutralized updates
ok 1222 - match rating repository covers array failure control and neutralized updates
  ---
  duration_ms: 3.678078
  ...
# Subtest: match rating repository decrements array failures and rejects missing reversals
ok 1223 - match rating repository decrements array failures and rejects missing reversals
  ---
  duration_ms: 3.51172
  ...
# Subtest: match rating repository ignores non-collection failure controls
ok 1224 - match rating repository ignores non-collection failure controls
  ---
  duration_ms: 3.20233
  ...
# Subtest: match rating repository tolerates nullified failure controls during decrement
ok 1225 - match rating repository tolerates nullified failure controls during decrement
  ---
  duration_ms: 3.30814
  ...
# Subtest: match rating repository defaults persistence failures when none provided
ok 1226 - match rating repository defaults persistence failures when none provided
  ---
  duration_ms: 3.192971
  ...
# Subtest: match rating repository covers nullish failure branches
ok 1227 - match rating repository covers nullish failure branches
  ---
  duration_ms: 11.748382
  ...
# Subtest: match rating repository covers list defaults and failure map branches
ok 1228 - match rating repository covers list defaults and failure map branches
  ---
  duration_ms: 11.972151
  ...
# Subtest: match rating repository exercises nullish fallback branches
ok 1229 - match rating repository exercises nullish fallback branches
  ---
  duration_ms: 8.843289
  ...
# Subtest: match rating repository covers nullish list defaults and missing processing requests
ok 1230 - match rating repository covers nullish list defaults and missing processing requests
  ---
  duration_ms: 2.900383
  ...
# Subtest: match rating repository decrements with nullish failure values
ok 1231 - match rating repository decrements with nullish failure values
  ---
  duration_ms: 5.823642
  ...
# Subtest: match rating repository reuses existing lists on subsequent saves
ok 1232 - match rating repository reuses existing lists on subsequent saves
  ---
  duration_ms: 3.459329
  ...
# Subtest: match rating repository handles array failures with undefined entries
ok 1233 - match rating repository handles array failures with undefined entries
  ---
  duration_ms: 3.143599
  ...
# Subtest: match rating repository exercises map, array, and list branches explicitly
ok 1234 - match rating repository exercises map, array, and list branches explicitly
  ---
  duration_ms: 6.18966
  ...
# Subtest: participant rating state service normalizes inputs and captures missing states
ok 1235 - participant rating state service normalizes inputs and captures missing states
  ---
  duration_ms: 4.103397
  ...
# Subtest: match rating computation service enforces winner and availability rules
ok 1236 - match rating computation service enforces winner and availability rules
  ---
  duration_ms: 4.516324
  ...
# Subtest: operational event service sanitizes secret metadata
ok 1237 - operational event service sanitizes secret metadata
  ---
  duration_ms: 1.175479
  ...
# Subtest: reconciliation and hold services handle pending, resolved, and adjudication paths
ok 1238 - reconciliation and hold services handle pending, resolved, and adjudication paths
  ---
  duration_ms: 7.573295
  ...
# Subtest: match rating outcome query service handles pending, forbidden, and completed cases
ok 1239 - match rating outcome query service handles pending, forbidden, and completed cases
  ---
  duration_ms: 9.576132
  ...
# Subtest: match rating processing orchestrator handles holds, persistence retries, and completion
ok 1240 - match rating processing orchestrator handles holds, persistence retries, and completion
  ---
  duration_ms: 9.904603
  ...
# Subtest: match rating request policy enforces role and session rules
ok 1241 - match rating request policy enforces role and session rules
  ---
  duration_ms: 45.304399
  ...
# Subtest: match rating repository failure helpers cover map, array, and object branches
ok 1242 - match rating repository failure helpers cover map, array, and object branches
  ---
  duration_ms: 0.312508
  ...
# Subtest: match rating repository list helpers cover empty branches and missing duplicates
ok 1243 - match rating repository list helpers cover empty branches and missing duplicates
  ---
  duration_ms: 4.812046
  ...
# Subtest: match rating repository exercises branch fallbacks for coverage
ok 1244 - match rating repository exercises branch fallbacks for coverage
  ---
  duration_ms: 3.303566
  ...
# Subtest: match rating repository covers remaining branch outcomes
ok 1245 - match rating repository covers remaining branch outcomes
  ---
  duration_ms: 11.596395
  ...
# Subtest: participant-rating request model trims values and validates required enum and string fields
ok 1246 - participant-rating request model trims values and validates required enum and string fields
  ---
  duration_ms: 3.984578
  ...
# Subtest: participant-rating view model maps label keys and rejects inconsistent exact-rating inputs
ok 1247 - participant-rating view model maps label keys and rejects inconsistent exact-rating inputs
  ---
  duration_ms: 2.033877
  ...
# Subtest: visibility-policy evaluation model allows exact visibility across match types and rejects invalid combinations
ok 1248 - visibility-policy evaluation model allows exact visibility across match types and rejects invalid combinations
  ---
  duration_ms: 0.727119
  ...
# Subtest: retrieval-attempt and panel-state models apply defaults and validate bad inputs
ok 1249 - retrieval-attempt and panel-state models apply defaults and validate bad inputs
  ---
  duration_ms: 1.396151
  ...
# Subtest: operational-event model supports generated defaults and clear semantics
ok 1250 - operational-event model supports generated defaults and clear semantics
  ---
  duration_ms: 0.427337
  ...
# Subtest: participant-rating repository resolves roster labels, snapshots, timestamps, and unavailable-id shapes
ok 1251 - participant-rating repository resolves roster labels, snapshots, timestamps, and unavailable-id shapes
  ---
  duration_ms: 5.87152
  ...
# Subtest: participant-rating repository applies configured response delays before reading roster or failure state
ok 1252 - participant-rating repository applies configured response delays before reading roster or failure state
  ---
  duration_ms: 6.425488
  ...
# Subtest: participant-rating operational-event service removes secret and hidden fields while preserving visible metadata
ok 1253 - participant-rating operational-event service removes secret and hidden fields while preserving visible metadata
  ---
  duration_ms: 1.978109
  ...
# Subtest: participant-rating request policy validates inputs and authorizes registered and guest actors
ok 1254 - participant-rating request policy validates inputs and authorizes registered and guest actors
  ---
  duration_ms: 1.676963
  ...
# Subtest: participant-rating query service returns full temporary-unavailable payloads when every participant is unavailable on retry
ok 1255 - participant-rating query service returns full temporary-unavailable payloads when every participant is unavailable on retry
  ---
  duration_ms: 2.506637
  ...
# Subtest: participant-rating query service returns exact ratings for all guest participants with guest-session profiles
ok 1256 - participant-rating query service returns exact ratings for all guest participants with guest-session profiles
  ---
  duration_ms: 0.975464
  ...
# Subtest: participant-rating repository returns null for missing guest sessions and default guest lookups
ok 1257 - participant-rating repository returns null for missing guest sessions and default guest lookups
  ---
  duration_ms: 0.335329
  ...
# Subtest: participant-rating repository falls back to participant ids and registered labels when roster data is sparse
ok 1258 - participant-rating repository falls back to participant ids and registered labels when roster data is sparse
  ---
  duration_ms: 0.423823
  ...
# Subtest: queue service covers closeRequest and list helper branches
ok 1259 - queue service covers closeRequest and list helper branches
  ---
  duration_ms: 5.922597
  ...
# Subtest: queue service processSearchTick refreshes active requests and returns the latest request list
ok 1260 - queue service processSearchTick refreshes active requests and returns the latest request list
  ---
  duration_ms: 2.329236
  ...
# Subtest: queue service processSearchTick returns the request list when no requests are active
ok 1261 - queue service processSearchTick returns the request list when no requests are active
  ---
  duration_ms: 0.994419
  ...
# Subtest: queue service processSearchTick iterates active requests and re-evaluates selection
ok 1262 - queue service processSearchTick iterates active requests and re-evaluates selection
  ---
  duration_ms: 0.60147
  ...
# Subtest: queue service assignment resolution returns early when opponent is missing or terminal
ok 1263 - queue service assignment resolution returns early when opponent is missing or terminal
  ---
  duration_ms: 1.1376
  ...
# Subtest: request policy rethrows non-ApiError failures and rejects non-owned requests
ok 1264 - request policy rethrows non-ApiError failures and rejects non-owned requests
  ---
  duration_ms: 1.237897
  ...
# Subtest: notification and request/search model guards cover unsupported and required-field branches
ok 1265 - notification and request/search model guards cover unsupported and required-field branches
  ---
  duration_ms: 1.196746
  ...
# Subtest: event publisher covers request replay, listener notification, and unsubscribe cleanup
ok 1266 - event publisher covers request replay, listener notification, and unsubscribe cleanup
  ---
  duration_ms: 0.488041
  ...
# Subtest: repository update helpers return null for missing request and policy ids
ok 1267 - repository update helpers return null for missing request and policy ids
  ---
  duration_ms: 0.22419
  ...
# Subtest: queue service reads array overrides and set-or-array unavailable controls
ok 1268 - queue service reads array overrides and set-or-array unavailable controls
  ---
  duration_ms: 2.013133
  ...
# Subtest: repository covers duplicate creation, nullish list fallbacks, and reservation helper branches
ok 1269 - repository covers duplicate creation, nullish list fallbacks, and reservation helper branches
  ---
  duration_ms: 0.716913
  ...
# Subtest: queue service covers default clock and map or fallback rating-context branches
ok 1270 - queue service covers default clock and map or fallback rating-context branches
  ---
  duration_ms: 1.159713
  ...
# Subtest: controller covers missing-request responses and forwards status or entry errors
ok 1271 - controller covers missing-request responses and forwards status or entry errors
  ---
  duration_ms: 2.602161
  ...
# Subtest: router delegates post, get, and delete handlers to the ranked matchmaking controller
ok 1272 - router delegates post, get, and delete handlers to the ranked matchmaking controller
  ---
  duration_ms: 1.52732
  ...
# Subtest: selection service covers provisional established fallback denial and request-id tiebreak ordering
ok 1273 - selection service covers provisional established fallback denial and request-id tiebreak ordering
  ---
  duration_ms: 16.175165
  ...
# Subtest: status mapper covers null-policy initial band and creation-delay message override
ok 1274 - status mapper covers null-policy initial band and creation-delay message override
  ---
  duration_ms: 0.783279
  ...
# Subtest: telemetry service records events through logger hooks and preserves event immutability
ok 1275 - telemetry service records events through logger hooks and preserves event immutability
  ---
  duration_ms: 0.576947
  ...
# Subtest: recovery service abandonment uses expanded searching state when active band level is expanded
ok 1276 - recovery service abandonment uses expanded searching state when active band level is expanded
  ---
  duration_ms: 0.467435
  ...
# Subtest: recovery service falls back when match creation fails
ok 1277 - recovery service falls back when match creation fails
  ---
  duration_ms: 1.072484
  ...
# Subtest: recovery service resolves assignments with fallback participant ids
ok 1278 - recovery service resolves assignments with fallback participant ids
  ---
  duration_ms: 0.606845
  ...
# Subtest: recovery service allows clearing match assignment service
ok 1279 - recovery service allows clearing match assignment service
  ---
  duration_ms: 0.213722
  ...
# Subtest: recovery service resolves assignments with null participant ids when no match service
ok 1280 - recovery service resolves assignments with null participant ids when no match service
  ---
  duration_ms: 0.550543
  ...
# Subtest: ranked matchmaking match service creates and updates public lobbies
ok 1281 - ranked matchmaking match service creates and updates public lobbies
  ---
  duration_ms: 6.322399
  ...
# Subtest: ranked matchmaking match service returns null on lifecycle failures
ok 1282 - ranked matchmaking match service returns null on lifecycle failures
  ---
  duration_ms: 0.500213
  ...
# Subtest: ranked matchmaking match service handles repository fallbacks
ok 1283 - ranked matchmaking match service handles repository fallbacks
  ---
  duration_ms: 0.390464
  ...
# Subtest: ranked matchmaking match service handles empty participant maps
ok 1284 - ranked matchmaking match service handles empty participant maps
  ---
  duration_ms: 0.42468
  ...
# Subtest: ranked matchmaking match service uses created lobby when repository lookup fails
ok 1285 - ranked matchmaking match service uses created lobby when repository lookup fails
  ---
  duration_ms: 0.369335
  ...
# Subtest: leaderboard model helpers sanitize arrays and secret fields while preserving visible metadata
ok 1286 - leaderboard model helpers sanitize arrays and secret fields while preserving visible metadata
  ---
  duration_ms: 3.695705
  ...
# Subtest: leaderboard operational event model covers metadata and event-id fallback branches
ok 1287 - leaderboard operational event model covers metadata and event-id fallback branches
  ---
  duration_ms: 0.884707
  ...
# Subtest: leaderboard policy validates regional qualifiers and applies stable tie ordering
ok 1288 - leaderboard policy validates regional qualifiers and applies stable tie ordering
  ---
  duration_ms: 12.717048
  ...
# Subtest: leaderboard repository normalizes nullable totals from database and test-control rows
ok 1289 - leaderboard repository normalizes nullable totals from database and test-control rows
  ---
  duration_ms: 1.382338
  ...
# Subtest: leaderboard service rethrows non-temporary repository failures
ok 1290 - leaderboard service rethrows non-temporary repository failures
  ---
  duration_ms: 1.233263
  ...
# Subtest: leaderboard service defaults temporary-unavailable reason metadata when repository omits reason
ok 1291 - leaderboard service defaults temporary-unavailable reason metadata when repository omits reason
  ---
  duration_ms: 0.847008
  ...
# Subtest: leaderboard controller falls back to the original session when presence refresh returns null
ok 1292 - leaderboard controller falls back to the original session when presence refresh returns null
  ---
  duration_ms: 1.922303
  ...
# Subtest: practice type helpers map guest and registered session keys and response payloads
ok 1293 - practice type helpers map guest and registered session keys and response payloads
  ---
  duration_ms: 3.924801
  ...
# Subtest: practice repository creates, updates, lists, and protects attempts by session key
ok 1294 - practice repository creates, updates, lists, and protects attempts by session key
  ---
  duration_ms: 0.919667
  ...
# Subtest: practice gateway finds challenge players, direct teammates, and shortest paths
ok 1295 - practice gateway finds challenge players, direct teammates, and shortest paths
  ---
  duration_ms: 14.045256
  ...
# Subtest: practice gateway returns null when selected-player resolution is unavailable
ok 1296 - practice gateway returns null when selected-player resolution is unavailable
  ---
  duration_ms: 0.291903
  ...
# Subtest: practice gateway refreshes cached graph lookups when teammate relationships change
ok 1297 - practice gateway refreshes cached graph lookups when teammate relationships change
  ---
  duration_ms: 0.484102
  ...
# Subtest: practice gateway ignores invalid relationships and supports repositories without revision metadata
ok 1298 - practice gateway ignores invalid relationships and supports repositories without revision metadata
  ---
  duration_ms: 0.314604
  ...
# Subtest: practice gateway treats missing revision fields as null when reading cache revisions
ok 1299 - practice gateway treats missing revision fields as null when reading cache revisions
  ---
  duration_ms: 0.334762
  ...
# Subtest: practice gateway returns null when shortest-path reconstruction loses a predecessor
ok 1300 - practice gateway returns null when shortest-path reconstruction loses a predecessor
  ---
  duration_ms: 0.476755
  ...
# Subtest: challenge generation policy supports queued outcomes, connected graph generation, and log resets
ok 1301 - challenge generation policy supports queued outcomes, connected graph generation, and log resets
  ---
  duration_ms: 1.894293
  ...
# Subtest: challenge generation policy computes queued success path lengths and records invalid queued challenge retries
ok 1302 - challenge generation policy computes queued success path lengths and records invalid queued challenge retries
  ---
  duration_ms: 0.411962
  ...
# Subtest: challenge generation policy fails when no playable connected component or positive shortest path exists
ok 1303 - challenge generation policy fails when no playable connected component or positive shortest path exists
  ---
  duration_ms: 0.380449
  ...
# Subtest: practice rejection and completion helpers cover supported and unsupported branches
ok 1304 - practice rejection and completion helpers cover supported and unsupported branches
  ---
  duration_ms: 0.8292
  ...
# Subtest: submission outcome timing service reports empty and populated summaries
ok 1305 - submission outcome timing service reports empty and populated summaries
  ---
  duration_ms: 0.429559
  ...
# Subtest: practice access middleware rejects invalid sessions and attaches session keys for valid callers
ok 1306 - practice access middleware rejects invalid sessions and attaches session keys for valid callers
  ---
  duration_ms: 1.767238
  ...
# Subtest: submit connection service rethrows unexpected teammate evidence errors
ok 1307 - submit connection service rethrows unexpected teammate evidence errors
  ---
  duration_ms: 1.176739
  ...
# Subtest: submit connection service surfaces inactive attempts with a null completion payload when none exists
ok 1308 - submit connection service surfaces inactive attempts with a null completion payload when none exists
  ---
  duration_ms: 0.409328
  ...
# Subtest: practice search service reuses shared fuzzy search for active attempts and returns empty results otherwise
ok 1309 - practice search service reuses shared fuzzy search for active attempts and returns empty results otherwise
  ---
  duration_ms: 2.365583
  ...
# Subtest: submit connection service accepts a selected canonical player when dropdown selection is provided
ok 1310 - submit connection service accepts a selected canonical player when dropdown selection is provided
  ---
  duration_ms: 0.663221
  ...
# Subtest: practice search handler forwards the session-scoped query to the search service
ok 1311 - practice search handler forwards the session-scoped query to the search service
  ---
  duration_ms: 1.027809
  ...
# Subtest: practice search handler defaults a missing query string to empty text
ok 1312 - practice search handler defaults a missing query string to empty text
  ---
  duration_ms: 0.309618
  ...
# Subtest: submit connection service retries dependency-unavailable evidence until recovery before the window closes
ok 1313 - submit connection service retries dependency-unavailable evidence until recovery before the window closes
  ---
  duration_ms: 0.773573
  ...
# Subtest: submit connection service finalizes dependency-unavailable outcomes at the retry-window boundary
ok 1314 - submit connection service finalizes dependency-unavailable outcomes at the retry-window boundary
  ---
  duration_ms: 0.571204
  ...
# Subtest: submit connection service finalizes dependency-unavailable outcomes before re-querying once the retry window has already elapsed
ok 1315 - submit connection service finalizes dependency-unavailable outcomes before re-querying once the retry window has already elapsed
  ---
  duration_ms: 0.469589
  ...
# Subtest: practice submit handler normalizes missing submittedPlayerText to an empty string
ok 1316 - practice submit handler normalizes missing submittedPlayerText to an empty string
  ---
  duration_ms: 0.425947
  ...
# Subtest: practice submit handler forwards async submission errors to next middleware
ok 1317 - practice submit handler forwards async submission errors to next middleware
  ---
  duration_ms: 0.303266
  ...
# Subtest: full-path review returns the minimum-length optimal path instead of the submitted chain
ok 1318 - full-path review returns the minimum-length optimal path instead of the submitted chain
  ---
  duration_ms: 17.306528
  ...
# Subtest: full-path review rejects attempts that are not yet completed with a valid stored chain
ok 1319 - full-path review rejects attempts that are not yet completed with a valid stored chain
  ---
  duration_ms: 0.385398
  ...
# Subtest: full-path review rejects completed attempts whose optimal solution cannot be recomputed
ok 1320 - full-path review rejects completed attempts whose optimal solution cannot be recomputed
  ---
  duration_ms: 0.297498
  ...
# Subtest: full-path review rejects completed attempts whose stored chain no longer has qualifying link evidence
ok 1321 - full-path review rejects completed attempts whose stored chain no longer has qualifying link evidence
  ---
  duration_ms: 0.303989
  ...
# Subtest: full-path review treats malformed teammate evidence as unavailable instead of showing a path
ok 1322 - full-path review treats malformed teammate evidence as unavailable instead of showing a path
  ---
  duration_ms: 0.306449
  ...
# Subtest: full-path review classifies transient graph lookups as temporary unavailability
ok 1323 - full-path review classifies transient graph lookups as temporary unavailability
  ---
  duration_ms: 0.382922
  ...
# Subtest: full-path review rethrows non-temporary lookup failures
ok 1324 - full-path review rethrows non-temporary lookup failures
  ---
  duration_ms: 0.702651
  ...
# Subtest: closeFullPathView acknowledges the close without mutating stored attempt data
ok 1325 - closeFullPathView acknowledges the close without mutating stored attempt data
  ---
  duration_ms: 0.365682
  ...
# Subtest: nhl validation gateway returns shortest-path ids and lengths for connected practice players
ok 1326 - nhl validation gateway returns shortest-path ids and lengths for connected practice players
  ---
  duration_ms: 16.66375
  ...
# Subtest: give-up service finalizes an active attempt into completed optimal-solution review state
ok 1327 - give-up service finalizes an active attempt into completed optimal-solution review state
  ---
  duration_ms: 1.183711
  ...
# Subtest: give-up service rejects inactive attempts with the shared not-active payload
ok 1328 - give-up service rejects inactive attempts with the shared not-active payload
  ---
  duration_ms: 0.858811
  ...
# Subtest: give-up service normalizes missing completion details when the attempt is inactive
ok 1329 - give-up service normalizes missing completion details when the attempt is inactive
  ---
  duration_ms: 0.332348
  ...
# Subtest: give-up handler delegates to the service and forwards the response body
ok 1330 - give-up handler delegates to the service and forwards the response body
  ---
  duration_ms: 1.639693
  ...
# Subtest: match runtime createMatch preserves a provided createdAt timestamp
ok 1331 - match runtime createMatch preserves a provided createdAt timestamp
  ---
  duration_ms: 2.883272
  ...
# Subtest: connection submission schema reports missing and max-length validation errors
ok 1332 - connection submission schema reports missing and max-length validation errors
  ---
  duration_ms: 1.381459
  ...
# Subtest: connection submission schema accepts valid optional canonical ids and rejects malformed values
ok 1333 - connection submission schema accepts valid optional canonical ids and rejects malformed values
  ---
  duration_ms: 0.409407
  ...
# Subtest: connection submission schema omits blank optional canonical ids and rejects non-string canonical ids
ok 1334 - connection submission schema omits blank optional canonical ids and rejects non-string canonical ids
  ---
  duration_ms: 0.286648
  ...
# Subtest: player identity resolution normalizes names and resolves one contextual candidate safely
ok 1335 - player identity resolution normalizes names and resolves one contextual candidate safely
  ---
  duration_ms: 14.695834
  ...
# Subtest: player identity resolution verifies selected canonical candidates against submitted text
ok 1336 - player identity resolution verifies selected canonical candidates against submitted text
  ---
  duration_ms: 0.605871
  ...
# Subtest: player identity resolution skips malformed canonical records and rejects empty selected ids
ok 1337 - player identity resolution skips malformed canonical records and rejects empty selected ids
  ---
  duration_ms: 0.47538
  ...
# Subtest: player identity resolution tolerates invalid search revision payloads and skips blank normalized aliases
ok 1338 - player identity resolution tolerates invalid search revision payloads and skips blank normalized aliases
  ---
  duration_ms: 0.304815
  ...
# Subtest: player identity resolution converts non-integer search revisions to null values
ok 1339 - player identity resolution converts non-integer search revisions to null values
  ---
  duration_ms: 0.345006
  ...
# Subtest: player identity resolution enriches ambiguous candidates with contextual season and team metadata
ok 1340 - player identity resolution enriches ambiguous candidates with contextual season and team metadata
  ---
  duration_ms: 0.561464
  ...
# Subtest: player identity resolution falls back to evidence source team labels when team ids are unknown
ok 1341 - player identity resolution falls back to evidence source team labels when team ids are unknown
  ---
  duration_ms: 0.519008
  ...
# Subtest: player identity resolution sorts contextual evidence by season then team then game-type then game-id
ok 1342 - player identity resolution sorts contextual evidence by season then team then game-type then game-id
  ---
  duration_ms: 0.705782
  ...
# Subtest: player identity resolution ties identical context by supporting game id ordering
ok 1343 - player identity resolution ties identical context by supporting game id ordering
  ---
  duration_ms: 0.309692
  ...
# Subtest: player identity resolution covers contextual fallback normalization for game type, game id, and season label
ok 1344 - player identity resolution covers contextual fallback normalization for game type, game id, and season label
  ---
  duration_ms: 0.419617
  ...
# Subtest: player identity resolution normalizes blank team, game type, and game id tie-break values
ok 1345 - player identity resolution normalizes blank team, game type, and game id tie-break values
  ---
  duration_ms: 0.323585
  ...
# Subtest: nhl evidence lookup uses overrides, filters non-qualifying candidates, and surfaces outages
ok 1346 - nhl evidence lookup uses overrides, filters non-qualifying candidates, and surfaces outages
  ---
  duration_ms: 1.488355
  ...
# Subtest: validation evidence and latency metrics keep deterministic accepted evidence and summary counts
ok 1347 - validation evidence and latency metrics keep deterministic accepted evidence and summary counts
  ---
  duration_ms: 1.793736
  ...
# Subtest: validation publisher notifies subscribers and match runtime enforces duplicate submission safety
ok 1348 - validation publisher notifies subscribers and match runtime enforces duplicate submission safety
  ---
  duration_ms: 1.330138
  ...
# Subtest: match submission auth guard accepts registered, guest, and admin evidence viewers
ok 1349 - match submission auth guard accepts registered, guest, and admin evidence viewers
  ---
  duration_ms: 3.827729
  ...
# Subtest: submissions controller surfaces invalid payloads and service exceptions through next
ok 1350 - submissions controller surfaces invalid payloads and service exceptions through next
  ---
  duration_ms: 0.726105
  ...
# Subtest: match runtime and validation service cover replay, forbidden, not-found, and upstream error branches
ok 1351 - match runtime and validation service cover replay, forbidden, not-found, and upstream error branches
  ---
  duration_ms: 5.396847
  ...
# Subtest: validation service accepted path covers default metadata no-ops without changing accepted responses
ok 1352 - validation service accepted path covers default metadata no-ops without changing accepted responses
  ---
  duration_ms: 2.490819
  ...
# Subtest: validation service rejects submissions that would reuse an exhausted team/year connection
ok 1353 - validation service rejects submissions that would reuse an exhausted team/year connection
  ---
  duration_ms: 13.125691
  ...
# Subtest: validation service default turn channel tolerates paused accepted outcomes without explicit pause publisher injection
ok 1354 - validation service default turn channel tolerates paused accepted outcomes without explicit pause publisher injection
  ---
  duration_ms: 0.734566
  ...
# Subtest: match runtime default advance pauses when all participants are disconnected
ok 1355 - match runtime default advance pauses when all participants are disconnected
  ---
  duration_ms: 0.35462
  ...
# Subtest: validation service default ambiguous resolver accepts selected candidate and skips turn-state publish when latest match is missing
ok 1356 - validation service default ambiguous resolver accepts selected candidate and skips turn-state publish when latest match is missing
  ---
  duration_ms: 1.042356
  ...
# Subtest: validation service uses default unavailable retry context when NHL lookup is temporarily unavailable
ok 1357 - validation service uses default unavailable retry context when NHL lookup is temporarily unavailable
  ---
  duration_ms: 0.816733
  ...
# Subtest: validation service default disambiguation resolver handles missing and matching candidate ids
ok 1358 - validation service default disambiguation resolver handles missing and matching candidate ids
  ---
  duration_ms: 1.410251
  ...
# Subtest: match runtime rejects blocked-ambiguity transitions to disallowed outcomes
ok 1359 - match runtime rejects blocked-ambiguity transitions to disallowed outcomes
  ---
  duration_ms: 0.390874
  ...
# Subtest: player relationship repository derives a stable fallback relationship id when callers omit one
ok 1360 - player relationship repository derives a stable fallback relationship id when callers omit one
  ---
  duration_ms: 0.25212
  ...
# Subtest: match runtime advanceTurnWithoutSubmission rejects inactive matches and spectators
ok 1361 - match runtime advanceTurnWithoutSubmission rejects inactive matches and spectators
  ---
  duration_ms: 0.575785
  ...
# Subtest: connection metadata models normalize missing fields and derive review reasons
ok 1362 - connection metadata models normalize missing fields and derive review reasons
  ---
  duration_ms: 2.767658
  ...
# Subtest: connection metadata repository stores records and summarizes empty or populated latency samples
ok 1363 - connection metadata repository stores records and summarizes empty or populated latency samples
  ---
  duration_ms: 1.215443
  ...
# Subtest: connection metadata access service allows admin review and blocks participant-less non-admin requests
ok 1364 - connection metadata access service allows admin review and blocks participant-less non-admin requests
  ---
  duration_ms: 0.997932
  ...
# Subtest: connection metadata contexts API returns results and forwards service failures
ok 1365 - connection metadata contexts API returns results and forwards service failures
  ---
  duration_ms: 0.530597
  ...
# Subtest: connection metadata channel publishes cloned payloads and unsubscribes listeners cleanly
ok 1366 - connection metadata channel publishes cloned payloads and unsubscribes listeners cleanly
  ---
  duration_ms: 0.548516
  ...
# Subtest: connection metadata service records incomplete snapshots, deduplicates alternates, and rejects non-accepted replay lookups
ok 1367 - connection metadata service records incomplete snapshots, deduplicates alternates, and rejects non-accepted replay lookups
  ---
  duration_ms: 14.292456
  ...
# Subtest: connection explanation models normalize fields and view-model defaults
ok 1368 - connection explanation models normalize fields and view-model defaults
  ---
  duration_ms: 4.113679
  ...
# Subtest: connection explanation repository stores records and summarizes latency observations
ok 1369 - connection explanation repository stores records and summarizes latency observations
  ---
  duration_ms: 0.941316
  ...
# Subtest: connection explanation access service allows admin review and blocks participant-less non-admin requests
ok 1370 - connection explanation access service allows admin review and blocks participant-less non-admin requests
  ---
  duration_ms: 0.996007
  ...
# Subtest: connection explanation API controllers return results and forward service failures
ok 1371 - connection explanation API controllers return results and forward service failures
  ---
  duration_ms: 0.771103
  ...
# Subtest: connection explanation channel publishes cloned payloads and unsubscribes listeners cleanly
ok 1372 - connection explanation channel publishes cloned payloads and unsubscribes listeners cleanly
  ---
  duration_ms: 0.558112
  ...
# Subtest: connection explanation service records complete and warning snapshots and enforces accepted-only retrieval
ok 1373 - connection explanation service records complete and warning snapshots and enforces accepted-only retrieval
  ---
  duration_ms: 2.40795
  ...
# Subtest: connection explanation service emits incomplete and unavailable warning payloads from metadata fallbacks
ok 1374 - connection explanation service emits incomplete and unavailable warning payloads from metadata fallbacks
  ---
  duration_ms: 1.018052
  ...
# Subtest: connection explanation service raises unavailable when metadata cannot be materialized after acceptance
ok 1375 - connection explanation service raises unavailable when metadata cannot be materialized after acceptance
  ---
  duration_ms: 0.320278
  ...
# Subtest: connection explanation service hydrates missing stored explanations from accepted metadata on read
ok 1376 - connection explanation service hydrates missing stored explanations from accepted metadata on read
  ---
  duration_ms: 0.531267
  ...
# Subtest: connection explanation service marks explanation-text-only gaps as unavailable and falls back to clock/empty-context defaults
ok 1377 - connection explanation service marks explanation-text-only gaps as unavailable and falls back to clock/empty-context defaults
  ---
  duration_ms: 0.904712
  ...
# Subtest: connection explanation service builds primary explanation text from teamId when team name is unavailable
ok 1378 - connection explanation service builds primary explanation text from teamId when team name is unavailable
  ---
  duration_ms: 0.502354
  ...
# Subtest: connection explanation supporting-record response falls back to snapshot when repository lacks a primary supporting record
ok 1379 - connection explanation supporting-record response falls back to snapshot when repository lacks a primary supporting record
  ---
  duration_ms: 0.541734
  ...
# Subtest: request controller covers admin, forbidden, not-found, throttled, matched, and queued branches
ok 1380 - request controller covers admin, forbidden, not-found, throttled, matched, and queued branches
  ---
  duration_ms: 5.736526
  ...
# Subtest: retry controller covers missing-session and delegated retry outcomes
ok 1381 - retry controller covers missing-session and delegated retry outcomes
  ---
  duration_ms: 0.618404
  ...
# Subtest: matchmaking access control covers terminated guests, guest fallback, and admin resolution
ok 1382 - matchmaking access control covers terminated guests, guest fallback, and admin resolution
  ---
  duration_ms: 0.888298
  ...
# Subtest: matchmaking policy treats closed-no-retry as terminal
ok 1383 - matchmaking policy treats closed-no-retry as terminal
  ---
  duration_ms: 0.249223
  ...
# Subtest: concurrent matchmaking service covers retry ownership and ineligible retry branches
ok 1384 - concurrent matchmaking service covers retry ownership and ineligible retry branches
  ---
  duration_ms: 2.651444
  ...
# Subtest: concurrent matchmaking service covers reconnect passthrough and missing retry branches
ok 1385 - concurrent matchmaking service covers reconnect passthrough and missing retry branches
  ---
  duration_ms: 0.487483
  ...
# Subtest: concurrent matchmaking service covers closeActiveMatch invocation and inactive disconnects
ok 1386 - concurrent matchmaking service covers closeActiveMatch invocation and inactive disconnects
  ---
  duration_ms: 0.670645
  ...
# Subtest: concurrent matchmaking service closes missed reconnect windows during request reads
ok 1387 - concurrent matchmaking service closes missed reconnect windows during request reads
  ---
  duration_ms: 0.352213
  ...
# Subtest: concurrent matchmaking service reports zero measurable failure rate before tracked samples exist
ok 1388 - concurrent matchmaking service reports zero measurable failure rate before tracked samples exist
  ---
  duration_ms: 0.42239
  ...
# Subtest: concurrent matchmaking service auto-enters capacity mode when request volume reaches the policy ceiling
ok 1389 - concurrent matchmaking service auto-enters capacity mode when request volume reaches the policy ceiling
  ---
  duration_ms: 12.241805
  ...
# Subtest: concurrent matchmaking service expires overdue queued requests during reads
ok 1390 - concurrent matchmaking service expires overdue queued requests during reads
  ---
  duration_ms: 0.455445
  ...
# Subtest: concurrent matchmaking service skips queue processing while unavailable
ok 1391 - concurrent matchmaking service skips queue processing while unavailable
  ---
  duration_ms: 0.325488
  ...
# Subtest: concurrent matchmaking service exposes null snapshots, empty retry streams, and non-available summary triggers
ok 1392 - concurrent matchmaking service exposes null snapshots, empty retry streams, and non-available summary triggers
  ---
  duration_ms: 0.51729
  ...
# Subtest: concurrent matchmaking service covers duplicate reflection records and snapshots
ok 1393 - concurrent matchmaking service covers duplicate reflection records and snapshots
  ---
  duration_ms: 0.786522
  ...
# Subtest: concurrent matchmaking service closes missed retry windows and emits retry recovery events
ok 1394 - concurrent matchmaking service closes missed retry windows and emits retry recovery events
  ---
  duration_ms: 0.677469
  ...
# Subtest: sync access control supports guest subscription and blocks unauthorized admin diagnostics review
ok 1395 - sync access control supports guest subscription and blocks unauthorized admin diagnostics review
  ---
  duration_ms: 3.514865
  ...
# Subtest: sync diagnostics routes return summary and incident payloads with query filters
ok 1396 - sync diagnostics routes return summary and incident payloads with query filters
  ---
  duration_ms: 8.763139
  ...
# Subtest: connection submission schema handles omitted canonical ids and rejects non-string canonical ids
ok 1397 - connection submission schema handles omitted canonical ids and rejects non-string canonical ids
  ---
  duration_ms: 0.572835
  ...
# Subtest: sync channel router delegates sync-event listing to the broadcast service
ok 1398 - sync channel router delegates sync-event listing to the broadcast service
  ---
  duration_ms: 0.38359
  ...
# Subtest: player relationship repository excludes inactive teammate edges unless explicitly requested
ok 1399 - player relationship repository excludes inactive teammate edges unless explicitly requested
  ---
  duration_ms: 13.518129
  ...
# Subtest: sync models enforce input invariants for desync incidents, state transitions, and event payloads
ok 1400 - sync models enforce input invariants for desync incidents, state transitions, and event payloads
  ---
  duration_ms: 3.005962
  ...
# Subtest: sync services cover reconnect policy, diagnostics summaries, ordering validation, and listener lifecycle
ok 1401 - sync services cover reconnect policy, diagnostics summaries, ordering validation, and listener lifecycle
  ---
  duration_ms: 3.461817
  ...
# Subtest: match turn websocket server handles invalid upgrades, unauthorized requests, and successful subscriptions
ok 1402 - match turn websocket server handles invalid upgrades, unauthorized requests, and successful subscriptions
  ---
  duration_ms: 4.912141
  ...
# Subtest: match turn websocket server keeps subscriptions when snapshot retrieval fails
ok 1403 - match turn websocket server keeps subscriptions when snapshot retrieval fails
  ---
  duration_ms: 0.539055
  ...
# Subtest: match turn websocket server ignores malformed or non-deliverable powerup events
ok 1404 - match turn websocket server ignores malformed or non-deliverable powerup events
  ---
  duration_ms: 0.702717
  ...
# Subtest: ranked matchmaking websocket server handles invalid upgrades, unauthorized requests, and event replay
ok 1405 - ranked matchmaking websocket server handles invalid upgrades, unauthorized requests, and event replay
  ---
  duration_ms: 1.289461
  ...
# Subtest: ranked matchmaking websocket server stops replay when the socket closes during buffered sends
ok 1406 - ranked matchmaking websocket server stops replay when the socket closes during buffered sends
  ---
  duration_ms: 0.413823
  ...
# Subtest: sync access control default review path and invalid registered or guest sessions return authentication errors
ok 1407 - sync access control default review path and invalid registered or guest sessions return authentication errors
  ---
  duration_ms: 0.780469
  ...
# Subtest: sync channel router clones connection events and returns null when a sync event is absent
ok 1408 - sync channel router clones connection events and returns null when a sync event is absent
  ---
  duration_ms: 0.412684
  ...
# Subtest: sync models cover unsupported event, invalid timestamp, non-monotonic incident input, and no-turn-change updates
ok 1409 - sync models cover unsupported event, invalid timestamp, non-monotonic incident input, and no-turn-change updates
  ---
  duration_ms: 0.652139
  ...
# Subtest: match turn websocket server encodes large payload frames using 64-bit websocket lengths
ok 1410 - match turn websocket server encodes large payload frames using 64-bit websocket lengths
  ---
  duration_ms: 0.924327
  ...
# Subtest: ranked matchmaking websocket server rejects non-registered sessions and encodes medium plus large replay frames
ok 1411 - ranked matchmaking websocket server rejects non-registered sessions and encodes medium plus large replay frames
  ---
  duration_ms: 1.018353
  ...
# Subtest: sync services cover default clock branches, snapshot fallback nulls, connected timeout outcomes, and diagnostics filtering windows
ok 1412 - sync services cover default clock branches, snapshot fallback nulls, connected timeout outcomes, and diagnostics filtering windows
  ---
  duration_ms: 1.083976
  ...
# Subtest: sync access control default branches cover registered fallback, guest fallback, and participant denial
ok 1413 - sync access control default branches cover registered fallback, guest fallback, and participant denial
  ---
  duration_ms: 0.617052
  ...
# Subtest: sync channel router returns an empty connection event list when no connection history exists
ok 1414 - sync channel router returns an empty connection event list when no connection history exists
  ---
  duration_ms: 0.299869
  ...
# Subtest: match turn websocket server covers medium frame encoding and authorization fallback responses
ok 1415 - match turn websocket server covers medium frame encoding and authorization fallback responses
  ---
  duration_ms: 0.88407
  ...
# Subtest: ranked matchmaking websocket server covers host and url fallbacks, missing upgrade header, and missing session id
ok 1416 - ranked matchmaking websocket server covers host and url fallbacks, missing upgrade header, and missing session id
  ---
  duration_ms: 0.435
  ...
# Subtest: sync diagnostics repository handles non-object reconnect records and match-id reconnect plus incident filtering
ok 1417 - sync diagnostics repository handles non-object reconnect records and match-id reconnect plus incident filtering
  ---
  duration_ms: 0.424518
  ...
# Subtest: reconnect orchestrator executes the default clock when no clock override is supplied
ok 1418 - reconnect orchestrator executes the default clock when no clock override is supplied
  ---
  duration_ms: 0.389822
  ...
# Subtest: match turn websocket server covers guest query-header mapping plus snapshot and request fallbacks
ok 1419 - match turn websocket server covers guest query-header mapping plus snapshot and request fallbacks
  ---
  duration_ms: 0.739869
  ...
# Subtest: sync access control covers guest session lookup defaults and participant query-null branches
ok 1420 - sync access control covers guest session lookup defaults and participant query-null branches
  ---
  duration_ms: 0.644329
  ...
# Subtest: sync access control falls back to the original registered session when presence refresh returns null
ok 1421 - sync access control falls back to the original registered session when presence refresh returns null
  ---
  duration_ms: 0.428449
  ...
# Subtest: UC-42 models validate policy, state transitions, and event invariants
ok 1422 - UC-42 models validate policy, state transitions, and event invariants
  ---
  duration_ms: 4.731685
  ...
# Subtest: UC-42 services enforce version ordering, match isolation, reconnect orchestration, and stale-update handling
ok 1423 - UC-42 services enforce version ordering, match isolation, reconnect orchestration, and stale-update handling
  ---
  duration_ms: 4.30078
  ...
# Subtest: UC-42 sync access control authorizes participants and rejects invalid sessions
ok 1424 - UC-42 sync access control authorizes participants and rejects invalid sessions
  ---
  duration_ms: 1.91341
  ...
# Subtest: UC-43 helper utilities provide deterministic fingerprints, ordering, and outcome mapping
ok 1425 - UC-43 helper utilities provide deterministic fingerprints, ordering, and outcome mapping
  ---
  duration_ms: 4.612897
  ...
# Subtest: UC-43 validators, audit helpers, and policies cover suspicious, invalid, and replay branches
ok 1426 - UC-43 validators, audit helpers, and policies cover suspicious, invalid, and replay branches
  ---
  duration_ms: 2.804938
  ...
# Subtest: UC-43 middleware, accepted action apply, and resync snapshot cover remaining branches
ok 1427 - UC-43 middleware, accepted action apply, and resync snapshot cover remaining branches
  ---
  duration_ms: 1.146898
  ...
# Subtest: uc44 signal access guard forwards submission-not-found errors
ok 1428 - uc44 signal access guard forwards submission-not-found errors
  ---
  duration_ms: 3.096791
  ...
# Subtest: uc44 submission auth guard rejects invalid registered sessions and invalid guest sessions
ok 1429 - uc44 submission auth guard rejects invalid registered sessions and invalid guest sessions
  ---
  duration_ms: 0.925447
  ...
# Subtest: uc44 submission auth guard signal viewer requires participant id for non-admin actors
ok 1430 - uc44 submission auth guard signal viewer requires participant id for non-admin actors
  ---
  duration_ms: 0.474126
  ...
# Subtest: uc44 submission auth guard accepts active guest participants
ok 1431 - uc44 submission auth guard accepts active guest participants
  ---
  duration_ms: 0.385753
  ...
# Subtest: uc44 submission auth guard requires participant id for active sessions
ok 1432 - uc44 submission auth guard requires participant id for active sessions
  ---
  duration_ms: 0.334939
  ...
# Subtest: normalizePlayerSubmissionText trims, collapses whitespace, and lowercases lookup text
ok 1433 - normalizePlayerSubmissionText trims, collapses whitespace, and lowercases lookup text
  ---
  duration_ms: 2.423918
  ...
# Subtest: selectGuidance maps player-not-found and validation-unavailable states
ok 1434 - selectGuidance maps player-not-found and validation-unavailable states
  ---
  duration_ms: 0.543148
  ...
# Subtest: evaluateRetryBoundary keeps auto retry active through exactly 30000 milliseconds
ok 1435 - evaluateRetryBoundary keeps auto retry active through exactly 30000 milliseconds
  ---
  duration_ms: 1.24017
  ...
# Subtest: message-group lifecycle replaces active groups and prunes expired groups
ok 1436 - message-group lifecycle replaces active groups and prunes expired groups
  ---
  duration_ms: 1.254489
  ...
# Subtest: operationalSignalsService records reason, timer, and retry-terminal signals per submission
ok 1437 - operationalSignalsService records reason, timer, and retry-terminal signals per submission
  ---
  duration_ms: 0.696936
  ...
# Subtest: playerSubmissionValidationService builds rejected, unavailable, retry, reconnect, and cancel responses
ok 1438 - playerSubmissionValidationService builds rejected, unavailable, retry, reconnect, and cancel responses
  ---
  duration_ms: 1.49601
  ...
# Subtest: aggregateValidationErrors includes duplicate submission details
ok 1439 - aggregateValidationErrors includes duplicate submission details
  ---
  duration_ms: 2.41613
  ...
# Subtest: operational signals controller forwards invalid request errors and skips service execution
ok 1440 - operational signals controller forwards invalid request errors and skips service execution
  ---
  duration_ms: 3.590859
  ...
# Subtest: submission cancel controller forwards invalid request errors and skips service execution
ok 1441 - submission cancel controller forwards invalid request errors and skips service execution
  ---
  duration_ms: 0.441683
  ...
# Subtest: submission cancel controller returns service response on valid input
ok 1442 - submission cancel controller returns service response on valid input
  ---
  duration_ms: 0.375092
  ...
# Subtest: submission retry controller forwards invalid request errors and skips service execution
ok 1443 - submission retry controller forwards invalid request errors and skips service execution
  ---
  duration_ms: 0.391678
  ...
# Subtest: submission schema validates required fields and canonical ids
ok 1444 - submission schema validates required fields and canonical ids
  ---
  duration_ms: 2.445473
  ...
# Subtest: submission params validation reports missing fields
ok 1445 - submission params validation reports missing fields
  ---
  duration_ms: 0.299034
  ...
# Subtest: session auth enforces participant identity and supports admin access
ok 1446 - session auth enforces participant identity and supports admin access
  ---
  duration_ms: 2.658337
  ...
# Subtest: session auth resolves guest sessions when role is guest_user
ok 1447 - session auth resolves guest sessions when role is guest_user
  ---
  duration_ms: 0.528179
  ...
# Subtest: session auth rejects invalid guest sessions
ok 1448 - session auth rejects invalid guest sessions
  ---
  duration_ms: 1.417102
  ...
# Subtest: session auth rejects missing participant for registered actor after session resolution
ok 1449 - session auth rejects missing participant for registered actor after session resolution
  ---
  duration_ms: 0.463941
  ...
# Subtest: session auth rejects missing sessions and participant ids
ok 1450 - session auth rejects missing sessions and participant ids
  ---
  duration_ms: 0.531983
  ...
# Subtest: session auth default branches cover registered fallback, guest fallback, and participant denial
ok 1451 - session auth default branches cover registered fallback, guest fallback, and participant denial
  ---
  duration_ms: 0.883049
  ...
# Subtest: session auth rejects inactive or non-player registered sessions
ok 1452 - session auth rejects inactive or non-player registered sessions
  ---
  duration_ms: 0.485011
  ...
# Subtest: session auth rejects guest-role requests that omit the guest session id
ok 1453 - session auth rejects guest-role requests that omit the guest session id
  ---
  duration_ms: 0.288305
  ...
# Subtest: submission controllers forward invalid request errors
ok 1454 - submission controllers forward invalid request errors
  ---
  duration_ms: 1.374928
  ...
# Subtest: conflict precedence compares timestamps then submission ids
ok 1455 - conflict precedence compares timestamps then submission ids
  ---
  duration_ms: 13.156682
  ...
# Subtest: conflict resolution store records and lists conflicts
ok 1456 - conflict resolution store records and lists conflicts
  ---
  duration_ms: 1.472962
  ...
# Subtest: used player reservation store tracks pending, confirmed, and duplicate reservations
ok 1457 - used player reservation store tracks pending, confirmed, and duplicate reservations
  ---
  duration_ms: 1.382899
  ...
# Subtest: used player reservation store handles invalid and unavailable scenarios
ok 1458 - used player reservation store handles invalid and unavailable scenarios
  ---
  duration_ms: 0.399358
  ...
# Subtest: used player reservation store returns null when confirmation sees a mismatched reservation
ok 1459 - used player reservation store returns null when confirmation sees a mismatched reservation
  ---
  duration_ms: 0.341579
  ...
# Subtest: used player reservation store preserves confirmed reservations when released later
ok 1460 - used player reservation store preserves confirmed reservations when released later
  ---
  duration_ms: 0.260035
  ...
# Subtest: used player reservation store clears match reservations and removes related pending entries
ok 1461 - used player reservation store clears match reservations and removes related pending entries
  ---
  duration_ms: 1.025661
  ...
# Subtest: dependency policy evaluator reports fallback decisions
ok 1462 - dependency policy evaluator reports fallback decisions
  ---
  duration_ms: 0.513962
  ...
# Subtest: dependency policy evaluator reports available dependencies
ok 1463 - dependency policy evaluator reports available dependencies
  ---
  duration_ms: 0.254705
  ...
# Subtest: dependency policy evaluator handles only-used-player unavailability and missing records
ok 1464 - dependency policy evaluator handles only-used-player unavailability and missing records
  ---
  duration_ms: 0.283238
  ...
# Subtest: canonical player resolver returns null display name without lookup helper
ok 1465 - canonical player resolver returns null display name without lookup helper
  ---
  duration_ms: 0.257563
  ...
# Subtest: submission latency metrics summarize percentiles
ok 1466 - submission latency metrics summarize percentiles
  ---
  duration_ms: 0.64261
  ...
# Subtest: unavailable guidance service builds structured guidance
ok 1467 - unavailable guidance service builds structured guidance
  ---
  duration_ms: 0.415934
  ...
# Subtest: match progress snapshot service compares snapshots
ok 1468 - match progress snapshot service compares snapshots
  ---
  duration_ms: 0.421699
  ...
# Subtest: match progress snapshot service applies default fields and clones null snapshots
ok 1469 - match progress snapshot service applies default fields and clones null snapshots
  ---
  duration_ms: 0.238623
  ...
# Subtest: canonical player resolver resolves selected ids and honors unavailability
ok 1470 - canonical player resolver resolves selected ids and honors unavailability
  ---
  duration_ms: 0.408757
  ...
# Subtest: submission validation service covers fallback, duplicate, acceptance, and cancel branches
ok 1471 - submission validation service covers fallback, duplicate, acceptance, and cancel branches
  ---
  duration_ms: 4.910827
  ...
# Subtest: submission validation service handles unavailable dependencies and releases reservations on rejection
ok 1472 - submission validation service handles unavailable dependencies and releases reservations on rejection
  ---
  duration_ms: 1.02324
  ...
# Subtest: submission validation service returns unavailable when canonical resolution is unavailable
ok 1473 - submission validation service returns unavailable when canonical resolution is unavailable
  ---
  duration_ms: 0.457488
  ...
# Subtest: submission validation service handles reservation-store unavailability
ok 1474 - submission validation service handles reservation-store unavailability
  ---
  duration_ms: 0.40585
  ...
# Subtest: submission validation service replays accepted responses and preserves accepted timestamps
ok 1475 - submission validation service replays accepted responses and preserves accepted timestamps
  ---
  duration_ms: 0.446818
  ...
# Subtest: submission validation service replays stored responses unchanged and releases reservations on thrown validation errors
ok 1476 - submission validation service replays stored responses unchanged and releases reservations on thrown validation errors
  ---
  duration_ms: 0.589378
  ...
# Subtest: submission validation service uses fallback match values for resolver, seed, and duplicate messaging
ok 1477 - submission validation service uses fallback match values for resolver, seed, and duplicate messaging
  ---
  duration_ms: 0.687503
  ...
# Subtest: submission validation cancel errors cover forbidden and non-cancelable branches
ok 1478 - submission validation cancel errors cover forbidden and non-cancelable branches
  ---
  duration_ms: 0.512904
  ...
# Subtest: submission feedback publisher records events and clears state
ok 1479 - submission feedback publisher records events and clears state
  ---
  duration_ms: 0.370994
  ...
# Subtest: connectionStatePolicy transitions maintain eligibility branches
ok 1480 - connectionStatePolicy transitions maintain eligibility branches
  ---
  duration_ms: 2.994498
  ...
# Subtest: reconnectIdentityGuard enforces registered and guest identity matches
ok 1481 - reconnectIdentityGuard enforces registered and guest identity matches
  ---
  duration_ms: 3.882832
  ...
# Subtest: matchEventPublisher publishes, lists, and unsubscribes listeners
ok 1482 - matchEventPublisher publishes, lists, and unsubscribes listeners
  ---
  duration_ms: 0.605134
  ...
# Subtest: connectionStatusGateway subscribe receives opponent events
ok 1483 - connectionStatusGateway subscribe receives opponent events
  ---
  duration_ms: 0.534417
  ...
# Subtest: disconnectDiagnosticsRecorder summarizes counts and rates
ok 1484 - disconnectDiagnosticsRecorder summarizes counts and rates
  ---
  duration_ms: 0.589392
  ...
# Subtest: turnTimerAuthorityService advances timers and rotates turns on expiry
ok 1485 - turnTimerAuthorityService advances timers and rotates turns on expiry
  ---
  duration_ms: 0.48575
  ...
# Subtest: timeoutOutcomeResolver covers disconnected, unresponsive, and both-disconnected paths
ok 1486 - timeoutOutcomeResolver covers disconnected, unresponsive, and both-disconnected paths
  ---
  duration_ms: 0.900744
  ...
# Subtest: timeoutOutcomeResolver covers unresponsive participants, string trigger timestamps, and legacy turn ids
ok 1487 - timeoutOutcomeResolver covers unresponsive participants, string trigger timestamps, and legacy turn ids
  ---
  duration_ms: 0.308416
  ...
# Subtest: timeoutOutcomeResolver handles missing participant and state collections
ok 1488 - timeoutOutcomeResolver handles missing participant and state collections
  ---
  duration_ms: 0.241596
  ...
# Subtest: timeoutResultDeliveryService publishes per-recipient delivery metadata
ok 1489 - timeoutResultDeliveryService publishes per-recipient delivery metadata
  ---
  duration_ms: 0.604862
  ...
# Subtest: timeout result delivery and gateway handle empty recipients and null winners
ok 1490 - timeout result delivery and gateway handle empty recipients and null winners
  ---
  duration_ms: 1.085782
  ...
# Subtest: uc46 default clock branches cover gateways and services without injected clocks
ok 1491 - uc46 default clock branches cover gateways and services without injected clocks
  ---
  duration_ms: 0.825432
  ...
# Subtest: resyncSnapshotGateway defaults missing state fields
ok 1492 - resyncSnapshotGateway defaults missing state fields
  ---
  duration_ms: 0.412511
  ...
# Subtest: turnTimerAuthorityService initializes missing state object
ok 1493 - turnTimerAuthorityService initializes missing state object
  ---
  duration_ms: 0.206835
  ...
# Subtest: reconnectService returns timer-expired and match-not-active responses
ok 1494 - reconnectService returns timer-expired and match-not-active responses
  ---
  duration_ms: 0.876496
  ...
# Subtest: reconnectService default clock branch restores eligible participants and returns restoredAt
ok 1495 - reconnectService default clock branch restores eligible participants and returns restoredAt
  ---
  duration_ms: 0.470284
  ...
# Subtest: reconnectService returns the default identity-mismatch reason when the guard omits one
ok 1496 - reconnectService returns the default identity-mismatch reason when the guard omits one
  ---
  duration_ms: 0.290478
  ...
# Subtest: GET /api/competitive-rating returns the current stored rating for registered users
ok 1497 - GET /api/competitive-rating returns the current stored rating for registered users
  ---
  duration_ms: 61.403301
  ...
# Subtest: GET /api/competitive-rating returns 409 for missing ratings and 403 for guest access
ok 1498 - GET /api/competitive-rating returns 409 for missing ratings and 403 for guest access
  ---
  duration_ms: 15.863792
  ...
# Subtest: POST /api/competitive-rating/ensure returns guest_restricted payloads for guest callers
ok 1499 - POST /api/competitive-rating/ensure returns guest_restricted payloads for guest callers
  ---
  duration_ms: 74.294163
  ...
# Subtest: POST /api/competitive-rating/ensure returns temporary-unavailable storage outcomes per context
ok 1500 - POST /api/competitive-rating/ensure returns temporary-unavailable storage outcomes per context
  ---
  duration_ms: 26.414121
  ...
# Subtest: POST /api/competitive-rating/ensure returns existing-record-invalid without baseline overwrite
ok 1501 - POST /api/competitive-rating/ensure returns existing-record-invalid without baseline overwrite
  ---
  duration_ms: 10.282476
  ...
# Subtest: POST /api/competitive-rating/ensure returns baseline_created then existing_rating
ok 1502 - POST /api/competitive-rating/ensure returns baseline_created then existing_rating
  ---
  duration_ms: 81.83521
  ...
# Subtest: POST /api/competitive-rating/ensure rejects invalid contexts and missing sessions
ok 1503 - POST /api/competitive-rating/ensure rejects invalid contexts and missing sessions
  ---
  duration_ms: 13.347846
  ...
# Subtest: GET /api/matchmaking/ranked/requests/{requestId} returns canonical matched payloads
ok 1504 - GET /api/matchmaking/ranked/requests/{requestId} returns canonical matched payloads
  ---
  duration_ms: 95.483855
  ...
# Subtest: GET ranked status reports expanded-search and timeout outcomes without duplicate terminal events
ok 1505 - GET ranked status reports expanded-search and timeout outcomes without duplicate terminal events
  ---
  duration_ms: 83.864564
  ...
# Subtest: POST /api/matchmaking/ranked/requests accepts registered callers and deduplicates active requests
ok 1506 - POST /api/matchmaking/ranked/requests accepts registered callers and deduplicates active requests
  ---
  duration_ms: 79.640222
  ...
# Subtest: POST /api/matchmaking/ranked/requests rejects guest, admin, and unauthenticated callers
ok 1507 - POST /api/matchmaking/ranked/requests rejects guest, admin, and unauthenticated callers
  ---
  duration_ms: 17.750448
  ...
# Subtest: POST ranked queue entry preserves provisional rating semantics in accepted responses
ok 1508 - POST ranked queue entry preserves provisional rating semantics in accepted responses
  ---
  duration_ms: 70.542677
  ...
# Subtest: ranked event stream emits creation-delay then requeue outcomes with preserved progress semantics
ok 1509 - ranked event stream emits creation-delay then requeue outcomes with preserved progress semantics
  ---
  duration_ms: 76.650842
  ...
# Subtest: GET /api/leaderboards/competitive returns ordered populated rows for global and regional requests
ok 1510 - GET /api/leaderboards/competitive returns ordered populated rows for global and regional requests
  ---
  duration_ms: 58.29053
  ...
# Subtest: GET /api/leaderboards/competitive validates qualifiers and source values
ok 1511 - GET /api/leaderboards/competitive validates qualifiers and source values
  ---
  duration_ms: 24.988692
  ...
# Subtest: GET /api/leaderboards/competitive enforces invalid-session and forbidden-role responses
ok 1512 - GET /api/leaderboards/competitive enforces invalid-session and forbidden-role responses
  ---
  duration_ms: 13.969593
  ...
# Subtest: GET /api/leaderboards/competitive returns highlighted, separate-rank, and unranked own-rank contexts
ok 1513 - GET /api/leaderboards/competitive returns highlighted, separate-rank, and unranked own-rank contexts
  ---
  duration_ms: 83.509979
  ...
# Subtest: GET /api/leaderboards/competitive omits guest personalization and keeps admin output player-facing
ok 1514 - GET /api/leaderboards/competitive omits guest personalization and keeps admin output player-facing
  ---
  duration_ms: 15.395213
  ...
# Subtest: GET /api/leaderboards/competitive returns temporary-unavailable payloads with retry semantics
ok 1515 - GET /api/leaderboards/competitive returns temporary-unavailable payloads with retry semantics
  ---
  duration_ms: 60.16677
  ...
# Subtest: GET /api/leaderboards/competitive returns empty states with fallback views and suppresses stale requests
ok 1516 - GET /api/leaderboards/competitive returns empty states with fallback views and suppresses stale requests
  ---
  duration_ms: 53.800807
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings returns exact-rating payloads for registered and allowed guest participants
ok 1517 - GET /api/matches/:matchId/participants/ratings returns exact-rating payloads for registered and allowed guest participants
  ---
  duration_ms: 103.289368
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings denies admin and non-participant viewers with match-scoped errors
ok 1518 - GET /api/matches/:matchId/participants/ratings denies admin and non-participant viewers with match-scoped errors
  ---
  duration_ms: 15.523761
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings returns provisional-or-unrated items without fabricated exact values
ok 1519 - GET /api/matches/:matchId/participants/ratings returns provisional-or-unrated items without fabricated exact values
  ---
  duration_ms: 75.171446
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings hides exact-rating items for non-ranked or privacy-restricted matches
ok 1520 - GET /api/matches/:matchId/participants/ratings hides exact-rating items for non-ranked or privacy-restricted matches
  ---
  duration_ms: 103.671117
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings returns retryable temporary-unavailable payloads and recovers on later attempts
ok 1521 - GET /api/matches/:matchId/participants/ratings returns retryable temporary-unavailable payloads and recovers on later attempts
  ---
  duration_ms: 98.274413
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings returns partial-success payloads when only part of the roster is unavailable
ok 1522 - GET /api/matches/:matchId/participants/ratings returns partial-success payloads when only part of the roster is unavailable
  ---
  duration_ms: 14.932525
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome returns finalized self-only outcomes
ok 1523 - GET /api/ranked-matches/{matchId}/rating-outcome returns finalized self-only outcomes
  ---
  duration_ms: 82.884187
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access
ok 1524 - GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access
  ---
  duration_ms: 18.523894
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome returns processing-not-started pending state
ok 1525 - GET /api/ranked-matches/{matchId}/rating-outcome returns processing-not-started pending state
  ---
  duration_ms: 62.033304
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome returns adjudication and missing-state holds
ok 1526 - GET /api/ranked-matches/{matchId}/rating-outcome returns adjudication and missing-state holds
  ---
  duration_ms: 38.01382
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access
ok 1527 - GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access
  ---
  duration_ms: 23.139396
  ...
# Subtest: finalized outcomes label provisional participants without exposing opponent data
ok 1528 - finalized outcomes label provisional participants without exposing opponent data
  ---
  duration_ms: 62.286463
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process completes finalized processing for system callers
ok 1529 - POST /api/ranked-matches/{matchId}/rating-outcomes/process completes finalized processing for system callers
  ---
  duration_ms: 73.656481
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers
ok 1530 - POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers
  ---
  duration_ms: 13.978791
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process returns pending persistence when storage fails
ok 1531 - POST /api/ranked-matches/{matchId}/rating-outcomes/process returns pending persistence when storage fails
  ---
  duration_ms: 75.536021
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process holds adjudication results
ok 1532 - POST /api/ranked-matches/{matchId}/rating-outcomes/process holds adjudication results
  ---
  duration_ms: 12.651871
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process holds missing participant rating state
ok 1533 - POST /api/ranked-matches/{matchId}/rating-outcomes/process holds missing participant rating state
  ---
  duration_ms: 11.243634
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers
ok 1534 - POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers
  ---
  duration_ms: 12.257094
  ...
# Subtest: GET spectator chain returns an authoritative snapshot and evidence payload
ok 1535 - GET spectator chain returns an authoritative snapshot and evidence payload
  ---
  duration_ms: 122.51159
  ...
# Subtest: GET spectator chain returns the exact restricted-live message without partial chain data
ok 1536 - GET spectator chain returns the exact restricted-live message without partial chain data
  ---
  duration_ms: 13.588415
  ...
# Subtest: GET spectator powerup feed returns spectator-visible review history without participant auth
ok 1537 - GET spectator powerup feed returns spectator-visible review history without participant auth
  ---
  duration_ms: 14.047347
  ...
# Subtest: spectator chain realtime channel emits update, snapshot, and resync-required payloads
ok 1538 - spectator chain realtime channel emits update, snapshot, and resync-required payloads
  ---
  duration_ms: 100.783546
  ...
# Subtest: spectator chain realtime channel emits restricted and error payloads for blocked or failed snapshots
ok 1539 - spectator chain realtime channel emits restricted and error payloads for blocked or failed snapshots
  ---
  duration_ms: 23.024026
  ...
# Subtest: history explanation retrieval returns the stored accepted snapshot contract
ok 1540 - history explanation retrieval returns the stored accepted snapshot contract
  ---
  duration_ms: 108.77301
  ...
# Subtest: accepted submissions publish the documented live explanation payload to all active participants
ok 1541 - accepted submissions publish the documented live explanation payload to all active participants
  ---
  duration_ms: 106.448797
  ...
# Subtest: rejected submissions show invalid feedback and never emit accepted explanation events or history snapshots
ok 1542 - rejected submissions show invalid feedback and never emit accepted explanation events or history snapshots
  ---
  duration_ms: 99.666768
  ...
# Subtest: supporting-record retrieval returns additional records for multi-record accepted submissions and an explicit empty array otherwise
ok 1543 - supporting-record retrieval returns additional records for multi-record accepted submissions and an explicit empty array otherwise
  ---
  duration_ms: 120.782972
  ...
# Subtest: live and history payloads preserve incomplete and unavailable transparency warnings for accepted moves
ok 1544 - live and history payloads preserve incomplete and unavailable transparency warnings for accepted moves
  ---
  duration_ms: 130.048158
  ...
# Subtest: connection-status events include required disconnect/reconnect payload fields
ok 1545 - connection-status events include required disconnect/reconnect payload fields
  ---
  duration_ms: 54.854237
  ...
# Subtest: turn timer remains authoritative when disconnected participant is turn owner
ok 1546 - turn timer remains authoritative when disconnected participant is turn owner
  ---
  duration_ms: 12.066472
  ...
# Subtest: reconnect endpoint returns blocked-until-resync success response
ok 1547 - reconnect endpoint returns blocked-until-resync success response
  ---
  duration_ms: 55.001744
  ...
# Subtest: reconnect identity mismatch is rejected with 403
ok 1548 - reconnect identity mismatch is rejected with 403
  ---
  duration_ms: 18.399224
  ...
# Subtest: timeout outcome payload includes delivery timing fields within deadline
ok 1549 - timeout outcome payload includes delivery timing fields within deadline
  ---
  duration_ms: 12.709107
  ...
# Subtest: disconnect diagnostics endpoint returns summary payload
ok 1550 - disconnect diagnostics endpoint returns summary payload
  ---
  duration_ms: 11.923427
  ...
# Subtest: UC-15 contract: partial-effect payload distinguishes applied and unapplied details
ok 1551 - UC-15 contract: partial-effect payload distinguishes applied and unapplied details
  ---
  duration_ms: 91.222391
  ...
# Subtest: UC-15 contract: fallback recovery returns corrected authoritative summary and validates failure reason
ok 1552 - UC-15 contract: fallback recovery returns corrected authoritative summary and validates failure reason
  ---
  duration_ms: 24.831837
  ...
# Subtest: UC-15 contract: reconnect summary returns one authoritative replacement and aligned state snapshot
ok 1553 - UC-15 contract: reconnect summary returns one authoritative replacement and aligned state snapshot
  ---
  duration_ms: 100.047685
  ...
# Subtest: UC-15 contract: reconnect summary route rejects admin and outsider callers
ok 1554 - UC-15 contract: reconnect summary route rejects admin and outsider callers
  ---
  duration_ms: 13.148376
  ...
# Subtest: UC-15 contract: live feedback delivery is participant-scoped and history supports approved review access
ok 1555 - UC-15 contract: live feedback delivery is participant-scoped and history supports approved review access
  ---
  duration_ms: 96.170356
  ...
# Subtest: UC-15 contract: close-succession outcomes remain ordered and distinguishable in history
ok 1556 - UC-15 contract: close-succession outcomes remain ordered and distinguishable in history
  ---
  duration_ms: 26.220035
  ...
# Subtest: UC-16 contract: text fallback is delivered when recipient presentation mode requires fallback
ok 1557 - UC-16 contract: text fallback is delivered when recipient presentation mode requires fallback
  ---
  duration_ms: 76.496435
  ...
# Subtest: UC-16 contract: rejected activations produce no successful opponent-usage event
ok 1558 - UC-16 contract: rejected activations produce no successful opponent-usage event
  ---
  duration_ms: 15.598969
  ...
# Subtest: UC-16 contract: admin access remains non-live and review-only
ok 1559 - UC-16 contract: admin access remains non-live and review-only
  ---
  duration_ms: 22.086459
  ...
# Subtest: UC-16 contract: successful opponent usage is delivered to every non-activating participant and review records follow access rules
ok 1560 - UC-16 contract: successful opponent usage is delivered to every non-activating participant and review records follow access rules
  ---
  duration_ms: 82.234507
  ...
# Subtest: UC-16 contract: rapid-sequence successful uses remain separate and ordered by sequenceNumber
ok 1561 - UC-16 contract: rapid-sequence successful uses remain separate and ordered by sequenceNumber
  ---
  duration_ms: 17.393023
  ...
# Subtest: UC-16 contract: reconnect summary replaces missed live notices for disconnected participants
ok 1562 - UC-16 contract: reconnect summary replaces missed live notices for disconnected participants
  ---
  duration_ms: 77.606815
  ...
# Subtest: UC-16 contract: reconnect summary returns one ordered entry per missed successful use
ok 1563 - UC-16 contract: reconnect summary returns one ordered entry per missed successful use
  ---
  duration_ms: 19.735164
  ...
# Subtest: UC-16 contract: reconnect summary endpoint rejects admin review and outsider callers
ok 1564 - UC-16 contract: reconnect summary endpoint rejects admin review and outsider callers
  ---
  duration_ms: 17.250276
  ...
# Subtest: practice exit returns abandoned for active attempts and completed for finished attempts
ok 1565 - practice exit returns abandoned for active attempts and completed for finished attempts
  ---
  duration_ms: 84.072053
  ...
# Subtest: GET /api/practice/single-player/:practiceAttemptId returns the documented in-progress payload
ok 1566 - GET /api/practice/single-player/:practiceAttemptId returns the documented in-progress payload
  ---
  duration_ms: 75.077768
  ...
# Subtest: GET /api/practice/single-player/:practiceAttemptId/player-search returns documented candidate payloads
ok 1567 - GET /api/practice/single-player/:practiceAttemptId/player-search returns documented candidate payloads
  ---
  duration_ms: 106.313688
  ...
# Subtest: practice routes reject missing sessions and cross-session attempt access
ok 1568 - practice routes reject missing sessions and cross-session attempt access
  ---
  duration_ms: 76.725014
  ...
# Subtest: POST /api/practice/single-player/start returns the documented success, failure, and timeout payloads
ok 1569 - POST /api/practice/single-player/start returns the documented success, failure, and timeout payloads
  ---
  duration_ms: 69.753309
  ...
# Subtest: accepted practice submissions return the documented active and completed payload shapes
ok 1570 - accepted practice submissions return the documented active and completed payload shapes
  ---
  duration_ms: 93.654604
  ...
# Subtest: practice rejections return the documented structured payload fields
ok 1571 - practice rejections return the documented structured payload fields
  ---
  duration_ms: 2097.740317
  ...
# Subtest: repeated completed-practice reads return the same solution step count
ok 1572 - repeated completed-practice reads return the same solution step count
  ---
  duration_ms: 95.900094
  ...
# Subtest: repeated active-practice reads preserve the same unavailable solution-details equivalent
ok 1573 - repeated active-practice reads preserve the same unavailable solution-details equivalent
  ---
  duration_ms: 68.678659
  ...
# Subtest: completed practice state exposes a positive step count as the UC-31 solution-details equivalent
ok 1574 - completed practice state exposes a positive step count as the UC-31 solution-details equivalent
  ---
  duration_ms: 98.926872
  ...
# Subtest: dependency-unavailable practice attempts keep solution details unavailable with no numeric count
ok 1575 - dependency-unavailable practice attempts keep solution details unavailable with no numeric count
  ---
  duration_ms: 2095.078122
  ...
# Subtest: active, invalid, and missing practice attempts do not expose solution step counts
ok 1576 - active, invalid, and missing practice attempts do not expose solution step counts
  ---
  duration_ms: 83.947817
  ...
# Subtest: UC-33 full-path contract returns ordered path data for the owner and blocks non-owner access
ok 1577 - UC-33 full-path contract returns ordered path data for the owner and blocks non-owner access
  ---
  duration_ms: 89.543217
  ...
# Subtest: UC-33 unavailable and close contracts return non-misleading review payloads
ok 1578 - UC-33 unavailable and close contracts return non-misleading review payloads
  ---
  duration_ms: 13.382712
  ...
# Subtest: UC-33 temporary-unavailable contract preserves retry metadata for recoverable retrieval failures
ok 1579 - UC-33 temporary-unavailable contract preserves retry metadata for recoverable retrieval failures
  ---
  duration_ms: 13.295765
  ...
# Subtest: accepted evidence references are available to the submitter and admin but not other participants
ok 1580 - accepted evidence references are available to the submitter and admin but not other participants
  ---
  duration_ms: 119.231722
  ...
# Subtest: accepted submissions return the documented evidence-backed payload
ok 1581 - accepted submissions return the documented evidence-backed payload
  ---
  duration_ms: 94.748695
  ...
# Subtest: ambiguous submissions return the documented disambiguation payload
ok 1582 - ambiguous submissions return the documented disambiguation payload
  ---
  duration_ms: 83.63493
  ...
# Subtest: unsupported submissions return the documented no-evidence rejection payload
ok 1583 - unsupported submissions return the documented no-evidence rejection payload
  ---
  duration_ms: 97.380671
  ...
# Subtest: temporary validation outages return the documented unavailable contract payload
ok 1584 - temporary validation outages return the documented unavailable contract payload
  ---
  duration_ms: 93.834816
  ...
# Subtest: authoritative validation-result events expose the documented unavailable payload
ok 1585 - authoritative validation-result events expose the documented unavailable payload
  ---
  duration_ms: 97.180163
  ...
# Subtest: additional valid contexts return the primary metadata and stable alternate contexts
ok 1586 - additional valid contexts return the primary metadata and stable alternate contexts
  ---
  duration_ms: 92.89929
  ...
# Subtest: history metadata is available to authorized participants and admins after match completion but blocked for outsiders
ok 1587 - history metadata is available to authorized participants and admins after match completion but blocked for outsiders
  ---
  duration_ms: 107.72521
  ...
# Subtest: history metadata retrieval returns the stored accepted snapshot contract
ok 1588 - history metadata retrieval returns the stored accepted snapshot contract
  ---
  duration_ms: 97.311362
  ...
# Subtest: incomplete metadata stays accepted, exposes a transparency notice, and preserves null fields
ok 1589 - incomplete metadata stays accepted, exposes a transparency notice, and preserves null fields
  ---
  duration_ms: 94.908632
  ...
# Subtest: accepted submissions publish the documented live metadata payload to all active participants
ok 1590 - accepted submissions publish the documented live metadata payload to all active participants
  ---
  duration_ms: 99.769573
  ...
# Subtest: rejection messages include next-step guidance and avoid disallowed jargon
ok 1591 - rejection messages include next-step guidance and avoid disallowed jargon
  ---
  duration_ms: 99.360979
  ...
# Subtest: signal reads reject other participants and allow admins
ok 1592 - signal reads reject other participants and allow admins
  ---
  duration_ms: 107.957942
  ...
# Subtest: operational signals include rejection reasons, timer integrity, and retry terminal outcomes
ok 1593 - operational signals include rejection reasons, timer integrity, and retry terminal outcomes
  ---
  duration_ms: 100.603153
  ...
# Subtest: duplicate and blocked validations appear as separate messages in the same rejection event
ok 1594 - duplicate and blocked validations appear as separate messages in the same rejection event
  ---
  duration_ms: 84.906618
  ...
# Subtest: resync payload includes the active invalid-submission context after a rejection
ok 1595 - resync payload includes the active invalid-submission context after a rejection
  ---
  duration_ms: 102.849402
  ...
# Subtest: retry status stays automatic through 30000ms and switches immediately after the boundary
ok 1596 - retry status stays automatic through 30000ms and switches immediately after the boundary
  ---
  duration_ms: 92.793909
  ...
# Subtest: retry-status and cancel routes reject unauthenticated access
ok 1597 - retry-status and cancel routes reject unauthenticated access
  ---
  duration_ms: 66.691328
  ...
# Subtest: unknown players return grouped rejection metadata and corrective guidance
ok 1598 - unknown players return grouped rejection metadata and corrective guidance
  ---
  duration_ms: 98.628378
  ...
# Subtest: valid non-duplicate submissions return accepted response metadata
ok 1599 - valid non-duplicate submissions return accepted response metadata
  ---
  duration_ms: 106.212007
  ...
# Subtest: dependency evaluation endpoint exposes availability and fallback policy
ok 1600 - dependency evaluation endpoint exposes availability and fallback policy
  ---
  duration_ms: 105.342002
  ...
# Subtest: duplicate submissions return a deterministic rejection payload
ok 1601 - duplicate submissions return a deterministic rejection payload
  ---
  duration_ms: 83.157305
  ...
# Subtest: duplicate-check unavailability returns structured retry guidance
ok 1602 - duplicate-check unavailability returns structured retry guidance
  ---
  duration_ms: 76.051104
  ...
# Subtest: first competitive-profile access creates one baseline rating and exposes it through retrieval
ok 1603 - first competitive-profile access creates one baseline rating and exposes it through retrieval
  ---
  duration_ms: 64.083979
  ...
# Subtest: existing ratings are reused consistently across all approved competitive contexts
ok 1604 - existing ratings are reused consistently across all approved competitive contexts
  ---
  duration_ms: 72.218926
  ...
# Subtest: temporary ensure failures warn profile access and block ranked contexts until persistence succeeds
ok 1605 - temporary ensure failures warn profile access and block ranked contexts until persistence succeeds
  ---
  duration_ms: 87.144548
  ...
# Subtest: duplicate initialization races emit suppression evidence and keep one rating record
ok 1606 - duplicate initialization races emit suppression evidence and keep one rating record
  ---
  duration_ms: 69.810933
  ...
# Subtest: first-time ranked-match ensure creates a baseline and keeps match projection read-only
ok 1607 - first-time ranked-match ensure creates a baseline and keeps match projection read-only
  ---
  duration_ms: 70.344595
  ...
# Subtest: guest requests are restricted and registered retries recover once storage is available
ok 1608 - guest requests are restricted and registered retries recover once storage is available
  ---
  duration_ms: 70.616721
  ...
# Subtest: invalid existing rating records return temporary-unavailable and preserve persisted value
ok 1609 - invalid existing rating records return temporary-unavailable and preserve persisted value
  ---
  duration_ms: 77.17642
  ...
# Subtest: match-context projection remains read-only while returning server-authoritative rating data
ok 1610 - match-context projection remains read-only while returning server-authoritative rating data
  ---
  duration_ms: 72.085631
  ...
# Subtest: operational events capture outage, invalid-record, and duplicate suppression with redacted metadata
ok 1611 - operational events capture outage, invalid-record, and duplicate suppression with redacted metadata
  ---
  duration_ms: 69.88858
  ...
# Subtest: both disconnected resolves loss by first timer expiry (turn owner)
ok 1612 - both disconnected resolves loss by first timer expiry (turn owner)
  ---
  duration_ms: 55.652168
  ...
# Subtest: connection status messages include identity and correct state labels
ok 1613 - connection status messages include identity and correct state labels
  ---
  duration_ms: 66.070625
  ...
# Subtest: AT-46-01 disconnect detection keeps match stable for remaining players
ok 1614 - AT-46-01 disconnect detection keeps match stable for remaining players
  ---
  duration_ms: 59.583981
  ...
# Subtest: AT-46-02 timer continues and disconnected turn owner can lose a turn
ok 1615 - AT-46-02 timer continues and disconnected turn owner can lose a turn
  ---
  duration_ms: 57.616756
  ...
# Subtest: AT-46-03 reconnect restores participant and emits status updates
ok 1616 - AT-46-03 reconnect restores participant and emits status updates
  ---
  duration_ms: 88.479393
  ...
# Subtest: AT-46-04 reconnect delivers resync snapshot with latest state
ok 1617 - AT-46-04 reconnect delivers resync snapshot with latest state
  ---
  duration_ms: 87.963075
  ...
# Subtest: within-window reconnect success rate meets 95% target
ok 1618 - within-window reconnect success rate meets 95% target
  ---
  duration_ms: 59.641439
  ...
# Subtest: AT-46-05 timeout loss applies to disconnected participant
ok 1619 - AT-46-05 timeout loss applies to disconnected participant
  ---
  duration_ms: 60.507834
  ...
# Subtest: FR-007 timeout result delivery stays within 2000ms deadline
ok 1620 - FR-007 timeout result delivery stays within 2000ms deadline
  ---
  duration_ms: 53.396867
  ...
# Subtest: AT-46-06 timeout fallback resolves unresponsive participant without explicit disconnect
ok 1621 - AT-46-06 timeout fallback resolves unresponsive participant without explicit disconnect
  ---
  duration_ms: 54.558311
  ...
# Subtest: assignment attempts are abandoned and requests resume searching when availability changes
ok 1622 - assignment attempts are abandoned and requests resume searching when availability changes
  ---
  duration_ms: 81.893124
  ...
# Subtest: AT-28-01 selects an in-band opponent using connection-priority and creates one match assignment
ok 1623 - AT-28-01 selects an in-band opponent using connection-priority and creates one match assignment
  ---
  duration_ms: 102.412791
  ...
# Subtest: AT-28-02 widens search when no initial opponent fits and then matches under expanded policy
ok 1624 - AT-28-02 widens search when no initial opponent fits and then matches under expanded policy
  ---
  duration_ms: 78.383931
  ...
# Subtest: AT-28-03 provisional players prefer provisional opponents when one is available
ok 1625 - AT-28-03 provisional players prefer provisional opponents when one is available
  ---
  duration_ms: 88.498582
  ...
# Subtest: AT-28-04 creation failure emits delay or requeue signals and later matches on the same request ids
ok 1626 - AT-28-04 creation failure emits delay or requeue signals and later matches on the same request ids
  ---
  duration_ms: 100.661715
  ...
# Subtest: connection quality ranks higher than ELO closeness when both candidates are in-band
ok 1627 - connection quality ranks higher than ELO closeness when both candidates are in-band
  ---
  duration_ms: 96.558367
  ...
# Subtest: equal top connection quality falls back to the smallest ELO difference
ok 1628 - equal top connection quality falls back to the smallest ELO difference
  ---
  duration_ms: 16.789125
  ...
# Subtest: duplicate assignment prevention keeps reserved players out of overlapping assignment attempts
ok 1629 - duplicate assignment prevention keeps reserved players out of overlapping assignment attempts
  ---
  duration_ms: 105.78111
  ...
# Subtest: provisional requests match established opponents only when provisional fallback policy allows it
ok 1630 - provisional requests match established opponents only when provisional fallback policy allows it
  ---
  duration_ms: 86.366236
  ...
# Subtest: queue reconnect/resync recovers canonical state and avoids duplicate contradictory terminal events
ok 1631 - queue reconnect/resync recovers canonical state and avoids duplicate contradictory terminal events
  ---
  duration_ms: 91.527474
  ...
# Subtest: ranked queue entry denies guest, admin, and missing-session callers
ok 1632 - ranked queue entry denies guest, admin, and missing-session callers
  ---
  duration_ms: 80.60317
  ...
# Subtest: timed-out requests return no-match outcomes and never create forced assignments
ok 1633 - timed-out requests return no-match outcomes and never create forced assignments
  ---
  duration_ms: 91.281013
  ...
# Subtest: timed-out re-entry generates a new request id and restarts from the initial search band
ok 1634 - timed-out re-entry generates a new request id and restarts from the initial search band
  ---
  duration_ms: 82.033988
  ...
# Subtest: own-rank context supports highlighted and unranked integration paths
ok 1635 - own-rank context supports highlighted and unranked integration paths
  ---
  duration_ms: 102.043459
  ...
# Subtest: guest sessions can read leaderboard rows without personalized own-rank context
ok 1636 - guest sessions can read leaderboard rows without personalized own-rank context
  ---
  duration_ms: 13.122735
  ...
# Subtest: temporary failures recover through retry while preserving canonical state keys
ok 1637 - temporary failures recover through retry while preserving canonical state keys
  ---
  duration_ms: 65.248392
  ...
# Subtest: empty views preserve fallback access and overlapping requests keep one current result
ok 1638 - empty views preserve fallback access and overlapping requests keep one current result
  ---
  duration_ms: 56.947099
  ...
# Subtest: leaderboard endpoint rejects missing sessions and non-player roles in integration flows
ok 1639 - leaderboard endpoint rejects missing sessions and non-player roles in integration flows
  ---
  duration_ms: 24.583823
  ...
# Subtest: view switching keeps the latest selected leaderboard view as current
ok 1640 - view switching keeps the latest selected leaderboard view as current
  ---
  duration_ms: 65.539407
  ...
# Subtest: leaderboard repository reads SQLite-backed rows when no test override dataset is provided
ok 1641 - leaderboard repository reads SQLite-backed rows when no test override dataset is provided
  ---
  duration_ms: 12.31494
  ...
# Subtest: pre-match, in-match, and guest-enabled views show exact opponent ELO beside the correct participant identities
ok 1642 - pre-match, in-match, and guest-enabled views show exact opponent ELO beside the correct participant identities
  ---
  duration_ms: 103.584595
  ...
# Subtest: participants without established ratings are labeled provisional_or_unrated without fabricated exact ELO
ok 1643 - participants without established ratings are labeled provisional_or_unrated without fabricated exact ELO
  ---
  duration_ms: 80.778532
  ...
# Subtest: full-request temporary failures expose retry controls, then recover on later retries while recording operational events
ok 1644 - full-request temporary failures expose retry controls, then recover on later retries while recording operational events
  ---
  duration_ms: 75.909881
  ...
# Subtest: non-ranked matches hide exact ratings while preserving participant labels
ok 1645 - non-ranked matches hide exact ratings while preserving participant labels
  ---
  duration_ms: 66.70471
  ...
# Subtest: partially unavailable participants never keep stale exactEloRating values while available roster entries remain readable
ok 1646 - partially unavailable participants never keep stale exactEloRating values while available roster entries remain readable
  ---
  duration_ms: 75.639277
  ...
# Subtest: mixed rosters preserve registered exact, guest exact, and provisional states per participant identity
ok 1647 - mixed rosters preserve registered exact, guest exact, and provisional states per participant identity
  ---
  duration_ms: 71.335724
  ...
# Subtest: refreshes keep rating states attached to current participant identities and remove departed roster members
ok 1648 - refreshes keep rating states attached to current participant identities and remove departed roster members
  ---
  duration_ms: 89.977461
  ...
# Subtest: public-lobby matches hide exact ratings after the live match runtime is created
ok 1649 - public-lobby matches hide exact ratings after the live match runtime is created
  ---
  duration_ms: 102.027588
  ...
# Subtest: reconnect reload refreshes current roster membership after partial failure and records dropped-participant suppression events
ok 1650 - reconnect reload refreshes current roster membership after partial failure and records dropped-participant suppression events
  ---
  duration_ms: 79.30245
  ...
# Subtest: adjudication holds resume to finalized outcomes
ok 1651 - adjudication holds resume to finalized outcomes
  ---
  duration_ms: 79.328993
  ...
# Subtest: AT-26-01 applies outcome-driven ELO updates and returns self-only finalized outcomes
ok 1652 - AT-26-01 applies outcome-driven ELO updates and returns self-only finalized outcomes
  ---
  duration_ms: 81.12345
  ...
# Subtest: invalidated results withhold final outcomes and neutralize mid-processing updates
ok 1653 - invalidated results withhold final outcomes and neutralize mid-processing updates
  ---
  duration_ms: 91.612587
  ...
# Subtest: persistence failures surface pending outcomes and recover without duplication
ok 1654 - persistence failures surface pending outcomes and recover without duplication
  ---
  duration_ms: 77.572881
  ...
# Subtest: mixed provisional and established participants receive policy-specific deltas
ok 1655 - mixed provisional and established participants receive policy-specific deltas
  ---
  duration_ms: 73.463781
  ...
# Subtest: duplicate processing for the same finalized match does not apply ELO changes twice
ok 1656 - duplicate processing for the same finalized match does not apply ELO changes twice
  ---
  duration_ms: 91.932287
  ...
# Subtest: retrieval before processing returns pending, and missing state holds the entire match
ok 1657 - retrieval before processing returns pending, and missing state holds the entire match
  ---
  duration_ms: 76.215227
  ...
# Subtest: provisional participants see provisional labels while opponents see standard labels
ok 1658 - provisional participants see provisional labels while opponents see standard labels
  ---
  duration_ms: 74.781959
  ...
# Subtest: spectator chain snapshots preserve all entries when the chain exceeds fifty players
ok 1659 - spectator chain snapshots preserve all entries when the chain exceeds fifty players
  ---
  duration_ms: 71.349165
  ...
# Subtest: spectator chain load and update timings remain below the UC-22 thresholds
ok 1660 - spectator chain load and update timings remain below the UC-22 thresholds
  ---
  duration_ms: 101.606912
  ...
# Subtest: registered and guest spectators are blocked from match submission routes
ok 1661 - registered and guest spectators are blocked from match submission routes
  ---
  duration_ms: 104.973994
  ...
# Subtest: out-of-order update detection requests a resync and restores the exact authoritative chain
ok 1662 - out-of-order update detection requests a resync and restores the exact authoritative chain
  ---
  duration_ms: 69.492003
  ...
# Subtest: spectator chain resync succeeds across repeated attempts
ok 1663 - spectator chain resync succeeds across repeated attempts
  ---
  duration_ms: 58.793746
  ...
# Subtest: spectator chain retry policy requires manual retry after three failures
ok 1664 - spectator chain retry policy requires manual retry after three failures
  ---
  duration_ms: 56.314041
  ...
# Subtest: single-entry spectator chains return the starting player as the full chain
ok 1665 - single-entry spectator chains return the starting player as the full chain
  ---
  duration_ms: 73.64236
  ...
# Subtest: spectators see the starting player, then the accepted chain update, through read-only endpoints
ok 1666 - spectators see the starting player, then the accepted chain update, through read-only endpoints
  ---
  duration_ms: 116.829698
  ...
# Subtest: restricted-live spectator chain requests never return partial chain data
ok 1667 - restricted-live spectator chain requests never return partial chain data
  ---
  duration_ms: 14.24383
  ...
# Subtest: explanation latency observations summarize how many accepted connections meet the 1-second target
ok 1668 - explanation latency observations summarize how many accepted connections meet the 1-second target
  ---
  duration_ms: 104.097672
  ...
# Subtest: accepted explanations persist one authoritative snapshot for live and history while advancing to the next turn
ok 1669 - accepted explanations persist one authoritative snapshot for live and history while advancing to the next turn
  ---
  duration_ms: 117.300635
  ...
# Subtest: invalid submissions return rejection feedback only and do not create accepted explanation artifacts
ok 1670 - invalid submissions return rejection feedback only and do not create accepted explanation artifacts
  ---
  duration_ms: 123.342451
  ...
# Subtest: participants can review additional supporting records without mutating the primary accepted explanation
ok 1671 - participants can review additional supporting records without mutating the primary accepted explanation
  ---
  duration_ms: 135.544475
  ...
# Subtest: incomplete and unavailable explanation warnings stay non-blocking and replay identically in history
ok 1672 - incomplete and unavailable explanation warnings stay non-blocking and replay identically in history
  ---
  duration_ms: 133.718378
  ...
# Subtest: UC-15 integration: partial-effect outcomes keep applied and unapplied messaging explicit
ok 1673 - UC-15 integration: partial-effect outcomes keep applied and unapplied messaging explicit
  ---
  duration_ms: 86.653426
  ...
# Subtest: UC-15 integration: malformed payload recovery provides fallback notice and corrected summary while clearing stale presentation
ok 1674 - UC-15 integration: malformed payload recovery provides fallback notice and corrected summary while clearing stale presentation
  ---
  duration_ms: 19.24042
  ...
# Subtest: UC-15 integration: successful explicit feedback is published within the 2-second target window
ok 1675 - UC-15 integration: successful explicit feedback is published within the 2-second target window
  ---
  duration_ms: 85.807293
  ...
# Subtest: UC-15 integration: reconnect summaries restore missed outcomes within 5 seconds
ok 1676 - UC-15 integration: reconnect summaries restore missed outcomes within 5 seconds
  ---
  duration_ms: 17.956465
  ...
# Subtest: UC-15 integration: reconnect summary replaces missed explicit feedback and keeps one current authoritative outcome
ok 1677 - UC-15 integration: reconnect summary replaces missed explicit feedback and keeps one current authoritative outcome
  ---
  duration_ms: 79.822547
  ...
# Subtest: UC-15 integration: connected participants do not receive reconnect summaries for already delivered explicit events
ok 1678 - UC-15 integration: connected participants do not receive reconnect summaries for already delivered explicit events
  ---
  duration_ms: 14.142252
  ...
# Subtest: UC-15 integration: successful feedback reaches explicit recipients while state-only recipients receive state updates only
ok 1679 - UC-15 integration: successful feedback reaches explicit recipients while state-only recipients receive state updates only
  ---
  duration_ms: 79.256164
  ...
# Subtest: UC-15 integration: close-succession feedback outcomes stay distinguishable and ordered by authoritative version
ok 1680 - UC-15 integration: close-succession feedback outcomes stay distinguishable and ordered by authoritative version
  ---
  duration_ms: 18.566242
  ...
# Subtest: UC-16 integration: fallback and rich variants remain materially consistent without exact-count disclosure
ok 1681 - UC-16 integration: fallback and rich variants remain materially consistent without exact-count disclosure
  ---
  duration_ms: 77.376257
  ...
# Subtest: UC-16 integration: rejected activation keeps opponent usage silent while admin can review non-live records only
ok 1682 - UC-16 integration: rejected activation keeps opponent usage silent while admin can review non-live records only
  ---
  duration_ms: 20.917158
  ...
# Subtest: UC-16 integration: successful live notice delivery aligns with receiving view and review records
ok 1683 - UC-16 integration: successful live notice delivery aligns with receiving view and review records
  ---
  duration_ms: 87.916161
  ...
# Subtest: UC-16 integration: close-successions preserve separate ordered notices for each recipient
ok 1684 - UC-16 integration: close-successions preserve separate ordered notices for each recipient
  ---
  duration_ms: 17.189957
  ...
# Subtest: UC-16 integration: successful live opponent notices publish within the 2-second target window
ok 1685 - UC-16 integration: successful live opponent notices publish within the 2-second target window
  ---
  duration_ms: 94.414114
  ...
# Subtest: UC-16 integration: rapid-sequence notices remain ordered without merge or replacement
ok 1686 - UC-16 integration: rapid-sequence notices remain ordered without merge or replacement
  ---
  duration_ms: 21.450148
  ...
# Subtest: UC-16 integration: reconnect summaries restore missed usage within the 5-second target window
ok 1687 - UC-16 integration: reconnect summaries restore missed usage within the 5-second target window
  ---
  duration_ms: 15.793173
  ...
# Subtest: UC-16 integration: reconnect summary replaces missed live notice and is not replayed as stale live
ok 1688 - UC-16 integration: reconnect summary replaces missed live notice and is not replayed as stale live
  ---
  duration_ms: 85.630613
  ...
# Subtest: UC-16 integration: reconnect summary returns ordered entries for multiple missed uses
ok 1689 - UC-16 integration: reconnect summary returns ordered entries for multiple missed uses
  ---
  duration_ms: 16.110231
  ...
# Subtest: cross-session practice access is denied and leaves the owner state unchanged
ok 1690 - cross-session practice access is denied and leaves the owner state unchanged
  ---
  duration_ms: 85.048621
  ...
# Subtest: practice startup retries failed generations, succeeds on a later retry, and avoids attempts on timeout
ok 1691 - practice startup retries failed generations, succeeds on a later retry, and avoids attempts on timeout
  ---
  duration_ms: 72.966605
  ...
# Subtest: accepted practice submissions advance the chain and completed attempts lock with final metrics
ok 1692 - accepted practice submissions advance the chain and completed attempts lock with final metrics
  ---
  duration_ms: 96.248824
  ...
# Subtest: practice rejections preserve state and exit semantics keep active and completed attempts distinct
ok 1693 - practice rejections preserve state and exit semantics keep active and completed attempts distinct
  ---
  duration_ms: 2100.650956
  ...
# Subtest: practice player search suggests direct teammates and excludes already accepted chain players
ok 1694 - practice player search suggests direct teammates and excludes already accepted chain players
  ---
  duration_ms: 97.252264
  ...
# Subtest: repeated solution-detail reads stay stable for both available and unavailable equivalents
ok 1695 - repeated solution-detail reads stay stable for both available and unavailable equivalents
  ---
  duration_ms: 106.674508
  ...
# Subtest: immediate post-completion solution-detail reads resolve within the bounded window and stay stable
ok 1696 - immediate post-completion solution-detail reads resolve within the bounded window and stay stable
  ---
  duration_ms: 100.257413
  ...
# Subtest: cross-session access to solution details is denied without mutating the owner view
ok 1697 - cross-session access to solution details is denied without mutating the owner view
  ---
  duration_ms: 86.463752
  ...
# Subtest: invalid and incomplete practice attempts keep solution details unavailable and preserve prior progress
ok 1698 - invalid and incomplete practice attempts keep solution details unavailable and preserve prior progress
  ---
  duration_ms: 97.662761
  ...
# Subtest: completed practice results show the stored solution step count and keep it aligned with the accepted chain
ok 1699 - completed practice results show the stored solution step count and keep it aligned with the accepted chain
  ---
  duration_ms: 90.326145
  ...
# Subtest: UC-33 completed attempts return repeated identical full-path content
ok 1700 - UC-33 completed attempts return repeated identical full-path content
  ---
  duration_ms: 90.649683
  ...
# Subtest: UC-33 keeps any owned completed attempt viewable even when it is not the most recent one
ok 1701 - UC-33 keeps any owned completed attempt viewable even when it is not the most recent one
  ---
  duration_ms: 18.712872
  ...
# Subtest: UC-33 returns unavailable semantics before completion so partial results are never exposed
ok 1702 - UC-33 returns unavailable semantics before completion so partial results are never exposed
  ---
  duration_ms: 21.463497
  ...
# Subtest: UC-33 supports temporary failure retry recovery for otherwise valid completed attempts
ok 1703 - UC-33 supports temporary failure retry recovery for otherwise valid completed attempts
  ---
  duration_ms: 13.312801
  ...
# Subtest: UC-33 close requests remain read-only before and after the path is displayed
ok 1704 - UC-33 close requests remain read-only before and after the path is displayed
  ---
  duration_ms: 15.863277
  ...
# Subtest: UC-33 preserves endpoint order for direct two-player completed paths
ok 1705 - UC-33 preserves endpoint order for direct two-player completed paths
  ---
  duration_ms: 11.808062
  ...
# Subtest: accepted submissions advance the chain, rotate the turn, and persist an evidence reference
ok 1706 - accepted submissions advance the chain, rotate the turn, and persist an evidence reference
  ---
  duration_ms: 114.20177
  ...
# Subtest: accepted validation results are delivered consistently to every subscribed participant
ok 1707 - accepted validation results are delivered consistently to every subscribed participant
  ---
  duration_ms: 100.679491
  ...
# Subtest: participants can fetch the accepted evidence-review payload after successful validation
ok 1708 - participants can fetch the accepted evidence-review payload after successful validation
  ---
  duration_ms: 85.526218
  ...
# Subtest: rejected and ambiguous submissions leave the chain and turn unchanged
ok 1709 - rejected and ambiguous submissions leave the chain and turn unchanged
  ---
  duration_ms: 92.743339
  ...
# Subtest: validation-unavailable results are delivered consistently to every subscribed participant
ok 1710 - validation-unavailable results are delivered consistently to every subscribed participant
  ---
  duration_ms: 103.638144
  ...
# Subtest: temporary validation outages preserve match state and allow accepted retry after recovery
ok 1711 - temporary validation outages preserve match state and allow accepted retry after recovery
  ---
  duration_ms: 122.17509
  ...
# Subtest: available accepted and rejected outcomes are tracked for the 2-second latency goal
ok 1712 - available accepted and rejected outcomes are tracked for the 2-second latency goal
  ---
  duration_ms: 698.969291
  ...
# Subtest: alternate-context review returns stable additional contexts without changing the primary accepted snapshot
ok 1713 - alternate-context review returns stable additional contexts without changing the primary accepted snapshot
  ---
  duration_ms: 124.553545
  ...
# Subtest: history replay returns the same primary snapshot after match completion
ok 1714 - history replay returns the same primary snapshot after match completion
  ---
  duration_ms: 124.953311
  ...
# Subtest: incomplete metadata records a review flag and preserves unresolved values as null
ok 1715 - incomplete metadata records a review flag and preserves unresolved values as null
  ---
  duration_ms: 109.964966
  ...
# Subtest: metadata latency observations summarize how many accepted connections meet the 1-second target
ok 1716 - metadata latency observations summarize how many accepted connections meet the 1-second target
  ---
  duration_ms: 116.243917
  ...
# Subtest: accepted primary metadata is stored once and replayed identically through history and the validation event
ok 1717 - accepted primary metadata is stored once and replayed identically through history and the validation event
  ---
  duration_ms: 106.861756
  ...
# Subtest: canceling an ambiguous submission keeps turn and chain state unchanged
ok 1718 - canceling an ambiguous submission keeps turn and chain state unchanged
  ---
  duration_ms: 94.669975
  ...
# Subtest: resync restores the active unavailable retry context for the reconnecting participant
ok 1719 - resync restores the active unavailable retry context for the reconnecting participant
  ---
  duration_ms: 96.744719
  ...
# Subtest: invalid feedback returns within 2 seconds for unknown-player submissions
ok 1720 - invalid feedback returns within 2 seconds for unknown-player submissions
  ---
  duration_ms: 87.584773
  ...
# Subtest: a later invalid rejection replaces the prior visible message group
ok 1721 - a later invalid rejection replaces the prior visible message group
  ---
  duration_ms: 89.455238
  ...
# Subtest: unknown players reject immediately, keep state unchanged, and allow a corrected resubmit
ok 1722 - unknown players reject immediately, keep state unchanged, and allow a corrected resubmit
  ---
  duration_ms: 84.63839
  ...
# Subtest: canceling a pending submission leaves match state unchanged
ok 1723 - canceling a pending submission leaves match state unchanged
  ---
  duration_ms: 59.493657
  ...
# Subtest: tie-break selects lexicographically smaller submission id on equal timestamps
ok 1724 - tie-break selects lexicographically smaller submission id on equal timestamps
  ---
  duration_ms: 78.965187
  ...
# Subtest: duplicate feedback latency stays under 100ms at p95 for 200 events
ok 1725 - duplicate feedback latency stays under 100ms at p95 for 200 events
  ---
  duration_ms: 328.155505
  ...
# Subtest: duplicate submissions leave chain and turn state unchanged
ok 1726 - duplicate submissions leave chain and turn state unchanged
  ---
  duration_ms: 52.208552
  ...
# Subtest: dependency unavailability triggers validation-unavailable rejection
ok 1727 - dependency unavailability triggers validation-unavailable rejection
  ---
  duration_ms: 46.762488
  ...
# Subtest: accepted submissions create a reservation record
ok 1728 - accepted submissions create a reservation record
  ---
  duration_ms: 57.128538
  ...
1..1728
# tests 1754
# suites 2
# pass 1754
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 34407.798065
---------------------------------------|---------|----------|---------|---------|-------------------
File                                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
---------------------------------------|---------|----------|---------|---------|-------------------
All files                              |     100 |      100 |     100 |     100 |                   
 api                                   |     100 |      100 |     100 |     100 |                   
  chainRoutes.js                       |     100 |      100 |     100 |     100 |                   
  connectionExplanationHistoryApi.js   |     100 |      100 |     100 |     100 |                   
  ...xplanationSupportingRecordsApi.js |     100 |      100 |     100 |     100 |                   
  connectionMetadataContextsApi.js     |     100 |      100 |     100 |     100 |                   
  connectionMetadataHistoryApi.js      |     100 |      100 |     100 |     100 |                   
  currentMatchController.js            |     100 |      100 |     100 |     100 |                   
  disconnectDiagnosticsController.js   |     100 |      100 |     100 |     100 |                   
  error-handler.js                     |     100 |      100 |     100 |     100 |                   
  lobbyInviteRoutes.js                 |     100 |      100 |     100 |     100 |                   
  operationalSignalsController.js      |     100 |      100 |     100 |     100 |                   
  profileRoutes.js                     |     100 |      100 |     100 |     100 |                   
  publicLobbyRoutes.js                 |     100 |      100 |     100 |     100 |                   
  reconnectController.js               |     100 |      100 |     100 |     100 |                   
  server.js                            |     100 |      100 |     100 |     100 |                   
  spectatorChainEvidence.js            |     100 |      100 |     100 |     100 |                   
  spectatorChainHttp.js                |     100 |      100 |     100 |     100 |                   
  spectatorPowerupFeed.js              |     100 |      100 |     100 |     100 |                   
  submissionCancelController.js        |     100 |      100 |     100 |     100 |                   
  submissionRetryController.js         |     100 |      100 |     100 |     100 |                   
  timeoutRoutes.js                     |     100 |      100 |     100 |     100 |                   
 api/admin                             |     100 |      100 |     100 |     100 |                   
  graph-ingestion-routes.js            |     100 |      100 |     100 |     100 |                   
 api/admin/datasetRefresh              |     100 |      100 |     100 |     100 |                   
  ...ailyRefreshRunStatusController.js |     100 |      100 |     100 |     100 |                   
  index.js                             |     100 |      100 |     100 |     100 |                   
  refreshAuthorization.js              |     100 |      100 |     100 |     100 |                   
  refreshErrorMapper.js                |     100 |      100 |     100 |     100 |                   
  refreshResponseMapper.js             |     100 |      100 |     100 |     100 |                   
  startDailyRefreshRunController.js    |     100 |      100 |     100 |     100 |                   
 api/auth                              |     100 |      100 |     100 |     100 |                   
  controller.js                        |     100 |      100 |     100 |     100 |                   
  errorCodes.js                        |     100 |      100 |     100 |     100 |                   
  routes.js                            |     100 |      100 |     100 |     100 |                   
  schemas.js                           |     100 |      100 |     100 |     100 |                   
 api/competitiveRating                 |     100 |      100 |     100 |     100 |                   
  competitiveRatingRoutes.js           |     100 |      100 |     100 |     100 |                   
 api/controllers                       |     100 |      100 |     100 |     100 |                   
  joinMatchController.js               |     100 |      100 |     100 |     100 |                   
  matchPlayerSearchController.js       |     100 |      100 |     100 |     100 |                   
  matchTurnStateController.js          |     100 |      100 |     100 |     100 |                   
  spectatorTurnStateController.js      |     100 |      100 |     100 |     100 |                   
  turnDisambiguateController.js        |     100 |      100 |     100 |     100 |                   
  turnGuessesController.js             |     100 |      100 |     100 |     100 |                   
  turnSubmissionController.js          |     100 |      100 |     100 |     100 |                   
 api/directMessages                    |     100 |      100 |     100 |     100 |                   
  directMessageController.js           |     100 |      100 |     100 |     100 |                   
  directMessageErrorPresenter.js       |     100 |      100 |     100 |     100 |                   
  index.js                             |     100 |      100 |     100 |     100 |                   
 api/errors                            |     100 |      100 |     100 |     100 |                   
  chatErrorResponse.js                 |     100 |      100 |     100 |     100 |                   
  friendsErrors.js                     |     100 |      100 |     100 |     100 |                   
  joinErrors.js                        |     100 |      100 |     100 |     100 |                   
  spectateInviteErrors.js              |     100 |      100 |     100 |     100 |                   
  turnSubmissionErrors.js              |     100 |      100 |     100 |     100 |                   
 api/friends                           |     100 |      100 |     100 |     100 |                   
  friendsRoutes.js                     |     100 |      100 |     100 |     100 |                   
 api/guest                             |     100 |      100 |     100 |     100 |                   
  guestAuthzGuard.js                   |     100 |      100 |     100 |     100 |                   
  guestSessionRoutes.js                |     100 |      100 |     100 |     100 |                   
 api/internal                          |     100 |      100 |     100 |     100 |                   
  validation-relationship-routes.js    |     100 |      100 |     100 |     100 |                   
 api/leaderboards                      |     100 |      100 |     100 |     100 |                   
  competitiveLeaderboardController.js  |     100 |      100 |     100 |     100 |                   
  index.js                             |     100 |      100 |     100 |     100 |                   
 api/lobbies                           |     100 |      100 |     100 |     100 |                   
  privateLobbyClose.js                 |     100 |      100 |     100 |     100 |                   
  privateLobbyConnect.js               |     100 |      100 |     100 |     100 |                   
  privateLobbyCreate.js                |     100 |      100 |     100 |     100 |                   
  privateLobbyInviteRegenerate.js      |     100 |      100 |     100 |     100 |                   
  privateLobbyJoin.js                  |     100 |      100 |     100 |     100 |                   
  privateLobbyPowerupLoadout.js        |     100 |      100 |     100 |     100 |                   
  privateLobbyRematch.js               |     100 |      100 |     100 |     100 |                   
  privateLobbyRemoveParticipant.js     |     100 |      100 |     100 |     100 |                   
  privateLobbyResponseMapper.js        |     100 |      100 |     100 |     100 |                   
  privateLobbyRoutes.js                |     100 |      100 |     100 |     100 |                   
  privateLobbyStartMatch.js            |     100 |      100 |     100 |     100 |                   
  privateLobbyState.js                 |     100 |      100 |     100 |     100 |                   
 api/lobby                             |     100 |      100 |     100 |     100 |                   
  index.js                             |     100 |      100 |     100 |     100 |                   
  lobbyChatController.js               |     100 |      100 |     100 |     100 |                   
 api/matchPowerups                     |     100 |      100 |     100 |     100 |                   
  matchPowerupController.js            |     100 |      100 |     100 |     100 |                   
  matchPowerupRoutes.js                |     100 |      100 |     100 |     100 |                   
  opponentPowerupUsageController.js    |     100 |      100 |     100 |     100 |                   
  opponentPowerupUsageRoutes.js        |     100 |      100 |     100 |     100 |                   
  powerupFeedbackController.js         |     100 |      100 |     100 |     100 |                   
  powerupFeedbackRoutes.js             |     100 |      100 |     100 |     100 |                   
  requireMatchFeedbackAccess.js        |     100 |      100 |     100 |     100 |                   
  requireMatchParticipant.js           |     100 |      100 |     100 |     100 |                   
  requireOpponentUsageAccess.js        |     100 |      100 |     100 |     100 |                   
 api/matches                           |     100 |      100 |     100 |     100 |                   
  evidenceReferenceController.js       |     100 |      100 |     100 |     100 |                   
  getOperationalSignals.js             |     100 |      100 |     100 |     100 |                   
  getReliabilitySummary.js             |     100 |      100 |     100 |     100 |                   
  getSuspiciousAuditFeed.js            |     100 |      100 |     100 |     100 |                   
  getSuspiciousAuditSummary.js         |     100 |      100 |     100 |     100 |                   
  joinMatchSession.js                  |     100 |      100 |     100 |     100 |                   
  matchParticipantRatingsController.js |     100 |      100 |     100 |     100 |                   
  matchParticipantRatingsRoutes.js     |     100 |      100 |     100 |     100 |                   
  postMatchAction.js                   |     100 |      100 |     100 |     100 |                   
  routes.js                            |     100 |      100 |     100 |     100 |                   
  submissionsController.js             |     100 |      100 |     100 |     100 |                   
  subscribeMatchUpdates.js             |     100 |      100 |     100 |     100 |                   
 api/matchmaking                       |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingController.js       |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingRoutes.js           |     100 |      100 |     100 |     100 |                   
 api/middleware                        |     100 |      100 |     100 |     100 |                   
  authoritativeAuthz.js                |     100 |      100 |     100 |     100 |                   
  authoritativeStateGuard.js           |     100 |      100 |     100 |     100 |                   
  idempotencyKey.js                    |     100 |      100 |     100 |     100 |                   
  lobbyRateLimit.js                    |     100 |      100 |     100 |     100 |                   
  matchSessionGuard.js                 |     100 |      100 |     100 |     100 |                   
  matchSubmissionAuthGuard.js          |     100 |      100 |     100 |     100 |                   
  privateLobbyAccess.js                |     100 |      100 |     100 |     100 |                   
  publicLobbyAuth.js                   |     100 |      100 |     100 |     100 |                   
  requirePracticeAccess.js             |     100 |      100 |     100 |     100 |                   
  requireRole.js                       |     100 |      100 |     100 |     100 |                   
  requireSession.js                    |     100 |      100 |     100 |     100 |                   
  sessionAuth.js                       |     100 |      100 |     100 |     100 |                   
  sync-access-control.js               |     100 |      100 |     100 |     100 |                   
  uc44SignalAccessGuard.js             |     100 |      100 |     100 |     100 |                   
  uc44SubmissionAuthGuard.js           |     100 |      100 |     100 |     100 |                   
 api/practice                          |     100 |      100 |     100 |     100 |                   
  closeSinglePlayerPracticeFullPath.js |     100 |      100 |     100 |     100 |                   
  exitSinglePlayerPractice.js          |     100 |      100 |     100 |     100 |                   
  getSinglePlayerPracticeFullPath.js   |     100 |      100 |     100 |     100 |                   
  getSinglePlayerPracticeState.js      |     100 |      100 |     100 |     100 |                   
  giveUpSinglePlayerPractice.js        |     100 |      100 |     100 |     100 |                   
  routes.js                            |     100 |      100 |     100 |     100 |                   
  searchSinglePlayerPlayers.js         |     100 |      100 |     100 |     100 |                   
  startSinglePlayerPractice.js         |     100 |      100 |     100 |     100 |                   
  submitSinglePlayerConnection.js      |     100 |      100 |     100 |     100 |                   
 api/prematch                          |     100 |      100 |     100 |     100 |                   
  powerupLoadoutController.js          |     100 |      100 |     100 |     100 |                   
  powerupLoadoutRoutes.js              |     100 |      100 |     100 |     100 |                   
  requireMatchParticipant.js           |     100 |      100 |     100 |     100 |                   
 api/rankedMatches                     |     100 |      100 |     100 |     100 |                   
  matchRatingOutcomeController.js      |     100 |      100 |     100 |     100 |                   
  matchRatingOutcomeRoutes.js          |     100 |      100 |     100 |     100 |                   
 api/routes                            |     100 |      100 |     100 |     100 |                   
  matchRoutes.js                       |     100 |      100 |     100 |     100 |                   
  matchmaking.routes.js                |     100 |      100 |     100 |     100 |                   
  registration.routes.js               |     100 |      100 |     100 |     100 |                   
  sync-diagnostics-routes.js           |     100 |      100 |     100 |     100 |                   
  turnRoutes.js                        |     100 |      100 |     100 |     100 |                   
 api/schemas                           |     100 |      100 |     100 |     100 |                   
  connectionValidationSchemas.js       |     100 |      100 |     100 |     100 |                   
  uc44-submission-schemas.js           |     100 |      100 |     100 |     100 |                   
 api/spectate                          |     100 |      100 |     100 |     100 |                   
  spectateInviteRoutes.js              |     100 |      100 |     100 |     100 |                   
 api/submissions                       |     100 |      100 |     100 |     100 |                   
  cancelSubmission.js                  |     100 |      100 |     100 |     100 |                   
  getDependencyEvaluation.js           |     100 |      100 |     100 |     100 |                   
  postSubmission.js                    |     100 |      100 |     100 |     100 |                   
  schema.js                            |     100 |      100 |     100 |     100 |                   
 api/websocket                         |     100 |      100 |     100 |     100 |                   
  sync-channel-router.js               |     100 |      100 |     100 |     100 |                   
 auth                                  |     100 |      100 |     100 |     100 |                   
  directMessageAccessGuard.js          |     100 |      100 |     100 |     100 |                   
  requireLobbyParticipant.js           |     100 |      100 |     100 |     100 |                   
  spectatorAccess.js                   |     100 |      100 |     100 |     100 |                   
 config                                |     100 |      100 |     100 |     100 |                   
  authPolicy.js                        |     100 |      100 |     100 |     100 |                   
  env.js                               |     100 |      100 |     100 |     100 |                   
  graph-maintenance-config.js          |     100 |      100 |     100 |     100 |                   
  lobby.js                             |     100 |      100 |     100 |     100 |                   
  lobbyInviteConfig.js                 |     100 |      100 |     100 |     100 |                   
  publicLobbyConfig.js                 |     100 |      100 |     100 |     100 |                   
 db                                    |     100 |      100 |     100 |     100 |                   
  sqlite.js                            |     100 |      100 |     100 |     100 |                   
 events                                |     100 |      100 |     100 |     100 |                   
  turnEvents.js                        |     100 |      100 |     100 |     100 |                   
  turnEventsPublisher.js               |     100 |      100 |     100 |     100 |                   
  turnStateEvents.js                   |     100 |      100 |     100 |     100 |                   
  turnStateEventsPublisher.js          |     100 |      100 |     100 |     100 |                   
 graph                                 |     100 |      100 |     100 |     100 |                   
  player-relationship-repository.js    |     100 |      100 |     100 |     100 |                   
 jobs                                  |     100 |      100 |     100 |     100 |                   
  graph-index-monitor-job.js           |     100 |      100 |     100 |     100 |                   
  relationship-recovery-job.js         |     100 |      100 |     100 |     100 |                   
 jobs/datasetRefresh                   |     100 |      100 |     100 |     100 |                   
  dailySnapshotPruningJob.js           |     100 |      100 |     100 |     100 |                   
  externalDatasetRefreshScheduler.js   |     100 |      100 |     100 |     100 |                   
  runScheduledDatasetRefresh.js        |     100 |      100 |     100 |     100 |                   
 lobby/chat                            |     100 |      100 |     100 |     100 |                   
  chatHistoryService.js                |     100 |      100 |     100 |     100 |                   
  chatIdempotencyStore.js              |     100 |      100 |     100 |     100 |                   
  chatMetrics.js                       |     100 |      100 |     100 |     100 |                   
  chatModerationAuditStore.js          |     100 |      100 |     100 |     100 |                   
  chatModerationService.js             |     100 |      100 |     100 |     100 |                   
  chatPolicy.js                        |     100 |      100 |     100 |     100 |                   
  chatRateLimiter.js                   |     100 |      100 |     100 |     100 |                   
  chatSendService.js                   |     100 |      100 |     100 |     100 |                   
  chatTypes.js                         |     100 |      100 |     100 |     100 |                   
 middleware                            |     100 |      100 |     100 |     100 |                   
  rbac.js                              |     100 |      100 |     100 |     100 |                   
  sessionAuth.js                       |     100 |      100 |     100 |     100 |                   
  timeoutAuthz.js                      |     100 |      100 |     100 |     100 |                   
 models                                |     100 |      100 |     100 |     100 |                   
  ChainEntry.js                        |     100 |      100 |     100 |     100 |                   
  DisambiguationCandidate.js           |     100 |      100 |     100 |     100 |                   
  FriendPresence.js                    |     100 |      100 |     100 |     100 |                   
  FriendRequest.js                     |     100 |      100 |     100 |     100 |                   
  Friendship.js                        |     100 |      100 |     100 |     100 |                   
  JoinRequest.js                       |     100 |      100 |     100 |     100 |                   
  MatchSession.js                      |     100 |      100 |     100 |     100 |                   
  PlayerSlot.js                        |     100 |      100 |     100 |     100 |                   
  SessionStateSnapshot.js              |     100 |      100 |     100 |     100 |                   
  SpectateInvite.js                    |     100 |      100 |     100 |     100 |                   
  SpectatorPresence.js                 |     100 |      100 |     100 |     100 |                   
  SpectatorSession.js                  |     100 |      100 |     100 |     100 |                   
  TurnSubmission.js                    |     100 |      100 |     100 |     100 |                   
  ValidationResult.js                  |     100 |      100 |     100 |     100 |                   
  canonical-player-record.js           |     100 |      100 |     100 |     100 |                   
  connectionExplanationModels.js       |     100 |      100 |     100 |     100 |                   
  connectionExplanationViewModels.js   |     100 |      100 |     100 |     100 |                   
  connectionMetadataContextModels.js   |     100 |      100 |     100 |     100 |                   
  connectionMetadataModels.js          |     100 |      100 |     100 |     100 |                   
  failed-relationship-record.js        |     100 |      100 |     100 |     100 |                   
  indexing-lag-incident.js             |     100 |      100 |     100 |     100 |                   
  lobby.js                             |     100 |      100 |     100 |     100 |                   
  lobbyInvite.js                       |     100 |      100 |     100 |     100 |                   
  normalized-player-record.js          |     100 |      100 |     100 |     100 |                   
  ...d-relationship-evidence-record.js |     100 |      100 |     100 |     100 |                   
  participantPresence.js               |     100 |      100 |     100 |     100 |                   
  player-account.js                    |     100 |      100 |     100 |     100 |                   
  player-competitive-profile.js        |     100 |      100 |     100 |     100 |                   
  player-match-history.js              |     100 |      100 |     100 |     100 |                   
  profileSummaryModel.js               |     100 |      100 |     100 |     100 |                   
  publicLobby.js                       |     100 |      100 |     100 |     100 |                   
  publicLobbyErrors.js                 |     100 |      100 |     100 |     100 |                   
  rateLimitState.js                    |     100 |      100 |     100 |     100 |                   
  registration-attempt-window.js       |     100 |      100 |     100 |     100 |                   
  registration-idempotency.js          |     100 |      100 |     100 |     100 |                   
  relationship-update-batch.js         |     100 |      100 |     100 |     100 |                   
  resyncStatus.js                      |     100 |      100 |     100 |     100 |                   
  teammate-relationship-record.js      |     100 |      100 |     100 |     100 |                   
  timerState.js                        |     100 |      100 |     100 |     100 |                   
  turnAttempt.js                       |     100 |      100 |     100 |     100 |                   
  turnState.js                         |     100 |      100 |     100 |     100 |                   
  validationFeedback.js                |     100 |      100 |     100 |     100 |                   
 models/auth                           |     100 |      100 |     100 |     100 |                   
  AuthenticatedSession.js              |     100 |      100 |     100 |     100 |                   
  AuthenticationAttempt.js             |     100 |      100 |     100 |     100 |                   
  MfaChallenge.js                      |     100 |      100 |     100 |     100 |                   
  ProfileLoadResult.js                 |     100 |      100 |     100 |     100 |                   
  RegisteredPlayerAccount.js           |     100 |      100 |     100 |     100 |                   
 models/competitiveRating              |     100 |      100 |     100 |     100 |                   
  ...titiveRatingAccessOutcomeModel.js |     100 |      100 |     100 |     100 |                   
  ...veRatingDisplayProjectionModel.js |     100 |      100 |     100 |     100 |                   
  ...tingInitializationAttemptModel.js |     100 |      100 |     100 |     100 |                   
  ...iveRatingOperationalEventModel.js |     100 |      100 |     100 |     100 |                   
  competitiveRatingRecordModel.js      |     100 |      100 |     100 |     100 |                   
 models/datasetRefresh                 |     100 |      100 |     100 |     100 |                   
  CandidateDatasetVersion.js           |     100 |      100 |     100 |     100 |                   
  DailyRefreshRun.js                   |     100 |      100 |     100 |     100 |                   
  MatchValidationBinding.js            |     100 |      100 |     100 |     100 |                   
  PublishedDatasetVersion.js           |     100 |      100 |     100 |     100 |                   
  RefreshFailureAlert.js               |     100 |      100 |     100 |     100 |                   
  index.js                             |     100 |      100 |     100 |     100 |                   
 models/directMessages                 |     100 |      100 |     100 |     100 |                   
  DirectMessage.js                     |     100 |      100 |     100 |     100 |                   
  DirectMessageRetentionPolicy.js      |     100 |      100 |     100 |     100 |                   
  DirectMessageThread.js               |     100 |      100 |     100 |     100 |                   
  MessageRateLimitState.js             |     100 |      100 |     100 |     100 |                   
  ModerationReviewEvent.js             |     100 |      100 |     100 |     100 |                   
  SendIdempotencyRecord.js             |     100 |      100 |     100 |     100 |                   
 models/guest                          |     100 |      100 |     100 |     100 |                   
  guestOperationalEventModel.js        |     100 |      100 |     100 |     100 |                   
  guestSessionModel.js                 |     100 |      100 |     100 |     100 |                   
  guestThrottlePolicyModel.js          |     100 |      100 |     100 |     100 |                   
 models/leaderboards                   |     100 |      100 |     100 |     100 |                   
  competitiveLeaderboard.js            |     100 |      100 |     100 |     100 |                   
  ...aderboardOperationalEventModel.js |     100 |      100 |     100 |     100 |                   
 models/matchParticipantRatings        |     100 |      100 |     100 |     100 |                   
  ...antRatingOperationalEventModel.js |     100 |      100 |     100 |     100 |                   
  ...rticipantRatingPanelStateModel.js |     100 |      100 |     100 |     100 |                   
  ...antRatingRetrievalAttemptModel.js |     100 |      100 |     100 |     100 |                   
  matchParticipantRatingViewModel.js   |     100 |      100 |     100 |     100 |                   
  ...ticipantRatingViewRequestModel.js |     100 |      100 |     100 |     100 |                   
  ...isibilityPolicyEvaluationModel.js |     100 |      100 |     100 |     100 |                   
 models/matchPowerups                  |     100 |      100 |     100 |     100 |                   
  affectedMatchViewProjection.js       |     100 |      100 |     100 |     100 |                   
  authoritativePowerupStateChange.js   |     100 |      100 |     100 |     100 |                   
  fallbackRecoveryRecord.js            |     100 |      100 |     100 |     100 |                   
  feedbackDeliveryRecord.js            |     100 |      100 |     100 |     100 |                   
  inMatchPowerupAvailability.js        |     100 |      100 |     100 |     100 |                   
  matchPowerupActivationRequest.js     |     100 |      100 |     100 |     100 |                   
  opponentPowerupUsageOutcome.js       |     100 |      100 |     100 |     100 |                   
  opponentUsageDeliveryRecord.js       |     100 |      100 |     100 |     100 |                   
  opponentUsagePresentationVariant.js  |     100 |      100 |     100 |     100 |                   
  opponentUsageReviewRecord.js         |     100 |      100 |     100 |     100 |                   
  partialEffectDetail.js               |     100 |      100 |     100 |     100 |                   
  participantRealtimeState.js          |     100 |      100 |     100 |     100 |                   
  powerupActivationOutcome.js          |     100 |      100 |     100 |     100 |                   
  powerupFeedbackOutcome.js            |     100 |      100 |     100 |     100 |                   
  powerupHistoryEntry.js               |     100 |      100 |     100 |     100 |                   
  powerupSyncRetention.js              |     100 |      100 |     100 |     100 |                   
  powerupTargetEvaluation.js           |     100 |      100 |     100 |     100 |                   
  powerupTimingWindow.js               |     100 |      100 |     100 |     100 |                   
  receivingMatchViewProjection.js      |     100 |      100 |     100 |     100 |                   
  reconnectFeedbackSummary.js          |     100 |      100 |     100 |     100 |                   
  reconnectOpponentUsageSummary.js     |     100 |      100 |     100 |     100 |                   
 models/matchRating                    |     100 |      100 |     100 |     100 |                   
  matchRatingOperationalEventModel.js  |     100 |      100 |     100 |     100 |                   
  ...hRatingPersistenceAttemptModel.js |     100 |      100 |     100 |     100 |                   
  matchRatingProcessingRequestModel.js |     100 |      100 |     100 |     100 |                   
  participantRatingStateModel.js       |     100 |      100 |     100 |     100 |                   
  postMatchRatingOutcomeModel.js       |     100 |      100 |     100 |     100 |                   
  ratingDeltaComputationModel.js       |     100 |      100 |     100 |     100 |                   
  ratingReconciliationItemModel.js     |     100 |      100 |     100 |     100 |                   
 models/matchSetup                     |     100 |      100 |     100 |     100 |                   
  loadoutSaveAttempt.js                |     100 |      100 |     100 |     100 |                   
  loadoutValidationResult.js           |     100 |      100 |     100 |     100 |                   
  matchPowerupLoadout.js               |     100 |      100 |     100 |     100 |                   
  matchStartLoadoutRecord.js           |     100 |      100 |     100 |     100 |                   
  powerupCatalogOption.js              |     100 |      100 |     100 |     100 |                   
  upcomingMatchSetupSession.js         |     100 |      100 |     100 |     100 |                   
 models/matchmaking                    |     100 |      100 |     100 |     100 |                   
  matchAssignmentAttemptModel.js       |     100 |      100 |     100 |     100 |                   
  matchmakingCandidateSetModel.js      |     100 |      100 |     100 |     100 |                   
  matchmakingNotificationModel.js      |     100 |      100 |     100 |     100 |                   
  matchmakingOperationalEventModel.js  |     100 |      100 |     100 |     100 |                   
  matchmakingSearchPolicyModel.js      |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingRequestModel.js     |     100 |      100 |     100 |     100 |                   
 models/realtime                       |     100 |      100 |     100 |     100 |                   
  actionValidityEvaluation.js          |     100 |      100 |     100 |     100 |                   
  matchOperationalSignal.js            |     100 |      100 |     100 |     100 |                   
  matchStateVersion.js                 |     100 |      100 |     100 |     100 |                   
  participantConnectionState.js        |     100 |      100 |     100 |     100 |                   
  reliabilityPolicyProfile.js          |     100 |      100 |     100 |     100 |                   
 models/sync                           |     100 |      100 |     100 |     100 |                   
  desynchronization-incident.js        |     100 |      100 |     100 |     100 |                   
  match-synchronization-state.js       |     100 |      100 |     100 |     100 |                   
  participant-connection-session.js    |     100 |      100 |     100 |     100 |                   
  reconnect-attempt-record.js          |     100 |      100 |     100 |     100 |                   
  sync-policy-profile.js               |     100 |      100 |     100 |     100 |                   
  synchronization-update-event.js      |     100 |      100 |     100 |     100 |                   
  turn-outcome-decision.js             |     100 |      100 |     100 |     100 |                   
 modules/matchmaking/controllers       |     100 |      100 |     100 |     100 |                   
  operationalSummaryController.js      |     100 |      100 |     100 |     100 |                   
  policyController.js                  |     100 |      100 |     100 |     100 |                   
  requestController.js                 |     100 |      100 |     100 |     100 |                   
  retryController.js                   |     100 |      100 |     100 |     100 |                   
 modules/matchmaking/middleware        |     100 |      100 |     100 |     100 |                   
  matchmakingAccessControl.js          |     100 |      100 |     100 |     100 |                   
 modules/matchmaking/policy            |     100 |      100 |     100 |     100 |                   
  matchmakingPolicy.js                 |     100 |      100 |     100 |     100 |                   
 modules/matchmaking/services          |     100 |      100 |     100 |     100 |                   
  concurrentMatchmakingService.js      |     100 |      100 |     100 |     100 |                   
 notifications                         |     100 |      100 |     100 |     100 |                   
  friendRequestNotifier.js             |     100 |      100 |     100 |     100 |                   
  spectateInviteNotifier.js            |     100 |      100 |     100 |     100 |                   
 observability                         |     100 |      100 |     100 |     100 |                   
  logger.js                            |     100 |      100 |     100 |     100 |                   
  registration-metrics.js              |     100 |      100 |     100 |     100 |                   
  security-events.js                   |     100 |      100 |     100 |     100 |                   
 policies/leaderboards                 |     100 |      100 |     100 |     100 |                   
  competitiveLeaderboardPolicy.js      |     100 |      100 |     100 |     100 |                   
 practice                              |     100 |      100 |     100 |     100 |                   
  types.js                             |     100 |      100 |     100 |     100 |                   
 practice/repository                   |     100 |      100 |     100 |     100 |                   
  practiceRepository.js                |     100 |      100 |     100 |     100 |                   
 practice/services                     |     100 |      100 |     100 |     100 |                   
  chainProgressService.js              |     100 |      100 |     100 |     100 |                   
  challengeGenerationPolicy.js         |     100 |      100 |     100 |     100 |                   
  completionResultService.js           |     100 |      100 |     100 |     100 |                   
  exitPracticeAttemptService.js        |     100 |      100 |     100 |     100 |                   
  fullConnectionPathService.js         |     100 |      100 |     100 |     100 |                   
  giveUpPracticeAttemptService.js      |     100 |      100 |     100 |     100 |                   
  nhlValidationGateway.js              |     100 |      100 |     100 |     100 |                   
  rejectionEvaluationService.js        |     100 |      100 |     100 |     100 |                   
  rejectionPayloadBuilder.js           |     100 |      100 |     100 |     100 |                   
  searchPracticePlayersService.js      |     100 |      100 |     100 |     100 |                   
  startPracticeAttemptService.js       |     100 |      100 |     100 |     100 |                   
  submissionOutcomeTimingService.js    |     100 |      100 |     100 |     100 |                   
  submitConnectionService.js           |     100 |      100 |     100 |     100 |                   
 realtime                              |     100 |      100 |     100 |     100 |                   
  connectionExplanationChannel.js      |     100 |      100 |     100 |     100 |                   
  connectionMetadataChannel.js         |     100 |      100 |     100 |     100 |                   
  connectionStatusGateway.js           |     100 |      100 |     100 |     100 |                   
  connectionValidationPublisher.js     |     100 |      100 |     100 |     100 |                   
  friendsEvents.js                     |     100 |      100 |     100 |     100 |                   
  matchChannel.js                      |     100 |      100 |     100 |     100 |                   
  matchEventPublisher.js               |     100 |      100 |     100 |     100 |                   
  matchPowerupFeedbackGateway.js       |     100 |      100 |     100 |     100 |                   
  matchPowerupGateway.js               |     100 |      100 |     100 |     100 |                   
  matchTurnWebSocketServer.js          |     100 |      100 |     100 |     100 |                   
  notificationPublisher.js             |     100 |      100 |     100 |     100 |                   
  notificationWebSocketServer.js       |     100 |      100 |     100 |     100 |                   
  opponentPowerupUsageGateway.js       |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingWebSocketServer.js  |     100 |      100 |     100 |     100 |                   
  resyncSnapshotGateway.js             |     100 |      100 |     100 |     100 |                   
  spectateInviteEvents.js              |     100 |      100 |     100 |     100 |                   
  spectatorChainWs.js                  |     100 |      100 |     100 |     100 |                   
  submissionFeedbackPublisher.js       |     100 |      100 |     100 |     100 |                   
  timeoutOutcomeGateway.js             |     100 |      100 |     100 |     100 |                   
  turnChannel.js                       |     100 |      100 |     100 |     100 |                   
 realtime/directMessages               |     100 |      100 |     100 |     100 |                   
  directMessageBroadcaster.js          |     100 |      100 |     100 |     100 |                   
  directMessageChannel.js              |     100 |      100 |     100 |     100 |                   
 realtime/lobby                        |     100 |      100 |     100 |     100 |                   
  index.js                             |     100 |      100 |     100 |     100 |                   
 realtime/matchmaking                  |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingEventPublisher.js   |     100 |      100 |     100 |     100 |                   
 repositories/competitiveRating        |     100 |      100 |     100 |     100 |                   
  competitiveRatingRepository.js       |     100 |      100 |     100 |     100 |                   
 repositories/leaderboards             |     100 |      100 |     100 |     100 |                   
  competitiveLeaderboardRepository.js  |     100 |      100 |     100 |     100 |                   
 repositories/matchParticipantRatings  |     100 |      100 |     100 |     100 |                   
  matchParticipantRatingsRepository.js |     100 |      100 |     100 |     100 |                   
 repositories/matchRating              |     100 |      100 |     100 |     100 |                   
  matchRatingRepository.js             |     100 |      100 |     100 |     100 |                   
 repositories/matchmaking              |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingRepository.js       |     100 |      100 |     100 |     100 |                   
 security                              |     100 |      100 |     100 |     100 |                   
  mfa-code-hasher.js                   |     100 |      100 |     100 |     100 |                   
  password-hasher.js                   |     100 |      100 |     100 |     100 |                   
  registration-role-guard.js           |     100 |      100 |     100 |     100 |                   
  roles.js                             |     100 |      100 |     100 |     100 |                   
 services                              |     100 |      100 |     100 |     100 |                   
  ...er-identity-resolution-service.js |     100 |      100 |     100 |     100 |                   
  chainService.js                      |     100 |      100 |     100 |     100 |                   
  conflictPrecedencePolicy.js          |     100 |      100 |     100 |     100 |                   
  conflictResolutionStore.js           |     100 |      100 |     100 |     100 |                   
  ...ectionExplanationAccessService.js |     100 |      100 |     100 |     100 |                   
  connectionExplanationRepository.js   |     100 |      100 |     100 |     100 |                   
  connectionExplanationService.js      |     100 |      100 |     100 |     100 |                   
  connectionMetadataAccessService.js   |     100 |      100 |     100 |     100 |                   
  connectionMetadataRepository.js      |     100 |      100 |     100 |     100 |                   
  connectionMetadataService.js         |     100 |      100 |     100 |     100 |                   
  dependencyPolicyService.js           |     100 |      100 |     100 |     100 |                   
  friendPresenceService.js             |     100 |      100 |     100 |     100 |                   
  graph-ingestion-service.js           |     100 |      100 |     100 |     100 |                   
  ...ntenance-observability-service.js |     100 |      100 |     100 |     100 |                   
  ...-maintenance-request-validator.js |     100 |      100 |     100 |     100 |                   
  graph-recovery-service.js            |     100 |      100 |     100 |     100 |                   
  inviteCodeService.js                 |     100 |      100 |     100 |     100 |                   
  inviteDeliveryService.js             |     100 |      100 |     100 |     100 |                   
  joinAttemptService.js                |     100 |      100 |     100 |     100 |                   
  joinDeduplicationService.js          |     100 |      100 |     100 |     100 |                   
  joinPlacementService.js              |     100 |      100 |     100 |     100 |                   
  joinValidationService.js             |     100 |      100 |     100 |     100 |                   
  lobbyConnectService.js               |     100 |      100 |     100 |     100 |                   
  lobbyConnectionService.js            |     100 |      100 |     100 |     100 |                   
  lobbyCreateService.js                |     100 |      100 |     100 |     100 |                   
  lobbyErrorCatalog.js                 |     100 |      100 |     100 |     100 |                   
  lobbyIdService.js                    |     100 |      100 |     100 |     100 |                   
  lobbyInviteService.js                |     100 |      100 |     100 |     100 |                   
  lobbyParticipantService.js           |     100 |      100 |     100 |     100 |                   
  lobbyRepository.js                   |     100 |      100 |     100 |     100 |                   
  matchOutcomeProfileSyncService.js    |     100 |      100 |     100 |     100 |                   
  matchProgressSnapshotService.js      |     100 |      100 |     100 |     100 |                   
  matchmakingService.js                |     100 |      100 |     100 |     100 |                   
  operationalSignalsService.js         |     100 |      100 |     100 |     100 |                   
  playerSubmissionValidationService.js |     100 |      100 |     100 |     100 |                   
  privateLobbyJoinService.js           |     100 |      100 |     100 |     100 |                   
  privateLobbyLifecycleService.js      |     100 |      100 |     100 |     100 |                   
  privateLobbyPowerupLoadoutService.js |     100 |      100 |     100 |     100 |                   
  privateLobbyRematchService.js        |     100 |      100 |     100 |     100 |                   
  privateLobbyStartService.js          |     100 |      100 |     100 |     100 |                   
  privateLobbyStateService.js          |     100 |      100 |     100 |     100 |                   
  profileDataAccessService.js          |     100 |      100 |     100 |     100 |                   
  profileErrorStateService.js          |     100 |      100 |     100 |     100 |                   
  profileSessionValidationService.js   |     100 |      100 |     100 |     100 |                   
  profileSummaryService.js             |     100 |      100 |     100 |     100 |                   
  publicLobbyCreateService.js          |     100 |      100 |     100 |     100 |                   
  publicLobbyLeaveService.js           |     100 |      100 |     100 |     100 |                   
  publicLobbyStateService.js           |     100 |      100 |     100 |     100 |                   
  rateLimitService.js                  |     100 |      100 |     100 |     100 |                   
  registeredPlayerDisplayName.js       |     100 |      100 |     100 |     100 |                   
  registration-create-service.js       |     100 |      100 |     100 |     100 |                   
  registration-throttle-service.js     |     100 |      100 |     100 |     100 |                   
  registration-transaction-service.js  |     100 |      100 |     100 |     100 |                   
  registration-validation-service.js   |     100 |      100 |     100 |     100 |                   
  spectatorChainMetrics.js             |     100 |      100 |     100 |     100 |                   
  spectatorChainOrdering.js            |     100 |      100 |     100 |     100 |                   
  spectatorChainPolicy.js              |     100 |      100 |     100 |     100 |                   
  spectatorChainResync.js              |     100 |      100 |     100 |     100 |                   
  spectatorChainRetry.js               |     100 |      100 |     100 |     100 |                   
  spectatorChainSnapshot.js            |     100 |      100 |     100 |     100 |                   
  submissionLatencyMetricsService.js   |     100 |      100 |     100 |     100 |                   
  submissionValidationService.js       |     100 |      100 |     100 |     100 |                   
  teammateValidationService.js         |     100 |      100 |     100 |     100 |                   
  turnAdvanceService.js                |     100 |      100 |     100 |     100 |                   
  turnAvailabilityService.js           |     100 |      100 |     100 |     100 |                   
  turnDuplicateService.js              |     100 |      100 |     100 |     100 |                   
  turnGuessService.js                  |     100 |      100 |     100 |     100 |                   
  turnInputService.js                  |     100 |      100 |     100 |     100 |                   
  turnTimerService.js                  |     100 |      100 |     100 |     100 |                   
  unavailableGuidanceService.js        |     100 |      100 |     100 |     100 |                   
  usedPlayerReservationStore.js        |     100 |      100 |     100 |     100 |                   
  validationFeedbackService.js         |     100 |      100 |     100 |     100 |                   
 services/auth                         |     100 |      100 |     100 |     100 |                   
  AuthOperationalEventLogger.js        |     100 |      100 |     100 |     100 |                   
  LockoutPolicyService.js              |     100 |      100 |     100 |     100 |                   
  LoginService.js                      |     100 |      100 |     100 |     100 |                   
  MfaVerificationService.js            |     100 |      100 |     100 |     100 |                   
  ProfileCompletenessService.js        |     100 |      100 |     100 |     100 |                   
  RoleAccessService.js                 |     100 |      100 |     100 |     100 |                   
  SessionReplacementService.js         |     100 |      100 |     100 |     100 |                   
  SessionValidityGuard.js              |     100 |      100 |     100 |     100 |                   
  reconnectIdentityGuard.js            |     100 |      100 |     100 |     100 |                   
  sessionPresenceService.js            |     100 |      100 |     100 |     100 |                   
 services/authoritative-state          |     100 |      100 |     100 |     100 |                   
  applyAcceptedAction.js               |     100 |      100 |     100 |     100 |                   
  authoritativeStateRepository.js      |     100 |      100 |     100 |     100 |                   
  buildResyncSnapshot.js               |     100 |      100 |     100 |     100 |                   
  classifyRejection.js                 |     100 |      100 |     100 |     100 |                   
  concurrentOrderingPolicy.js          |     100 |      100 |     100 |     100 |                   
  disconnectTimeoutPolicy.js           |     100 |      100 |     100 |     100 |                   
  nextActionGuidanceResolver.js        |     100 |      100 |     100 |     100 |                   
  processSubmissionQueue.js            |     100 |      100 |     100 |     100 |                   
  replayDetectionService.js            |     100 |      100 |     100 |     100 |                   
  sanitizeAuditLogFields.js            |     100 |      100 |     100 |     100 |                   
  suspiciousAuditService.js            |     100 |      100 |     100 |     100 |                   
  suspiciousThresholdPolicy.js         |     100 |      100 |     100 |     100 |                   
  validationOutcomeSchema.js           |     100 |      100 |     100 |     100 |                   
 services/chain                        |     100 |      100 |     100 |     100 |                   
  chainEventMapper.js                  |     100 |      100 |     100 |     100 |                   
  chainRealtimeService.js              |     100 |      100 |     100 |     100 |                   
  chainResyncService.js                |     100 |      100 |     100 |     100 |                   
  chainSnapshotService.js              |     100 |      100 |     100 |     100 |                   
  chainTypes.js                        |     100 |      100 |     100 |     100 |                   
 services/competitiveRating            |     100 |      100 |     100 |     100 |                   
  competitiveRatingAccessService.js    |     100 |      100 |     100 |     100 |                   
  competitiveRatingEnsureService.js    |     100 |      100 |     100 |     100 |                   
  ...veRatingMatchProjectionService.js |     100 |      100 |     100 |     100 |                   
  ...eRatingOperationalEventService.js |     100 |      100 |     100 |     100 |                   
  competitiveRatingReadService.js      |     100 |      100 |     100 |     100 |                   
  competitiveRatingRequestPolicy.js    |     100 |      100 |     100 |     100 |                   
 services/connection                   |     100 |      100 |     100 |     100 |                   
  connectionStatePolicy.js             |     100 |      100 |     100 |     100 |                   
  disconnectDetectionService.js        |     100 |      100 |     100 |     100 |                   
  reconnectService.js                  |     100 |      100 |     100 |     100 |                   
 services/datasetRefresh               |     100 |      100 |     100 |     100 |                   
  candidateDatasetService.js           |     100 |      100 |     100 |     100 |                   
  datasetPublicationService.js         |     100 |      100 |     100 |     100 |                   
  datasetRefreshMetricsService.js      |     100 |      100 |     100 |     100 |                   
  datasetVersionRepository.js          |     100 |      100 |     100 |     100 |                   
  refreshFailureAlertService.js        |     100 |      100 |     100 |     100 |                   
  refreshRetryPolicy.js                |     100 |      100 |     100 |     100 |                   
  refreshRunAuditService.js            |     100 |      100 |     100 |     100 |                   
  refreshRunRepository.js              |     100 |      100 |     100 |     100 |                   
  snapshotPruningService.js            |     100 |      100 |     100 |     100 |                   
  sourceFailureClassifier.js           |     100 |      100 |     100 |     100 |                   
  sourceIngestionClient.js             |     100 |      100 |     100 |     100 |                   
  sourceNormalizationService.js        |     100 |      100 |     100 |     100 |                   
 services/directMessages               |     100 |      100 |     100 |     100 |                   
  directMessageModerationRepository.js |     100 |      100 |     100 |     100 |                   
  directMessageModerationService.js    |     100 |      100 |     100 |     100 |                   
  directMessagePermissionService.js    |     100 |      100 |     100 |     100 |                   
  directMessageRateLimitService.js     |     100 |      100 |     100 |     100 |                   
  directMessageRepository.js           |     100 |      100 |     100 |     100 |                   
  directMessageRetentionService.js     |     100 |      100 |     100 |     100 |                   
  directMessageService.js              |     100 |      100 |     100 |     100 |                   
  sendIdempotencyRepository.js         |     100 |      100 |     100 |     100 |                   
 services/friends                      |     100 |      100 |     100 |     100 |                   
  friendRemoveService.js               |     100 |      100 |     100 |     100 |                   
  friendRequestExpiryWorker.js         |     100 |      100 |     100 |     100 |                   
  friendRequestRepository.js           |     100 |      100 |     100 |     100 |                   
  friendRequestResponseService.js      |     100 |      100 |     100 |     100 |                   
  friendRequestService.js              |     100 |      100 |     100 |     100 |                   
  friendSearchService.js               |     100 |      100 |     100 |     100 |                   
  friendsIdempotencyService.js         |     100 |      100 |     100 |     100 |                   
  friendsLimitPolicy.js                |     100 |      100 |     100 |     100 |                   
  friendsListService.js                |     100 |      100 |     100 |     100 |                   
  friendsMetrics.js                    |     100 |      100 |     100 |     100 |                   
  friendsPresenceService.js            |     100 |      100 |     100 |     100 |                   
  friendshipRepository.js              |     100 |      100 |     100 |     100 |                   
 services/guest                        |     100 |      100 |     100 |     100 |                   
  cooldownPolicy.js                    |     100 |      100 |     100 |     100 |                   
  guestOperationalEventService.js      |     100 |      100 |     100 |     100 |                   
  guestRealtimeIntegrityService.js     |     100 |      100 |     100 |     100 |                   
  guestSessionManager.js               |     100 |      100 |     100 |     100 |                   
  guestStartFlowService.js             |     100 |      100 |     100 |     100 |                   
  retryWindowPolicy.js                 |     100 |      100 |     100 |     100 |                   
 services/leaderboards                 |     100 |      100 |     100 |     100 |                   
  competitiveLeaderboardService.js     |     100 |      100 |     100 |     100 |                   
 services/match                        |     100 |      100 |     100 |     100 |                   
  spectatorInputGuard.js               |     100 |      100 |     100 |     100 |                   
  timeoutOutcomeResolver.js            |     100 |      100 |     100 |     100 |                   
  timeoutResultDeliveryService.js      |     100 |      100 |     100 |     100 |                   
  timeoutResultPolicy.js               |     100 |      100 |     100 |     100 |                   
  turnTimerAuthorityService.js         |     100 |      100 |     100 |     100 |                   
 services/matchParticipantRatings      |     100 |      100 |     100 |     100 |                   
  ...RatingsOperationalEventService.js |     100 |      100 |     100 |     100 |                   
  ...ParticipantRatingsQueryService.js |     100 |      100 |     100 |     100 |                   
  ...articipantRatingsRequestPolicy.js |     100 |      100 |     100 |     100 |                   
  ...rticipantRatingsResponseMapper.js |     100 |      100 |     100 |     100 |                   
  ...ParticipantRatingsRetryService.js |     100 |      100 |     100 |     100 |                   
  ...RatingsVisibilityPolicyService.js |     100 |      100 |     100 |     100 |                   
 services/matchPowerups                |     100 |      100 |     100 |     100 |                   
  matchPowerupActivationService.js     |     100 |      100 |     100 |     100 |                   
  matchPowerupAvailabilityService.js   |     100 |      100 |     100 |     100 |                   
  matchPowerupResyncService.js         |     100 |      100 |     100 |     100 |                   
  matchPowerupValidationService.js     |     100 |      100 |     100 |     100 |                   
  opponentPowerupUsageService.js       |     100 |      100 |     100 |     100 |                   
  opponentUsageAudienceService.js      |     100 |      100 |     100 |     100 |                   
  opponentUsagePresentationService.js  |     100 |      100 |     100 |     100 |                   
  opponentUsageReconnectService.js     |     100 |      100 |     100 |     100 |                   
  opponentUsageReviewService.js        |     100 |      100 |     100 |     100 |                   
  powerupConflictPolicy.js             |     100 |      100 |     100 |     100 |                   
  powerupFallbackRecoveryService.js    |     100 |      100 |     100 |     100 |                   
  powerupFeedbackAudienceService.js    |     100 |      100 |     100 |     100 |                   
  powerupFeedbackService.js            |     100 |      100 |     100 |     100 |                   
  powerupHistoryService.js             |     100 |      100 |     100 |     100 |                   
  powerupReconnectSyncService.js       |     100 |      100 |     100 |     100 |                   
  powerupStateVersionService.js        |     100 |      100 |     100 |     100 |                   
 services/matchRating                  |     100 |      100 |     100 |     100 |                   
  matchRatingComputationService.js     |     100 |      100 |     100 |     100 |                   
  matchRatingHoldService.js            |     100 |      100 |     100 |     100 |                   
  ...hRatingOperationalEventService.js |     100 |      100 |     100 |     100 |                   
  matchRatingOutcomeQueryService.js    |     100 |      100 |     100 |     100 |                   
  matchRatingProcessingOrchestrator.js |     100 |      100 |     100 |     100 |                   
  matchRatingReconciliationService.js  |     100 |      100 |     100 |     100 |                   
  matchRatingRequestPolicy.js          |     100 |      100 |     100 |     100 |                   
  participantRatingStateService.js     |     100 |      100 |     100 |     100 |                   
  provisionalRatingPolicyService.js    |     100 |      100 |     100 |     100 |                   
 services/matchSetup                   |     100 |      100 |     100 |     100 |                   
  ...hStartLoadoutAssignmentService.js |     100 |      100 |     100 |     100 |                   
  prematchPowerupLoadoutService.js     |     100 |      100 |     100 |     100 |                   
  ...owerupLoadoutValidationService.js |     100 |      100 |     100 |     100 |                   
  ...atchPowerupSaveRecoveryService.js |     100 |      100 |     100 |     100 |                   
 services/matchmaking                  |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingMatchService.js     |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingQueueService.js     |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingRecoveryService.js  |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingRequestPolicy.js    |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingSelectionService.js |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingStatusMapper.js     |     100 |      100 |     100 |     100 |                   
  rankedMatchmakingTelemetryService.js |     100 |      100 |     100 |     100 |                   
 services/realtime                     |     100 |      100 |     100 |     100 |                   
  actionValidityEvaluator.js           |     100 |      100 |     100 |     100 |                   
  conflictResolutionService.js         |     100 |      100 |     100 |     100 |                   
  disconnectionTimerPolicyService.js   |     100 |      100 |     100 |     100 |                   
  eventTypes.js                        |     100 |      100 |     100 |     100 |                   
  eventVersionGuard.js                 |     100 |      100 |     100 |     100 |                   
  lobbyEvents.js                       |     100 |      100 |     100 |     100 |                   
  lobbyInviteEvents.js                 |     100 |      100 |     100 |     100 |                   
  matchRealtimeChannel.js              |     100 |      100 |     100 |     100 |                   
  matchStateBroadcastService.js        |     100 |      100 |     100 |     100 |                   
  matchStateOrderingService.js         |     100 |      100 |     100 |     100 |                   
  operationalSignalEmitter.js          |     100 |      100 |     100 |     100 |                   
  operationalSignalRepository.js       |     100 |      100 |     100 |     100 |                   
  outageActionRejectionService.js      |     100 |      100 |     100 |     100 |                   
  publicLobbyEvents.js                 |     100 |      100 |     100 |     100 |                   
  rapidUpdateBatchDispatcher.js        |     100 |      100 |     100 |     100 |                   
  realtimeMatchService.js              |     100 |      100 |     100 |     100 |                   
  rejoinResyncService.js               |     100 |      100 |     100 |     100 |                   
  reliabilitySummaryService.js         |     100 |      100 |     100 |     100 |                   
 services/spectate                     |     100 |      100 |     100 |     100 |                   
  spectateInviteAcceptanceService.js   |     100 |      100 |     100 |     100 |                   
  spectateInviteMetrics.js             |     100 |      100 |     100 |     100 |                   
  spectateInviteQueueWorker.js         |     100 |      100 |     100 |     100 |                   
  spectateInviteRepository.js          |     100 |      100 |     100 |     100 |                   
  spectateInviteRetryPolicy.js         |     100 |      100 |     100 |     100 |                   
  spectateInviteService.js             |     100 |      100 |     100 |     100 |                   
  spectateRealtimeJoinService.js       |     100 |      100 |     100 |     100 |                   
  spectateStateFilter.js               |     100 |      100 |     100 |     100 |                   
 services/sync                         |     100 |      100 |     100 |     100 |                   
  connection-policy-service.js         |     100 |      100 |     100 |     100 |                   
  desync-detection-service.js          |     100 |      100 |     100 |     100 |                   
  match-isolation-guard.js             |     100 |      100 |     100 |     100 |                   
  reconnect-orchestrator-service.js    |     100 |      100 |     100 |     100 |                   
  resync-snapshot-service.js           |     100 |      100 |     100 |     100 |                   
  sync-diagnostics-repository.js       |     100 |      100 |     100 |     100 |                   
  turn-timeout-outcome-service.js      |     100 |      100 |     100 |     100 |                   
  turn-timer-broadcast-service.js      |     100 |      100 |     100 |     100 |                   
  version-ordering-service.js          |     100 |      100 |     100 |     100 |                   
 services/telemetry                    |     100 |      100 |     100 |     100 |                   
  disconnectDiagnosticsRecorder.js     |     100 |      100 |     100 |     100 |                   
 services/timeout                      |     100 |      100 |     100 |     100 |                   
  timeoutEventMapper.js                |     100 |      100 |     100 |     100 |                   
  timeoutRealtimeService.js            |     100 |      100 |     100 |     100 |                   
  timeoutResolutionService.js          |     100 |      100 |     100 |     100 |                   
  timeoutTypes.js                      |     100 |      100 |     100 |     100 |                   
 services/timer                        |     100 |      100 |     100 |     100 |                   
  timerResyncService.js                |     100 |      100 |     100 |     100 |                   
  timerService.js                      |     100 |      100 |     100 |     100 |                   
 services/validation                   |     100 |      100 |     100 |     100 |                   
  connectionValidationService.js       |     100 |      100 |     100 |     100 |                   
  matchRuntimeService.js               |     100 |      100 |     100 |     100 |                   
  matchTurnStateService.js             |     100 |      100 |     100 |     100 |                   
  nhlEvidenceLookupService.js          |     100 |      100 |     100 |     100 |                   
  nhlTeamDirectory.js                  |     100 |      100 |     100 |     100 |                   
  playerIdentityResolutionService.js   |     100 |      100 |     100 |     100 |                   
  playerSearchService.js               |     100 |      100 |     100 |     100 |                   
  validationEvidenceService.js         |     100 |      100 |     100 |     100 |                   
  validationLatencyMetricsService.js   |     100 |      100 |     100 |     100 |                   
 types                                 |     100 |      100 |     100 |     100 |                   
  lobby.js                             |     100 |      100 |     100 |     100 |                   
 validation                            |     100 |      100 |     100 |     100 |                   
  canonicalPlayerResolver.js           |     100 |      100 |     100 |     100 |                   
  player-relationship-query-service.js |     100 |      100 |     100 |     100 |                   
  registration-validator.js            |     100 |      100 |     100 |     100 |                   
 validation/authoritative-state        |     100 |      100 |     100 |     100 |                   
  actionFingerprint.js                 |     100 |      100 |     100 |     100 |                   
  replayPolicy.js                      |     100 |      100 |     100 |     100 |                   
  validateAction.js                    |     100 |      100 |     100 |     100 |                   
  validateCanonicalRelationship.js     |     100 |      100 |     100 |     100 |                   
 validation/datasetVersion             |     100 |      100 |     100 |     100 |                   
  datasetBindingService.js             |     100 |      100 |     100 |     100 |                   
  ...iveValidationDatasetController.js |     100 |      100 |     100 |     100 |                   
  getActiveValidationDatasetService.js |     100 |      100 |     100 |     100 |                   
  internalCallerAuthorization.js       |     100 |      100 |     100 |     100 |                   
  matchValidationBindingRepository.js  |     100 |      100 |     100 |     100 |                   
 validation/uc44                       |     100 |      100 |     100 |     100 |                   
  guidance-policy.js                   |     100 |      100 |     100 |     100 |                   
  message-group-lifecycle.js           |     100 |      100 |     100 |     100 |                   
  normalization.js                     |     100 |      100 |     100 |     100 |                   
  policies.js                          |     100 |      100 |     100 |     100 |                   
  powerup-blocked-message.js           |     100 |      100 |     100 |     100 |                   
  reason-aggregation.js                |     100 |      100 |     100 |     100 |                   
  retry-boundary.js                    |     100 |      100 |     100 |     100 |                   
---------------------------------------|---------|----------|---------|---------|-------------------

> coverage
> vitest run --coverage


 RUN  v2.1.9 /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend
      Coverage enabled with v8

 ✓ src/services/privateLobbyService.test.ts (16 tests) 41ms
 ✓ src/services/publicLobbyApi.test.ts (10 tests) 37ms
 ✓ src/services/practice/singlePlayerPracticeClient.test.ts (12 tests) 56ms
 ✓ src/state/matchPowerupStore.test.ts (11 tests) 20ms
 ✓ src/components/spectator/SpectatorPowerupFeed/SpectatorPowerupFeed.test.tsx (15 tests) 345ms
 ✓ src/state/matchmaking/rankedMatchmakingState.test.ts (6 tests) 13ms
 ✓ src/components/spectator/SpectatorChainView/SpectatorChainView.test.tsx (16 tests) 896ms
   ✓ SpectatorChainView > renders restricted and single-entry states, and collapses long history until expanded 429ms
 ✓ src/pages/PrivateLobbyInvitePage.test.tsx (17 tests) 990ms
 ✓ src/pages/PreMatchRoomPage.test.tsx (7 tests) 313ms
 ✓ src/pages/MatchPage.test.tsx (14 tests) 957ms
 ✓ src/components/TurnSubmissionPanel/TurnSubmissionPanel.test.tsx (21 tests) 1241ms
 ✓ src/components/JoinPublicLobby/JoinPublicLobby.test.tsx (20 tests) 1628ms
 ✓ src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.test.tsx (11 tests) 1610ms
   ✓ LobbyChatPanel > shows contextual guidance when the lobby or session is unavailable and blocks unauthenticated sends 306ms
   ✓ LobbyChatPanel > handles queued reconnect sends, duplicate suppression, and error-driven permission updates 362ms
   ✓ LobbyChatPanel > handles queued resend duplicate, error, and thrown retry flows 338ms
 ✓ src/App.test.tsx (27 tests) 2156ms
   ✓ App > renders a three-card home dashboard with auth buttons and corner tabs 320ms
 ✓ tests/integration/directMessages/directMessageThread.integration.test.tsx (7 tests) 1193ms
   ✓ FriendsDirectMessagesPage > keeps sending available after history failures and surfaces pending, duplicate, and blocked-send states 441ms
   ✓ FriendsDirectMessagesPage > merges realtime deliveries, handles hide failures, and keeps online sends out of the pending state 331ms
 ✓ src/services/directMessages/directMessageClient.test.ts (7 tests) 25ms
 ✓ src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.test.tsx (8 tests) 605ms
 ✓ src/components/chain-panel/ChainEntryRow.test.tsx (10 tests) 362ms
 ✓ src/pages/PrivateLobbyPage.test.tsx (27 tests) 2421ms
   ✓ PrivateLobbyPage > creates a lobby, surfaces a retryable connect failure, retries, regenerates the invite, and removes participants 335ms
 ✓ tests/integration/friends-ui.test.tsx (17 tests) 2057ms
   ✓ FriendsPanel > loads friends and handles send, accept, decline, and remove flows 486ms
   ✓ FriendsPanel > surfaces load, search, and action errors from result unions and thrown failures 634ms
 ✓ src/pages/RankedQueuePage.test.tsx (9 tests) 299ms
 ✓ src/components/chain-panel/teamLogo.test.ts (13 tests) 23ms
 ✓ src/pages/FriendsDirectMessagesPage.test.tsx (6 tests) 423ms
 ✓ src/state/matchPowerupFeedbackStore.test.ts (7 tests) 12ms
 ✓ src/services/connectionValidationApi.test.ts (5 tests) 23ms
 ✓ src/components/practice/CompletionResultPanel/CompletionResultPanel.test.tsx (10 tests) 398ms
 ✓ src/services/notificationWebSocket.test.ts (6 tests) 27ms
 ✓ src/services/turnSubmission.test.ts (7 tests) 24ms
 ✓ src/services/friendsClient.test.ts (2 tests) 21ms
 ✓ src/services/prematchPowerupLoadoutService.test.ts (7 tests) 32ms
 ✓ src/state/matchParticipantRatings/matchParticipantRatingsState.test.ts (6 tests) 17ms
 ✓ src/state/competitiveLeaderboardState.test.ts (6 tests) 18ms
 ✓ src/services/matchmaking/rankedMatchmakingApiClient.test.ts (4 tests) 17ms
 ✓ src/services/connectionExplanationClient.test.ts (4 tests) 19ms
 ✓ src/services/lobbyChat/lobbyChatClient.test.ts (5 tests) 19ms
 ✓ src/components/PrivateLobbyPowerupLoadoutPanel/PrivateLobbyPowerupLoadoutPanel.test.tsx (9 tests) 426ms
 ✓ src/services/lobbyInviteApi.test.ts (5 tests) 21ms
 ✓ src/components/ProfilePage/ProfilePage.test.tsx (10 tests) 450ms
 ✓ src/services/spectateInviteClient.test.ts (4 tests) 18ms
 ✓ src/services/connectionMetadataClient.test.ts (4 tests) 18ms
 ✓ src/state/opponentPowerupUsageStore.test.ts (6 tests) 12ms
 ✓ src/services/spectatorChain.test.ts (4 tests) 15ms
 ✓ src/services/competitiveRating/competitiveRatingApiClient.test.ts (4 tests) 20ms
 ✓ src/components/chain-panel/ChainPanel.test.tsx (12 tests) 3760ms
   ✓ ChainPanel > updates chain entries through stale polling when realtime events are not delivered 3339ms
 ✓ src/services/notificationsClient.test.ts (3 tests) 11ms
 ✓ src/components/spectator/SpectatorMatchShell/SpectatorMatchShell.test.tsx (4 tests) 327ms
 ✓ src/components/InviteFriends/InviteFriends.test.tsx (5 tests) 457ms
 ✓ src/pages/PrematchPowerupLoadoutPage.test.tsx (7 tests) 346ms
 ✓ src/services/chain/chainViewState.test.ts (3 tests) 9ms
 ✓ src/pages/guest/GuestEntryPage/GuestEntryPage.test.tsx (4 tests) 581ms
 ✓ src/pages/auth/LoginPage.test.tsx (5 tests) 1703ms
   ✓ LoginPage > shows the success state, concurrent-session notice, and logout flow 393ms
   ✓ LoginPage > handles MFA retry, expiry, and profile retry branches 503ms
   ✓ LoginPage > accepts a refreshed MFA challenge returned from MFA verification 334ms
 ✓ src/components/gameplay/ConnectionExplanation/ConnectionExplanation.test.tsx (8 tests) 219ms
 ✓ src/services/authClient.test.ts (4 tests) 24ms
 ✓ src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx (6 tests) 151ms
 ✓ tests/integration/profile-page.integration.test.tsx (4 tests) 427ms
 ✓ src/pages/MatchResultsPage.test.tsx (7 tests) 147ms
 ✓ src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.test.tsx (4 tests) 303ms
 ✓ src/services/competitiveLeaderboardApi.test.ts (3 tests) 31ms
 ✓ src/services/chain/chainApi.test.ts (3 tests) 20ms
 ✓ src/services/matchParticipantRatings/matchParticipantRatingsApiClient.test.ts (3 tests) 22ms
 ✓ src/components/spectateInvite/SpectateInvitePanel.test.tsx (3 tests) 484ms
   ✓ SpectateInvitePanel > allows selecting inviteable friends, disables blocked rows, and clears selection after invite updates 322ms
 ✓ src/services/currentMatchApi.test.ts (7 tests) 11ms
 ✓ tests/integration/timeout-ui.test.tsx (2 tests) 52ms
 ✓ src/services/guest/guestSessionApiClient.test.ts (3 tests) 17ms
 ✓ src/pages/CompetitiveProfilePage.test.tsx (6 tests) 148ms
 ✓ src/state/competitiveRating/competitiveRatingState.test.ts (4 tests) 8ms
 ✓ src/components/friends/PrivateLobbyInvites.test.tsx (3 tests) 302ms
 ✓ src/pages/practice/SinglePlayerPracticePage.test.tsx (31 tests) 6870ms
   ✓ SinglePlayerPracticePage > auto-starts a new practice attempt, renders the in-progress state, and handles structured rejection plus active exit 300ms
   ✓ SinglePlayerPracticePage > resolves exact candidates from visible and cached search results and tolerates cache maintenance branches 3905ms
 ✓ src/services/registrationService.test.ts (5 tests) 17ms
 ✓ src/services/matchPowerupFeedbackService.test.ts (3 tests) 18ms
 ✓ src/state/competitiveRating/matchRatingOutcomeState.test.ts (4 tests) 8ms
 ✓ src/services/profileApiClient.test.ts (3 tests) 18ms
 ✓ src/services/timeout/timeoutApi.test.ts (4 tests) 29ms
 ✓ src/components/TurnGuessInput/TurnGuessInput.test.tsx (5 tests) 131ms
 ✓ src/features/uc44/state/submissionFeedbackSlice.test.ts (6 tests) 7ms
 ✓ tests/integration/spectate-invite-ui.test.tsx (1 test) 368ms
   ✓ spectate invite UI integration > loads inviteable friends, submits invites, and keeps spectator inputs disabled 366ms
 ✓ src/services/turnStateWebSocket.test.ts (3 tests) 29ms
 ✓ src/services/competitiveRating/matchRatingOutcomeApiClient.test.ts (2 tests) 10ms
 ✓ src/services/matchmaking/rankedMatchmakingWebSocket.test.ts (3 tests) 15ms
 ✓ src/services/matchTurnState.test.ts (5 tests) 22ms
 ✓ src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.test.tsx (6 tests) 99ms
 ✓ src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.test.tsx (4 tests) 69ms
 ✓ src/pages/JoinMatchPage.test.tsx (1 test) 652ms
   ✓ JoinMatchPage > handles random/private submit flows and only retries supported rejected actions 650ms
 ✓ src/components/gameplay/ResumedMatchTerminalPanel.test.tsx (2 tests) 293ms
 ✓ tests/integration/lobbyChatPanel.integration.test.tsx (2 tests) 616ms
   ✓ LobbyChatPanel integration > shares optimistic realtime delivery and locked-state transitions across lobby participants 393ms
 ✓ src/components/gameplay/ConnectionMetadata/ConnectionMetadata.test.tsx (4 tests) 190ms
 ✓ tests/integration/chain-panel-realtime.test.tsx (2 tests) 887ms
   ✓ ChainPanel realtime integration > supports long-chain collapse, resync-required refresh, and retry after resync failure 694ms
 ✓ src/services/sync/live-sync-client.test.ts (5 tests) 9ms
 ✓ src/services/opponentPowerupUsageService.test.ts (3 tests) 16ms
 ✓ src/services/timeout/timeoutViewState.test.ts (5 tests) 7ms
 ✓ src/features/uc44/services/submissionApi.test.ts (2 tests) 13ms
 ✓ src/services/matchJoin.test.ts (5 tests) 18ms
 ✓ src/services/matchPowerupService.test.ts (3 tests) 17ms
 ✓ src/services/turnGuessApi.test.ts (2 tests) 16ms
 ✓ src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.test.tsx (5 tests) 53ms
 ✓ src/services/turnStateApi.test.ts (5 tests) 15ms
 ✓ src/components/RegistrationForm/RegistrationForm.test.tsx (4 tests) 712ms
   ✓ RegistrationForm > submits the current field values 463ms
 ✓ src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.test.tsx (3 tests) 60ms
 ✓ src/components/lobby/PowerupOptionCard/PowerupOptionCard.test.tsx (4 tests) 172ms
 ✓ src/services/chain/chainResync.test.ts (2 tests) 25ms
 ✓ src/services/timeout/timeoutResync.test.ts (3 tests) 5ms
 ✓ src/services/turnStateEvents.test.ts (4 tests) 5ms
 ✓ src/pages/page-exports.test.tsx (7 tests) 260ms
 ✓ src/components/RegisterPage/RegisterPage.test.tsx (2 tests) 862ms
   ✓ RegisterPage > shows the success state and notifies listeners after registration succeeds 498ms
   ✓ RegisterPage > renders validation, throttle, and creation-failure feedback states 362ms
 ✓ src/components/JoinMatchStatus/JoinMatchStatus.test.tsx (5 tests) 266ms
 ✓ src/state/connectionValidationStore.test.ts (2 tests) 8ms
 ✓ src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.test.tsx (5 tests) 183ms
 ✓ src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.test.tsx (6 tests) 171ms
 ✓ src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.test.tsx (4 tests) 545ms
   ✓ LobbyChatComposer > validates blank drafts and clears the composer after a successful send 344ms
 ✓ src/components/chain-panel/ChainEntryList.test.tsx (3 tests) 363ms
 ✓ src/components/spectator/SpectatorChainEntry/SpectatorChainEntry.test.tsx (4 tests) 225ms
 ✓ src/components/friends/SpectateInvites.test.tsx (3 tests) 249ms
 ✓ tests/guest/guestEntryPage.integration.test.tsx (2 tests) 271ms
 ✓ src/components/timeout/TimeoutResultBanner.test.tsx (5 tests) 56ms
 ✓ src/services/sharedMatchRealtimeSocket.test.ts (1 test) 14ms
 ✓ src/components/friends/FriendsList.test.tsx (2 tests) 226ms
 ✓ src/components/timeout/TimeoutTimerDisplay.test.tsx (4 tests) 55ms
 ✓ src/components/chain-panel/ChainValidationDetail.test.tsx (3 tests) 59ms
 ✓ src/App.coverage.test.tsx (1 test) 230ms
 ✓ src/components/gameplay/ConnectionExplanation/ConnectionExplanationHistory.test.tsx (3 tests) 62ms
 ✓ src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.test.tsx (5 tests) 54ms
 ✓ src/components/TurnIndicator/TurnIndicator.resync.test.tsx (4 tests) 149ms
 ✓ src/components/notifications/NotificationToasts.test.tsx (2 tests) 208ms
 ✓ src/components/notifications/NotificationsTray.test.tsx (2 tests) 279ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationFeedback.rejected.test.tsx (3 tests) 88ms
 ✓ src/services/apiClient.test.ts (4 tests) 18ms
 ✓ src/components/friends/FriendRequests.test.tsx (2 tests) 298ms
 ✓ src/components/TurnIndicator/TurnIndicator.test.tsx (5 tests) 119ms
 ✓ src/components/directMessages/DirectMessageComposer/DirectMessageComposer.test.tsx (3 tests) 461ms
 ✓ src/services/turnEvents.test.ts (1 test) 5ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationEvidencePanel.test.tsx (2 tests) 193ms
 ✓ src/components/gameplay/ConnectionMetadata/ConnectionMetadataHistory.test.tsx (3 tests) 58ms
 ✓ src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.test.tsx (2 tests) 56ms
 ✓ src/components/matchPowerups/OpponentPowerupNotice/OpponentPowerupNotice.test.tsx (3 tests) 50ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationFeedback.accepted.test.tsx (2 tests) 160ms
 ✓ src/components/PrivateLobbyInvitePanel/PrivateLobbyInvitePanel.test.tsx (3 tests) 218ms
 ✓ src/components/matchPowerups/ListTeamsPowerupPopup/ListTeamsPowerupPopup.test.tsx (4 tests) 56ms
 ✓ src/state/matchConnectionState.test.ts (2 tests) 4ms
 ✓ src/features/uc44/components/ValidationRetryStatus/ValidationRetryStatus.test.tsx (3 tests) 123ms
 ✓ src/components/directMessages/DirectMessageThreadPanel/DirectMessageThreadPanel.test.tsx (2 tests) 237ms
 ✓ src/components/spectateInvite/SpectatorModeBanner.test.tsx (3 tests) 122ms
 ✓ src/state/submissionFeedbackStore.test.ts (4 tests) 8ms
 ✓ src/components/gameplay/ReconnectStatusNotice.test.tsx (2 tests) 54ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationFeedback.test.tsx (2 tests) 156ms
 ✓ src/components/leaderboard/LeaderboardFilterTabs/LeaderboardFilterTabs.test.tsx (3 tests) 284ms
 ✓ src/services/timeout/timeoutRealtime.test.ts (1 test) 6ms
 ✓ src/components/chain-panel/TeamConnections.test.tsx (3 tests) 152ms
 ✓ src/components/player-search/playerSearchPresentation.test.ts (4 tests) 6ms
 ✓ src/components/friends/AddFriendForm.test.tsx (2 tests) 346ms
 ✓ src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.test.tsx (3 tests) 365ms
   ✓ PrivateLobbyCreateForm > submits the selected lobby settings and powerup slot count 320ms
 ✓ src/components/PrivateLobbyParticipants/PrivateLobbyParticipants.test.tsx (1 test) 162ms
 ✓ src/state/matchProgressStore.test.ts (4 tests) 8ms
 ✓ src/components/turn-timer-sync-panel/turn-timer-sync-panel.test.tsx (2 tests) 48ms
 ✓ src/services/chain/chainRealtime.test.ts (1 test) 7ms
 ✓ src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.test.tsx (2 tests) 67ms
 ✓ src/components/matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary.test.tsx (2 tests) 118ms
 ✓ src/components/conflictAndRejoinFeedback/conflictAndRejoinFeedback.test.tsx (3 tests) 45ms
 ✓ src/components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner.test.tsx (1 test) 48ms
 ✓ src/components/TurnValidationFeedback/TurnValidationFeedback.test.tsx (3 tests) 49ms
 ✓ src/state/reconnectLifecycleState.test.ts (3 tests) 6ms
 ✓ src/components/directMessages/DirectMessageThreadListItem/DirectMessageThreadListItem.test.tsx (3 tests) 253ms
 ✓ src/components/leaderboard/OwnRankSummary/OwnRankSummary.test.tsx (4 tests) 50ms
 ✓ src/components/ParticipantList/ParticipantList.test.tsx (2 tests) 52ms
 ✓ src/components/practice/ConnectionChainPanel/ConnectionChainPanel.test.tsx (2 tests) 67ms
 ✓ src/components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning.test.tsx (2 tests) 54ms
 ✓ src/components/leaderboard/LeaderboardEntryRow/LeaderboardEntryRow.test.tsx (2 tests) 76ms
 ✓ src/components/ResyncBanner/ResyncBanner.test.tsx (4 tests) 147ms
 ✓ src/components/player-search/PlayerSearchSuggestions.test.tsx (2 tests) 213ms
 ✓ src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.test.tsx (2 tests) 145ms
 ✓ src/services/turnRealtimeSync.test.ts (1 test) 7ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationFeedback.unavailable.test.tsx (1 test) 54ms
 ✓ src/components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge.test.tsx (2 tests) 66ms
 ✓ src/components/liveMatchView/liveMatchView.test.tsx (2 tests) 46ms
 ✓ src/components/matchPowerups/PowerupTargetPicker/PowerupTargetPicker.test.tsx (2 tests) 151ms
 ✓ src/components/connection-status-banner/connection-status-banner.test.tsx (2 tests) 66ms
 ✓ src/services/realtime/versionGuard.test.ts (1 test) 3ms
 ✓ src/components/practice/SubmissionErrorBanner/SubmissionErrorBanner.test.tsx (2 tests) 48ms
 ✓ src/components/TurnRateLimitNotice/TurnRateLimitNotice.test.tsx (3 tests) 47ms
 ✓ src/components/gameplay/ConnectionStatusBanner.test.tsx (2 tests) 51ms
 ✓ src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx (2 tests) 46ms
 ✓ src/services/directMessages/directMessageRealtimeClient.test.ts (1 test) 4ms
 ✓ src/utils/playerHeadshots.test.ts (2 tests) 4ms
 ✓ src/components/auth/LoginForm/LoginForm.test.tsx (2 tests) 468ms
   ✓ LoginForm > submits the current email, password, and remember-me values 449ms
 ✓ src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.test.tsx (2 tests) 51ms
 ✓ src/components/matchPowerups/PowerupInventoryBadge/PowerupInventoryBadge.test.tsx (2 tests) 51ms
 ✓ src/components/auth/MfaChallengeForm/MfaChallengeForm.test.tsx (2 tests) 256ms
 ✓ src/components/RecentGamesList/RecentGamesList.test.tsx (3 tests) 74ms
 ✓ src/components/matchPowerups/PowerupFallbackNotice/PowerupFallbackNotice.test.tsx (2 tests) 65ms
 ✓ src/services/realtime/reconnectAndOutageClient.test.ts (2 tests) 4ms
 ✓ src/components/matchPowerups/OpponentPowerupFallbackNotice/OpponentPowerupFallbackNotice.test.tsx (2 tests) 46ms
 ✓ src/components/submission/UnavailableGuidanceBanner/UnavailableGuidanceBanner.test.tsx (2 tests) 47ms
 ✓ src/components/SpectatorInputOverlay/SpectatorInputOverlay.test.tsx (3 tests) 45ms
 ✓ src/services/realtimeMatchSync.test.ts (1 test) 4ms
 ✓ src/services/realtime/lobbyEvents.test.ts (1 test) 11ms
 ✓ src/components/auth/ProfileRetryNotice/ProfileRetryNotice.test.tsx (2 tests) 48ms
 ✓ src/components/RegistrationForm/ThrottleNotice.test.tsx (3 tests) 53ms
 ✓ src/components/auth/ConcurrentSessionNotice/ConcurrentSessionNotice.test.tsx (1 test) 48ms
 ✓ src/components/desync-warning-panel/desync-warning-panel.test.tsx (2 tests) 50ms
 ✓ src/services/turnCountdown.test.ts (2 tests) 8ms
 ✓ src/components/matchPowerups/PowerupRecoveryBanner/PowerupRecoveryBanner.test.tsx (2 tests) 45ms
 ✓ src/components/gameplay/ConnectionExplanation/index.test.ts (1 test) 3ms
 ✓ src/components/competitiveRating/RatingPendingStatus/RatingPendingStatus.test.tsx (2 tests) 46ms
 ✓ src/components/lobby-chat/index.test.ts (1 test) 3ms
 ✓ src/components/RegistrationForm/CreationFailureNotice.test.tsx (2 tests) 45ms
 ✓ src/pages/CompetitiveLeaderboardPage.test.tsx (1 test) 81ms
 ✓ src/constants/turnCopy.test.ts (1 test) 3ms
 ✓ src/services/lobbyChat/index.test.ts (1 test) 2ms
 ✓ src/services/prematchPowerupLoadoutTypes.test.ts (1 test) 2ms

 Test Files  208 passed (208)
      Tests  946 passed (946)
   Start at  09:47:15
   Duration  22.97s (transform 8.00s, setup 19.33s, collect 33.71s, tests 52.57s, environment 135.70s, prepare 23.52s)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |     100 |      100 |     100 |     100 |                   
 .../InviteFriends |     100 |      100 |     100 |     100 |                   
  ...teFriends.tsx |     100 |      100 |     100 |     100 |                   
 ...oinMatchStatus |     100 |      100 |     100 |     100 |                   
  ...tchStatus.tsx |     100 |      100 |     100 |     100 |                   
 ...articipantList |     100 |      100 |     100 |     100 |                   
  ...ipantList.tsx |     100 |      100 |     100 |     100 |                   
 ...obbyCreateForm |     100 |      100 |     100 |     100 |                   
  ...reateForm.tsx |     100 |      100 |     100 |     100 |                   
 ...bbyInvitePanel |     100 |      100 |     100 |     100 |                   
  ...vitePanel.tsx |     100 |      100 |     100 |     100 |                   
 ...byParticipants |     100 |      100 |     100 |     100 |                   
  ...ticipants.tsx |     100 |      100 |     100 |     100 |                   
 ...upLoadoutPanel |     100 |      100 |     100 |     100 |                   
  ...doutPanel.tsx |     100 |      100 |     100 |     100 |                   
 ...byStatusBanner |     100 |      100 |     100 |     100 |                   
  ...tusBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...ts/ProfilePage |     100 |      100 |     100 |     100 |                   
  ProfilePage.tsx  |     100 |      100 |     100 |     100 |                   
 ...ecentGamesList |     100 |      100 |     100 |     100 |                   
  ...GamesList.tsx |     100 |      100 |     100 |     100 |                   
 ...s/RegisterPage |     100 |      100 |     100 |     100 |                   
  RegisterPage.tsx |     100 |      100 |     100 |     100 |                   
 ...gistrationForm |     100 |      100 |     100 |     100 |                   
  ...ureNotice.tsx |     100 |      100 |     100 |     100 |                   
  ...ationForm.tsx |     100 |      100 |     100 |     100 |                   
  ...tleNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...s/ResyncBanner |     100 |      100 |     100 |     100 |                   
  ResyncBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...orInputOverlay |     100 |      100 |     100 |     100 |                   
  ...utOverlay.tsx |     100 |      100 |     100 |     100 |                   
 ...TurnGuessInput |     100 |      100 |     100 |     100 |                   
  ...uessInput.tsx |     100 |      100 |     100 |     100 |                   
 .../TurnIndicator |     100 |      100 |     100 |     100 |                   
  ...Indicator.tsx |     100 |      100 |     100 |     100 |                   
  messages.ts      |     100 |      100 |     100 |     100 |                   
 ...ateLimitNotice |     100 |      100 |     100 |     100 |                   
  ...mitNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...dationFeedback |     100 |      100 |     100 |     100 |                   
  ...nFeedback.tsx |     100 |      100 |     100 |     100 |                   
  messages.ts      |     100 |      100 |     100 |     100 |                   
 ...tSessionNotice |     100 |      100 |     100 |     100 |                   
  ...ionNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...auth/LoginForm |     100 |      100 |     100 |     100 |                   
  LoginForm.tsx    |     100 |      100 |     100 |     100 |                   
 ...aChallengeForm |     100 |      100 |     100 |     100 |                   
  ...lengeForm.tsx |     100 |      100 |     100 |     100 |                   
 ...ileRetryNotice |     100 |      100 |     100 |     100 |                   
  ...tryNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...ts/chain-panel |     100 |      100 |     100 |     100 |                   
  ...EntryList.tsx |     100 |      100 |     100 |     100 |                   
  ...nEntryRow.tsx |     100 |      100 |     100 |     100 |                   
  ChainPanel.tsx   |     100 |      100 |     100 |     100 |                   
  ...ionDetail.tsx |     100 |      100 |     100 |     100 |                   
  ...ionBundle.tsx |     100 |      100 |     100 |     100 |                   
  ...nnections.tsx |     100 |      100 |     100 |     100 |                   
  teamLogo.ts      |     100 |      100 |     100 |     100 |                   
 ...iveRatingBadge |     100 |      100 |     100 |     100 |                   
  ...tingBadge.tsx |     100 |      100 |     100 |     100 |                   
 ...eRatingWarning |     100 |      100 |     100 |     100 |                   
  ...ngWarning.tsx |     100 |      100 |     100 |     100 |                   
 ...hRatingOutcome |     100 |      100 |     100 |     100 |                   
  ...ngOutcome.tsx |     100 |      100 |     100 |     100 |                   
 ...gPendingStatus |     100 |      100 |     100 |     100 |                   
  ...ingStatus.tsx |     100 |      100 |     100 |     100 |                   
 ...RejoinFeedback |     100 |      100 |     100 |     100 |                   
  ...nFeedback.tsx |     100 |      100 |     100 |     100 |                   
 ...-status-banner |     100 |      100 |     100 |     100 |                   
  ...us-banner.tsx |     100 |      100 |     100 |     100 |                   
 ...-warning-panel |     100 |      100 |     100 |     100 |                   
  ...ing-panel.tsx |     100 |      100 |     100 |     100 |                   
 ...essageComposer |     100 |      100 |     100 |     100 |                   
  ...eComposer.tsx |     100 |      100 |     100 |     100 |                   
 ...ThreadListItem |     100 |      100 |     100 |     100 |                   
  ...dListItem.tsx |     100 |      100 |     100 |     100 |                   
 ...ageThreadPanel |     100 |      100 |     100 |     100 |                   
  ...readPanel.tsx |     100 |      100 |     100 |     100 |                   
 ...onents/friends |     100 |      100 |     100 |     100 |                   
  ...riendForm.tsx |     100 |      100 |     100 |     100 |                   
  ...dRequests.tsx |     100 |      100 |     100 |     100 |                   
  FriendsList.tsx  |     100 |      100 |     100 |     100 |                   
  ...byInvites.tsx |     100 |      100 |     100 |     100 |                   
  ...teInvites.tsx |     100 |      100 |     100 |     100 |                   
 ...nents/gameplay |     100 |      100 |     100 |     100 |                   
  ...tusBanner.tsx |     100 |      100 |     100 |     100 |                   
  ...tusNotice.tsx |     100 |      100 |     100 |     100 |                   
  ...inalPanel.tsx |     100 |      100 |     100 |     100 |                   
 ...ionExplanation |     100 |      100 |     100 |     100 |                   
  ...planation.tsx |     100 |      100 |     100 |     100 |                   
  ...onHistory.tsx |     100 |      100 |     100 |     100 |                   
  index.ts         |     100 |      100 |     100 |     100 |                   
 ...ectionMetadata |     100 |      100 |     100 |     100 |                   
  ...nMetadata.tsx |     100 |      100 |     100 |     100 |                   
  ...taHistory.tsx |     100 |      100 |     100 |     100 |                   
  index.ts         |     100 |      100 |     100 |     100 |                   
 ...dationFeedback |     100 |      100 |     100 |     100 |                   
  ...encePanel.tsx |     100 |      100 |     100 |     100 |                   
  ...nFeedback.tsx |     100 |      100 |     100 |     100 |                   
 ...iveLeaderboard |     100 |      100 |     100 |     100 |                   
  ...aderboard.tsx |     100 |      100 |     100 |     100 |                   
 ...rboardEntryRow |     100 |      100 |     100 |     100 |                   
  ...dEntryRow.tsx |     100 |      100 |     100 |     100 |                   
 ...oardFilterTabs |     100 |      100 |     100 |     100 |                   
  ...ilterTabs.tsx |     100 |      100 |     100 |     100 |                   
 ...rdStatusNotice |     100 |      100 |     100 |     100 |                   
  ...tusNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...OwnRankSummary |     100 |      100 |     100 |     100 |                   
  ...nkSummary.tsx |     100 |      100 |     100 |     100 |                   
 .../liveMatchView |     100 |      100 |     100 |     100 |                   
  ...MatchView.tsx |     100 |      100 |     100 |     100 |                   
 ...nts/lobby-chat |     100 |      100 |     100 |     100 |                   
  index.ts         |     100 |      100 |     100 |     100 |                   
 ...byChatComposer |     100 |      100 |     100 |     100 |                   
  ...tComposer.tsx |     100 |      100 |     100 |     100 |                   
 ...bbyChatHistory |     100 |      100 |     100 |     100 |                   
  ...atHistory.tsx |     100 |      100 |     100 |     100 |                   
 ...veStatusBanner |     100 |      100 |     100 |     100 |                   
  ...tusBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...pLoadoutPicker |     100 |      100 |     100 |     100 |                   
  ...outPicker.tsx |     100 |      100 |     100 |     100 |                   
 ...erupOptionCard |     100 |      100 |     100 |     100 |                   
  ...ptionCard.tsx |     100 |      100 |     100 |     100 |                   
 ...ientMatchAlert |     100 |      100 |     100 |     100 |                   
  ...atchAlert.tsx |     100 |      100 |     100 |     100 |                   
 ...FallbackNotice |     100 |      100 |     100 |     100 |                   
  ...ackNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...tPowerupNotice |     100 |      100 |     100 |     100 |                   
  ...rupNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...tivationBanner |     100 |      100 |     100 |     100 |                   
  ...ionBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...FallbackNotice |     100 |      100 |     100 |     100 |                   
  ...ackNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...FeedbackBanner |     100 |      100 |     100 |     100 |                   
  ...ackBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...upHistoryPanel |     100 |      100 |     100 |     100 |                   
  ...toryPanel.tsx |     100 |      100 |     100 |     100 |                   
 ...InventoryBadge |     100 |      100 |     100 |     100 |                   
  ...toryBadge.tsx |     100 |      100 |     100 |     100 |                   
 ...RecoveryBanner |     100 |      100 |     100 |     100 |                   
  ...eryBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...upTargetPicker |     100 |      100 |     100 |     100 |                   
  ...getPicker.tsx |     100 |      100 |     100 |     100 |                   
 ...antRatingBadge |     100 |      100 |     100 |     100 |                   
  ...tingBadge.tsx |     100 |      100 |     100 |     100 |                   
 ...ngStatusNotice |     100 |      100 |     100 |     100 |                   
  ...tusNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...signmentNotice |     100 |      100 |     100 |     100 |                   
  ...entNotice.tsx |     100 |      100 |     100 |     100 |                   
 ...kedQueueStatus |     100 |      100 |     100 |     100 |                   
  ...eueStatus.tsx |     100 |      100 |     100 |     100 |                   
 .../notifications |     100 |      100 |     100 |     100 |                   
  ...ionToasts.tsx |     100 |      100 |     100 |     100 |                   
  ...tionsTray.tsx |     100 |      100 |     100 |     100 |                   
 components/player |     100 |      100 |     100 |     100 |                   
  ...mmaryCard.tsx |     100 |      100 |     100 |     100 |                   
 .../player-search |     100 |      100 |     100 |     100 |                   
  ...ggestions.tsx |     100 |      100 |     100 |     100 |                   
  ...esentation.ts |     100 |      100 |     100 |     100 |                   
 ...ionResultPanel |     100 |      100 |     100 |     100 |                   
  ...sultPanel.tsx |     100 |      100 |     100 |     100 |                   
 ...tionChainPanel |     100 |      100 |     100 |     100 |                   
  ...hainPanel.tsx |     100 |      100 |     100 |     100 |                   
 ...ionErrorBanner |     100 |      100 |     100 |     100 |                   
  ...rorBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...spectateInvite |     100 |      100 |     100 |     100 |                   
  ...vitePanel.tsx |     100 |      100 |     100 |     100 |                   
  ...odeBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...atorChainEntry |     100 |      100 |     100 |     100 |                   
  ...hainEntry.tsx |     100 |      100 |     100 |     100 |                   
 ...tatorChainView |     100 |      100 |     100 |     100 |                   
  ...ChainView.tsx |     100 |      100 |     100 |     100 |                   
 ...atorMatchShell |     100 |      100 |     100 |     100 |                   
  ...atchShell.tsx |     100 |      100 |     100 |     100 |                   
 ...torPowerupFeed |     100 |      100 |     100 |     100 |                   
  ...werupFeed.tsx |     100 |      100 |     100 |     100 |                   
 ...GuidanceBanner |     100 |      100 |     100 |     100 |                   
  ...nceBanner.tsx |     100 |      100 |     100 |     100 |                   
 ...onents/timeout |     100 |      100 |     100 |     100 |                   
  ...ultBanner.tsx |     100 |      100 |     100 |     100 |                   
  ...erDisplay.tsx |     100 |      100 |     100 |     100 |                   
 ...mer-sync-panel |     100 |      100 |     100 |     100 |                   
  ...ync-panel.tsx |     100 |      100 |     100 |     100 |                   
 config            |     100 |      100 |     100 |     100 |                   
  inviteConfig.ts  |     100 |      100 |     100 |     100 |                   
  ...obbyConfig.ts |     100 |      100 |     100 |     100 |                   
  ...obbyConfig.ts |     100 |      100 |     100 |     100 |                   
 constants         |     100 |      100 |     100 |     100 |                   
  joinCopy.ts      |     100 |      100 |     100 |     100 |                   
  turnCopy.ts      |     100 |      100 |     100 |     100 |                   
 features/uc44     |     100 |      100 |     100 |     100 |                   
  constants.ts     |     100 |      100 |     100 |     100 |                   
 ...ionRetryStatus |     100 |      100 |     100 |     100 |                   
  ...tryStatus.tsx |     100 |      100 |     100 |     100 |                   
 .../uc44/services |     100 |      100 |     100 |     100 |                   
  submissionApi.ts |     100 |      100 |     100 |     100 |                   
 ...res/uc44/state |     100 |      100 |     100 |     100 |                   
  ...dbackSlice.ts |     100 |      100 |     100 |     100 |                   
 pages             |     100 |      100 |     100 |     100 |                   
  ...boardPage.tsx |     100 |      100 |     100 |     100 |                   
  ...ofilePage.tsx |     100 |      100 |     100 |     100 |                   
  ...sagesPage.tsx |     100 |      100 |     100 |     100 |                   
  ...MatchPage.tsx |     100 |      100 |     100 |     100 |                   
  LobbyPage.tsx    |     100 |      100 |     100 |     100 |                   
  ...sultsPage.tsx |     100 |      100 |     100 |     100 |                   
  ...akingPage.tsx |     100 |      100 |     100 |     100 |                   
  ...hRoomPage.tsx |     100 |      100 |     100 |     100 |                   
  ...adoutPage.tsx |     100 |      100 |     100 |     100 |                   
  ProfilePage.tsx  |     100 |      100 |     100 |     100 |                   
  ...QueuePage.tsx |     100 |      100 |     100 |     100 |                   
 pages/auth        |     100 |      100 |     100 |     100 |                   
  LoginPage.tsx    |     100 |      100 |     100 |     100 |                   
 pages/gameplay    |     100 |      100 |     100 |     100 |                   
  ...nFeedback.tsx |     100 |      100 |     100 |     100 |                   
  ...MatchView.tsx |     100 |      100 |     100 |     100 |                   
 pages/guest       |     100 |      100 |     100 |     100 |                   
  ...EntryPage.tsx |     100 |      100 |     100 |     100 |                   
 ...GuestEntryPage |     100 |      100 |     100 |     100 |                   
  ...EntryPage.tsx |     100 |      100 |     100 |     100 |                   
 pages/practice    |     100 |      100 |     100 |     100 |                   
  ...cticePage.tsx |     100 |      100 |     100 |     100 |                   
  ...StartPage.tsx |     100 |      100 |     100 |     100 |                   
 services          |     100 |      100 |     100 |     100 |                   
  apiClient.ts     |     100 |      100 |     100 |     100 |                   
  authClient.ts    |     100 |      100 |     100 |     100 |                   
  ...erboardApi.ts |     100 |      100 |     100 |     100 |                   
  ...tionClient.ts |     100 |      100 |     100 |     100 |                   
  ...dataClient.ts |     100 |      100 |     100 |     100 |                   
  ...idationApi.ts |     100 |      100 |     100 |     100 |                   
  ...ntMatchApi.ts |     100 |      100 |     100 |     100 |                   
  friendsClient.ts |     100 |      100 |     100 |     100 |                   
  ...yInviteApi.ts |     100 |      100 |     100 |     100 |                   
  matchJoin.ts     |     100 |      100 |     100 |     100 |                   
  ...ackService.ts |     100 |      100 |     100 |     100 |                   
  ...hTurnState.ts |     100 |      100 |     100 |     100 |                   
  ...nWebSocket.ts |     100 |      100 |     100 |     100 |                   
  ...ionsClient.ts |     100 |      100 |     100 |     100 |                   
  ...ageService.ts |     100 |      100 |     100 |     100 |                   
  ...outService.ts |     100 |      100 |     100 |     100 |                   
  ...adoutTypes.ts |     100 |      100 |     100 |     100 |                   
  ...bbyService.ts |     100 |      100 |     100 |     100 |                   
  ...eApiClient.ts |     100 |      100 |     100 |     100 |                   
  ...icLobbyApi.ts |     100 |      100 |     100 |     100 |                   
  ...eMatchSync.ts |     100 |      100 |     100 |     100 |                   
  ...ionService.ts |     100 |      100 |     100 |     100 |                   
  ...viteClient.ts |     100 |      100 |     100 |     100 |                   
  ...tatorChain.ts |     100 |      100 |     100 |     100 |                   
  turnCountdown.ts |     100 |      100 |     100 |     100 |                   
  turnEvents.ts    |     100 |      100 |     100 |     100 |                   
  turnGuessApi.ts  |     100 |      100 |     100 |     100 |                   
  ...altimeSync.ts |     100 |      100 |     100 |     100 |                   
  turnStateApi.ts  |     100 |      100 |     100 |     100 |                   
  ...tateEvents.ts |     100 |      100 |     100 |     100 |                   
 services/chain    |     100 |      100 |     100 |     100 |                   
  chainApi.ts      |     100 |      100 |     100 |     100 |                   
  chainRealtime.ts |     100 |      100 |     100 |     100 |                   
  chainResync.ts   |     100 |      100 |     100 |     100 |                   
  ...nViewState.ts |     100 |      100 |     100 |     100 |                   
 ...petitiveRating |     100 |      100 |     100 |     100 |                   
  ...gApiClient.ts |     100 |      100 |     100 |     100 |                   
  ...eApiClient.ts |     100 |      100 |     100 |     100 |                   
 ...directMessages |     100 |      100 |     100 |     100 |                   
  ...sageClient.ts |     100 |      100 |     100 |     100 |                   
  ...timeClient.ts |     100 |      100 |     100 |     100 |                   
 services/guest    |     100 |      100 |     100 |     100 |                   
  ...nApiClient.ts |     100 |      100 |     100 |     100 |                   
 ...ices/lobbyChat |     100 |      100 |     100 |     100 |                   
  index.ts         |     100 |      100 |     100 |     100 |                   
  ...ChatClient.ts |     100 |      100 |     100 |     100 |                   
 ...icipantRatings |     100 |      100 |     100 |     100 |                   
  ...sApiClient.ts |     100 |      100 |     100 |     100 |                   
 ...es/matchmaking |     100 |      100 |     100 |     100 |                   
  ...gApiClient.ts |     100 |      100 |     100 |     100 |                   
  ...gWebSocket.ts |     100 |      100 |     100 |     100 |                   
 services/practice |     100 |      100 |     100 |     100 |                   
  ...ticeClient.ts |     100 |      100 |     100 |     100 |                   
 services/realtime |     100 |      100 |     100 |     100 |                   
  lobbyEvents.ts   |     100 |      100 |     100 |     100 |                   
  ...tageClient.ts |     100 |      100 |     100 |     100 |                   
  versionGuard.ts  |     100 |      100 |     100 |     100 |                   
 services/sync     |     100 |      100 |     100 |     100 |                   
  ...ync-client.ts |     100 |      100 |     100 |     100 |                   
 services/timeout  |     100 |      100 |     100 |     100 |                   
  timeoutApi.ts    |     100 |      100 |     100 |     100 |                   
  ...utRealtime.ts |     100 |      100 |     100 |     100 |                   
  timeoutResync.ts |     100 |      100 |     100 |     100 |                   
  ...tViewState.ts |     100 |      100 |     100 |     100 |                   
 state             |     100 |      100 |     100 |     100 |                   
  ...boardState.ts |     100 |      100 |     100 |     100 |                   
  ...ationStore.ts |     100 |      100 |     100 |     100 |                   
  ...ctionState.ts |     100 |      100 |     100 |     100 |                   
  ...gressStore.ts |     100 |      100 |     100 |     100 |                   
  ...UsageStore.ts |     100 |      100 |     100 |     100 |                   
  ...cycleState.ts |     100 |      100 |     100 |     100 |                   
  ...dbackStore.ts |     100 |      100 |     100 |     100 |                   
 ...petitiveRating |     100 |      100 |     100 |     100 |                   
  ...atingState.ts |     100 |      100 |     100 |     100 |                   
  ...tcomeState.ts |     100 |      100 |     100 |     100 |                   
 ...icipantRatings |     100 |      100 |     100 |     100 |                   
  ...tingsState.ts |     100 |      100 |     100 |     100 |                   
 state/matchmaking |     100 |      100 |     100 |     100 |                   
  ...akingState.ts |     100 |      100 |     100 |     100 |                   
 utils             |     100 |      100 |     100 |     100 |                   
  ...rHeadshots.ts |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
