
> test:coverage
> npm run coverage -w backend && npm run coverage -w frontend


> coverage
> c8 --check-coverage --branches 100 --functions 100 --lines 100 --statements 100 node --test tests/*/*.test.js tests/*/*/*.test.js ../tests/contract/*.test.js ../tests/contract/*/*.test.js ../tests/contract/test_disconnect_handling_contract.js ../tests/integration/*.test.js ../tests/integration/*/*.test.js ../tests/integration/disconnect-handling/*.js

TAP version 13
# Subtest: AT-03-01 logs in successfully without remember me
ok 1 - AT-03-01 logs in successfully without remember me
  ---
  duration_ms: 77.95794
  ...
# Subtest: AT-03-02 preserves access through remember me across a simulated restart
ok 2 - AT-03-02 preserves access through remember me across a simulated restart
  ---
  duration_ms: 41.29195
  ...
# Subtest: AT-03-03 shows invalid-credential error and succeeds on retry
ok 3 - AT-03-03 shows invalid-credential error and succeeds on retry
  ---
  duration_ms: 32.328402
  ...
# Subtest: AT-03-04 and AT-03-05 enforce lockout and allow recovery after expiry
ok 4 - AT-03-04 and AT-03-05 enforce lockout and allow recovery after expiry
  ---
  duration_ms: 31.774955
  ...
# Subtest: AT-03-06 and AT-03-07 require MFA and reject invalid codes before a valid code succeeds
ok 5 - AT-03-06 and AT-03-07 require MFA and reject invalid codes before a valid code succeeds
  ---
  duration_ms: 20.064846
  ...
# Subtest: AT-03-08 replaces the previous session on concurrent login
ok 6 - AT-03-08 replaces the previous session on concurrent login
  ---
  duration_ms: 15.387879
  ...
# Subtest: AT-03-10 and AT-03-11 deny access when profile retrieval fails or is partial
ok 7 - AT-03-10 and AT-03-11 deny access when profile retrieval fails or is partial
  ---
  duration_ms: 15.700223
  ...
# Subtest: AT-03-12 keeps inactive sessions valid until explicit logout or revocation per clarified spec
ok 8 - AT-03-12 keeps inactive sessions valid until explicit logout or revocation per clarified spec
  ---
  duration_ms: 28.876573
  ...
# Subtest: AT-43-01 and AT-43-06 accept valid actions only through the server and broadcast the update
ok 9 - AT-43-01 and AT-43-06 accept valid actions only through the server and broadcast the update
  ---
  duration_ms: 81.448467
  ...
# Subtest: AT-43-02 blocks local-only mutation from becoming authoritative
ok 10 - AT-43-02 blocks local-only mutation from becoming authoritative
  ---
  duration_ms: 11.699307
  ...
# Subtest: AT-43-03, AT-43-04, AT-43-05, and AT-43-08 reject invalid, out-of-turn, and suspicious actions without partial updates
ok 11 - AT-43-03, AT-43-04, AT-43-05, and AT-43-08 reject invalid, out-of-turn, and suspicious actions without partial updates
  ---
  duration_ms: 22.868158
  ...
# Subtest: AT-43-07 preserves authoritative state through disconnect and reconnect resync
ok 12 - AT-43-07 preserves authoritative state through disconnect and reconnect resync
  ---
  duration_ms: 23.483401
  ...
# Subtest: AT-09-01 displays the chain in chronological order with no duplicates
ok 13 - AT-09-01 displays the chain in chronological order with no duplicates
  ---
  duration_ms: 76.808437
  ...
# Subtest: AT-09-02 appends a valid move exactly once for all connected participants
ok 14 - AT-09-02 appends a valid move exactly once for all connected participants
  ---
  duration_ms: 53.725652
  ...
# Subtest: AT-09-03 keeps long chains ordered and navigable for earliest and latest entries
ok 15 - AT-09-03 keeps long chains ordered and navigable for earliest and latest entries
  ---
  duration_ms: 14.887555
  ...
# Subtest: AT-09-04 preserves all data for chains beyond the collapse threshold
ok 16 - AT-09-04 preserves all data for chains beyond the collapse threshold
  ---
  duration_ms: 19.540654
  ...
# Subtest: AT-09-05 resynchronizes stale clients to the authoritative server chain snapshot
ok 17 - AT-09-05 resynchronizes stale clients to the authoritative server chain snapshot
  ---
  duration_ms: 20.738517
  ...
# Subtest: AT-09-06 exposes validation detail context when available and keeps chain state unchanged
ok 18 - AT-09-06 exposes validation detail context when available and keeps chain state unchanged
  ---
  duration_ms: 19.076761
  ...
# Subtest: AT-09-07 keeps chain accessible for spectators while gameplay continues
ok 19 - AT-09-07 keeps chain accessible for spectators while gameplay continues
  ---
  duration_ms: 17.520104
  ...
# Subtest: AT-39-01 shows a human-readable accepted explanation in live and history contexts
ok 20 - AT-39-01 shows a human-readable accepted explanation in live and history contexts
  ---
  duration_ms: 108.123088
  ...
# Subtest: AT-39-02 rejects invalid submissions and does not display a valid-connection explanation
ok 21 - AT-39-02 rejects invalid submissions and does not display a valid-connection explanation
  ---
  duration_ms: 17.121722
  ...
# Subtest: AT-39-03 shows one primary explanation and allows review of additional supporting records
ok 22 - AT-39-03 shows one primary explanation and allows review of additional supporting records
  ---
  duration_ms: 19.058368
  ...
# Subtest: AT-39-04 keeps accepted moves authoritative when explanation retrieval is incomplete or unavailable
ok 23 - AT-39-04 keeps accepted moves authoritative when explanation retrieval is incomplete or unavailable
  ---
  duration_ms: 28.518273
  ...
# Subtest: AT-36-01 displays team, season, and game type for an accepted connection and stores the same snapshot in history
ok 24 - AT-36-01 displays team, season, and game type for an accepted connection and stores the same snapshot in history
  ---
  duration_ms: 115.22318
  ...
# Subtest: AT-36-02 exposes additional valid contexts without changing the accepted primary record
ok 25 - AT-36-02 exposes additional valid contexts without changing the accepted primary record
  ---
  duration_ms: 21.542965
  ...
# Subtest: AT-36-03 keeps incomplete metadata accepted, shows a transparency notice, and records a review flag
ok 26 - AT-36-03 keeps incomplete metadata accepted, shows a transparency notice, and records a review flag
  ---
  duration_ms: 16.451841
  ...
# Subtest: AT-36-04 replays the same metadata snapshot later from match history
ok 27 - AT-36-04 replays the same metadata snapshot later from match history
  ---
  duration_ms: 15.328046
  ...
# Subtest: AT-38-01 publishes a new validated dataset after a successful scheduled refresh
ok 28 - AT-38-01 publishes a new validated dataset after a successful scheduled refresh
  ---
  duration_ms: 80.626087
  ...
# Subtest: AT-38-02 retries fetch failures and keeps the last known good dataset active
ok 29 - AT-38-02 retries fetch failures and keeps the last known good dataset active
  ---
  duration_ms: 16.582002
  ...
# Subtest: AT-38-03 blocks publication when integrity checks fail
ok 30 - AT-38-03 blocks publication when integrity checks fail
  ---
  duration_ms: 25.491591
  ...
# Subtest: AT-38-04 keeps ongoing matches on one version while new matches can adopt a newer published dataset
ok 31 - AT-38-04 keeps ongoing matches on one version while new matches can adopt a newer published dataset
  ---
  duration_ms: 34.839942
  ...
# Subtest: AT-02-01 start and play as guest successfully
ok 32 - AT-02-01 start and play as guest successfully
  ---
  duration_ms: 72.968829
  ...
# Subtest: AT-02-02 guest session creation failure
ok 33 - AT-02-02 guest session creation failure
  ---
  duration_ms: 13.243206
  ...
# Subtest: AT-02-03 game session fails to start after guest session created
ok 34 - AT-02-03 game session fails to start after guest session created
  ---
  duration_ms: 12.015124
  ...
# Subtest: AT-02-04 retry after guest session creation failure succeeds once the transient issue clears
ok 35 - AT-02-04 retry after guest session creation failure succeeds once the transient issue clears
  ---
  duration_ms: 16.583597
  ...
# Subtest: AT-02-05 exit terminates the guest session and blocks reuse
ok 36 - AT-02-05 exit terminates the guest session and blocks reuse
  ---
  duration_ms: 18.777288
  ...
# Subtest: AT-44-01 returns a clear error for an unrecognized player and prompts correction
ok 37 - AT-44-01 returns a clear error for an unrecognized player and prompts correction
  ---
  duration_ms: 104.120554
  ...
# Subtest: AT-44-02 displays invalid-submission feedback promptly
ok 38 - AT-44-02 displays invalid-submission feedback promptly
  ---
  duration_ms: 18.039635
  ...
# Subtest: AT-44-03 rejects invalid submissions without advancing or corrupting match state
ok 39 - AT-44-03 rejects invalid submissions without advancing or corrupting match state
  ---
  duration_ms: 21.95211
  ...
# Subtest: AT-44-04 allows the player to correct an invalid submission and continue gameplay
ok 40 - AT-44-04 allows the player to correct an invalid submission and continue gameplay
  ---
  duration_ms: 35.259613
  ...
# Subtest: AT-44-05 reports temporary validation unavailability with a clear retry step
ok 41 - AT-44-05 reports temporary validation unavailability with a clear retry step
  ---
  duration_ms: 16.317543
  ...
# Subtest: AT-44-06 cancels an active submission flow without mutating match state
ok 42 - AT-44-06 cancels an active submission flow without mutating match state
  ---
  duration_ms: 28.866692
  ...
# Subtest: AT-44-07 keeps invalid-player wording understandable and action oriented
ok 43 - AT-44-07 keeps invalid-player wording understandable and action oriented
  ---
  duration_ms: 30.805452
  ...
# Subtest: AT-44-08 shows a specific invalid-teammate message that names both players
ok 44 - AT-44-08 shows a specific invalid-teammate message that names both players
  ---
  duration_ms: 15.189179
  ...
# Subtest: AT-44-09 shows a specific duplicate-player message that names the duplicate player
ok 45 - AT-44-09 shows a specific duplicate-player message that names the duplicate player
  ---
  duration_ms: 11.32436
  ...
# Subtest: AT-44-10 shows a specific powerup-blocked message with player and opponent details
ok 46 - AT-44-10 shows a specific powerup-blocked message with player and opponent details
  ---
  duration_ms: 15.456557
  ...
# Subtest: AT-05-01 joins a random match successfully with a single slot assignment and synchronized state readiness
ok 47 - AT-05-01 joins a random match successfully with a single slot assignment and synchronized state readiness
  ---
  duration_ms: 87.177756
  ...
# Subtest: AT-05-02 joins a private lobby successfully with synchronized placement state
ok 48 - AT-05-02 joins a private lobby successfully with synchronized placement state
  ---
  duration_ms: 17.805332
  ...
# Subtest: AT-05-03 rejects an invalid or expired lobby code with a clear rejected outcome
ok 49 - AT-05-03 rejects an invalid or expired lobby code with a clear rejected outcome
  ---
  duration_ms: 11.071312
  ...
# Subtest: AT-05-04 recovers from invalid code by retrying with a valid private lobby code
ok 50 - AT-05-04 recovers from invalid code by retrying with a valid private lobby code
  ---
  duration_ms: 16.12501
  ...
# Subtest: AT-05-05 rejects join attempts when the target lobby is full
ok 51 - AT-05-05 rejects join attempts when the target lobby is full
  ---
  duration_ms: 20.029464
  ...
# Subtest: AT-05-06 returns connection_failed when realtime setup cannot be completed during join
ok 52 - AT-05-06 returns connection_failed when realtime setup cannot be completed during join
  ---
  duration_ms: 14.734606
  ...
# Subtest: AT-05-07 succeeds on retry after an initial realtime connection failure
ok 53 - AT-05-07 succeeds on retry after an initial realtime connection failure
  ---
  duration_ms: 14.791535
  ...
# Subtest: AT-05-08 reports timeout when no suitable random match is found
ok 54 - AT-05-08 reports timeout when no suitable random match is found
  ---
  duration_ms: 11.031925
  ...
# Subtest: AT-05-09 supports continue-search retry by succeeding once a compatible random match appears
ok 55 - AT-05-09 supports continue-search retry by succeeding once a compatible random match appears
  ---
  duration_ms: 14.201329
  ...
# Subtest: AT-05-10 rejects late join attempts for in-progress matches that disallow late join
ok 56 - AT-05-10 rejects late join attempts for in-progress matches that disallow late join
  ---
  duration_ms: 30.361157
  ...
# Subtest: AT-15-01: successful powerup usage shows clear feedback, updates state, and records history
ok 57 - AT-15-01: successful powerup usage shows clear feedback, updates state, and records history
  ---
  duration_ms: 91.673807
  ...
# Subtest: AT-15-02: missed real-time feedback is restored via reconnect-time authoritative summary
ok 58 - AT-15-02: missed real-time feedback is restored via reconnect-time authoritative summary
  ---
  duration_ms: 16.728281
  ...
# Subtest: AT-15-03: partial-effect outcomes explicitly distinguish applied versus unapplied effects
ok 59 - AT-15-03: partial-effect outcomes explicitly distinguish applied versus unapplied effects
  ---
  duration_ms: 14.014238
  ...
# Subtest: AT-15-04: malformed or incomplete feedback payloads trigger fallback notice and authoritative refresh
ok 60 - AT-15-04: malformed or incomplete feedback payloads trigger fallback notice and authoritative refresh
  ---
  duration_ms: 22.808258
  ...
# Subtest: AT-13-01 activates a valid powerup and applies authoritative effect state
ok 61 - AT-13-01 activates a valid powerup and applies authoritative effect state
  ---
  duration_ms: 81.40838
  ...
# Subtest: AT-13-02 rejects activation when no uses remain
ok 62 - AT-13-02 rejects activation when no uses remain
  ---
  duration_ms: 16.026157
  ...
# Subtest: AT-13-03 rejects activation outside the timing window
ok 63 - AT-13-03 rejects activation outside the timing window
  ---
  duration_ms: 25.017591
  ...
# Subtest: AT-13-04 rejects invalid target submissions
ok 64 - AT-13-04 rejects invalid target submissions
  ---
  duration_ms: 28.747355
  ...
# Subtest: AT-13-05 reconnecting client receives latest authoritative snapshot after missing a live update
ok 65 - AT-13-05 reconnecting client receives latest authoritative snapshot after missing a live update
  ---
  duration_ms: 30.073545
  ...
# Subtest: AT-14-01 successful use applies effect and decrements inventory exactly once
ok 66 - AT-14-01 successful use applies effect and decrements inventory exactly once
  ---
  duration_ms: 85.031919
  ...
# Subtest: AT-14-02 rejects activation when powerup is exhausted
ok 67 - AT-14-02 rejects activation when powerup is exhausted
  ---
  duration_ms: 24.370903
  ...
# Subtest: AT-14-03 handles inventory update failure after effect application via rollback recovery
ok 68 - AT-14-03 handles inventory update failure after effect application via rollback recovery
  ---
  duration_ms: 18.635086
  ...
# Subtest: AT-14-04 apply-time validation failure does not consume powerup
ok 69 - AT-14-04 apply-time validation failure does not consume powerup
  ---
  duration_ms: 20.271084
  ...
# Subtest: AT-16-01: opponent powerup usage is broadcast and displayed to non-activating players
ok 70 - AT-16-01: opponent powerup usage is broadcast and displayed to non-activating players
  ---
  duration_ms: 82.188213
  ...
# Subtest: AT-16-02: temporarily disconnected receiver regains missed opponent usage on reconnect
ok 71 - AT-16-02: temporarily disconnected receiver regains missed opponent usage on reconnect
  ---
  duration_ms: 20.677314
  ...
# Subtest: AT-16-03: text fallback appears when rich rendering is unavailable for a receiving client
ok 72 - AT-16-03: text fallback appears when rich rendering is unavailable for a receiving client
  ---
  duration_ms: 15.808731
  ...
# Subtest: AT-16-04: no successful opponent usage event is emitted when activation is rejected
ok 73 - AT-16-04: no successful opponent usage event is emitted when activation is rejected
  ---
  duration_ms: 17.276019
  ...
# Subtest: AT-12-01 selects and saves a valid pre-match loadout that becomes the match-start assignment
ok 74 - AT-12-01 selects and saves a valid pre-match loadout that becomes the match-start assignment
  ---
  duration_ms: 73.950857
  ...
# Subtest: AT-12-02 blocks over-selection beyond the configured limit and keeps the prior valid count unchanged
ok 75 - AT-12-02 blocks over-selection beyond the configured limit and keeps the prior valid count unchanged
  ---
  duration_ms: 22.213266
  ...
# Subtest: AT-12-03 rejects mode-ineligible loadouts and identifies the invalid powerup before final save
ok 76 - AT-12-03 rejects mode-ineligible loadouts and identifies the invalid powerup before final save
  ---
  duration_ms: 15.058552
  ...
# Subtest: AT-12-04 handles transient save failure with retry semantics and no false confirmation
ok 77 - AT-12-04 handles transient save failure with retry semantics and no false confirmation
  ---
  duration_ms: 23.350645
  ...
# Subtest: AT-45-01 rejects duplicate submissions with clear messaging
ok 78 - AT-45-01 rejects duplicate submissions with clear messaging
  ---
  duration_ms: 111.72314
  ...
# Subtest: AT-45-02 accepts non-duplicate submissions and advances state
ok 79 - AT-45-02 accepts non-duplicate submissions and advances state
  ---
  duration_ms: 33.00276
  ...
# Subtest: AT-45-03 duplicate rejection leaves chain and current player unchanged
ok 80 - AT-45-03 duplicate rejection leaves chain and current player unchanged
  ---
  duration_ms: 27.682646
  ...
# Subtest: AT-45-04 duplicate rejection message is clear and actionable
ok 81 - AT-45-04 duplicate rejection message is clear and actionable
  ---
  duration_ms: 20.289009
  ...
# Subtest: AT-45-05 unavailable duplicate record fails closed with guidance
ok 82 - AT-45-05 unavailable duplicate record fails closed with guidance
  ---
  duration_ms: 13.211022
  ...
# Subtest: AT-45-06 cancels pending submissions without duplicate validation
ok 83 - AT-45-06 cancels pending submissions without duplicate validation
  ---
  duration_ms: 12.755888
  ...
# Subtest: AT-45-07 duplicate checking persists across multiple moves
ok 84 - AT-45-07 duplicate checking persists across multiple moves
  ---
  duration_ms: 20.551805
  ...
# Subtest: AT-04-01 returns a registered player snapshot with current ELO, win-loss, and recent games
ok 85 - AT-04-01 returns a registered player snapshot with current ELO, win-loss, and recent games
  ---
  duration_ms: 53.769851
  ...
# Subtest: AT-04-02 returns the limited guest snapshot payload
ok 86 - AT-04-02 returns the limited guest snapshot payload
  ---
  duration_ms: 12.390708
  ...
# Subtest: AT-04-03 and AT-04-04 keep the open snapshot stable and update it only on the next explicit request
ok 87 - AT-04-03 and AT-04-04 keep the open snapshot stable and update it only on the next explicit request
  ---
  duration_ms: 11.626666
  ...
# Subtest: AT-04-05 returns clear unavailable and invalid-session responses
ok 88 - AT-04-05 returns clear unavailable and invalid-session responses
  ---
  duration_ms: 16.800667
  ...
# Subtest: AT-04-06 returns partial data with explicit missing-field indicators for registered players
ok 89 - AT-04-06 returns partial data with explicit missing-field indicators for registered players
  ---
  duration_ms: 16.038984
  ...
# Subtest: AT-40 automated acceptance coverage
    # Subtest: AT-40-01 and AT-40-02 propagate ordered updates to connected players
    ok 1 - AT-40-01 and AT-40-02 propagate ordered updates to connected players
      ---
      duration_ms: 78.140236
      ...
    # Subtest: AT-40-03 and AT-40-04 resync to the current authoritative state
    ok 2 - AT-40-03 and AT-40-04 resync to the current authoritative state
      ---
      duration_ms: 20.076955
      ...
    # Subtest: AT-40-05 through AT-40-07 surface degraded/outage reliability and recovery data
    ok 3 - AT-40-05 through AT-40-07 surface degraded/outage reliability and recovery data
      ---
      duration_ms: 15.807293
      ...
    # Subtest: AT-40-10 through AT-40-14 preserve batching, conflict handling, and timer-loss boundaries
    ok 4 - AT-40-10 through AT-40-14 preserve batching, conflict handling, and timer-loss boundaries
      ---
      duration_ms: 25.306602
      ...
    1..4
ok 90 - AT-40 automated acceptance coverage
  ---
  duration_ms: 141.795593
  ...
# Subtest: AT-01-01 creates an account successfully with ELO and match-history tracking
ok 91 - AT-01-01 creates an account successfully with ELO and match-history tracking
  ---
  duration_ms: 93.010571
  ...
# Subtest: AT-01-02 rejects missing required fields
ok 92 - AT-01-02 rejects missing required fields
  ---
  duration_ms: 14.790627
  ...
# Subtest: AT-01-03 rejects invalid field formats
ok 93 - AT-01-03 rejects invalid field formats
  ---
  duration_ms: 20.37801
  ...
# Subtest: AT-01-04 allows correction and successful resubmission after validation failure
ok 94 - AT-01-04 allows correction and successful resubmission after validation failure
  ---
  duration_ms: 23.830884
  ...
# Subtest: AT-01-05 rejects duplicate username or email values
ok 95 - AT-01-05 rejects duplicate username or email values
  ---
  duration_ms: 15.778111
  ...
# Subtest: AT-01-06 preserves no partial account when creation fails
ok 96 - AT-01-06 preserves no partial account when creation fails
  ---
  duration_ms: 12.69639
  ...
# Subtest: AT-01-07 succeeds after retry once a transient system error is resolved
ok 97 - AT-01-07 succeeds after retry once a transient system error is resolved
  ---
  duration_ms: 12.558928
  ...
# Subtest: AT-01 throttle behavior exposes explicit retry timing during repeated failures
ok 98 - AT-01 throttle behavior exposes explicit retry timing during repeated failures
  ---
  duration_ms: 24.112229
  ...
# Subtest: AT-11-01 validates and commits a valid teammate exactly once
ok 99 - AT-11-01 validates and commits a valid teammate exactly once
  ---
  duration_ms: 120.186204
  ...
# Subtest: AT-11-02 rejects invalid teammate relationships without changing chain state
ok 100 - AT-11-02 rejects invalid teammate relationships without changing chain state
  ---
  duration_ms: 18.588805
  ...
# Subtest: AT-11-03 requires disambiguation before teammate validation proceeds
ok 101 - AT-11-03 requires disambiguation before teammate validation proceeds
  ---
  duration_ms: 17.120291
  ...
# Subtest: AT-11-04 returns validation unavailable when the dataset query fails
ok 102 - AT-11-04 returns validation unavailable when the dataset query fails
  ---
  duration_ms: 19.859916
  ...
# Subtest: AT-11-05 rejects teammates that only overlap in an unsupported league
ok 103 - AT-11-05 rejects teammates that only overlap in an unsupported league
  ---
  duration_ms: 14.710174
  ...
# Subtest: AT-11-06 rate limits rapid repeated submissions and logs suspicious activity
ok 104 - AT-11-06 rate limits rapid repeated submissions and logs suspicious activity
  ---
  duration_ms: 19.668209
  ...
# Subtest: AT-11-07 validation stays deterministic across identical isolated runs
ok 105 - AT-11-07 validation stays deterministic across identical isolated runs
  ---
  duration_ms: 54.733377
  ...
# Subtest: AT-11-08 failures do not publish chain-update broadcasts or mutate match chain state
ok 106 - AT-11-08 failures do not publish chain-update broadcasts or mutate match chain state
  ---
  duration_ms: 17.393047
  ...
# Subtest: AT-07-01 allows multiple invalid guesses without elimination
ok 107 - AT-07-01 allows multiple invalid guesses without elimination
  ---
  duration_ms: 141.253703
  ...
# Subtest: AT-07-02 accepts valid guess before timer expiry and advances turn
ok 108 - AT-07-02 accepts valid guess before timer expiry and advances turn
  ---
  duration_ms: 32.657563
  ...
# Subtest: AT-07-03 shows validating indicator during slow validation while timer keeps running
ok 109 - AT-07-03 shows validating indicator during slow validation while timer keeps running
  ---
  duration_ms: 674.493119
  ...
# Subtest: AT-07-04 applies rate limiting on rapid submissions and recovers after cooldown
ok 110 - AT-07-04 applies rate limiting on rapid submissions and recovers after cooldown
  ---
  duration_ms: 91.035644
  ...
# Subtest: AT-07-05 uses compact warning for repeated identical invalid submissions
ok 111 - AT-07-05 uses compact warning for repeated identical invalid submissions
  ---
  duration_ms: 46.870878
  ...
# Subtest: AT-07-06 resolves near-expiry submissions by server timestamp ordering
ok 112 - AT-07-06 resolves near-expiry submissions by server timestamp ordering
  ---
  duration_ms: 48.598193
  ...
# Subtest: AT-08-01 displays the active player indicator and countdown timer for all participants
ok 113 - AT-08-01 displays the active player indicator and countdown timer for all participants
  ---
  duration_ms: 74.840038
  ...
# Subtest: AT-08-02 advances turn state in realtime and updates all clients consistently
ok 114 - AT-08-02 advances turn state in realtime and updates all clients consistently
  ---
  duration_ms: 54.033986
  ...
# Subtest: AT-08-03 synchronizes reconnecting participants to the authoritative turn snapshot
ok 115 - AT-08-03 synchronizes reconnecting participants to the authoritative turn snapshot
  ---
  duration_ms: 18.359504
  ...
# Subtest: AT-08-04 replaces stale local state through resynchronization after missed updates
ok 116 - AT-08-04 replaces stale local state through resynchronization after missed updates
  ---
  duration_ms: 24.536037
  ...
# Subtest: AT-08-05 reflects paused turn policy messaging when disconnects block advancement
ok 117 - AT-08-05 reflects paused turn policy messaging when disconnects block advancement
  ---
  duration_ms: 29.121339
  ...
# Subtest: AT-08-06 allows spectator visibility of turn state while blocking gameplay interaction
ok 118 - AT-08-06 allows spectator visibility of turn state while blocking gameplay interaction
  ---
  duration_ms: 13.813438
  ...
# Subtest: AT-06-01 submit valid teammate successfully
ok 119 - AT-06-01 submit valid teammate successfully
  ---
  duration_ms: 113.619265
  ...
# Subtest: AT-06-02 reject ambiguous name until disambiguation is selected
ok 120 - AT-06-02 reject ambiguous name until disambiguation is selected
  ---
  duration_ms: 27.941724
  ...
# Subtest: AT-06-03 reject invalid input format and keep player on turn
ok 121 - AT-06-03 reject invalid input format and keep player on turn
  ---
  duration_ms: 15.214069
  ...
# Subtest: AT-06-04 reject non-teammate submission
ok 122 - AT-06-04 reject non-teammate submission
  ---
  duration_ms: 20.992791
  ...
# Subtest: AT-06-05 reject duplicate player with prior chain reference
ok 123 - AT-06-05 reject duplicate player with prior chain reference
  ---
  duration_ms: 18.899185
  ...
# Subtest: AT-06-06 block submissions when validation service is unavailable
ok 124 - AT-06-06 block submissions when validation service is unavailable
  ---
  duration_ms: 12.764822
  ...
# Subtest: AT-06-07 skip disconnected next players on turn advance
ok 125 - AT-06-07 skip disconnected next players on turn advance
  ---
  duration_ms: 14.12189
  ...
# Subtest: AT-10-01 applies timeout loss at expiry, records result, broadcasts outcome, and blocks further submissions
ok 126 - AT-10-01 applies timeout loss at expiry, records result, broadcasts outcome, and blocks further submissions
  ---
  duration_ms: 111.889093
  ...
# Subtest: AT-10-02 accepts valid submissions received before authoritative expiry
ok 127 - AT-10-02 accepts valid submissions received before authoritative expiry
  ---
  duration_ms: 46.907074
  ...
# Subtest: AT-10-03 rejects valid submissions after expiry and enforces exactly one timeout state transition
ok 128 - AT-10-03 rejects valid submissions after expiry and enforces exactly one timeout state transition
  ---
  duration_ms: 16.098305
  ...
# Subtest: AT-10-04 enforces server-authoritative timeout when client timer is desynchronized and supports resync
ok 129 - AT-10-04 enforces server-authoritative timeout when client timer is desynchronized and supports resync
  ---
  duration_ms: 22.695071
  ...
# Subtest: AT-10-05 applies timeout while active player is disconnected and blocks retroactive submissions after reconnect
ok 130 - AT-10-05 applies timeout while active player is disconnected and blocks retroactive submissions after reconnect
  ---
  duration_ms: 17.152555
  ...
# Subtest: AT-10-06 ends the match and declares a winner when timeout leaves one active participant
ok 131 - AT-10-06 ends the match and declares a winner when timeout leaves one active participant
  ---
  duration_ms: 20.690528
  ...
# Subtest: AT-10-07 ignores duplicate timeout events and keeps a single terminal timeout resolution
ok 132 - AT-10-07 ignores duplicate timeout events and keeps a single terminal timeout resolution
  ---
  duration_ms: 13.004426
  ...
# Subtest: invalid credentials return 401 with remaining-attempt metadata
ok 133 - invalid credentials return 401 with remaining-attempt metadata
  ---
  duration_ms: 71.349915
  ...
# Subtest: accounts return 423 with lockout timing once the threshold is reached
ok 134 - accounts return 423 with lockout timing once the threshold is reached
  ---
  duration_ms: 75.239972
  ...
# Subtest: POST /api/auth/login returns the documented success payload and remember-me token
ok 135 - POST /api/auth/login returns the documented success payload and remember-me token
  ---
  duration_ms: 64.562081
  ...
# Subtest: POST /api/auth/login rotates remember-me tokens on automatic sign-in
ok 136 - POST /api/auth/login rotates remember-me tokens on automatic sign-in
  ---
  duration_ms: 15.193146
  ...
# Subtest: POST /api/auth/logout terminates the active session with a 204 response
ok 137 - POST /api/auth/logout terminates the active session with a 204 response
  ---
  duration_ms: 66.899999
  ...
# Subtest: POST /api/auth/mfa/setup returns a pending TOTP setup payload
ok 138 - POST /api/auth/mfa/setup returns a pending TOTP setup payload
  ---
  duration_ms: 149.555746
  ...
# Subtest: MFA-enabled accounts return 202 and complete login after a valid one-time code
ok 139 - MFA-enabled accounts return 202 and complete login after a valid one-time code
  ---
  duration_ms: 80.47474
  ...
# Subtest: invalid MFA codes remain retryable until the challenge limit is reached
ok 140 - invalid MFA codes remain retryable until the challenge limit is reached
  ---
  duration_ms: 25.729731
  ...
# Subtest: auth observability logs capture event types while redacting secrets
ok 141 - auth observability logs capture event types while redacting secrets
  ---
  duration_ms: 107.528383
  ...
# Subtest: profile-unavailable responses include required field groups and retry guidance
ok 142 - profile-unavailable responses include required field groups and retry guidance
  ---
  duration_ms: 142.507803
  ...
# Subtest: invalid remember-me tokens return a deterministic re-authentication contract
ok 143 - invalid remember-me tokens return a deterministic re-authentication contract
  ---
  duration_ms: 71.993789
  ...
# Subtest: logout invalidates remember-me tokens for subsequent automatic sign-in attempts
ok 144 - logout invalidates remember-me tokens for subsequent automatic sign-in attempts
  ---
  duration_ms: 19.57108
  ...
# Subtest: protected gameplay routes deny unauthenticated, guest, and admin access while allowing registered_user
ok 145 - protected gameplay routes deny unauthenticated, guest, and admin access while allowing registered_user
  ---
  duration_ms: 61.272764
  ...
# Subtest: protected gameplay routes return distinct validity errors for terminated, revoked, and superseded sessions
ok 146 - protected gameplay routes return distinct validity errors for terminated, revoked, and superseded sessions
  ---
  duration_ms: 62.358781
  ...
# Subtest: chain.updated event payload includes required fields from authoritative snapshot
ok 147 - chain.updated event payload includes required fields from authoritative snapshot
  ---
  duration_ms: 112.454484
  ...
# Subtest: chain resync lifecycle events include required reason and error fields
ok 148 - chain resync lifecycle events include required reason and error fields
  ---
  duration_ms: 12.782919
  ...
# Subtest: chain snapshot response includes required contract fields
ok 149 - chain snapshot response includes required contract fields
  ---
  duration_ms: 111.07528
  ...
# Subtest: chain snapshot endpoint enforces unauthorized, forbidden, and not-found contracts
ok 150 - chain snapshot endpoint enforces unauthorized, forbidden, and not-found contracts
  ---
  duration_ms: 15.996111
  ...
# Subtest: backend_service callers can inspect the active dataset for new and active match contexts
ok 151 - backend_service callers can inspect the active dataset for new and active match contexts
  ---
  duration_ms: 80.554775
  ...
# Subtest: invalid dataset-selection queries and unprivileged callers receive explicit contract errors
ok 152 - invalid dataset-selection queries and unprivileged callers receive explicit contract errors
  ---
  duration_ms: 15.230055
  ...
# Subtest: failed fetch status exposes fallback visibility and alert state
ok 153 - failed fetch status exposes fallback visibility and alert state
  ---
  duration_ms: 70.890445
  ...
# Subtest: unknown refresh runs return 404, backend_service calls need the internal secret, and unprivileged callers are rejected
ok 154 - unknown refresh runs return 404, backend_service calls need the internal secret, and unprivileged callers are rejected
  ---
  duration_ms: 15.859255
  ...
# Subtest: scheduled refresh start returns 202 Accepted and status exposes the published-run contract
ok 155 - scheduled refresh start returns 202 Accepted and status exposes the published-run contract
  ---
  duration_ms: 78.98035
  ...
# Subtest: manual recovery requests are accepted for backend_service callers and validated for cutoff mismatches
ok 156 - manual recovery requests are accepted for backend_service callers and validated for cutoff mismatches
  ---
  duration_ms: 15.452128
  ...
# Subtest: scheduled trigger rejects duplicate slot starts with a conflict response
ok 157 - scheduled trigger rejects duplicate slot starts with a conflict response
  ---
  duration_ms: 15.186594
  ...
# Subtest: dataset-refresh contract suite is discoverable
ok 158 - dataset-refresh contract suite is discoverable
  ---
  duration_ms: 1.978535
  ...
# Subtest: direct-message moderation contract exposes blocked-send audit metadata to admins only
ok 159 - direct-message moderation contract exposes blocked-send audit metadata to admins only
  ---
  duration_ms: 87.374838
  ...
# Subtest: direct-message realtime contract emits online delivery, pending-delivery, hidden-thread, and dedupe-safe payloads
ok 160 - direct-message realtime contract emits online delivery, pending-delivery, hidden-thread, and dedupe-safe payloads
  ---
  duration_ms: 97.356799
  ...
# Subtest: direct-message send contract returns the accepted message, duplicate metadata, and rate-limit headers
ok 161 - direct-message send contract returns the accepted message, duplicate metadata, and rate-limit headers
  ---
  duration_ms: 105.785463
  ...
# Subtest: direct-message send contract returns validation failures without storing a message
ok 162 - direct-message send contract returns validation failures without storing a message
  ---
  duration_ms: 16.601083
  ...
# Subtest: direct-message thread contract loads an eligible friend thread and supports local hide plus reopen
ok 163 - direct-message thread contract loads an eligible friend thread and supports local hide plus reopen
  ---
  duration_ms: 83.077995
  ...
# Subtest: direct-message thread contract rejects unauthenticated and non-friend thread access
ok 164 - direct-message thread contract rejects unauthenticated and non-friend thread access
  ---
  duration_ms: 12.798171
  ...
# Subtest: friends list returns the documented summary payload shape
ok 165 - friends list returns the documented summary payload shape
  ---
  duration_ms: 77.614454
  ...
# Subtest: friends list rejects non-registered sessions
ok 166 - friends list rejects non-registered sessions
  ---
  duration_ms: 22.903604
  ...
# Subtest: friends realtime events publish for create, accept, decline, and expiry transitions
ok 167 - friends realtime events publish for create, accept, decline, and expiry transitions
  ---
  duration_ms: 171.649041
  ...
# Subtest: friend removal returns the documented removal payload shape
ok 168 - friend removal returns the documented removal payload shape
  ---
  duration_ms: 103.710803
  ...
# Subtest: friend request create returns the documented request payload and replays idempotent retries
ok 169 - friend request create returns the documented request payload and replays idempotent retries
  ---
  duration_ms: 87.376412
  ...
# Subtest: friend request accept returns the documented friendship payload shape
ok 170 - friend request accept returns the documented friendship payload shape
  ---
  duration_ms: 90.482706
  ...
# Subtest: friend request decline returns the documented request payload shape
ok 171 - friend request decline returns the documented request payload shape
  ---
  duration_ms: 14.502884
  ...
# Subtest: friend search returns the documented result payload shape
ok 172 - friend search returns the documented result payload shape
  ---
  duration_ms: 74.81117
  ...
# Subtest: DELETE /api/guest/sessions/:guestSessionId returns 204 on success
ok 173 - DELETE /api/guest/sessions/:guestSessionId returns 204 on success
  ---
  duration_ms: 72.542579
  ...
# Subtest: terminated guest sessions cannot be reused for gameplay access
ok 174 - terminated guest sessions cannot be reused for gameplay access
  ---
  duration_ms: 17.415115
  ...
# Subtest: guest-session endpoints reject non-guest callers and mismatched guest credentials
ok 175 - guest-session endpoints reject non-guest callers and mismatched guest credentials
  ---
  duration_ms: 68.477167
  ...
# Subtest: cooldown responses always include retryAfterSeconds for guest-session creation attempts
ok 176 - cooldown responses always include retryAfterSeconds for guest-session creation attempts
  ---
  duration_ms: 15.723293
  ...
# Subtest: POST /api/guest/sessions/:guestSessionId/retry-start returns 200 on retry success
ok 177 - POST /api/guest/sessions/:guestSessionId/retry-start returns 200 on retry success
  ---
  duration_ms: 70.489741
  ...
# Subtest: POST /api/guest/sessions/:guestSessionId/retry-start returns 503 when the single retry fails
ok 178 - POST /api/guest/sessions/:guestSessionId/retry-start returns 503 when the single retry fails
  ---
  duration_ms: 13.748575
  ...
# Subtest: POST /api/guest/sessions/:guestSessionId/retry-start returns 410 after session termination or expiry
ok 179 - POST /api/guest/sessions/:guestSessionId/retry-start returns 410 after session termination or expiry
  ---
  duration_ms: 17.675677
  ...
# Subtest: POST /api/guest/sessions returns the documented 201 success payload
ok 180 - POST /api/guest/sessions returns the documented 201 success payload
  ---
  duration_ms: 84.466351
  ...
# Subtest: POST /api/guest/sessions returns the documented creation failure payload
ok 181 - POST /api/guest/sessions returns the documented creation failure payload
  ---
  duration_ms: 14.586391
  ...
# Subtest: POST /api/guest/sessions returns 429 with retryAfterSeconds when cooldown activates
ok 182 - POST /api/guest/sessions returns 429 with retryAfterSeconds when cooldown activates
  ---
  duration_ms: 14.79144
  ...
# Subtest: POST /api/guest/sessions returns the documented safe-retry state after initial start failure
ok 183 - POST /api/guest/sessions returns the documented safe-retry state after initial start failure
  ---
  duration_ms: 28.764271
  ...
# Subtest: join-match returns an accepted payload for random join requests
ok 184 - join-match returns an accepted payload for random join requests
  ---
  duration_ms: 84.338926
  ...
# Subtest: join-match returns a 400 rejected payload for invalid private lobby codes
ok 185 - join-match returns a 400 rejected payload for invalid private lobby codes
  ---
  duration_ms: 16.623682
  ...
# Subtest: join-match returns a 409 rejected payload when a target lobby is full
ok 186 - join-match returns a 409 rejected payload when a target lobby is full
  ---
  duration_ms: 20.331737
  ...
# Subtest: lobby-chat HTTP contract returns history, delivered messages, duplicate suppression, and rate-limit metadata
ok 187 - lobby-chat HTTP contract returns history, delivered messages, duplicate suppression, and rate-limit metadata
  ---
  duration_ms: 95.603668
  ...
# Subtest: lobby-chat HTTP contract rejects unauthenticated and banned history requests and returns structured validation failures
ok 188 - lobby-chat HTTP contract rejects unauthenticated and banned history requests and returns structured validation failures
  ---
  duration_ms: 17.255624
  ...
# Subtest: lobby-chat realtime publisher emits message, history, duplicate, error, and locked payloads
ok 189 - lobby-chat realtime publisher emits message, history, duplicate, error, and locked payloads
  ---
  duration_ms: 69.498735
  ...
# Subtest: lobby invite accept returns the documented join payload shape
ok 190 - lobby invite accept returns the documented join payload shape
  ---
  duration_ms: 99.922882
  ...
# Subtest: lobby invite create returns the documented invite payload shape
ok 191 - lobby invite create returns the documented invite payload shape
  ---
  duration_ms: 87.320115
  ...
# Subtest: lobby invite realtime publisher emits sent, delivered, and accepted payloads
ok 192 - lobby invite realtime publisher emits sent, delivered, and accepted payloads
  ---
  duration_ms: 130.071927
  ...
# Subtest: lobby invite realtime publisher emits join_failed payloads for retryable realtime failures
ok 193 - lobby invite realtime publisher emits join_failed payloads for retryable realtime failures
  ---
  duration_ms: 43.674801
  ...
# Subtest: POST /api/matches/:matchId/powerups/activations finalizes consumed outcomes and GET inventory reflects the decrement
ok 194 - POST /api/matches/:matchId/powerups/activations finalizes consumed outcomes and GET inventory reflects the decrement
  ---
  duration_ms: 139.457219
  ...
# Subtest: powerup routes deny admin, non-participant, inactive-session, and unauthenticated access
ok 195 - powerup routes deny admin, non-participant, inactive-session, and unauthenticated access
  ---
  duration_ms: 33.959962
  ...
# Subtest: powerup routes accept canonical participant ids and reject spoofed participant headers
ok 196 - powerup routes accept canonical participant ids and reject spoofed participant headers
  ---
  duration_ms: 46.834767
  ...
# Subtest: powerup bootstrap maps private-lobby selected loadout ids into in-match powerup availability
ok 197 - powerup bootstrap maps private-lobby selected loadout ids into in-match powerup availability
  ---
  duration_ms: 29.926678
  ...
# Subtest: activation returns rejected_no_uses when the selected powerup is exhausted and inventory remains unchanged
ok 198 - activation returns rejected_no_uses when the selected powerup is exhausted and inventory remains unchanged
  ---
  duration_ms: 97.934561
  ...
# Subtest: activation returns rejected_apply_validation when apply-time validation fails and inventory remains unchanged
ok 199 - activation returns rejected_apply_validation when apply-time validation fails and inventory remains unchanged
  ---
  duration_ms: 26.846114
  ...
# Subtest: rolled_back_after_failure response includes unchanged inventory and emits rollback realtime payload
ok 200 - rolled_back_after_failure response includes unchanged inventory and emits rollback realtime payload
  ---
  duration_ms: 87.979278
  ...
# Subtest: duplicate activationRequestId replay reuses the original consumed outcome without a second decrement
ok 201 - duplicate activationRequestId replay reuses the original consumed outcome without a second decrement
  ---
  duration_ms: 21.141626
  ...
# Subtest: GET /api/matchmaking/operational-summary returns quality and operational fields for admins
ok 202 - GET /api/matchmaking/operational-summary returns quality and operational fields for admins
  ---
  duration_ms: 77.16818
  ...
# Subtest: GET /api/matchmaking/policy-profile returns the documented policy profile for admins
ok 203 - GET /api/matchmaking/policy-profile returns the documented policy profile for admins
  ---
  duration_ms: 64.563569
  ...
# Subtest: GET /api/matchmaking/requests/:requestId returns lifecycle fields for queued requests
ok 204 - GET /api/matchmaking/requests/:requestId returns lifecycle fields for queued requests
  ---
  duration_ms: 85.724067
  ...
# Subtest: GET /api/matchmaking/requests/:requestId returns match metadata and permits admin reads
ok 205 - GET /api/matchmaking/requests/:requestId returns match metadata and permits admin reads
  ---
  duration_ms: 22.471674
  ...
# Subtest: POST /api/matchmaking/requests returns the canonical active request for a duplicate submission
ok 206 - POST /api/matchmaking/requests returns the canonical active request for a duplicate submission
  ---
  duration_ms: 73.429955
  ...
# Subtest: POST /api/matchmaking/requests accepts guest-user sessions
ok 207 - POST /api/matchmaking/requests accepts guest-user sessions
  ---
  duration_ms: 15.323893
  ...
# Subtest: POST /api/matchmaking/requests returns the documented outage payload when matchmaking is unavailable
ok 208 - POST /api/matchmaking/requests returns the documented outage payload when matchmaking is unavailable
  ---
  duration_ms: 24.984441
  ...
# Subtest: POST /api/matchmaking/requests/:requestId/retry accepts eligible outage requests
ok 209 - POST /api/matchmaking/requests/:requestId/retry accepts eligible outage requests
  ---
  duration_ms: 81.881308
  ...
# Subtest: POST /api/matchmaking/requests/:requestId/retry returns 410 after the retry window closes
ok 210 - POST /api/matchmaking/requests/:requestId/retry returns 410 after the retry window closes
  ---
  duration_ms: 26.913497
  ...
# Subtest: non-admin callers cannot read admin-only matchmaking endpoints
ok 211 - non-admin callers cannot read admin-only matchmaking endpoints
  ---
  duration_ms: 65.619326
  ...
# Subtest: players cannot read another player request status
ok 212 - players cannot read another player request status
  ---
  duration_ms: 34.384303
  ...
# Subtest: service recovery publishes retry-prompt events with the required payload fields
ok 213 - service recovery publishes retry-prompt events with the required payload fields
  ---
  duration_ms: 76.109015
  ...
# Subtest: capacity-controlled throttling returns the documented response schema
ok 214 - capacity-controlled throttling returns the documented response schema
  ---
  duration_ms: 99.935717
  ...
# Subtest: batch status reports isolated identity conflicts while unaffected relationships remain queryable
ok 215 - batch status reports isolated identity conflicts while unaffected relationships remain queryable
  ---
  duration_ms: 105.278859
  ...
# Subtest: batch submission accepts valid records and exposes validation-safe query results once query-ready
ok 216 - batch submission accepts valid records and exposes validation-safe query results once query-ready
  ---
  duration_ms: 91.197101
  ...
# Subtest: failed relationship writes stay operator-visible and can be retried to completion
ok 217 - failed relationship writes stay operator-visible and can be retried to completion
  ---
  duration_ms: 82.25069
  ...
# Subtest: lagged batches expose last-query-ready status until indexing catch-up completes
ok 218 - lagged batches expose last-query-ready status until indexing catch-up completes
  ---
  duration_ms: 18.570888
  ...
# Subtest: GET /api/matches/:matchId/pre-match/powerups returns participant-scoped selection state for registered and guest actors
ok 219 - GET /api/matches/:matchId/pre-match/powerups returns participant-scoped selection state for registered and guest actors
  ---
  duration_ms: 63.755466
  ...
# Subtest: PUT /api/matches/:matchId/pre-match/powerups/loadout confirms valid, intentional-empty, and replacement saves
ok 220 - PUT /api/matches/:matchId/pre-match/powerups/loadout confirms valid, intentional-empty, and replacement saves
  ---
  duration_ms: 38.833902
  ...
# Subtest: pre-match powerup routes deny admin, non-participant, inactive-session, and unauthenticated access
ok 221 - pre-match powerup routes deny admin, non-participant, inactive-session, and unauthenticated access
  ---
  duration_ms: 13.09438
  ...
# Subtest: PUT loadout returns over_limit when the candidate selection exceeds the configured limit
ok 222 - PUT loadout returns over_limit when the candidate selection exceeds the configured limit
  ---
  duration_ms: 113.130001
  ...
# Subtest: PUT loadout returns contains_mode_ineligible when validation detects unavailable powerups at confirmation time
ok 223 - PUT loadout returns contains_mode_ineligible when validation detects unavailable powerups at confirmation time
  ---
  duration_ms: 21.550892
  ...
# Subtest: GET and PUT return selection-data-unavailable semantics when current option data is unavailable
ok 224 - GET and PUT return selection-data-unavailable semantics when current option data is unavailable
  ---
  duration_ms: 13.582797
  ...
# Subtest: PUT loadout returns manual_retry_required after one automatic retry when transient persistence failure remains unresolved
ok 225 - PUT loadout returns manual_retry_required after one automatic retry when transient persistence failure remains unresolved
  ---
  duration_ms: 108.448837
  ...
# Subtest: PUT loadout returns setup_window_locked when setup is no longer open for save/retry
ok 226 - PUT loadout returns setup_window_locked when setup is no longer open for save/retry
  ---
  duration_ms: 21.654795
  ...
# Subtest: private-lobby close returns 204 with an empty body
ok 227 - private-lobby close returns 204 with an empty body
  ---
  duration_ms: 97.593283
  ...
# Subtest: private-lobby connect returns the documented active-lobby payload
ok 228 - private-lobby connect returns the documented active-lobby payload
  ---
  duration_ms: 95.370838
  ...
# Subtest: private-lobby creation returns the documented invite-only payload shape
ok 229 - private-lobby creation returns the documented invite-only payload shape
  ---
  duration_ms: 75.419241
  ...
# Subtest: private-lobby realtime events follow the documented payload contracts
ok 230 - private-lobby realtime events follow the documented payload contracts
  ---
  duration_ms: 80.922006
  ...
# Subtest: invite regeneration returns the documented replacement invite payload
ok 231 - invite regeneration returns the documented replacement invite payload
  ---
  duration_ms: 133.594586
  ...
# Subtest: private-lobby invite join returns the documented lobby snapshot payload
ok 232 - private-lobby invite join returns the documented lobby snapshot payload
  ---
  duration_ms: 126.537531
  ...
# Subtest: private-lobby loadout allows duplicate powerups, enforces slot limit, and locks after match start
ok 233 - private-lobby loadout allows duplicate powerups, enforces slot limit, and locks after match start
  ---
  duration_ms: 116.656183
  ...
# Subtest: participant removal returns 204 with an empty body after host moderation
ok 234 - participant removal returns 204 with an empty body after host moderation
  ---
  duration_ms: 75.191359
  ...
# Subtest: private-lobby start-match returns a started lobby payload for the host
ok 235 - private-lobby start-match returns a started lobby payload for the host
  ---
  duration_ms: 82.398758
  ...
# Subtest: private-lobby state returns the latest roster snapshot for the host participant
ok 236 - private-lobby state returns the latest roster snapshot for the host participant
  ---
  duration_ms: 79.733895
  ...
# Subtest: registered profile summary and history follow the documented success contract
ok 237 - registered profile summary and history follow the documented success contract
  ---
  duration_ms: 88.827021
  ...
# Subtest: guest profile summary succeeds while guest full-history requests are forbidden
ok 238 - guest profile summary succeeds while guest full-history requests are forbidden
  ---
  duration_ms: 34.104284
  ...
# Subtest: partial, unavailable, invalid-session, and post-expiry refresh responses match the documented contract
ok 239 - partial, unavailable, invalid-session, and post-expiry refresh responses match the documented contract
  ---
  duration_ms: 41.147039
  ...
# Subtest: public-lobby create returns an assignment payload and makes the lobby discoverable to future joins
ok 240 - public-lobby create returns an assignment payload and makes the lobby discoverable to future joins
  ---
  duration_ms: 84.061548
  ...
# Subtest: public-lobby state returns the latest participant list for an assigned player and validates participant identity
ok 241 - public-lobby state returns the latest participant list for an assigned player and validates participant identity
  ---
  duration_ms: 21.887563
  ...
# Subtest: public-lobby participants can leave their assigned lobby and release capacity for the remaining players
ok 242 - public-lobby participants can leave their assigned lobby and release capacity for the remaining players
  ---
  duration_ms: 24.583817
  ...
# Subtest: public-lobby create returns the documented error payload when creation fails unexpectedly
ok 243 - public-lobby create returns the documented error payload when creation fails unexpectedly
  ---
  duration_ms: 12.082204
  ...
# Subtest: public-lobby join returns the documented assignment payload for a compatible lobby
ok 244 - public-lobby join returns the documented assignment payload for a compatible lobby
  ---
  duration_ms: 105.662978
  ...
# Subtest: public-lobby join returns the documented no-lobby payload when matchmaking has no compatible lobby
ok 245 - public-lobby join returns the documented no-lobby payload when matchmaking has no compatible lobby
  ---
  duration_ms: 20.372248
  ...
# Subtest: public-lobby join publishes assigned and state-sync events with the documented payload shape
ok 246 - public-lobby join publishes assigned and state-sync events with the documented payload shape
  ---
  duration_ms: 122.964623
  ...
# Subtest: public-lobby join publishes documented no-lobby and connection-failed events for retry flows
ok 247 - public-lobby join publishes documented no-lobby and connection-failed events for retry flows
  ---
  duration_ms: 36.476876
  ...
# Subtest: successful join publishes match.join.accepted followed by match.state.sync
ok 248 - successful join publishes match.join.accepted followed by match.state.sync
  ---
  duration_ms: 131.843604
  ...
# Subtest: rejected join publishes match.join.rejected with reason and message
ok 249 - rejected join publishes match.join.rejected with reason and message
  ---
  duration_ms: 24.839939
  ...
# Subtest: creation failures return a 503 ACCOUNT_CREATION_FAILED response
ok 250 - creation failures return a 503 ACCOUNT_CREATION_FAILED response
  ---
  duration_ms: 131.710063
  ...
# Subtest: identical registration replays return 200 with the original account outcome
ok 251 - identical registration replays return 200 with the original account outcome
  ---
  duration_ms: 120.336047
  ...
# Subtest: POST /api/players/register returns the documented 201 success payload
ok 252 - POST /api/players/register returns the documented 201 success payload
  ---
  duration_ms: 72.641174
  ...
# Subtest: the fifth failed submission triggers a 429 response with retry guidance
ok 253 - the fifth failed submission triggers a 429 response with retry guidance
  ---
  duration_ms: 74.601863
  ...
# Subtest: validation payloads classify each failure into a stable category
ok 254 - validation payloads classify each failure into a stable category
  ---
  duration_ms: 83.059244
  ...
# Subtest: validation failures return field-specific details with 400 and 409 responses
ok 255 - validation failures return field-specific details with 400 and 409 responses
  ---
  duration_ms: 83.937059
  ...
# Subtest: spectate invite accept returns the documented spectator join payload shape
ok 256 - spectate invite accept returns the documented spectator join payload shape
  ---
  duration_ms: 90.342441
  ...
# Subtest: spectate invite create returns the documented invite payload shape
ok 257 - spectate invite create returns the documented invite payload shape
  ---
  duration_ms: 82.175053
  ...
# Subtest: spectate invite realtime publisher emits sent and accepted payloads
ok 258 - spectate invite realtime publisher emits sent and accepted payloads
  ---
  duration_ms: 115.897798
  ...
# Subtest: spectate invite realtime publisher emits join_failed payloads for retryable realtime failures
ok 259 - spectate invite realtime publisher emits join_failed payloads for retryable realtime failures
  ---
  duration_ms: 38.319081
  ...
# Subtest: timeout realtime contract publishes timer.resync and timeout.resolved payloads with deterministic shape
ok 260 - timeout realtime contract publishes timer.resync and timeout.resolved payloads with deterministic shape
  ---
  duration_ms: 88.723513
  ...
# Subtest: POST /api/matches/:matchId/timeout returns timeout result payload with required contract fields
ok 261 - POST /api/matches/:matchId/timeout returns timeout result payload with required contract fields
  ---
  duration_ms: 92.649384
  ...
# Subtest: POST /api/matches/:matchId/timeout returns 409 while the authoritative timer is still running
ok 262 - POST /api/matches/:matchId/timeout returns 409 while the authoritative timer is still running
  ---
  duration_ms: 18.388662
  ...
# Subtest: resolve-ambiguity endpoint accepts candidate selection and finalizes submission
ok 263 - resolve-ambiguity endpoint accepts candidate selection and finalizes submission
  ---
  duration_ms: 144.808519
  ...
# Subtest: resolve-ambiguity endpoint rejects empty candidate identifiers
ok 264 - resolve-ambiguity endpoint rejects empty candidate identifiers
  ---
  duration_ms: 16.819721
  ...
# Subtest: turn guess realtime events include accepted, rejected, pending, rate-limited, and timer tick payloads
ok 265 - turn guess realtime events include accepted, rejected, pending, rate-limited, and timer tick payloads
  ---
  duration_ms: 890.88415
  ...
# Subtest: guess endpoint returns accepted/rejected payloads with required contract fields
ok 266 - guess endpoint returns accepted/rejected payloads with required contract fields
  ---
  duration_ms: 129.793369
  ...
# Subtest: guess endpoint returns 429 rate-limit payload with cooldown metadata
ok 267 - guess endpoint returns 429 rate-limit payload with cooldown metadata
  ---
  duration_ms: 21.231204
  ...
# Subtest: guess endpoint enforces inputText requirement
ok 268 - guess endpoint enforces inputText requirement
  ---
  duration_ms: 18.251581
  ...
# Subtest: accepted submissions publish validation, turn state, and turn advance realtime events
ok 269 - accepted submissions publish validation, turn state, and turn advance realtime events
  ---
  duration_ms: 139.755747
  ...
# Subtest: rejected submissions publish only submission_validation_result
ok 270 - rejected submissions publish only submission_validation_result
  ---
  duration_ms: 19.818533
  ...
# Subtest: turn-state realtime events include authoritative state and pause payload fields
ok 271 - turn-state realtime events include authoritative state and pause payload fields
  ---
  duration_ms: 134.276479
  ...
# Subtest: turn-state realtime events include desync and resync-failed payload fields
ok 272 - turn-state realtime events include desync and resync-failed payload fields
  ---
  duration_ms: 12.134808
  ...
# Subtest: turn-state snapshot returns required contract fields for active participants
ok 273 - turn-state snapshot returns required contract fields for active participants
  ---
  duration_ms: 77.850128
  ...
# Subtest: turn-state snapshot returns 503 unavailable payload when snapshot access is blocked
ok 274 - turn-state snapshot returns 503 unavailable payload when snapshot access is blocked
  ---
  duration_ms: 17.59365
  ...
# Subtest: submit endpoint returns 202 accepted payload with evidence and turn advancement fields
ok 275 - submit endpoint returns 202 accepted payload with evidence and turn advancement fields
  ---
  duration_ms: 105.95355
  ...
# Subtest: submit endpoint returns 409 rejected payload for invalid text format
ok 276 - submit endpoint returns 409 rejected payload for invalid text format
  ---
  duration_ms: 16.594231
  ...
# Subtest: submit endpoint returns 503 unavailable payload while validation dependency is down
ok 277 - submit endpoint returns 503 unavailable payload while validation dependency is down
  ---
  duration_ms: 18.170586
  ...
# Subtest: UC-32 active challenge state returns owner-scoped chain data and blocks non-owner access
ok 278 - UC-32 active challenge state returns owner-scoped chain data and blocks non-owner access
  ---
  duration_ms: 102.268723
  ...
# Subtest: UC-32 accepted submissions return progressed chain state for the practice owner
ok 279 - UC-32 accepted submissions return progressed chain state for the practice owner
  ---
  duration_ms: 101.041757
  ...
# Subtest: UC-32 invalid teammate submissions preserve progress and provide corrective guidance
ok 280 - UC-32 invalid teammate submissions preserve progress and provide corrective guidance
  ---
  duration_ms: 94.970555
  ...
# Subtest: UC-32 unrecognized player submissions return recognition guidance without mutating progress
ok 281 - UC-32 unrecognized player submissions return recognition guidance without mutating progress
  ---
  duration_ms: 87.430953
  ...
# Subtest: UC-32 dependency-unavailable submissions recover automatically when authoritative validation returns before the boundary
ok 282 - UC-32 dependency-unavailable submissions recover automatically when authoritative validation returns before the boundary
  ---
  duration_ms: 84.930775
  ...
# Subtest: UC-32 dependency-unavailable submissions finalize at the retry-window boundary without mutating practice state
ok 283 - UC-32 dependency-unavailable submissions finalize at the retry-window boundary without mutating practice state
  ---
  duration_ms: 17.527551
  ...
# Subtest: connection-state feedback events include explicit sync-loss semantics
ok 284 - connection-state feedback events include explicit sync-loss semantics
  ---
  duration_ms: 8.907051
  ...
# Subtest: resync snapshots and connection-state feedback expose contract-required fields
ok 285 - resync snapshots and connection-state feedback expose contract-required fields
  ---
  duration_ms: 10.949957
  ...
# Subtest: sync diagnostics and incidents endpoints return the documented payload fields
ok 286 - sync diagnostics and incidents endpoints return the documented payload fields
  ---
  duration_ms: 11.437585
  ...
# Subtest: sync diagnostics and incidents reject unauthorized or forbidden requests
ok 287 - sync diagnostics and incidents reject unauthorized or forbidden requests
  ---
  duration_ms: 30.068458
  ...
# Subtest: sync channel registration rejects non-participants
ok 288 - sync channel registration rejects non-participants
  ---
  duration_ms: 1.601211
  ...
# Subtest: turn_changed and timer_updated events expose the required contract fields
ok 289 - turn_changed and timer_updated events expose the required contract fields
  ---
  duration_ms: 7.093515
  ...
# Subtest: registered and guest participants can submit actions while admin-only audit review stays restricted
ok 290 - registered and guest participants can submit actions while admin-only audit review stays restricted
  ---
  duration_ms: 165.147419
  ...
# Subtest: resync responses include the authoritative snapshot and in-sync status fields
ok 291 - resync responses include the authoritative snapshot and in-sync status fields
  ---
  duration_ms: 121.19152
  ...
# Subtest: accepted action responses expose authoritative broadcast completion
ok 292 - accepted action responses expose authoritative broadcast completion
  ---
  duration_ms: 166.119207
  ...
# Subtest: invalid action rejections include explicit guidance and stable no-partial-update fields
ok 293 - invalid action rejections include explicit guidance and stable no-partial-update fields
  ---
  duration_ms: 133.689461
  ...
# Subtest: replayed duplicate actions return rejected_replay inside the fixed replay window
ok 294 - replayed duplicate actions return rejected_replay inside the fixed replay window
  ---
  duration_ms: 106.060924
  ...
# Subtest: suspicious audit summary and feed expose threshold and record metadata
ok 295 - suspicious audit summary and feed expose threshold and record metadata
  ---
  duration_ms: 93.037737
  ...
# Subtest: validate-teammate resolve contract finalizes an ambiguous submission after candidate selection
ok 296 - validate-teammate resolve contract finalizes an ambiguous submission after candidate selection
  ---
  duration_ms: 120.663991
  ...
# Subtest: validate-teammate resolve contract rejects invalid candidate selections with stable error fields
ok 297 - validate-teammate resolve contract rejects invalid candidate selections with stable error fields
  ---
  duration_ms: 23.797105
  ...
# Subtest: validate-teammate contract returns accepted payload with evidence metadata
ok 298 - validate-teammate contract returns accepted payload with evidence metadata
  ---
  duration_ms: 112.15128
  ...
# Subtest: validate-teammate contract returns unsupported league rejection without mutating state
ok 299 - validate-teammate contract returns unsupported league rejection without mutating state
  ---
  duration_ms: 19.188214
  ...
# Subtest: validate-teammate contract returns 429 with retry guidance after repeated submissions
ok 300 - validate-teammate contract returns 429 with retry guidance after repeated submissions
  ---
  duration_ms: 26.765316
  ...
# Subtest: validation events contract publishes accepted result with evidence summary exactly once
ok 301 - validation events contract publishes accepted result with evidence summary exactly once
  ---
  duration_ms: 160.721358
  ...
# Subtest: validation events contract publishes rate-limited payload with retry metadata
ok 302 - validation events contract publishes rate-limited payload with retry metadata
  ---
  duration_ms: 31.351221
  ...
# Subtest: a second successful login replaces the previous session and invalidates its gameplay access
ok 303 - a second successful login replaces the previous session and invalidates its gameplay access
  ---
  duration_ms: 85.32174
  ...
# Subtest: login succeeds again after the lockout window has elapsed
ok 304 - login succeeds again after the lockout window has elapsed
  ---
  duration_ms: 80.143685
  ...
# Subtest: invalid credentials trigger a 15-minute lockout after the tenth failure
ok 305 - invalid credentials trigger a 15-minute lockout after the tenth failure
  ---
  duration_ms: 87.037665
  ...
# Subtest: valid login creates an active registered-user session and clears failure state
ok 306 - valid login creates an active registered-user session and clears failure state
  ---
  duration_ms: 94.10442
  ...
# Subtest: invalid MFA submissions do not increment password lockout counters and a fresh challenge can still succeed
ok 307 - invalid MFA submissions do not increment password lockout counters and a fresh challenge can still succeed
  ---
  duration_ms: 129.197929
  ...
# Subtest: auth event emission covers security flows and redacts sensitive values
ok 308 - auth event emission covers security flows and redacts sensitive values
  ---
  duration_ms: 129.070237
  ...
# Subtest: login can be retried successfully after profile data is restored
ok 309 - login can be retried successfully after profile data is restored
  ---
  duration_ms: 104.207788
  ...
# Subtest: remember-me automatic sign-in rotates tokens and active sessions persist through inactivity
ok 310 - remember-me automatic sign-in rotates tokens and active sessions persist through inactivity
  ---
  duration_ms: 74.868498
  ...
# Subtest: expired remember-me tokens are rejected and require credentials again
ok 311 - expired remember-me tokens are rejected and require credentials again
  ---
  duration_ms: 112.738358
  ...
# Subtest: protected gameplay denies unauthenticated and guest sessions
ok 312 - protected gameplay denies unauthenticated and guest sessions
  ---
  duration_ms: 79.660599
  ...
# Subtest: server-authoritative session validation denies superseded and revoked sessions
ok 313 - server-authoritative session validation denies superseded and revoked sessions
  ---
  duration_ms: 87.567951
  ...
# Subtest: valid submissions publish one chain.updated event with ordered snapshot payload
ok 314 - valid submissions publish one chain.updated event with ordered snapshot payload
  ---
  duration_ms: 107.973314
  ...
# Subtest: resync failures publish chain.resync_required followed by chain.resync_failed for the same match
ok 315 - resync failures publish chain.resync_required followed by chain.resync_failed for the same match
  ---
  duration_ms: 13.712547
  ...
# Subtest: chain snapshot returns authoritative ordered entries and includes accepted submission metadata
ok 316 - chain snapshot returns authoritative ordered entries and includes accepted submission metadata
  ---
  duration_ms: 145.508603
  ...
# Subtest: chain snapshot with resync request context emits chain.resync_required realtime events
ok 317 - chain snapshot with resync request context emits chain.resync_required realtime events
  ---
  duration_ms: 16.262047
  ...
# Subtest: fetch retry exhaustion keeps the last known good dataset active and raises an alert
ok 318 - fetch retry exhaustion keeps the last known good dataset active and raises an alert
  ---
  duration_ms: 94.212149
  ...
# Subtest: malformed source records fail the run before publication and preserve the prior dataset
ok 319 - malformed source records fail the run before publication and preserve the prior dataset
  ---
  duration_ms: 20.094908
  ...
# Subtest: integrity-blocked candidates are not published and the previous dataset remains authoritative
ok 320 - integrity-blocked candidates are not published and the previous dataset remains authoritative
  ---
  duration_ms: 51.844949
  ...
# Subtest: dataset-refresh integration suite is discoverable
ok 321 - dataset-refresh integration suite is discoverable
  ---
  duration_ms: 2.082859
  ...
# Subtest: file-backed SQLite keeps active dataset and refresh-run records across app recreation
ok 322 - file-backed SQLite keeps active dataset and refresh-run records across app recreation
  ---
  duration_ms: 161.534606
  ...
# Subtest: existing matches keep their bound version while new matches adopt the newly published dataset
ok 323 - existing matches keep their bound version while new matches adopt the newly published dataset
  ---
  duration_ms: 97.354293
  ...
# Subtest: successful publication includes only changes eligible at refresh start and makes the new dataset authoritative
ok 324 - successful publication includes only changes eligible at refresh start and makes the new dataset authoritative
  ---
  duration_ms: 106.296437
  ...
# Subtest: no-change runs complete successfully without creating a replacement dataset version
ok 325 - no-change runs complete successfully without creating a replacement dataset version
  ---
  duration_ms: 14.116054
  ...
# Subtest: direct-message inbox only returns pending offline messages
ok 326 - direct-message inbox only returns pending offline messages
  ---
  duration_ms: 100.53911
  ...
# Subtest: direct-message flow treats stale active sessions as offline for delivery state
ok 327 - direct-message flow treats stale active sessions as offline for delivery state
  ---
  duration_ms: 14.537332
  ...
# Subtest: direct-message flow stores online sends and presents offline messages after reconnect
ok 328 - direct-message flow stores online sends and presents offline messages after reconnect
  ---
  duration_ms: 28.708613
  ...
# Subtest: direct-message flow keeps write-path sends available during history outages and rolls back storage failures safely
ok 329 - direct-message flow keeps write-path sends available during history outages and rolls back storage failures safely
  ---
  duration_ms: 34.147622
  ...
# Subtest: direct-message timing samples stay within SC-001, SC-002, and SC-003 thresholds
ok 330 - direct-message timing samples stay within SC-001, SC-002, and SC-003 thresholds
  ---
  duration_ms: 90.640009
  ...
# Subtest: direct-message retention purges expired threads and supports earlier removal
ok 331 - direct-message retention purges expired threads and supports earlier removal
  ---
  duration_ms: 92.987022
  ...
# Subtest: friends list responds within the two-second latency budget
ok 332 - friends list responds within the two-second latency budget
  ---
  duration_ms: 80.362597
  ...
# Subtest: registered users can load friends with online and offline presence plus an empty request inbox
ok 333 - registered users can load friends with online and offline presence plus an empty request inbox
  ---
  duration_ms: 74.366141
  ...
# Subtest: friends with stale active sessions are reported as offline
ok 334 - friends with stale active sessions are reported as offline
  ---
  duration_ms: 21.53125
  ...
# Subtest: removing a friend updates both lists and repeat removals return not-friends
ok 335 - removing a friend updates both lists and repeat removals return not-friends
  ---
  duration_ms: 97.657739
  ...
# Subtest: sending and accepting a friend request adds both users to each others lists
ok 336 - sending and accepting a friend request adds both users to each others lists
  ---
  duration_ms: 130.55286
  ...
# Subtest: friend request retries replay with the same key and reject duplicate pending requests otherwise
ok 337 - friend request retries replay with the same key and reject duplicate pending requests otherwise
  ---
  duration_ms: 106.014726
  ...
# Subtest: friends request validation surfaces user-not-found, already-friends, and self-add errors
ok 338 - friends request validation surfaces user-not-found, already-friends, and self-add errors
  ---
  duration_ms: 97.497401
  ...
# Subtest: declined and expired requests do not create friendships and expired pairs can resend
ok 339 - declined and expired requests do not create friendships and expired pairs can resend
  ---
  duration_ms: 111.70984
  ...
# Subtest: friend request creation responds within the five-second delivery budget
ok 340 - friend request creation responds within the five-second delivery budget
  ---
  duration_ms: 100.702177
  ...
# Subtest: friends service failures return a retryable unavailable response
ok 341 - friends service failures return a retryable unavailable response
  ---
  duration_ms: 82.947364
  ...
# Subtest: AT-02-01 starts a guest session, enters gameplay, and exits cleanly
ok 342 - AT-02-01 starts a guest session, enters gameplay, and exits cleanly
  ---
  duration_ms: 71.874176
  ...
# Subtest: AT-02-02 creation failure returns a retryable error and creates no gameplay state
ok 343 - AT-02-02 creation failure returns a retryable error and creates no gameplay state
  ---
  duration_ms: 72.063643
  ...
# Subtest: AT-02-03 initial game start failure returns safe retry state and cleans partial game state
ok 344 - AT-02-03 initial game start failure returns safe retry state and cleans partial game state
  ---
  duration_ms: 69.312501
  ...
# Subtest: AT-02-04 retry succeeds within the guest retry window
ok 345 - AT-02-04 retry succeeds within the guest retry window
  ---
  duration_ms: 66.029199
  ...
# Subtest: AT-02-05 exit terminates the guest session and requires a new start before gameplay reuse
ok 346 - AT-02-05 exit terminates the guest session and requires a new start before gameplay reuse
  ---
  duration_ms: 89.589048
  ...
# Subtest: guest sessions can enter ranked mode and expose all enabled gameplay modes
ok 347 - guest sessions can enter ranked mode and expose all enabled gameplay modes
  ---
  duration_ms: 75.808197
  ...
# Subtest: guest multiplayer entry records server-authoritative and deterministic resync metadata
ok 348 - guest multiplayer entry records server-authoritative and deterministic resync metadata
  ---
  duration_ms: 121.705432
  ...
# Subtest: active guest sessions remain valid across long idle periods until explicit exit
ok 349 - active guest sessions remain valid across long idle periods until explicit exit
  ---
  duration_ms: 118.2656
  ...
# Subtest: guest flow emits create-failed, cooldown, retry-expired, and reuse-attempt events without secrets
ok 350 - guest flow emits create-failed, cooldown, retry-expired, and reuse-attempt events without secrets
  ---
  duration_ms: 160.365884
  ...
# Subtest: cooldown blocks guest-session creation until expiry and then allows a new start immediately
ok 351 - cooldown blocks guest-session creation until expiry and then allows a new start immediately
  ---
  duration_ms: 111.137137
  ...
# Subtest: safe retry state is prepared within five seconds after initial game-start failure detection
ok 352 - safe retry state is prepared within five seconds after initial game-start failure detection
  ---
  duration_ms: 93.778203
  ...
# Subtest: join flow rejects invalid private codes, full lobbies, timeout, and late join disallowed outcomes
ok 353 - join flow rejects invalid private codes, full lobbies, timeout, and late join disallowed outcomes
  ---
  duration_ms: 107.719081
  ...
# Subtest: join flow returns connection_failed when realtime setup fails and preserves no duplicate slot assignment
ok 354 - join flow returns connection_failed when realtime setup fails and preserves no duplicate slot assignment
  ---
  duration_ms: 23.753838
  ...
# Subtest: join flow rejects duplicate client session ids when payloads conflict
ok 355 - join flow rejects duplicate client session ids when payloads conflict
  ---
  duration_ms: 17.356951
  ...
# Subtest: join metrics stay within SC-001..SC-004 thresholds for success, failures, and duplicate submissions
ok 356 - join metrics stay within SC-001..SC-004 thresholds for success, failures, and duplicate submissions
  ---
  duration_ms: 86.24202
  ...
# Subtest: private join accepts a valid lobby code and returns synchronized placement for guest players
ok 357 - private join accepts a valid lobby code and returns synchronized placement for guest players
  ---
  duration_ms: 116.245325
  ...
# Subtest: random join assigns exactly one slot and replays the same accepted response for duplicate submissions
ok 358 - random join assigns exactly one slot and replays the same accepted response for duplicate submissions
  ---
  duration_ms: 97.664686
  ...
# Subtest: moderation blocks configured content, records audits, and preserves empty history
ok 359 - moderation blocks configured content, records audits, and preserves empty history
  ---
  duration_ms: 83.556233
  ...
# Subtest: disconnect queues one resend and reconnect delivers at most one message
ok 360 - disconnect queues one resend and reconnect delivers at most one message
  ---
  duration_ms: 21.537641
  ...
# Subtest: muted participants can read but not send, while banned participants can do neither
ok 361 - muted participants can read but not send, while banned participants can do neither
  ---
  duration_ms: 26.125721
  ...
# Subtest: history dependency failures surface retryable unavailable responses
ok 362 - history dependency failures surface retryable unavailable responses
  ---
  duration_ms: 13.263774
  ...
# Subtest: delivery samples remain under 1 second and preserve server-authored ordering
ok 363 - delivery samples remain under 1 second and preserve server-authored ordering
  ---
  duration_ms: 119.230862
  ...
# Subtest: late-join history reads return the most recent 50 messages within 2 seconds
ok 364 - late-join history reads return the most recent 50 messages within 2 seconds
  ---
  duration_ms: 149.315321
  ...
# Subtest: accepted invites add the friend to the lobby and remain idempotent on repeat acceptance
ok 365 - accepted invites add the friend to the lobby and remain idempotent on repeat acceptance
  ---
  duration_ms: 104.774625
  ...
# Subtest: invite acceptance is rejected when the lobby is already full
ok 366 - invite acceptance is rejected when the lobby is already full
  ---
  duration_ms: 30.106944
  ...
# Subtest: invite acceptance opens spectator mode when a live lobby no longer accepts additional players
ok 367 - invite acceptance opens spectator mode when a live lobby no longer accepts additional players
  ---
  duration_ms: 16.971721
  ...
# Subtest: realtime join failures preserve the reservation window so the invitee can retry successfully
ok 368 - realtime join failures preserve the reservation window so the invitee can retry successfully
  ---
  duration_ms: 14.436784
  ...
# Subtest: hosts can list friends with presence and send online/offline invites with deterministic statuses
ok 369 - hosts can list friends with presence and send online/offline invites with deterministic statuses
  ---
  duration_ms: 136.775332
  ...
# Subtest: delivery failures are retryable without creating duplicate invite records
ok 370 - delivery failures are retryable without creating duplicate invite records
  ---
  duration_ms: 30.592082
  ...
# Subtest: invited friends can read their actionable private-lobby invite inbox without refreshing lobby state manually
ok 371 - invited friends can read their actionable private-lobby invite inbox without refreshing lobby state manually
  ---
  duration_ms: 18.373391
  ...
# Subtest: friend presence dependency failures surface as retryable errors and succeed on retry
ok 372 - friend presence dependency failures surface as retryable errors and succeed on retry
  ---
  duration_ms: 100.695231
  ...
# Subtest: friend list dependency failures surface a retryable error and recover cleanly
ok 373 - friend list dependency failures surface a retryable error and recover cleanly
  ---
  duration_ms: 15.201643
  ...
# Subtest: lobby invite create and accept complete within the documented UC-19 thresholds
ok 374 - lobby invite create and accept complete within the documented UC-19 thresholds
  ---
  duration_ms: 111.645132
  ...
# Subtest: private-lobby powerups publish actor usernames for skip, list teams, block, add time, and speed up
ok 375 - private-lobby powerups publish actor usernames for skip, list teams, block, add time, and speed up
  ---
  duration_ms: 158.364324
  ...
# Subtest: at least 95% of consumed events dispatch within 2s and 100% within 5s under deterministic in-memory conditions
ok 376 - at least 95% of consumed events dispatch within 2s and 100% within 5s under deterministic in-memory conditions
  ---
  duration_ms: 113.243355
  ...
# Subtest: add_time resets the active turn timer to the full configured duration
ok 377 - add_time resets the active turn timer to the full configured duration
  ---
  duration_ms: 91.564862
  ...
# Subtest: speed_up is usable on the opponent turn and caps the authoritative timer at 10 seconds
ok 378 - speed_up is usable on the opponent turn and caps the authoritative timer at 10 seconds
  ---
  duration_ms: 31.767819
  ...
# Subtest: block prevents the active player from submitting a teammate whose evidence matches the blocked team
ok 379 - block prevents the active player from submitting a teammate whose evidence matches the blocked team
  ---
  duration_ms: 43.835792
  ...
# Subtest: skip powerup consumption advances the turn in match runtime and publishes turn updates
ok 380 - skip powerup consumption advances the turn in match runtime and publishes turn updates
  ---
  duration_ms: 98.408416
  ...
# Subtest: successful activation decrements exactly once, records one log entry, and replays the same outcome on retry/resync
ok 381 - successful activation decrements exactly once, records one log entry, and replays the same outcome on retry/resync
  ---
  duration_ms: 100.321928
  ...
# Subtest: exhausted and apply-time-invalid rejections preserve inventory and avoid state-version changes
ok 382 - exhausted and apply-time-invalid rejections preserve inventory and avoid state-version changes
  ---
  duration_ms: 93.153012
  ...
# Subtest: post-apply failure rolls back effect, keeps inventory unchanged, records one incident, and dispatches one operator alert
ok 383 - post-apply failure rolls back effect, keeps inventory unchanged, records one incident, and dispatches one operator alert
  ---
  duration_ms: 88.307949
  ...
# Subtest: existing matched requests remain intact while new matchmaking is unavailable
ok 384 - existing matched requests remain intact while new matchmaking is unavailable
  ---
  duration_ms: 104.051921
  ...
# Subtest: capacity mode enters at two >=85% samples and exits after two <70% samples
ok 385 - capacity mode enters at two >=85% samples and exits after two <70% samples
  ---
  duration_ms: 64.553172
  ...
# Subtest: 100 concurrent requests complete without crashes and within the declared envelope
ok 386 - 100 concurrent requests complete without crashes and within the declared envelope
  ---
  duration_ms: 219.863634
  ...
# Subtest: concurrent request bursts produce independent matched pairs without cross-match leakage
ok 387 - concurrent request bursts produce independent matched pairs without cross-match leakage
  ---
  duration_ms: 97.542215
  ...
# Subtest: disconnect and reconnect outcomes are deterministic around the 60-second boundary
ok 388 - disconnect and reconnect outcomes are deterministic around the 60-second boundary
  ---
  duration_ms: 87.389366
  ...
# Subtest: a near-expiry queued request is matched when selection happens before expiry evaluation
ok 389 - a near-expiry queued request is matched when selection happens before expiry evaluation
  ---
  duration_ms: 73.245601
  ...
# Subtest: the earliest queued request is matched first when a later request enables queue drain
ok 390 - the earliest queued request is matched first when a later request enables queue drain
  ---
  duration_ms: 77.058382
  ...
# Subtest: outage-failed requests transition to closed_no_retry after the retry window is missed
ok 391 - outage-failed requests transition to closed_no_retry after the retry window is missed
  ---
  duration_ms: 85.955113
  ...
# Subtest: players can retry an outage-failed request after recovery and get matched
ok 392 - players can retry an outage-failed request after recovery and get matched
  ---
  duration_ms: 82.881046
  ...
# Subtest: a duplicate submitted during terminal reflection returns the same matched request outcome
ok 393 - a duplicate submitted during terminal reflection returns the same matched request outcome
  ---
  duration_ms: 83.651109
  ...
# Subtest: valid ingestion updates canonical players, teammate edges, and validation queries together
ok 394 - valid ingestion updates canonical players, teammate edges, and validation queries together
  ---
  duration_ms: 91.110771
  ...
# Subtest: conflicted identities stay out of the active graph and unaffected writes remain available
ok 395 - conflicted identities stay out of the active graph and unaffected writes remain available
  ---
  duration_ms: 105.594811
  ...
# Subtest: partial write recovery preserves successful edges and restores failed ones after retry
ok 396 - partial write recovery preserves successful edges and restores failed ones after retry
  ---
  duration_ms: 120.669894
  ...
# Subtest: indexing lag keeps validation pinned to the last query-ready snapshot until monitoring resolves it
ok 397 - indexing lag keeps validation pinned to the last query-ready snapshot until monitoring resolves it
  ---
  duration_ms: 19.977148
  ...
# Subtest: giving up reveals the optimal solution path and blocks further submissions
ok 398 - giving up reveals the optimal solution path and blocks further submissions
  ---
  duration_ms: 95.089265
  ...
# Subtest: non-owners cannot read another session's optimal-solution review payload
ok 399 - non-owners cannot read another session's optimal-solution review payload
  ---
  duration_ms: 16.543065
  ...
# Subtest: pre-match confirmed save returns clear confirmation within 2 seconds
ok 400 - pre-match confirmed save returns clear confirmation within 2 seconds
  ---
  duration_ms: 91.844112
  ...
# Subtest: valid save and replacement save produce one latest confirmed match-start loadout assignment
ok 401 - valid save and replacement save produce one latest confirmed match-start loadout assignment
  ---
  duration_ms: 82.07192
  ...
# Subtest: intentional empty loadout can be confirmed and remains distinct from default no-loadout assignment
ok 402 - intentional empty loadout can be confirmed and remains distinct from default no-loadout assignment
  ---
  duration_ms: 33.349487
  ...
# Subtest: registered and guest participants can access their own setup while admin, non-participant, and inactive callers are denied
ok 403 - registered and guest participants can access their own setup while admin, non-participant, and inactive callers are denied
  ---
  duration_ms: 13.641561
  ...
# Subtest: over-limit save attempts are rejected and corrected loadouts can then be confirmed
ok 404 - over-limit save attempts are rejected and corrected loadouts can then be confirmed
  ---
  duration_ms: 78.366254
  ...
# Subtest: confirmation-time validation catches options that become mode-ineligible after initial display
ok 405 - confirmation-time validation catches options that become mode-ineligible after initial display
  ---
  duration_ms: 16.519855
  ...
# Subtest: one automatic retry can recover a transient first-attempt save failure
ok 406 - one automatic retry can recover a transient first-attempt save failure
  ---
  duration_ms: 82.456178
  ...
# Subtest: manual retry accepts unchanged or edited selections after automatic retry is exhausted
ok 407 - manual retry accepts unchanged or edited selections after automatic retry is exhausted
  ---
  duration_ms: 26.735805
  ...
# Subtest: failed replacement keeps prior confirmed loadout and reports retained match-start outcome after setup lock
ok 408 - failed replacement keeps prior confirmed loadout and reports retained match-start outcome after setup lock
  ---
  duration_ms: 21.780031
  ...
# Subtest: host can retry lobby connection without losing the original lobby after a realtime failure
ok 409 - host can retry lobby connection without losing the original lobby after a realtime failure
  ---
  duration_ms: 82.285537
  ...
# Subtest: private-lobby creation stores a host-owned invite-only lobby that stays off public listings
ok 410 - private-lobby creation stores a host-owned invite-only lobby that stays off public listings
  ---
  duration_ms: 80.073823
  ...
# Subtest: host disconnect grace windows expire the lobby when reconnection does not happen in time
ok 411 - host disconnect grace windows expire the lobby when reconnection does not happen in time
  ---
  duration_ms: 99.930263
  ...
# Subtest: private-lobby creation recovers from ID collisions and replays identical idempotent creates
ok 412 - private-lobby creation recovers from ID collisions and replays identical idempotent creates
  ---
  duration_ms: 78.069794
  ...
# Subtest: invite regeneration invalidates the previous private-lobby invite and replaces it
ok 413 - invite regeneration invalidates the previous private-lobby invite and replaces it
  ---
  duration_ms: 83.727187
  ...
# Subtest: private-lobby invite join stores a guest participant once and reuses the same participant on retry
ok 414 - private-lobby invite join stores a guest participant once and reuses the same participant on retry
  ---
  duration_ms: 87.607586
  ...
# Subtest: private-lobby state polling and invite-friend reads remain available after host creation and connect
ok 415 - private-lobby state polling and invite-friend reads remain available after host creation and connect
  ---
  duration_ms: 117.900455
  ...
# Subtest: private-lobby pre-match powerup setup is available in-lobby and seeds starter defaults for slow players
ok 416 - private-lobby pre-match powerup setup is available in-lobby and seeds starter defaults for slow players
  ---
  duration_ms: 127.325557
  ...
# Subtest: host can remove an invited participant before match start
ok 417 - host can remove an invited participant before match start
  ---
  duration_ms: 81.968464
  ...
# Subtest: an invited guest can leave a private lobby and the host can later stop hosting it
ok 418 - an invited guest can leave a private lobby and the host can later stop hosting it
  ---
  duration_ms: 103.904837
  ...
# Subtest: private-lobby start-match rejects non-host callers and unready lobbies
ok 419 - private-lobby start-match rejects non-host callers and unready lobbies
  ---
  duration_ms: 103.842148
  ...
# Subtest: private-lobby start-match prefers a relationship-backed starting player when default seed is unavailable
ok 420 - private-lobby start-match prefers a relationship-backed starting player when default seed is unavailable
  ---
  duration_ms: 46.769847
  ...
# Subtest: private-lobby creation rejects invalid setting bounds
ok 421 - private-lobby creation rejects invalid setting bounds
  ---
  duration_ms: 88.726883
  ...
# Subtest: registered profile snapshots stay unchanged until the next explicit request and then return updated data
ok 422 - registered profile snapshots stay unchanged until the next explicit request and then return updated data
  ---
  duration_ms: 122.759035
  ...
# Subtest: guest profile summaries always return default values with no recent games
ok 423 - guest profile summaries always return default values with no recent games
  ---
  duration_ms: 41.716763
  ...
# Subtest: registered profile integrations surface unavailable and partial states without leaking stale payloads
ok 424 - registered profile integrations surface unavailable and partial states without leaking stale payloads
  ---
  duration_ms: 34.681513
  ...
# Subtest: public-lobby players can access and save pre-match powerups with a three-slot limit
ok 425 - public-lobby players can access and save pre-match powerups with a three-slot limit
  ---
  duration_ms: 90.741662
  ...
# Subtest: public-lobby confirmed loadouts are carried into match powerup availability at game start
ok 426 - public-lobby confirmed loadouts are carried into match powerup availability at game start
  ---
  duration_ms: 50.690445
  ...
# Subtest: public-lobby join returns a retryable service-unavailable error and succeeds on the next retry
ok 427 - public-lobby join returns a retryable service-unavailable error and succeeds on the next retry
  ---
  duration_ms: 82.491662
  ...
# Subtest: registered and guest players can join a compatible public lobby and receive synchronized state
ok 428 - registered and guest players can join a compatible public lobby and receive synchronized state
  ---
  duration_ms: 101.126151
  ...
# Subtest: guest players can create a public lobby that another session can join
ok 429 - guest players can create a public lobby that another session can join
  ---
  duration_ms: 31.812732
  ...
# Subtest: players already in a public lobby can fetch a refreshed snapshot after another player joins
ok 430 - players already in a public lobby can fetch a refreshed snapshot after another player joins
  ---
  duration_ms: 17.287183
  ...
# Subtest: players already in a public lobby see the count decrement when another participant leaves and the leaver can rejoin cleanly
ok 431 - players already in a public lobby see the count decrement when another participant leaves and the leaver can rejoin cleanly
  ---
  duration_ms: 15.494827
  ...
# Subtest: public-lobby join surfaces no-lobby, full-race retrying, and late-join-denied outcomes
ok 432 - public-lobby join surfaces no-lobby, full-race retrying, and late-join-denied outcomes
  ---
  duration_ms: 41.72481
  ...
# Subtest: public-lobby join denies invalid auth and removes ghost participants after realtime connection failures
ok 433 - public-lobby join denies invalid auth and removes ghost participants after realtime connection failures
  ---
  duration_ms: 27.300745
  ...
# Subtest: public lobbies start a resettable countdown at two players and auto-start after the countdown expires
ok 434 - public lobbies start a resettable countdown at two players and auto-start after the countdown expires
  ---
  duration_ms: 41.410139
  ...
# Subtest: public-lobby join completes within the documented join and state-sync thresholds
ok 435 - public-lobby join completes within the documented join and state-sync thresholds
  ---
  duration_ms: 74.355877
  ...
# Subtest: two hundred concurrent attempts maintain replay and uniqueness guarantees without partial writes
ok 436 - two hundred concurrent attempts maintain replay and uniqueness guarantees without partial writes
  ---
  duration_ms: 373.584689
  ...
# Subtest: concurrent duplicate submissions return one create and replay the rest
ok 437 - concurrent duplicate submissions return one create and replay the rest
  ---
  duration_ms: 113.727723
  ...
# Subtest: system failures do not leave usable partial account, profile, or idempotency records
ok 438 - system failures do not leave usable partial account, profile, or idempotency records
  ---
  duration_ms: 116.744737
  ...
# Subtest: invalid and throttled submissions do not increment registration_success metrics
ok 439 - invalid and throttled submissions do not increment registration_success metrics
  ---
  duration_ms: 122.679974
  ...
# Subtest: metrics aggregate validation, throttle, idempotent, and failure events by minute
ok 440 - metrics aggregate validation, throttle, idempotent, and failure events by minute
  ---
  duration_ms: 138.327571
  ...
# Subtest: registration with MFA enabled provisions TOTP and requires authenticator verification on login
ok 441 - registration with MFA enabled provisions TOTP and requires authenticator verification on login
  ---
  duration_ms: 308.975186
  ...
# Subtest: stored credentials are hashed and can be verified without storing plaintext
ok 442 - stored credentials are hashed and can be verified without storing plaintext
  ---
  duration_ms: 214.618372
  ...
# Subtest: password policy rejects too-short, no-letter, and no-number passwords
ok 443 - password policy rejects too-short, no-letter, and no-number passwords
  ---
  duration_ms: 86.441463
  ...
# Subtest: a player can retry after transient failure and complete registration exactly once
ok 444 - a player can retry after transient failure and complete registration exactly once
  ---
  duration_ms: 85.701852
  ...
# Subtest: security event payloads redact password data for validation, throttle, and failure events
ok 445 - security event payloads redact password data for validation, throttle, and failure events
  ---
  duration_ms: 113.153246
  ...
# Subtest: a valid registration creates one active account with competitive tracking enabled
ok 446 - a valid registration creates one active account with competitive tracking enabled
  ---
  duration_ms: 67.423476
  ...
# Subtest: five failures in ten minutes trigger cooldown and the player can retry after it expires
ok 447 - five failures in ten minutes trigger cooldown and the player can retry after it expires
  ---
  duration_ms: 106.57067
  ...
# Subtest: missing-field validation failures do not create an account and allow corrected resubmission
ok 448 - missing-field validation failures do not create an account and allow corrected resubmission
  ---
  duration_ms: 96.33917
  ...
# Subtest: spectate invite acceptance completes within the documented latency threshold
ok 449 - spectate invite acceptance completes within the documented latency threshold
  ---
  duration_ms: 94.033395
  ...
# Subtest: spectate invite acceptance is rejected when spectator capacity is already full
ok 450 - spectate invite acceptance is rejected when spectator capacity is already full
  ---
  duration_ms: 93.509761
  ...
# Subtest: spectate invite creation completes within the documented latency threshold
ok 451 - spectate invite creation completes within the documented latency threshold
  ---
  duration_ms: 86.381648
  ...
# Subtest: delivery failures surface retryable errors and reuse the same invite record on retry
ok 452 - delivery failures surface retryable errors and reuse the same invite record on retry
  ---
  duration_ms: 100.553983
  ...
# Subtest: duplicate active spectate invites are rejected deterministically
ok 453 - duplicate active spectate invites are rejected deterministically
  ---
  duration_ms: 131.716712
  ...
# Subtest: friends who are already spectating cannot be invited again
ok 454 - friends who are already spectating cannot be invited again
  ---
  duration_ms: 29.598741
  ...
# Subtest: spectate invite acceptance is rejected when the match has already ended
ok 455 - spectate invite acceptance is rejected when the match has already ended
  ---
  duration_ms: 94.097371
  ...
# Subtest: offline spectate invites queue until the friend logs in and the queue worker delivers them
ok 456 - offline spectate invites queue until the friend logs in and the queue worker delivers them
  ---
  duration_ms: 82.616083
  ...
# Subtest: queued spectate invites expire cleanly before the offline friend reconnects
ok 457 - queued spectate invites expire cleanly before the offline friend reconnects
  ---
  duration_ms: 16.79916
  ...
# Subtest: active participants can invite online friends to spectate, and accepted spectators are input blocked
ok 458 - active participants can invite online friends to spectate, and accepted spectators are input blocked
  ---
  duration_ms: 116.230838
  ...
# Subtest: realtime spectator join failures can be retried with the same invite
ok 459 - realtime spectator join failures can be retried with the same invite
  ---
  duration_ms: 102.179647
  ...
# Subtest: spectate invite creation requires an active registered session
ok 460 - spectate invite creation requires an active registered session
  ---
  duration_ms: 139.034649
  ...
# Subtest: spectate invite creation is forbidden for non-participants in the match
ok 461 - spectate invite creation is forbidden for non-participants in the match
  ---
  duration_ms: 26.430529
  ...
# Subtest: ambiguous submissions keep the chain unchanged until resolution and then commit the selected identity
ok 462 - ambiguous submissions keep the chain unchanged until resolution and then commit the selected identity
  ---
  duration_ms: 172.750133
  ...
# Subtest: replaying the same submission id returns the original response and does not broadcast twice
ok 463 - replaying the same submission id returns the original response and does not broadcast twice
  ---
  duration_ms: 181.029522
  ...
# Subtest: submission rate limiting enforces cooldown and logs a suspicious activity event
ok 464 - submission rate limiting enforces cooldown and logs a suspicious activity event
  ---
  duration_ms: 123.479991
  ...
# Subtest: submission rate limiting resets on the next turn for the same participant
ok 465 - submission rate limiting resets on the next turn for the same participant
  ---
  duration_ms: 32.078372
  ...
# Subtest: validation dependency failures reject with validation_unavailable and do not modify chain state
ok 466 - validation dependency failures reject with validation_unavailable and do not modify chain state
  ---
  duration_ms: 109.501389
  ...
# Subtest: valid teammate submission commits once, invalid submissions preserve state, and unsupported league is rejected
ok 467 - valid teammate submission commits once, invalid submissions preserve state, and unsupported league is rejected
  ---
  duration_ms: 114.420957
  ...
# Subtest: late submission is rejected based on authoritative server timer and returns a timeout result
ok 468 - late submission is rejected based on authoritative server timer and returns a timeout result
  ---
  duration_ms: 92.698313
  ...
# Subtest: submission received before authoritative expiry is accepted with no timeout result
ok 469 - submission received before authoritative expiry is accepted with no timeout result
  ---
  duration_ms: 114.839527
  ...
# Subtest: submission received after authoritative expiry is rejected and timeout is applied exactly once
ok 470 - submission received after authoritative expiry is rejected and timeout is applied exactly once
  ---
  duration_ms: 24.429974
  ...
# Subtest: duplicate timeout events keep elimination state single-application and return duplicate metadata
ok 471 - duplicate timeout events keep elimination state single-application and return duplicate metadata
  ---
  duration_ms: 103.642012
  ...
# Subtest: timeout resolution broadcasts within one second of authoritative expiry in deterministic harness timing
ok 472 - timeout resolution broadcasts within one second of authoritative expiry in deterministic harness timing
  ---
  duration_ms: 82.385136
  ...
# Subtest: completed timeout updates both registered participants once and suppresses duplicate replay writes
ok 473 - completed timeout updates both registered participants once and suppresses duplicate replay writes
  ---
  duration_ms: 124.629285
  ...
# Subtest: completed timeout updates guest session profile stats and the registered opponent profile
ok 474 - completed timeout updates guest session profile stats and the registered opponent profile
  ---
  duration_ms: 21.252045
  ...
# Subtest: completed timeout does not change ELO for private matches
ok 475 - completed timeout does not change ELO for private matches
  ---
  duration_ms: 13.935706
  ...
# Subtest: timeout resolution eliminates the active participant, advances turn, and publishes timeout.resolved
ok 476 - timeout resolution eliminates the active participant, advances turn, and publishes timeout.resolved
  ---
  duration_ms: 88.604062
  ...
# Subtest: duplicate timeout resolution requests for the same turn return the existing authoritative result
ok 477 - duplicate timeout resolution requests for the same turn return the existing authoritative result
  ---
  duration_ms: 20.511967
  ...
# Subtest: resync snapshot timestamps stay within two seconds of server clock progression in deterministic replay
ok 478 - resync snapshot timestamps stay within two seconds of server clock progression in deterministic replay
  ---
  duration_ms: 95.312095
  ...
# Subtest: timer resync snapshot returns authoritative timer values and increments version
ok 479 - timer resync snapshot returns authoritative timer values and increments version
  ---
  duration_ms: 101.900461
  ...
# Subtest: timer resync includes timeout result after authoritative timeout resolution
ok 480 - timer resync includes timeout result after authoritative timeout resolution
  ---
  duration_ms: 35.993853
  ...
# Subtest: turn advancement skips disconnected participants in seating order
ok 481 - turn advancement skips disconnected participants in seating order
  ---
  duration_ms: 114.535106
  ...
# Subtest: turn advancement pauses when no connected participants remain
ok 482 - turn advancement pauses when no connected participants remain
  ---
  duration_ms: 18.992651
  ...
# Subtest: submission before expiry boundary is accepted
ok 483 - submission before expiry boundary is accepted
  ---
  duration_ms: 129.774266
  ...
# Subtest: submission at expiry boundary is rejected deterministically
ok 484 - submission at expiry boundary is rejected deterministically
  ---
  duration_ms: 23.710213
  ...
# Subtest: multiple invalid guesses keep player on turn and expose compact repeated-warning behavior
ok 485 - multiple invalid guesses keep player on turn and expose compact repeated-warning behavior
  ---
  duration_ms: 132.857777
  ...
# Subtest: rate limit blocks after threshold and allows guesses again after cooldown expires
ok 486 - rate limit blocks after threshold and allows guesses again after cooldown expires
  ---
  duration_ms: 112.456668
  ...
# Subtest: valid guess before expiry advances turn and appends chain state once
ok 487 - valid guess before expiry advances turn and appends chain state once
  ---
  duration_ms: 129.35527
  ...
# Subtest: valid guess succeeds when server delay control falls back with undefined testControls
ok 488 - valid guess succeeds when server delay control falls back with undefined testControls
  ---
  duration_ms: 20.424895
  ...
# Subtest: slow validation publishes pending indicator before final rejection outcome
ok 489 - slow validation publishes pending indicator before final rejection outcome
  ---
  duration_ms: 756.286359
  ...
# Subtest: turn indicator snapshots update active participant and avoid duplicate highlights after turn advance
ok 490 - turn indicator snapshots update active participant and avoid duplicate highlights after turn advance
  ---
  duration_ms: 130.760197
  ...
# Subtest: turn snapshots expose paused status and waiting message when active turn cannot advance due disconnects
ok 491 - turn snapshots expose paused status and waiting message when active turn cannot advance due disconnects
  ---
  duration_ms: 126.161624
  ...
# Subtest: turn indicator snapshot exposes active player identity, timer, and one highlighted participant
ok 492 - turn indicator snapshot exposes active player identity, timer, and one highlighted participant
  ---
  duration_ms: 75.353381
  ...
# Subtest: reconnecting participant receives current authoritative turn state after being disconnected
ok 493 - reconnecting participant receives current authoritative turn state after being disconnected
  ---
  duration_ms: 106.906594
  ...
# Subtest: turn snapshots expose resyncing and failed states, then return to idle after recovery
ok 494 - turn snapshots expose resyncing and failed states, then return to idle after recovery
  ---
  duration_ms: 111.861309
  ...
# Subtest: spectators can read turn-state snapshots but cannot submit gameplay actions
ok 495 - spectators can read turn-state snapshots but cannot submit gameplay actions
  ---
  duration_ms: 111.012961
  ...
# Subtest: SC-001 valid submissions complete within 2 seconds in integration mode
ok 496 - SC-001 valid submissions complete within 2 seconds in integration mode
  ---
  duration_ms: 126.534317
  ...
# Subtest: SC-002 invalid submissions return rejection reason within 1 second
ok 497 - SC-002 invalid submissions return rejection reason within 1 second
  ---
  duration_ms: 35.31483
  ...
# Subtest: turn-state returns player full names and reflects accepted submissions for all participants
ok 498 - turn-state returns player full names and reflects accepted submissions for all participants
  ---
  duration_ms: 130.517777
  ...
# Subtest: player-search returns fuzzy full-name suggestions and excludes already used chain players
ok 499 - player-search returns fuzzy full-name suggestions and excludes already used chain players
  ---
  duration_ms: 22.216574
  ...
# Subtest: ambiguous submissions keep chain unchanged until resolution then accept selected candidate
ok 500 - ambiguous submissions keep chain unchanged until resolution then accept selected candidate
  ---
  duration_ms: 128.339799
  ...
# Subtest: duplicate canonical player submissions are rejected with prior chain metadata
ok 501 - duplicate canonical player submissions are rejected with prior chain metadata
  ---
  duration_ms: 189.319142
  ...
# Subtest: invalid format returns rejected guidance and preserves turn state
ok 502 - invalid format returns rejected guidance and preserves turn state
  ---
  duration_ms: 96.517212
  ...
# Subtest: non-teammate submission returns no-link rejection and keeps chain unchanged
ok 503 - non-teammate submission returns no-link rejection and keeps chain unchanged
  ---
  duration_ms: 49.725758
  ...
# Subtest: validation outages block follow-up submissions and allow recovery retries
ok 504 - validation outages block follow-up submissions and allow recovery retries
  ---
  duration_ms: 171.246696
  ...
# Subtest: valid submission updates chain once and replays the same response for idempotent retries
ok 505 - valid submission updates chain once and replays the same response for idempotent retries
  ---
  duration_ms: 109.302893
  ...
# Subtest: UC-32 invalid and unauthorized submissions keep practice state unchanged until a valid correction is accepted
ok 506 - UC-32 invalid and unauthorized submissions keep practice state unchanged until a valid correction is accepted
  ---
  duration_ms: 101.564326
  ...
# Subtest: UC-32 valid consecutive submissions update the current player and accepted chain in order
ok 507 - UC-32 valid consecutive submissions update the current player and accepted chain in order
  ---
  duration_ms: 112.813686
  ...
# Subtest: stale out-of-order updates are ignored and persistent desync is observable
ok 508 - stale out-of-order updates are ignored and persistent desync is observable
  ---
  duration_ms: 7.500415
  ...
# Subtest: expired reconnect window publishes explicit disconnected sync-loss feedback semantics
ok 509 - expired reconnect window publishes explicit disconnected sync-loss feedback semantics
  ---
  duration_ms: 9.684698
  ...
# Subtest: reconnect flow returns a current resync snapshot inside the 30-second recovery window
ok 510 - reconnect flow returns a current resync snapshot inside the 30-second recovery window
  ---
  duration_ms: 6.754835
  ...
# Subtest: timer expiry resolves the turn as turn_lost_on_timeout even when reconnect state is still active
ok 511 - timer expiry resolves the turn as turn_lost_on_timeout even when reconnect state is still active
  ---
  duration_ms: 9.932925
  ...
# Subtest: multi-turn turn/timer broadcasts stay aligned across observed turn boundaries
ok 512 - multi-turn turn/timer broadcasts stay aligned across observed turn boundaries
  ---
  duration_ms: 8.215102
  ...
# Subtest: match isolation prevents cross-match sync leakage
ok 513 - match isolation prevents cross-match sync leakage
  ---
  duration_ms: 1.027603
  ...
# Subtest: valid actions apply authoritative state and broadcast convergence to subscribers
ok 514 - valid actions apply authoritative state and broadcast convergence to subscribers
  ---
  duration_ms: 85.797343
  ...
# Subtest: invalid and suspicious actions preserve stable authoritative state and unaffected clients
ok 515 - invalid and suspicious actions preserve stable authoritative state and unaffected clients
  ---
  duration_ms: 22.389253
  ...
# Subtest: duplicate submissions outside the replay window are re-evaluated against the new authoritative state
ok 516 - duplicate submissions outside the replay window are re-evaluated against the new authoritative state
  ---
  duration_ms: 17.194309
  ...
# Subtest: disconnect continuity, resync snapshots, and deterministic timeout outcomes remain server authoritative
ok 517 - disconnect continuity, resync snapshots, and deterministic timeout outcomes remain server authoritative
  ---
  duration_ms: 16.320283
  ...
# Subtest: UC-43 data-boundary ownership remains split across runtime state, SQLite-backed sessions, and graph validation
ok 518 - UC-43 data-boundary ownership remains split across runtime state, SQLite-backed sessions, and graph validation
  ---
  duration_ms: 14.931283
  ...
# Subtest: auth controller covers invalid request, gameplay access, and logout error branches
ok 519 - auth controller covers invalid request, gameplay access, and logout error branches
  ---
  duration_ms: 5.334761
  ...
# Subtest: auth models cover empty lookups and list/update branches
ok 520 - auth models cover empty lookups and list/update branches
  ---
  duration_ms: 15.579626
  ...
# Subtest: session replacement service covers no-session and deny-new policy branches
ok 521 - session replacement service covers no-session and deny-new policy branches
  ---
  duration_ms: 0.924275
  ...
# Subtest: login service covers missing-account, locked-account, remember-me profile denial, and missing logout session branches
ok 522 - login service covers missing-account, locked-account, remember-me profile denial, and missing logout session branches
  ---
  duration_ms: 5.83947
  ...
# Subtest: lockout policy covers missing lockout timestamps and immediate lockout triggering
ok 523 - lockout policy covers missing lockout timestamps and immediate lockout triggering
  ---
  duration_ms: 0.667039
  ...
# Subtest: mfa verification service covers missing, expired, terminal-failure, and success branches
ok 524 - mfa verification service covers missing, expired, terminal-failure, and success branches
  ---
  duration_ms: 4.969493
  ...
# Subtest: auth policy parses environment overrides and falls back to defaults
ok 525 - auth policy parses environment overrides and falls back to defaults
  ---
  duration_ms: 4.197616
  ...
# Subtest: auth schemas validate missing fields and remember-me requests
ok 526 - auth schemas validate missing fields and remember-me requests
  ---
  duration_ms: 0.48351
  ...
# Subtest: auth metadata redaction and event logging hide secrets
ok 527 - auth metadata redaction and event logging hide secrets
  ---
  duration_ms: 0.561835
  ...
# Subtest: profile completeness service and error response helpers cover complete and partial profiles
ok 528 - profile completeness service and error response helpers cover complete and partial profiles
  ---
  duration_ms: 1.024845
  ...
# Subtest: role access and session validity guard reject missing, invalid, and wrong-role sessions
ok 529 - role access and session validity guard reject missing, invalid, and wrong-role sessions
  ---
  duration_ms: 1.37777
  ...
# Subtest: session presence service covers fallback timestamps, online windows, and heartbeat throttling
ok 530 - session presence service covers fallback timestamps, online windows, and heartbeat throttling
  ---
  duration_ms: 0.642535
  ...
# Subtest: request policy rejects invalid guest, invalid registered, and non-registered active sessions
ok 531 - request policy rejects invalid guest, invalid registered, and non-registered active sessions
  ---
  duration_ms: 9.40495
  ...
# Subtest: access service covers ranked-match restriction and storage-unavailable read messaging
ok 532 - access service covers ranked-match restriction and storage-unavailable read messaging
  ---
  duration_ms: 0.586143
  ...
# Subtest: ensure service rethrows unexpected repository errors
ok 533 - ensure service rethrows unexpected repository errors
  ---
  duration_ms: 0.40811
  ...
# Subtest: read service handles storage failures and rethrows unknown read failures
ok 534 - read service handles storage failures and rethrows unknown read failures
  ---
  duration_ms: 0.524285
  ...
# Subtest: operational event model clear removes all stored events
ok 535 - operational event model clear removes all stored events
  ---
  duration_ms: 1.957429
  ...
# Subtest: submitConnection uses submittedCanonicalPlayerId when selected resolution succeeds
ok 536 - submitConnection uses submittedCanonicalPlayerId when selected resolution succeeds
  ---
  duration_ms: 8.985295
  ...
# Subtest: submitConnection publishes a default 30-second turn timer when runtime turnTimerSeconds is invalid
ok 537 - submitConnection publishes a default 30-second turn timer when runtime turnTimerSeconds is invalid
  ---
  duration_ms: 0.926659
  ...
# Subtest: submitConnection falls back to the clock timestamp when the timer state omits serverTimestamp
ok 538 - submitConnection falls back to the clock timestamp when the timer state omits serverTimestamp
  ---
  duration_ms: 0.704423
  ...
# Subtest: resolveAmbiguousSubmission throws when submission does not exist
ok 539 - resolveAmbiguousSubmission throws when submission does not exist
  ---
  duration_ms: 0.840976
  ...
# Subtest: resolveAmbiguousSubmission replays existing non-ambiguous outcomes unchanged
ok 540 - resolveAmbiguousSubmission replays existing non-ambiguous outcomes unchanged
  ---
  duration_ms: 0.419931
  ...
# Subtest: resolveAmbiguousSubmission rejects when the selected candidate does not exist in disambiguation
ok 541 - resolveAmbiguousSubmission rejects when the selected candidate does not exist in disambiguation
  ---
  duration_ms: 2.320347
  ...
# Subtest: resolveAmbiguousSubmission accepts a selected candidate and finalizes the submission
ok 542 - resolveAmbiguousSubmission accepts a selected candidate and finalizes the submission
  ---
  duration_ms: 0.689527
  ...
# Subtest: resolveAmbiguousSubmission returns a rate-limited response before candidate resolution
ok 543 - resolveAmbiguousSubmission returns a rate-limited response before candidate resolution
  ---
  duration_ms: 0.751255
  ...
# Subtest: submitConnection uses the default observability logger when a submission is rate-limited
ok 544 - submitConnection uses the default observability logger when a submission is rate-limited
  ---
  duration_ms: 0.463805
  ...
# Subtest: submitConnection uses default rate-limit fallback values when cooldown and state are absent
ok 545 - submitConnection uses default rate-limit fallback values when cooldown and state are absent
  ---
  duration_ms: 0.419875
  ...
# Subtest: submitConnection rejects unsupported-league-only evidence with the documented reason code
ok 546 - submitConnection rejects unsupported-league-only evidence with the documented reason code
  ---
  duration_ms: 1.892016
  ...
# Subtest: submitConnection rejects with no-evidence when unsupported-league candidates are omitted
ok 547 - submitConnection rejects with no-evidence when unsupported-league candidates are omitted
  ---
  duration_ms: 0.468691
  ...
# Subtest: submitConnection keeps accepted gameplay results even when spectator fan-out fails
ok 548 - submitConnection keeps accepted gameplay results even when spectator fan-out fails
  ---
  duration_ms: 0.517695
  ...
# Subtest: submitConnection returns timeout conflict when timer has already expired using default timeout resolution fallback
ok 549 - submitConnection returns timeout conflict when timer has already expired using default timeout resolution fallback
  ---
  duration_ms: 0.369661
  ...
# Subtest: submitConnection publishes timeout resolution when expiry handling returns a non-duplicate timeout result
ok 550 - submitConnection publishes timeout resolution when expiry handling returns a non-duplicate timeout result
  ---
  duration_ms: 0.443096
  ...
# Subtest: submitConnection tolerates timeout publish calls through the default timeout realtime fallback
ok 551 - submitConnection tolerates timeout publish calls through the default timeout realtime fallback
  ---
  duration_ms: 0.379257
  ...
# Subtest: submitConnection falls back to resolvePlayerIdentity when selected canonical resolver is not implemented
ok 552 - submitConnection falls back to resolvePlayerIdentity when selected canonical resolver is not implemented
  ---
  duration_ms: 0.499947
  ...
# Subtest: conflict precedence policy handles nullish timestamps and tie-breakers
ok 553 - conflict precedence policy handles nullish timestamps and tie-breakers
  ---
  duration_ms: 14.777284
  ...
# Subtest: conflict precedence policy orders by timestamp when available
ok 554 - conflict precedence policy orders by timestamp when available
  ---
  duration_ms: 0.344447
  ...
# Subtest: conflict precedence comparison handles both timestamps parsing correctly
ok 555 - conflict precedence comparison handles both timestamps parsing correctly
  ---
  duration_ms: 0.200049
  ...
# Subtest: conflict precedence winner fallback uses else branch and reports tieBreak false
ok 556 - conflict precedence winner fallback uses else branch and reports tieBreak false
  ---
  duration_ms: 0.184897
  ...
# Subtest: conflict precedence selectWinner takes right branch when left comparison loses
ok 557 - conflict precedence selectWinner takes right branch when left comparison loses
  ---
  duration_ms: 0.175007
  ...
# Subtest: conflict precedence comparison uses fallback when timestamps fail to parse
ok 558 - conflict precedence comparison uses fallback when timestamps fail to parse
  ---
  duration_ms: 0.227355
  ...
# Subtest: match progress snapshot service hashes undefined chains and guards null snapshots
ok 559 - match progress snapshot service hashes undefined chains and guards null snapshots
  ---
  duration_ms: 0.310194
  ...
# Subtest: match progress snapshot service recognizes identical captures and detects differences
ok 560 - match progress snapshot service recognizes identical captures and detects differences
  ---
  duration_ms: 0.188952
  ...
# Subtest: match progress snapshot service returns false when after snapshot is missing
ok 561 - match progress snapshot service returns false when after snapshot is missing
  ---
  duration_ms: 0.165125
  ...
# Subtest: match progress snapshot service returns false when both snapshots are missing
ok 562 - match progress snapshot service returns false when both snapshots are missing
  ---
  duration_ms: 0.152562
  ...
# Subtest: join attempt service uses realtime participant owner when active turn missing
ok 563 - join attempt service uses realtime participant owner when active turn missing
  ---
  duration_ms: 1.95206
  ...
# Subtest: join attempt service falls back to lobby participant owner when realtime participant id missing
ok 564 - join attempt service falls back to lobby participant owner when realtime participant id missing
  ---
  duration_ms: 0.353102
  ...
# Subtest: join attempt service honors match active turn participant id when provided
ok 565 - join attempt service honors match active turn participant id when provided
  ---
  duration_ms: 0.29355
  ...
# Subtest: join attempt service clamps negative timer remaining to zero
ok 566 - join attempt service clamps negative timer remaining to zero
  ---
  duration_ms: 0.305801
  ...
# Subtest: join attempt service defaults timer when override supplies null
ok 567 - join attempt service defaults timer when override supplies null
  ---
  duration_ms: 0.338499
  ...
# Subtest: join attempt service falls back to lobby participant id when realtime participant id is undefined
ok 568 - join attempt service falls back to lobby participant id when realtime participant id is undefined
  ---
  duration_ms: 0.328597
  ...
# Subtest: submission validation service normalizes non-string input and falls back to submitted canonical ids
ok 569 - submission validation service normalizes non-string input and falls back to submitted canonical ids
  ---
  duration_ms: 1.056086
  ...
# Subtest: submission validation service maps invalid input errors and populates default message fields
ok 570 - submission validation service maps invalid input errors and populates default message fields
  ---
  duration_ms: 0.657651
  ...
# Subtest: submission validation service fills rejected-event defaults when timer metadata is missing
ok 571 - submission validation service fills rejected-event defaults when timer metadata is missing
  ---
  duration_ms: 0.503427
  ...
# Subtest: submission validation service handles duplicate reservations without a blocking policy
ok 572 - submission validation service handles duplicate reservations without a blocking policy
  ---
  duration_ms: 1.547598
  ...
# Subtest: submission validation service adds blocked-powerup error for participant-specific policies
ok 573 - submission validation service adds blocked-powerup error for participant-specific policies
  ---
  duration_ms: 0.691503
  ...
# Subtest: submission validation service appends powerup blocked errors and prior chain context
ok 574 - submission validation service appends powerup blocked errors and prior chain context
  ---
  duration_ms: 0.504262
  ...
# Subtest: submission validation service publishes unavailable events with default metadata
ok 575 - submission validation service publishes unavailable events with default metadata
  ---
  duration_ms: 0.504054
  ...
# Subtest: submission validation service honors canonical resolver unavailable outcomes
ok 576 - submission validation service honors canonical resolver unavailable outcomes
  ---
  duration_ms: 0.455155
  ...
# Subtest: submission validation service releases reservation when validation throws
ok 577 - submission validation service releases reservation when validation throws
  ---
  duration_ms: 0.75943
  ...
# Subtest: submission validation service returns unavailable when reservation cannot be obtained
ok 578 - submission validation service returns unavailable when reservation cannot be obtained
  ---
  duration_ms: 0.391074
  ...
# Subtest: submission validation service releases reservation when connection returns non-accepted status
ok 579 - submission validation service releases reservation when connection returns non-accepted status
  ---
  duration_ms: 0.40412
  ...
# Subtest: submission validation service reuses stored responses and sets serverAcceptedAt when missing
ok 580 - submission validation service reuses stored responses and sets serverAcceptedAt when missing
  ---
  duration_ms: 0.350572
  ...
# Subtest: submission validation service populates serverAcceptedAt for new accepted results
ok 581 - submission validation service populates serverAcceptedAt for new accepted results
  ---
  duration_ms: 0.412815
  ...
# Subtest: connection state policy keeps timeout loss eligibility when marking unresponsive
ok 582 - connection state policy keeps timeout loss eligibility when marking unresponsive
  ---
  duration_ms: 0.644197
  ...
# Subtest: reconnect service rejects reconnects when timer metadata is missing
ok 583 - reconnect service rejects reconnects when timer metadata is missing
  ---
  duration_ms: 0.492195
  ...
# Subtest: timeout outcome resolver handles both-disconnected paths with missing turn owners
ok 584 - timeout outcome resolver handles both-disconnected paths with missing turn owners
  ---
  duration_ms: 0.673819
  ...
# Subtest: timeout result delivery service skips delivery when no participants exist
ok 585 - timeout result delivery service skips delivery when no participants exist
  ---
  duration_ms: 0.33429
  ...
# Subtest: match runtime service covers creation defaults and submission transitions
ok 586 - match runtime service covers creation defaults and submission transitions
  ---
  duration_ms: 2.394742
  ...
# Subtest: conflict precedence policy evaluates timestamp differences before submission ids
ok 587 - conflict precedence policy evaluates timestamp differences before submission ids
  ---
  duration_ms: 0.186202
  ...
# Subtest: match progress snapshot compares snapshots across every field
ok 588 - match progress snapshot compares snapshots across every field
  ---
  duration_ms: 0.187705
  ...
# Subtest: join attempt runtime helper skips realtime setup when runtime already exists
ok 589 - join attempt runtime helper skips realtime setup when runtime already exists
  ---
  duration_ms: 0.316019
  ...
# Subtest: private lobby start reuses existing match runtime without recreating metadata
ok 590 - private lobby start reuses existing match runtime without recreating metadata
  ---
  duration_ms: 0.83929
  ...
# Subtest: conflict precedence policy applies tie-break when timestamps parse equal
ok 591 - conflict precedence policy applies tie-break when timestamps parse equal
  ---
  duration_ms: 0.227187
  ...
# Subtest: match progress snapshot hashes provided chain player ids
ok 592 - match progress snapshot hashes provided chain player ids
  ---
  duration_ms: 0.194864
  ...
# Subtest: join attempt runtime helper creates runtime when realtime match is missing
ok 593 - join attempt runtime helper creates runtime when realtime match is missing
  ---
  duration_ms: 0.398286
  ...
# Subtest: private lobby start creates new runtime and realtime match when none exist
ok 594 - private lobby start creates new runtime and realtime match when none exist
  ---
  duration_ms: 1.118998
  ...
# Subtest: private lobby start skips realtime sync when realtime service is unavailable
ok 595 - private lobby start skips realtime sync when realtime service is unavailable
  ---
  duration_ms: 0.521908
  ...
# Subtest: private lobby start clears timers when the existing match is completed
ok 596 - private lobby start clears timers when the existing match is completed
  ---
  duration_ms: 0.476655
  ...
# Subtest: private lobby start keeps runtime owner when active turn missing but participants have ids
ok 597 - private lobby start keeps runtime owner when active turn missing but participants have ids
  ---
  duration_ms: 0.408046
  ...
# Subtest: private lobby start falls back to host turn owner when match participants lack ids
ok 598 - private lobby start falls back to host turn owner when match participants lack ids
  ---
  duration_ms: 0.367809
  ...
# Subtest: turn timer authority retains owner when participants list absent
ok 599 - turn timer authority retains owner when participants list absent
  ---
  duration_ms: 0.324189
  ...
# Subtest: turn timer authority cycles owner when timer expires and participants available
ok 600 - turn timer authority cycles owner when timer expires and participants available
  ---
  duration_ms: 0.195729
  ...
# Subtest: turn timer authority retains owner when participants list is empty
ok 601 - turn timer authority retains owner when participants list is empty
  ---
  duration_ms: 0.335792
  ...
# Subtest: turn timer authority selects first participant when turn owner no longer exists
ok 602 - turn timer authority selects first participant when turn owner no longer exists
  ---
  duration_ms: 0.217232
  ...
# Subtest: turn timer authority retains owner when next participant id is missing
ok 603 - turn timer authority retains owner when next participant id is missing
  ---
  duration_ms: 0.920786
  ...
# Subtest: uc44 helper utilities cover fallback branches for guidance, normalization, retry, and lifecycle defaults
ok 604 - uc44 helper utilities cover fallback branches for guidance, normalization, retry, and lifecycle defaults
  ---
  duration_ms: 3.871196
  ...
# Subtest: operational signal service ignores rejection errors that do not provide a reason category
ok 605 - operational signal service ignores rejection errors that do not provide a reason category
  ---
  duration_ms: 2.35193
  ...
# Subtest: submission validation service uses clock defaults when server timestamps are omitted and handles empty errors
ok 606 - submission validation service uses clock defaults when server timestamps are omitted and handles empty errors
  ---
  duration_ms: 1.027877
  ...
# Subtest: spectator input guard resolves spectator identity from guest session id when account id is absent
ok 607 - spectator input guard resolves spectator identity from guest session id when account id is absent
  ---
  duration_ms: 0.482041
  ...
# Subtest: validation latency metrics summarize includes rejected_no_evidence outcomes in threshold calculations
ok 608 - validation latency metrics summarize includes rejected_no_evidence outcomes in threshold calculations
  ---
  duration_ms: 0.436243
  ...
# Subtest: match runtime service applies blocked player policy updates including null-safe resets
ok 609 - match runtime service applies blocked player policy updates including null-safe resets
  ---
  duration_ms: 0.968939
  ...
# Subtest: player identity resolution returns null display name for blank canonical ids without reading repository data
ok 610 - player identity resolution returns null display name for blank canonical ids without reading repository data
  ---
  duration_ms: 0.310717
  ...
# Subtest: submission validation service covers not-found, forbidden, and non-cancelable error branches
ok 611 - submission validation service covers not-found, forbidden, and non-cancelable error branches
  ---
  duration_ms: 1.30485
  ...
# Subtest: submission validation service reuses retry windows and marks recovered terminal state
ok 612 - submission validation service reuses retry windows and marks recovered terminal state
  ---
  duration_ms: 0.617006
  ...
# Subtest: connection validation service rethrows unexpected teammate lookup errors
ok 613 - connection validation service rethrows unexpected teammate lookup errors
  ---
  duration_ms: 1.37
  ...
# Subtest: connection validation service evidence reference guards reject non-accepted and missing-evidence submissions
ok 614 - connection validation service evidence reference guards reject non-accepted and missing-evidence submissions
  ---
  duration_ms: 0.772092
  ...
# Subtest: connection validation default uc44 fallback sets message and reason code to null when no primary error is present
ok 615 - connection validation default uc44 fallback sets message and reason code to null when no primary error is present
  ---
  duration_ms: 0.72458
  ...
# Subtest: connection validation applies timerBehavior fallback when custom uc44 responses omit timerBehavior
ok 616 - connection validation applies timerBehavior fallback when custom uc44 responses omit timerBehavior
  ---
  duration_ms: 0.647407
  ...
# Subtest: connection validation uses default disambiguation resolver and blocked-policy fallback names
ok 617 - connection validation uses default disambiguation resolver and blocked-policy fallback names
  ---
  duration_ms: 1.368218
  ...
# Subtest: connection validation resolves blocking policy when blocked-player policies are absent on the match object
ok 618 - connection validation resolves blocking policy when blocked-player policies are absent on the match object
  ---
  duration_ms: 0.363011
  ...
# Subtest: connection validation ignores unsupported or out-of-scope blocking policies
ok 619 - connection validation ignores unsupported or out-of-scope blocking policies
  ---
  duration_ms: 0.767351
  ...
# Subtest: connection validation ignores matching unsupported and empty blocking criteria
ok 620 - connection validation ignores matching unsupported and empty blocking criteria
  ---
  duration_ms: 0.603696
  ...
# Subtest: connection validation rejects exact team-id and matching year blocking policies
ok 621 - connection validation rejects exact team-id and matching year blocking policies
  ---
  duration_ms: 0.599484
  ...
# Subtest: demo player selection env parses comma lists, booleans, and optional strings with fallbacks
ok 622 - demo player selection env parses comma lists, booleans, and optional strings with fallbacks
  ---
  duration_ms: 4.162939
  ...
# Subtest: demo player selection env treats missing comma-delimited values as empty lists
ok 623 - demo player selection env treats missing comma-delimited values as empty lists
  ---
  duration_ms: 0.726719
  ...
# Subtest: challenge generation policy uses demo challenge when configured
ok 624 - challenge generation policy uses demo challenge when configured
  ---
  duration_ms: 1.496952
  ...
# Subtest: challenge generation policy honors demo eligibility predicate
ok 625 - challenge generation policy honors demo eligibility predicate
  ---
  duration_ms: 0.342355
  ...
# Subtest: challenge generation policy skips demo challenge when demo end player is missing
ok 626 - challenge generation policy skips demo challenge when demo end player is missing
  ---
  duration_ms: 0.317555
  ...
# Subtest: challenge generation policy treats unknown demo eligible-account lists as ineligible
ok 627 - challenge generation policy treats unknown demo eligible-account lists as ineligible
  ---
  duration_ms: 0.241718
  ...
# Subtest: challenge generation policy skips demo challenge when demo player ids are blank strings
ok 628 - challenge generation policy skips demo challenge when demo player ids are blank strings
  ---
  duration_ms: 0.231326
  ...
# Subtest: challenge generation policy skips demo challenge when demo start and end players match
ok 629 - challenge generation policy skips demo challenge when demo start and end players match
  ---
  duration_ms: 0.259685
  ...
# Subtest: challenge generation policy skips demo challenge when demo shortest path length is invalid
ok 630 - challenge generation policy skips demo challenge when demo shortest path length is invalid
  ---
  duration_ms: 0.261286
  ...
# Subtest: private lobby start service treats unknown demo eligibility lists as ineligible
ok 631 - private lobby start service treats unknown demo eligibility lists as ineligible
  ---
  duration_ms: 1.901825
  ...
# Subtest: private lobby start service uses demo eligibility predicate when provided
ok 632 - private lobby start service uses demo eligibility predicate when provided
  ---
  duration_ms: 0.549981
  ...
# Subtest: private lobby start service honors demo eligibility arrays
ok 633 - private lobby start service honors demo eligibility arrays
  ---
  duration_ms: 0.432504
  ...
# Subtest: private lobby start service honors demo multiplayer forced starting player id when eligible
ok 634 - private lobby start service honors demo multiplayer forced starting player id when eligible
  ---
  duration_ms: 0.479116
  ...
# Subtest: demo player selection policy maps eligible usernames to account ids (lines 480-486)
ok 635 - demo player selection policy maps eligible usernames to account ids (lines 480-486)
  ---
  duration_ms: 2.486231
  ...
# Subtest: demo player selection policy rejects invalid account id inputs (lines 492-496)
ok 636 - demo player selection policy rejects invalid account id inputs (lines 492-496)
  ---
  duration_ms: 0.299069
  ...
# Subtest: notification publisher clones payloads, caps replay history, multicasts, unsubscribes, and clears state
ok 637 - notification publisher clones payloads, caps replay history, multicasts, unsubscribes, and clears state
  ---
  duration_ms: 5.12862
  ...
# Subtest: notification websocket server handles wrong paths, invalid upgrades, unauthorized requests, and missing realtime configuration
ok 638 - notification websocket server handles wrong paths, invalid upgrades, unauthorized requests, and missing realtime configuration
  ---
  duration_ms: 2.754454
  ...
# Subtest: notification websocket server rejects inactive and guest sessions during authentication
ok 639 - notification websocket server rejects inactive and guest sessions during authentication
  ---
  duration_ms: 0.436584
  ...
# Subtest: notification websocket server uses default host and rejects missing upgrade headers and missing notification context
ok 640 - notification websocket server uses default host and rejects missing upgrade headers and missing notification context
  ---
  duration_ms: 0.502002
  ...
# Subtest: notification websocket server replays recent events with short, medium, and long frames and stops replay when the socket disconnects
ok 641 - notification websocket server replays recent events with short, medium, and long frames and stops replay when the socket disconnects
  ---
  duration_ms: 7.212255
  ...
# Subtest: mfa code hasher produces stable hashes and verifies matching and non-matching codes
ok 642 - mfa code hasher produces stable hashes and verifies matching and non-matching codes
  ---
  duration_ms: 0.343381
  ...
# Subtest: direct-message controller forwards inbox loading failures to next()
ok 643 - direct-message controller forwards inbox loading failures to next()
  ---
  duration_ms: 0.429048
  ...
# Subtest: direct-message controller defaults the inbox limit when the query limit is invalid
ok 644 - direct-message controller defaults the inbox limit when the query limit is invalid
  ---
  duration_ms: 0.495644
  ...
# Subtest: direct-message repository preserves null inbox rows from storage adapters
ok 645 - direct-message repository preserves null inbox rows from storage adapters
  ---
  duration_ms: 1.950123
  ...
# Subtest: spectate invite router maps received invites and forwards list failures through error middleware
ok 646 - spectate invite router maps received invites and forwards list failures through error middleware
  ---
  duration_ms: 73.128963
  ...
# Subtest: spectate invite service lists received invites with sender-name resolution, expiry filtering, and fallback labels
ok 647 - spectate invite service lists received invites with sender-name resolution, expiry filtering, and fallback labels
  ---
  duration_ms: 4.080586
  ...
# Subtest: spectate invite service sorts received invites by updatedAt and falls back to createdAt when updatedAt is missing
ok 648 - spectate invite service sorts received invites by updatedAt and falls back to createdAt when updatedAt is missing
  ---
  duration_ms: 0.474245
  ...
# Subtest: spectate invite service sorts received invites by createdAt when compared invites both omit updatedAt
ok 649 - spectate invite service sorts received invites by createdAt when compared invites both omit updatedAt
  ---
  duration_ms: 0.427108
  ...
# Subtest: spectate invite service falls back to the registered-player label when received-invite sender lookups throw
ok 650 - spectate invite service falls back to the registered-player label when received-invite sender lookups throw
  ---
  duration_ms: 0.415085
  ...
# Subtest: match-powerup models and services omit empty initiating display names from review and reconnect payloads
ok 651 - match-powerup models and services omit empty initiating display names from review and reconnect payloads
  ---
  duration_ms: 1.340267
  ...
# Subtest: registration validator reports MFA-specific missing and format errors
ok 652 - registration validator reports MFA-specific missing and format errors
  ---
  duration_ms: 5.00689
  ...
# Subtest: registration transaction service stores sealed TOTP secrets only for verified MFA setups
ok 653 - registration transaction service stores sealed TOTP secrets only for verified MFA setups
  ---
  duration_ms: 3.326027
  ...
# Subtest: registration transaction service rejects expired MFA setup records and invalid authenticator codes
ok 654 - registration transaction service rejects expired MFA setup records and invalid authenticator codes
  ---
  duration_ms: 1.433823
  ...
# Subtest: join attempt service omits blank participant display names when projecting lobby participants into a started match
ok 655 - join attempt service omits blank participant display names when projecting lobby participants into a started match
  ---
  duration_ms: 8.649255
  ...
# Subtest: private lobby start service preserves trimmed display names when projecting participants into a started match
ok 656 - private lobby start service preserves trimmed display names when projecting participants into a started match
  ---
  duration_ms: 1.57654
  ...
# Subtest: source normalization resolves fallback player name fields when display-name aliases are absent
ok 657 - source normalization resolves fallback player name fields when display-name aliases are absent
  ---
  duration_ms: 16.574712
  ...
# Subtest: candidate dataset service merges display names by quality and emits a sorted context snapshot
ok 658 - candidate dataset service merges display names by quality and emits a sorted context snapshot
  ---
  duration_ms: 3.936516
  ...
# Subtest: candidate dataset service replaces initial-style names when full names are available
ok 659 - candidate dataset service replaces initial-style names when full names are available
  ---
  duration_ms: 0.810118
  ...
# Subtest: join attempt service falls back to the first relationship candidate when random starter selection is invalid
ok 660 - join attempt service falls back to the first relationship candidate when random starter selection is invalid
  ---
  duration_ms: 5.666236
  ...
# Subtest: join attempt service falls back to the first relationship candidate when no random implementation is provided
ok 661 - join attempt service falls back to the first relationship candidate when no random implementation is provided
  ---
  duration_ms: 1.074517
  ...
# Subtest: private lobby start service falls back to the first relationship candidate when random starter selection is invalid
ok 662 - private lobby start service falls back to the first relationship candidate when random starter selection is invalid
  ---
  duration_ms: 1.527959
  ...
# Subtest: join attempt service preserves ranked mode when a ranked public lobby starts
ok 663 - join attempt service preserves ranked mode when a ranked public lobby starts
  ---
  duration_ms: 1.27014
  ...
# Subtest: dataset publication service exposes active/fallback accessors and rejects failed candidates
ok 664 - dataset publication service exposes active/fallback accessors and rejects failed candidates
  ---
  duration_ms: 1.39202
  ...
# Subtest: dataset publication service updates canonical players, preserves better names, and replaces active relationships
ok 665 - dataset publication service updates canonical players, preserves better names, and replaces active relationships
  ---
  duration_ms: 1.84367
  ...
# Subtest: dataset publication service appends scheduled relationships without replacing existing ones
ok 666 - dataset publication service appends scheduled relationships without replacing existing ones
  ---
  duration_ms: 0.567324
  ...
# Subtest: dataset publication service ignores blank canonical ids in relationship snapshots before downstream failures
ok 667 - dataset publication service ignores blank canonical ids in relationship snapshots before downstream failures
  ---
  duration_ms: 0.490408
  ...
# Subtest: dataset publication service uses candidate changed-player hints to avoid full snapshot player scans
ok 668 - dataset publication service uses candidate changed-player hints to avoid full snapshot player scans
  ---
  duration_ms: 0.516595
  ...
# Subtest: private lobby rematch handler returns mapped payload and forwards service errors
ok 669 - private lobby rematch handler returns mapped payload and forwards service errors
  ---
  duration_ms: 4.643664
  ...
# Subtest: chat history service leaves ended streams ended when activate is requested
ok 670 - chat history service leaves ended streams ended when activate is requested
  ---
  duration_ms: 0.82442
  ...
# Subtest: guest summary snapshot normalizes non-array recent games
ok 671 - guest summary snapshot normalizes non-array recent games
  ---
  duration_ms: 0.957355
  ...
# Subtest: profile summary service uses default guest session model fallback
ok 672 - profile summary service uses default guest session model fallback
  ---
  duration_ms: 0.521131
  ...
# Subtest: turn timer service clears only matching scopes and preserves other matches
ok 673 - turn timer service clears only matching scopes and preserves other matches
  ---
  duration_ms: 0.785123
  ...
# Subtest: timer service clear falls back when turn timer clear API is unavailable
ok 674 - timer service clear falls back when turn timer clear API is unavailable
  ---
  duration_ms: 0.278119
  ...
# Subtest: timeout resolution clearForMatch removes latest and scoped timeout entries
ok 675 - timeout resolution clearForMatch removes latest and scoped timeout entries
  ---
  duration_ms: 1.629719
  ...
# Subtest: private lobby rematch service covers not-found, forbidden, guest ownership transfer block, and null host account transfer
ok 676 - private lobby rematch service covers not-found, forbidden, guest ownership transfer block, and null host account transfer
  ---
  duration_ms: 2.163622
  ...
# Subtest: private lobby lifecycle service allows host leave only after completed match runtime
ok 677 - private lobby lifecycle service allows host leave only after completed match runtime
  ---
  duration_ms: 0.815141
  ...
# Subtest: private lobby start service clears stale timers when an already-started lobby runtime is completed
ok 678 - private lobby start service clears stale timers when an already-started lobby runtime is completed
  ---
  duration_ms: 1.386176
  ...
# Subtest: private lobby start service finalizes prematch setup using account fallback identities and skips identity-less participants
ok 679 - private lobby start service finalizes prematch setup using account fallback identities and skips identity-less participants
  ---
  duration_ms: 1.022961
  ...
# Subtest: match outcome profile sync service covers empty active lists and guest fallback updates
ok 680 - match outcome profile sync service covers empty active lists and guest fallback updates
  ---
  duration_ms: 1.215037
  ...
# Subtest: match outcome profile sync service covers label mapping, default ratings, and guest win/loss profile updates
ok 681 - match outcome profile sync service covers label mapping, default ratings, and guest win/loss profile updates
  ---
  duration_ms: 1.050938
  ...
# Subtest: match outcome profile sync service covers profile-create fallback and stale dynamic participant identifiers
ok 682 - match outcome profile sync service covers profile-create fallback and stale dynamic participant identifiers
  ---
  duration_ms: 0.753678
  ...
# Subtest: match outcome profile sync service covers non-array participant inputs and fallback rating/integer branches
ok 683 - match outcome profile sync service covers non-array participant inputs and fallback rating/integer branches
  ---
  duration_ms: 0.412446
  ...
# Subtest: match outcome profile sync service keeps ratings unchanged for non-ranked matches
ok 684 - match outcome profile sync service keeps ratings unchanged for non-ranked matches
  ---
  duration_ms: 0.490422
  ...
# Subtest: registration validator reports missing email when omitted
ok 685 - registration validator reports missing email when omitted
  ---
  duration_ms: 3.071625
  ...
# Subtest: registration metrics snapshot returns minute-keyed count clones
ok 686 - registration metrics snapshot returns minute-keyed count clones
  ---
  duration_ms: 0.783221
  ...
# Subtest: security event logger reset clears recorded events
ok 687 - security event logger reset clears recorded events
  ---
  duration_ms: 1.120304
  ...
# Subtest: player account model finds by canonical email for existing rows
ok 688 - player account model finds by canonical email for existing rows
  ---
  duration_ms: 7.697718
  ...
# Subtest: player competitive profile model stores true match-history flag
ok 689 - player competitive profile model stores true match-history flag
  ---
  duration_ms: 11.54498
  ...
# Subtest: normalizeRegistrationInput defaults username and password for non-string payload values
ok 690 - normalizeRegistrationInput defaults username and password for non-string payload values
  ---
  duration_ms: 0.351802
  ...
# Subtest: formatRetryAfterHuman handles seconds-only retry windows
ok 691 - formatRetryAfterHuman handles seconds-only retry windows
  ---
  duration_ms: 0.208318
  ...
# Subtest: registration validation service raises duplicate username error
ok 692 - registration validation service raises duplicate username error
  ---
  duration_ms: 0.811922
  ...
# Subtest: registration transaction service emits duplicate-email conflict errors
ok 693 - registration transaction service emits duplicate-email conflict errors
  ---
  duration_ms: 1.108355
  ...
# Subtest: registration create service handles replay return from transactional create and duplicate-race fallback
ok 694 - registration create service handles replay return from transactional create and duplicate-race fallback
  ---
  duration_ms: 0.976526
  ...
# Subtest: registration routes use errorCode fallback category when no fieldErrors are provided
ok 695 - registration routes use errorCode fallback category when no fieldErrors are provided
  ---
  duration_ms: 33.961972
  ...
# Subtest: server turn-duration resolver falls back for negative configured values
ok 696 - server turn-duration resolver falls back for negative configured values
  ---
  duration_ms: 59.026692
  ...
# Subtest: runCliEntry invokes starter when argv path matches filename
ok 697 - runCliEntry invokes starter when argv path matches filename
  ---
  duration_ms: 0.196308
  ...
# Subtest: chain snapshot service skips accepted submissions without ids and de-duplicates alternate usage keys
ok 698 - chain snapshot service skips accepted submissions without ids and de-duplicates alternate usage keys
  ---
  duration_ms: 4.275071
  ...
# Subtest: dataset version repository exposes metadata helpers and clones list results
ok 699 - dataset version repository exposes metadata helpers and clones list results
  ---
  duration_ms: 2.077876
  ...
# Subtest: dataset version metadata helpers throw when no published dataset rows remain
ok 700 - dataset version metadata helpers throw when no published dataset rows remain
  ---
  duration_ms: 9.434075
  ...
# Subtest: sqlite dataset version repository serializes malformed cloned snapshots as empty arrays
ok 701 - sqlite dataset version repository serializes malformed cloned snapshots as empty arrays
  ---
  duration_ms: 9.761284
  ...
# Subtest: chain snapshot service treats non-array alternate contexts as empty while still counting snapshot usage
ok 702 - chain snapshot service treats non-array alternate contexts as empty while still counting snapshot usage
  ---
  duration_ms: 0.517974
  ...
# Subtest: connection validation matches exact blocked seasons and ignores unrelated year-like strings
ok 703 - connection validation matches exact blocked seasons and ignores unrelated year-like strings
  ---
  duration_ms: 3.875235
  ...
# Subtest: connection validation reports plural exhausted team-year links and ignores null or non-array context records
ok 704 - connection validation reports plural exhausted team-year links and ignores null or non-array context records
  ---
  duration_ms: 66.817536
  ...
# Subtest: connection validation ignores missing metadata usage records and blank blocked-season candidates
ok 705 - connection validation ignores missing metadata usage records and blank blocked-season candidates
  ---
  duration_ms: 1.164254
  ...
# Subtest: match runtime service keeps the active participant when turn advancement pauses the match
ok 706 - match runtime service keeps the active participant when turn advancement pauses the match
  ---
  duration_ms: 4.256538
  ...
# Subtest: powerup feedback reconnect summary accepts snapshot input even when stateVersion is not an integer
ok 707 - powerup feedback reconnect summary accepts snapshot input even when stateVersion is not an integer
  ---
  duration_ms: 1.007536
  ...
# Subtest: connection validation publishTurnState resolves active player labels from playerLabel when displayName is blank
ok 708 - connection validation publishTurnState resolves active player labels from playerLabel when displayName is blank
  ---
  duration_ms: 0.910027
  ...
# Subtest: connection validation publishTurnState defaults active player name when match participants are missing
ok 709 - connection validation publishTurnState defaults active player name when match participants are missing
  ---
  duration_ms: 0.744151
  ...
# Subtest: refresh authorization accepts array-form role and secret headers
ok 710 - refresh authorization accepts array-form role and secret headers
  ---
  duration_ms: 2.489804
  ...
# Subtest: dataset refresh scheduler env parses booleans, defaults, and explicit overrides
ok 711 - dataset refresh scheduler env parses booleans, defaults, and explicit overrides
  ---
  duration_ms: 1.571697
  ...
# Subtest: external scheduler handles disabled catchup, non-retryable failures, and next-slot calculations
ok 712 - external scheduler handles disabled catchup, non-retryable failures, and next-slot calculations
  ---
  duration_ms: 2.207142
  ...
# Subtest: external scheduler skips overlapping ticks and duplicate-slot outcomes
ok 713 - external scheduler skips overlapping ticks and duplicate-slot outcomes
  ---
  duration_ms: 0.719958
  ...
# Subtest: external scheduler start and stop manage interval lifecycle and alert-delivery failures
ok 714 - external scheduler start and stop manage interval lifecycle and alert-delivery failures
  ---
  duration_ms: 24.812166
  ...
# Subtest: external scheduler covers defensive parsing, retry edge cases, and non-Error failures
ok 715 - external scheduler covers defensive parsing, retry edge cases, and non-Error failures
  ---
  duration_ms: 1.663426
  ...
# Subtest: join-attempt service initializes public match runtime with account, guest, and fallback participant mappings
ok 716 - join-attempt service initializes public match runtime with account, guest, and fallback participant mappings
  ---
  duration_ms: 6.768703
  ...
# Subtest: join-attempt service uses relationship-backed random starters with fallback defaults when relationships are unavailable
ok 717 - join-attempt service uses relationship-backed random starters with fallback defaults when relationships are unavailable
  ---
  duration_ms: 4.145552
  ...
# Subtest: join-attempt service skips runtime creation when a match already exists or fewer than two active participants remain
ok 718 - join-attempt service skips runtime creation when a match already exists or fewer than two active participants remain
  ---
  duration_ms: 1.520163
  ...
# Subtest: private-lobby start service covers not-found and already-started runtime branches
ok 719 - private-lobby start service covers not-found and already-started runtime branches
  ---
  duration_ms: 1.48592
  ...
# Subtest: private-lobby start service maps fallback guest participants and resolves default seeded starters
ok 720 - private-lobby start service maps fallback guest participants and resolves default seeded starters
  ---
  duration_ms: 1.273586
  ...
# Subtest: join-attempt and private-lobby start services normalize fallback participant identities and seeded starter selection
ok 721 - join-attempt and private-lobby start services normalize fallback participant identities and seeded starter selection
  ---
  duration_ms: 1.664203
  ...
# Subtest: join-attempt prefers a trimmed random canonical starter and private-lobby start falls back when randomIntImplementation is unavailable
ok 722 - join-attempt prefers a trimmed random canonical starter and private-lobby start falls back when randomIntImplementation is unavailable
  ---
  duration_ms: 1.141225
  ...
# Subtest: refresh-run audit service blocks overlapping run creation and delegates in-progress lookup
ok 723 - refresh-run audit service blocks overlapping run creation and delegates in-progress lookup
  ---
  duration_ms: 0.590786
  ...
# Subtest: refresh-run audit service no-change branch uses legacy dataset getter when metadata getter is unavailable
ok 724 - refresh-run audit service no-change branch uses legacy dataset getter when metadata getter is unavailable
  ---
  duration_ms: 0.422349
  ...
# Subtest: sqlite-backed dataset-version repository covers missing rows, candidate updates, listing, and current-row failures
ok 725 - sqlite-backed dataset-version repository covers missing rows, candidate updates, listing, and current-row failures
  ---
  duration_ms: 13.113091
  ...
# Subtest: sqlite-backed dataset-version repository publishCandidate falls back to empty snapshot when candidate lookup returns null at publish time
ok 726 - sqlite-backed dataset-version repository publishCandidate falls back to empty snapshot when candidate lookup returns null at publish time
  ---
  duration_ms: 5.118276
  ...
# Subtest: sqlite-backed dataset-version repository can keep refresh snapshots out of SQLite while hydrating the active dataset from the graph snapshot provider
ok 727 - sqlite-backed dataset-version repository can keep refresh snapshots out of SQLite while hydrating the active dataset from the graph snapshot provider
  ---
  duration_ms: 5.3067
  ...
# Subtest: sqlite-backed dataset-version repository falls back safely when current-graph snapshot provider is missing or throws
ok 728 - sqlite-backed dataset-version repository falls back safely when current-graph snapshot provider is missing or throws
  ---
  duration_ms: 5.984376
  ...
# Subtest: sqlite-backed dataset-version repository clone snapshot fallback branch tolerates non-array detection outcomes
ok 729 - sqlite-backed dataset-version repository clone snapshot fallback branch tolerates non-array detection outcomes
  ---
  duration_ms: 8.576249
  ...
# Subtest: sqlite and in-memory refresh-run repositories cover uniqueness, listing, and in-progress branches
ok 730 - sqlite and in-memory refresh-run repositories cover uniqueness, listing, and in-progress branches
  ---
  duration_ms: 6.379888
  ...
# Subtest: conflict precedence tieBreakApplied true when right wins with equal timestamps
ok 731 - conflict precedence tieBreakApplied true when right wins with equal timestamps
  ---
  duration_ms: 25.264428
  ...
# Subtest: conflict precedence tieBreakApplied false when right wins with different timestamps
ok 732 - conflict precedence tieBreakApplied false when right wins with different timestamps
  ---
  duration_ms: 3.427259
  ...
# Subtest: conflict precedence handles comparing both invalid timestamps (fallback to ID compare)
ok 733 - conflict precedence handles comparing both invalid timestamps (fallback to ID compare)
  ---
  duration_ms: 0.263445
  ...
# Subtest: conflict precedence left wins branch with equal timestamps (tiebreaker applies)
ok 734 - conflict precedence left wins branch with equal timestamps (tiebreaker applies)
  ---
  duration_ms: 0.23019
  ...
# Subtest: conflict precedence handles mixed valid/invalid timestamps on left side
ok 735 - conflict precedence handles mixed valid/invalid timestamps on left side
  ---
  duration_ms: 0.220843
  ...
# Subtest: conflict precedence handles mixed valid/invalid timestamps on right side
ok 736 - conflict precedence handles mixed valid/invalid timestamps on right side
  ---
  duration_ms: 0.182222
  ...
# Subtest: conflict precedence executes right-wins tie-break branch when timestamps match
ok 737 - conflict precedence executes right-wins tie-break branch when timestamps match
  ---
  duration_ms: 0.186065
  ...
# Subtest: conflict precedence tieBreakApplied calculation with Date.parse comparison
ok 738 - conflict precedence tieBreakApplied calculation with Date.parse comparison
  ---
  duration_ms: 0.185836
  ...
# Subtest: conflict precedence right branch uses nullish timestamp fallback in tieBreakApplied
ok 739 - conflict precedence right branch uses nullish timestamp fallback in tieBreakApplied
  ---
  duration_ms: 0.185071
  ...
# Subtest: join attempt service handles realtimeMatchService.getMatch throwing exception
ok 740 - join attempt service handles realtimeMatchService.getMatch throwing exception
  ---
  duration_ms: 0.514081
  ...
# Subtest: join attempt service skips realtime match create when realtime runtime already exists
ok 741 - join attempt service skips realtime match create when realtime runtime already exists
  ---
  duration_ms: 4.439461
  ...
# Subtest: join attempt service uses participant fallback and default timer for realtime runtime
ok 742 - join attempt service uses participant fallback and default timer for realtime runtime
  ---
  duration_ms: 0.482309
  ...
# Subtest: match progress snapshot hashes empty array chain
ok 743 - match progress snapshot hashes empty array chain
  ---
  duration_ms: 0.287852
  ...
# Subtest: match progress snapshot defaults missing chainPlayerIds to empty hash
ok 744 - match progress snapshot defaults missing chainPlayerIds to empty hash
  ---
  duration_ms: 0.189189
  ...
# Subtest: match progress snapshot hashes single-player chain
ok 745 - match progress snapshot hashes single-player chain
  ---
  duration_ms: 0.161776
  ...
# Subtest: match progress snapshot hashes multi-player chain with separator
ok 746 - match progress snapshot hashes multi-player chain with separator
  ---
  duration_ms: 0.161155
  ...
# Subtest: match progress snapshot isUnchanged detects chain state differences
ok 747 - match progress snapshot isUnchanged detects chain state differences
  ---
  duration_ms: 0.204711
  ...
# Subtest: match progress snapshot isUnchanged detects current player context differences
ok 748 - match progress snapshot isUnchanged detects current player context differences
  ---
  duration_ms: 0.164976
  ...
# Subtest: match progress snapshot isUnchanged detects score hash differences
ok 749 - match progress snapshot isUnchanged detects score hash differences
  ---
  duration_ms: 3.244715
  ...
# Subtest: private lobby start resolves starting player from relationship repository
ok 750 - private lobby start resolves starting player from relationship repository
  ---
  duration_ms: 0.400136
  ...
# Subtest: private lobby start realtime runtime uses default timer when turnTimerSeconds is missing
ok 751 - private lobby start realtime runtime uses default timer when turnTimerSeconds is missing
  ---
  duration_ms: 0.800895
  ...
# Subtest: private lobby start uses listRelationships when getRandomCanonicalPlayerId unavailable
ok 752 - private lobby start uses listRelationships when getRandomCanonicalPlayerId unavailable
  ---
  duration_ms: 0.256669
  ...
# Subtest: private lobby start returns DEFAULT_ID when no relationships available
ok 753 - private lobby start returns DEFAULT_ID when no relationships available
  ---
  duration_ms: 0.240748
  ...
# Subtest: private lobby start handles random selection with multiple candidates
ok 754 - private lobby start handles random selection with multiple candidates
  ---
  duration_ms: 0.209971
  ...
# Subtest: private lobby start handles randomInt returning invalid index
ok 755 - private lobby start handles randomInt returning invalid index
  ---
  duration_ms: 0.211497
  ...
# Subtest: private lobby start handles randomInt not being a function
ok 756 - private lobby start handles randomInt not being a function
  ---
  duration_ms: 0.203209
  ...
# Subtest: private lobby start resolveStartingPlayerId with whitespace-only player ID
ok 757 - private lobby start resolveStartingPlayerId with whitespace-only player ID
  ---
  duration_ms: 3.351782
  ...
# Subtest: private lobby start resolveStartingPlayerId trims returned player ID
ok 758 - private lobby start resolveStartingPlayerId trims returned player ID
  ---
  duration_ms: 0.32059
  ...
# Subtest: private lobby start resolveStartingPlayerId handles empty relationships array properly
ok 759 - private lobby start resolveStartingPlayerId handles empty relationships array properly
  ---
  duration_ms: 0.256252
  ...
# Subtest: private lobby start resolveStartingPlayerId filters out null/empty player IDs
ok 760 - private lobby start resolveStartingPlayerId filters out null/empty player IDs
  ---
  duration_ms: 0.223529
  ...
# Subtest: private lobby start creates realtime runtime when none exists
ok 761 - private lobby start creates realtime runtime when none exists
  ---
  duration_ms: 1.244164
  ...
# Subtest: turn timer authority handles non-array participants gracefully
ok 762 - turn timer authority handles non-array participants gracefully
  ---
  duration_ms: 0.379673
  ...
# Subtest: turn timer authority calculates next owner when current is at end of list
ok 763 - turn timer authority calculates next owner when current is at end of list
  ---
  duration_ms: 6.356954
  ...
# Subtest: turn timer authority wraps turn owner at end of participant list
ok 764 - turn timer authority wraps turn owner at end of participant list
  ---
  duration_ms: 0.208623
  ...
# Subtest: turn timer authority handles middle turn owner cycling correctly
ok 765 - turn timer authority handles middle turn owner cycling correctly
  ---
  duration_ms: 0.180361
  ...
# Subtest: turn timer authority handles when currentOwner is not in participants list
ok 766 - turn timer authority handles when currentOwner is not in participants list
  ---
  duration_ms: 0.185431
  ...
# Subtest: turn timer authority decays timer correctly when not expired
ok 767 - turn timer authority decays timer correctly when not expired
  ---
  duration_ms: 0.198776
  ...
# Subtest: turn timer authority preserves state object when not initialized
ok 768 - turn timer authority preserves state object when not initialized
  ---
  duration_ms: 0.291756
  ...
# Subtest: turn timer authority handles null currentOwner in nextTurnOwner calculation
ok 769 - turn timer authority handles null currentOwner in nextTurnOwner calculation
  ---
  duration_ms: 0.189671
  ...
# Subtest: turn timer authority handles participant without participantId (missing property)
ok 770 - turn timer authority handles participant without participantId (missing property)
  ---
  duration_ms: 0.186583
  ...
# Subtest: turn timer authority with missing next participant ID falls back to current owner
ok 771 - turn timer authority with missing next participant ID falls back to current owner
  ---
  duration_ms: 0.21578
  ...
# Subtest: turn timer authority falls back to null when next participant id and owner are both nullish
ok 772 - turn timer authority falls back to null when next participant id and owner are both nullish
  ---
  duration_ms: 0.168193
  ...
# Subtest: turn timer authority returns next participant with double-digit index
ok 773 - turn timer authority returns next participant with double-digit index
  ---
  duration_ms: 6.671992
  ...
# Subtest: turn timer authority wraps from last to first participant
ok 774 - turn timer authority wraps from last to first participant
  ---
  duration_ms: 0.226264
  ...
# Subtest: turn timer authority continues when timer does not expire
ok 775 - turn timer authority continues when timer does not expire
  ---
  duration_ms: 0.176492
  ...
# Subtest: turn timer authority nextTurnOwner returns exact fallback when participantId is missing (line 14)
ok 776 - turn timer authority nextTurnOwner returns exact fallback when participantId is missing (line 14)
  ---
  duration_ms: 0.170984
  ...
# Subtest: turn timer authority fallback chain: participantId missing, currentOwner exists (line 14 fallback)
ok 777 - turn timer authority fallback chain: participantId missing, currentOwner exists (line 14 fallback)
  ---
  duration_ms: 0.183726
  ...
# Subtest: turn timer authority with only currentOwner fallback when next participantId and currentOwner exist
ok 778 - turn timer authority with only currentOwner fallback when next participantId and currentOwner exist
  ---
  duration_ms: 0.168162
  ...
# Subtest: turn timer authority handles current owner with missing participantId and next also missing
ok 779 - turn timer authority handles current owner with missing participantId and next also missing
  ---
  duration_ms: 0.174141
  ...
# Subtest: turn timer authority with participants array containing undefined at critical index
ok 780 - turn timer authority with participants array containing undefined at critical index
  ---
  duration_ms: 0.16874
  ...
# Subtest: turn timer authority returns null when single participant has no id
ok 781 - turn timer authority returns null when single participant has no id
  ---
  duration_ms: 0.174795
  ...
# Subtest: conflict precedence left wins with different timestamps (tieBreakApplied false)
ok 782 - conflict precedence left wins with different timestamps (tieBreakApplied false)
  ---
  duration_ms: 0.176408
  ...
# Subtest: conflict precedence right wins with same exact timestamps (second return branch)
ok 783 - conflict precedence right wins with same exact timestamps (second return branch)
  ---
  duration_ms: 0.168929
  ...
# Subtest: conflict precedence right wins due to ID when timestamps equal (line 49 tieBreak true)
ok 784 - conflict precedence right wins due to ID when timestamps equal (line 49 tieBreak true)
  ---
  duration_ms: 0.167941
  ...
# Subtest: conflict precedence right wins due to earlier timestamp (line 49 tieBreak false)
ok 785 - conflict precedence right wins due to earlier timestamp (line 49 tieBreak false)
  ---
  duration_ms: 0.158672
  ...
# Subtest: join attempt service registers realtime match when none exists but match runtime exists
ok 786 - join attempt service registers realtime match when none exists but match runtime exists
  ---
  duration_ms: 0.265279
  ...
# Subtest: join attempt service handles realtime match params calculation with zero timer seconds
ok 787 - join attempt service handles realtime match params calculation with zero timer seconds
  ---
  duration_ms: 2.279357
  ...
# Subtest: join attempt service ensureRealtimeMatchRuntime with match throw (line 320 catch)
ok 788 - join attempt service ensureRealtimeMatchRuntime with match throw (line 320 catch)
  ---
  duration_ms: 3.741099
  ...
# Subtest: join attempt service realtime creation with explicit timerSeconds calculation (line 594)
ok 789 - join attempt service realtime creation with explicit timerSeconds calculation (line 594)
  ---
  duration_ms: 0.281112
  ...
# Subtest: private lobby start handles existing match without participants array (line 193 fallback)
ok 790 - private lobby start handles existing match without participants array (line 193 fallback)
  ---
  duration_ms: 1.655005
  ...
# Subtest: private lobby start handles existing match with participants array (no fallback)
ok 791 - private lobby start handles existing match with participants array (no fallback)
  ---
  duration_ms: 0.549468
  ...
# Subtest: private lobby start with falsy participants (line 193 fallback invoked)
ok 792 - private lobby start with falsy participants (line 193 fallback invoked)
  ---
  duration_ms: 1.953306
  ...
# Subtest: conflict precedence with invalid timestamps (NaN case for line 9-10)
ok 793 - conflict precedence with invalid timestamps (NaN case for line 9-10)
  ---
  duration_ms: 0.248235
  ...
# Subtest: conflict precedence tieBreakApplied calculation with NaN dates
ok 794 - conflict precedence tieBreakApplied calculation with NaN dates
  ---
  duration_ms: 1.228396
  ...
# Subtest: join attempt ensureRealtimeMatchRuntime error handling for getMatch throws
ok 795 - join attempt ensureRealtimeMatchRuntime error handling for getMatch throws
  ---
  duration_ms: 0.505317
  ...
# Subtest: private lobby start matches when existingMatch.participants is falsy (line 193 fallback)
ok 796 - private lobby start matches when existingMatch.participants is falsy (line 193 fallback)
  ---
  duration_ms: 0.49082
  ...
# Subtest: private lobby start when existingMatch.participants is undefined (line 193 ?? right side)
ok 797 - private lobby start when existingMatch.participants is undefined (line 193 ?? right side)
  ---
  duration_ms: 0.24185
  ...
# Subtest: turn timer authority when current owner not in participants list (index === -1)
ok 798 - turn timer authority when current owner not in participants list (index === -1)
  ---
  duration_ms: 3.004995
  ...
# Subtest: turn timer authority when first participant has no participantId
ok 799 - turn timer authority when first participant has no participantId
  ---
  duration_ms: 0.202354
  ...
# Subtest: turn timer authority when nextIndex participant has no ID and currentOwner is null
ok 800 - turn timer authority when nextIndex participant has no ID and currentOwner is null
  ---
  duration_ms: 0.170978
  ...
# Subtest: turn timer authority fallback to currentOwner when nextIndex has no participantId
ok 801 - turn timer authority fallback to currentOwner when nextIndex has no participantId
  ---
  duration_ms: 0.162604
  ...
# Subtest: turn timer authority triple ?? cascade (nextIndex=falsy, currentOwner=null)
ok 802 - turn timer authority triple ?? cascade (nextIndex=falsy, currentOwner=null)
  ---
  duration_ms: 0.513251
  ...
# Subtest: turn timer authority line 14 when nextIndex has valid participantId
ok 803 - turn timer authority line 14 when nextIndex has valid participantId
  ---
  duration_ms: 0.183054
  ...
# Subtest: turn timer authority returns null when all alternatives exhaust
ok 804 - turn timer authority returns null when all alternatives exhaust
  ---
  duration_ms: 0.16697
  ...
# Subtest: conflict precedence compareTimestamps with valid left and NaN right
ok 805 - conflict precedence compareTimestamps with valid left and NaN right
  ---
  duration_ms: 0.167562
  ...
# Subtest: join attempt service handles realtimeMatchService without required methods
ok 806 - join attempt service handles realtimeMatchService without required methods
  ---
  duration_ms: 0.238842
  ...
# Subtest: sqlite connection creates file-backed databases and runs migrations
ok 807 - sqlite connection creates file-backed databases and runs migrations
  ---
  duration_ms: 31.356796
  ...
# Subtest: player account and profile models return null for missing records and support false flags
ok 808 - player account and profile models return null for missing records and support false flags
  ---
  duration_ms: 6.661849
  ...
# Subtest: registration metrics expose empty buckets and snapshots
ok 809 - registration metrics expose empty buckets and snapshots
  ---
  duration_ms: 0.82422
  ...
# Subtest: security event logger sanitizes arrays and can reset recorded events
ok 810 - security event logger sanitizes arrays and can reset recorded events
  ---
  duration_ms: 1.024674
  ...
# Subtest: registration validation service covers available and duplicate states
ok 811 - registration validation service covers available and duplicate states
  ---
  duration_ms: 0.982803
  ...
# Subtest: registration validator reports missing required values for non-string payload fields
ok 812 - registration validator reports missing required values for non-string payload fields
  ---
  duration_ms: 1.241324
  ...
# Subtest: registration create service covers replay hydration failures and duplicate race resolution
ok 813 - registration create service covers replay hydration failures and duplicate race resolution
  ---
  duration_ms: 1.514422
  ...
# Subtest: registration transaction service covers replay, duplicate conflict, and wrapped failures
ok 814 - registration transaction service covers replay, duplicate conflict, and wrapped failures
  ---
  duration_ms: 7.290773
  ...
# Subtest: throttle formatting and failure recording cover seconds-only and default-category paths
ok 815 - throttle formatting and failure recording cover seconds-only and default-category paths
  ---
  duration_ms: 0.563828
  ...
# Subtest: registration routes cover duplicate-email validation and custom invalid categories
ok 816 - registration routes cover duplicate-email validation and custom invalid categories
  ---
  duration_ms: 38.657955
  ...
# Subtest: registration routes return the replay success payload when register resolves an idempotent replay
ok 817 - registration routes return the replay success payload when register resolves an idempotent replay
  ---
  duration_ms: 1.92398
  ...
# Subtest: createApp, startServer, and runCliEntry cover bootstrapping branches
ok 818 - createApp, startServer, and runCliEntry cover bootstrapping branches
  ---
  duration_ms: 106.666728
  ...
# Subtest: createApp applies positive direct-message environment overrides
ok 819 - createApp applies positive direct-message environment overrides
  ---
  duration_ms: 23.119059
  ...
# Subtest: createApp honors explicit dataset snapshot persistence override from environment
ok 820 - createApp honors explicit dataset snapshot persistence override from environment
  ---
  duration_ms: 13.109414
  ...
# Subtest: createApp inline authoritative validator rejects gameplay and canonical failures
ok 821 - createApp inline authoritative validator rejects gameplay and canonical failures
  ---
  duration_ms: 13.31728
  ...
# Subtest: createApp turn-duration resolver falls back when runtime match data is missing or invalid
ok 822 - createApp turn-duration resolver falls back when runtime match data is missing or invalid
  ---
  duration_ms: 26.652439
  ...
# Subtest: createApp hydrates active dataset snapshots from graph state when SQLite snapshot persistence is disabled
ok 823 - createApp hydrates active dataset snapshots from graph state when SQLite snapshot persistence is disabled
  ---
  duration_ms: 18.360518
  ...
# Subtest: current match controller returns 204, payload defaults, and forwards errors
ok 824 - current match controller returns 204, payload defaults, and forwards errors
  ---
  duration_ms: 4.65695
  ...
# Subtest: disconnect diagnostics controller returns summaries and forwards errors
ok 825 - disconnect diagnostics controller returns summaries and forwards errors
  ---
  duration_ms: 0.571522
  ...
# Subtest: reconnect controller uses body and participant fallbacks and forwards errors
ok 826 - reconnect controller uses body and participant fallbacks and forwards errors
  ---
  duration_ms: 3.563414
  ...
# Subtest: match runtime service finds the latest active match for registered and guest actors
ok 827 - match runtime service finds the latest active match for registered and guest actors
  ---
  duration_ms: 1.202019
  ...
# Subtest: match runtime service falls back to newest non-active match and returns clones
ok 828 - match runtime service falls back to newest non-active match and returns clones
  ---
  duration_ms: 5.461566
  ...
# Subtest: match runtime service sorts active matches ahead of non-active matches regardless of insertion order
ok 829 - match runtime service sorts active matches ahead of non-active matches regardless of insertion order
  ---
  duration_ms: 0.345679
  ...
# Subtest: daily snapshot pruning job returns service result and logs success
ok 830 - daily snapshot pruning job returns service result and logs success
  ---
  duration_ms: 3.062766
  ...
# Subtest: daily snapshot pruning job logs thrown Error details and rethrows
ok 831 - daily snapshot pruning job logs thrown Error details and rethrows
  ---
  duration_ms: 1.407119
  ...
# Subtest: daily snapshot pruning job stringifies non-Error failures and preserves undefined stack
ok 832 - daily snapshot pruning job stringifies non-Error failures and preserves undefined stack
  ---
  duration_ms: 0.403423
  ...
# Subtest: refresh mappers expose generic errors, multi-field validation, and fetching accepted responses
ok 833 - refresh mappers expose generic errors, multi-field validation, and fetching accepted responses
  ---
  duration_ms: 2.570205
  ...
# Subtest: start controller returns mapped validation and generic runtime errors
ok 834 - start controller returns mapped validation and generic runtime errors
  ---
  duration_ms: 1.245031
  ...
# Subtest: status controller validates missing refreshRunId values before reaching the repository
ok 835 - status controller validates missing refreshRunId values before reaching the repository
  ---
  duration_ms: 0.448767
  ...
# Subtest: start controller forwards overlap conflicts when another refresh run is still in progress
ok 836 - start controller forwards overlap conflicts when another refresh run is still in progress
  ---
  duration_ms: 0.378628
  ...
# Subtest: dataset refresh env reads defaults and environment overrides
ok 837 - dataset refresh env reads defaults and environment overrides
  ---
  duration_ms: 3.465877
  ...
# Subtest: daily refresh runs enforce failed-run and no-change validation rules
ok 838 - daily refresh runs enforce failed-run and no-change validation rules
  ---
  duration_ms: 1.17727
  ...
# Subtest: candidate, published, binding, and alert models reject invalid inputs
ok 839 - candidate, published, binding, and alert models reject invalid inputs
  ---
  duration_ms: 2.346071
  ...
# Subtest: dataset-refresh models also reject missing required strings and isolated enum failures
ok 840 - dataset-refresh models also reject missing required strings and isolated enum failures
  ---
  duration_ms: 2.296511
  ...
# Subtest: scheduler computes daily slots at fixed UTC hour boundaries
ok 841 - scheduler computes daily slots at fixed UTC hour boundaries
  ---
  duration_ms: 2.528966
  ...
# Subtest: scheduler uses the default clock fallback when no clock is provided
ok 842 - scheduler uses the default clock fallback when no clock is provided
  ---
  duration_ms: 0.566607
  ...
# Subtest: scheduler log formatter supports plain and detailed messages
ok 843 - scheduler log formatter supports plain and detailed messages
  ---
  duration_ms: 0.259382
  ...
# Subtest: startup catch-up triggers the most recent slot and inspects run outcome
ok 844 - startup catch-up triggers the most recent slot and inspects run outcome
  ---
  duration_ms: 2.165055
  ...
# Subtest: scheduler skips overlapping slots, alerts once, and does not repeat the same slot
ok 845 - scheduler skips overlapping slots, alerts once, and does not repeat the same slot
  ---
  duration_ms: 0.754887
  ...
# Subtest: scheduler retries trigger failures with backoff and alerts after retry exhaustion
ok 846 - scheduler retries trigger failures with backoff and alerts after retry exhaustion
  ---
  duration_ms: 0.974512
  ...
# Subtest: scheduler default waiter executes during retry backoff
ok 847 - scheduler default waiter executes during retry backoff
  ---
  duration_ms: 20.583457
  ...
# Subtest: scheduler covers non-retryable message mapping and missing logger.error branch
ok 848 - scheduler covers non-retryable message mapping and missing logger.error branch
  ---
  duration_ms: 1.094775
  ...
# Subtest: scheduler alerts when a triggered run finishes with a terminal failed status
ok 849 - scheduler alerts when a triggered run finishes with a terminal failed status
  ---
  duration_ms: 0.513786
  ...
# Subtest: scheduler logs pruning completion warnings when cleanup reports non-fatal errors
ok 850 - scheduler logs pruning completion warnings when cleanup reports non-fatal errors
  ---
  duration_ms: 3.776229
  ...
# Subtest: scheduler handles pruning failure and alert-delivery failure without throwing
ok 851 - scheduler handles pruning failure and alert-delivery failure without throwing
  ---
  duration_ms: 0.733092
  ...
# Subtest: scheduler skips second same-day prune when tick runs again for an already-handled slot
ok 852 - scheduler skips second same-day prune when tick runs again for an already-handled slot
  ---
  duration_ms: 3.039112
  ...
# Subtest: scheduler handles prune failure with Error when pruning alert integration is disabled
ok 853 - scheduler handles prune failure with Error when pruning alert integration is disabled
  ---
  duration_ms: 0.540821
  ...
# Subtest: scheduler stringifies Error-based pruning alert delivery failures
ok 854 - scheduler stringifies Error-based pruning alert delivery failures
  ---
  duration_ms: 2.117403
  ...
# Subtest: scheduler catches synchronous pruning-alert notifier failures
ok 855 - scheduler catches synchronous pruning-alert notifier failures
  ---
  duration_ms: 0.510114
  ...
# Subtest: scheduled dataset publication uses bulk relationship upsert when available
ok 856 - scheduled dataset publication uses bulk relationship upsert when available
  ---
  duration_ms: 5.431993
  ...
# Subtest: source ingestion filters by cutoff, supports live NHL payloads, and source normalization rejects malformed payloads
ok 857 - source ingestion filters by cutoff, supports live NHL payloads, and source normalization rejects malformed payloads
  ---
  duration_ms: 18.928463
  ...
# Subtest: source normalization canonicalizes player ordering while keeping names bound to ids
ok 858 - source normalization canonicalizes player ordering while keeping names bound to ids
  ---
  duration_ms: 0.32941
  ...
# Subtest: live NHL source ingestion covers bootstrap lookbacks, nested roster payloads, and error branches
ok 859 - live NHL source ingestion covers bootstrap lookbacks, nested roster payloads, and error branches
  ---
  duration_ms: 2.685778
  ...
# Subtest: live NHL source ingestion skips completed games that do not expose a usable timestamp
ok 860 - live NHL source ingestion skips completed games that do not expose a usable timestamp
  ---
  duration_ms: 0.647503
  ...
# Subtest: live NHL source ingestion supports direct game arrays, gameId fallback, and sparse gameWeek entries
ok 861 - live NHL source ingestion supports direct game arrays, gameId fallback, and sparse gameWeek entries
  ---
  duration_ms: 1.111514
  ...
# Subtest: live NHL source ingestion reads skaters from playerByGameStats while preserving team metadata
ok 862 - live NHL source ingestion reads skaters from playerByGameStats while preserving team metadata
  ---
  duration_ms: 1.215086
  ...
# Subtest: live NHL source ingestion prefers landing full names and falls back when landing lookup times out
ok 863 - live NHL source ingestion prefers landing full names and falls back when landing lookup times out
  ---
  duration_ms: 27.151925
  ...
# Subtest: live NHL source ingestion prefers personId over id and ignores id-only roster entries
ok 864 - live NHL source ingestion prefers personId over id and ignores id-only roster entries
  ---
  duration_ms: 1.19901
  ...
# Subtest: refresh retry policy retries operations and failure classifier maps all supported outcomes
ok 865 - refresh retry policy retries operations and failure classifier maps all supported outcomes
  ---
  duration_ms: 0.695126
  ...
# Subtest: dataset repositories and binding service cover not-found, fallback, and binding-preservation branches
ok 866 - dataset repositories and binding service cover not-found, fallback, and binding-preservation branches
  ---
  duration_ms: 7.024334
  ...
# Subtest: in-memory dataset repository and binding models cover release and active-update branches
ok 867 - in-memory dataset repository and binding models cover release and active-update branches
  ---
  duration_ms: 0.354047
  ...
# Subtest: dataset binding service and repository cover active-match creation and released-binding lookup paths
ok 868 - dataset binding service and repository cover active-match creation and released-binding lookup paths
  ---
  duration_ms: 0.39402
  ...
# Subtest: dataset refresh metrics report completed and in-progress run timing correctly
ok 869 - dataset refresh metrics report completed and in-progress run timing correctly
  ---
  duration_ms: 0.346066
  ...
# Subtest: candidate dataset service removes records from the inherited snapshot and can flag forced integrity failures
ok 870 - candidate dataset service removes records from the inherited snapshot and can flag forced integrity failures
  ---
  duration_ms: 1.126563
  ...
# Subtest: candidate dataset service consolidates per-game duplicates into one context-level relationship
ok 871 - candidate dataset service consolidates per-game duplicates into one context-level relationship
  ---
  duration_ms: 0.495679
  ...
# Subtest: candidate dataset service preserves id-to-name mapping when record orientation changes
ok 872 - candidate dataset service preserves id-to-name mapping when record orientation changes
  ---
  duration_ms: 0.872038
  ...
# Subtest: candidate dataset service prefers newer source names when incompatible strong names conflict
ok 873 - candidate dataset service prefers newer source names when incompatible strong names conflict
  ---
  duration_ms: 0.45525
  ...
# Subtest: player relationship repository can replace the active snapshot with defaulted relationship metadata
ok 874 - player relationship repository can replace the active snapshot with defaulted relationship metadata
  ---
  duration_ms: 1.621901
  ...
# Subtest: player relationship repository helper utilities cover equivalence and chunking branches
ok 875 - player relationship repository helper utilities cover equivalence and chunking branches
  ---
  duration_ms: 0.367376
  ...
# Subtest: player relationship repository replacement handles removed relationship ids during diffing
ok 876 - player relationship repository replacement handles removed relationship ids during diffing
  ---
  duration_ms: 0.475778
  ...
# Subtest: dataset metadata and audit helpers fall back to legacy repository methods when metadata helpers are absent
ok 877 - dataset metadata and audit helpers fall back to legacy repository methods when metadata helpers are absent
  ---
  duration_ms: 0.935052
  ...
# Subtest: direct-message error presenter, access guard, and permission service cover forbidden and not-found branches
ok 878 - direct-message error presenter, access guard, and permission service cover forbidden and not-found branches
  ---
  duration_ms: 3.948225
  ...
# Subtest: direct-message moderation, rate-limit, and retention services cover validation, blocking, and expiry branches
ok 879 - direct-message moderation, rate-limit, and retention services cover validation, blocking, and expiry branches
  ---
  duration_ms: 3.868777
  ...
# Subtest: direct-message realtime helpers clone events and publish pending reconnect deliveries on subscribe
ok 880 - direct-message realtime helpers clone events and publish pending reconnect deliveries on subscribe
  ---
  duration_ms: 0.844755
  ...
# Subtest: direct-message controller, repositories, and service edge branches stay stable
ok 881 - direct-message controller, repositories, and service edge branches stay stable
  ---
  duration_ms: 24.585927
  ...
# Subtest: toErrorResponse preserves ApiError details
ok 882 - toErrorResponse preserves ApiError details
  ---
  duration_ms: 2.283218
  ...
# Subtest: toErrorResponse hides unexpected error internals
ok 883 - toErrorResponse hides unexpected error internals
  ---
  duration_ms: 0.207578
  ...
# Subtest: friends limit policy and search service cover nullish and cap branches
ok 884 - friends limit policy and search service cover nullish and cap branches
  ---
  duration_ms: 4.379401
  ...
# Subtest: friends list service filters inactive friends and falls back to ids for missing account lookups
ok 885 - friends list service filters inactive friends and falls back to ids for missing account lookups
  ---
  duration_ms: 12.607508
  ...
# Subtest: friend request service fails fast for unavailable backends and blank usernames
ok 886 - friend request service fails fast for unavailable backends and blank usernames
  ---
  duration_ms: 1.017512
  ...
# Subtest: friend request service falls back to the requester id when the sender account lookup misses
ok 887 - friend request service falls back to the requester id when the sender account lookup misses
  ---
  duration_ms: 1.569
  ...
# Subtest: friend request response service expires stale requests and rejects invalid accept states
ok 888 - friend request response service expires stale requests and rejects invalid accept states
  ---
  duration_ms: 1.231965
  ...
# Subtest: friend request response service can fail fast before loading the request
ok 889 - friend request response service can fail fast before loading the request
  ---
  duration_ms: 0.417429
  ...
# Subtest: friend request response service falls back to the recipient id in decline notifications
ok 890 - friend request response service falls back to the recipient id in decline notifications
  ---
  duration_ms: 0.539175
  ...
# Subtest: friend remove service exposes temporary unavailability before deleting friendships
ok 891 - friend remove service exposes temporary unavailability before deleting friendships
  ---
  duration_ms: 0.38706
  ...
# Subtest: friends router forwards accept and decline failures through error middleware
ok 892 - friends router forwards accept and decline failures through error middleware
  ---
  duration_ms: 20.214998
  ...
# Subtest: friends router forwards search failures through error middleware
ok 893 - friends router forwards search failures through error middleware
  ---
  duration_ms: 3.109091
  ...
# Subtest: friend helpers normalize expiry defaults, canonical ordering, and privacy-safe presence
ok 894 - friend helpers normalize expiry defaults, canonical ordering, and privacy-safe presence
  ---
  duration_ms: 14.904128
  ...
# Subtest: friends realtime publisher and notifier expose replayable, redacted events
ok 895 - friends realtime publisher and notifier expose replayable, redacted events
  ---
  duration_ms: 1.106635
  ...
# Subtest: friendship and request repositories persist, query, expire, and remove records
ok 896 - friendship and request repositories persist, query, expire, and remove records
  ---
  duration_ms: 9.299768
  ...
# Subtest: friends idempotency service replays stored responses and rejects key reuse
ok 897 - friends idempotency service replays stored responses and rejects key reuse
  ---
  duration_ms: 6.375485
  ...
# Subtest: friends metrics, search service, expiry worker, presence service, and response service cover direct branches
ok 898 - friends metrics, search service, expiry worker, presence service, and response service cover direct branches
  ---
  duration_ms: 47.403825
  ...
# Subtest: graph maintenance config reads defaults and parses explicit environment overrides
ok 899 - graph maintenance config reads defaults and parses explicit environment overrides
  ---
  duration_ms: 3.428501
  ...
# Subtest: graph model helpers normalize NHL API shapes and reject invalid identity or evidence input
ok 900 - graph model helpers normalize NHL API shapes and reject invalid identity or evidence input
  ---
  duration_ms: 2.925823
  ...
# Subtest: graph batch, lag, failure, player, and teammate models expose stable lifecycle data
ok 901 - graph batch, lag, failure, player, and teammate models expose stable lifecycle data
  ---
  duration_ms: 1.679635
  ...
# Subtest: repository and observability services keep current and query-ready graph state separate
ok 902 - repository and observability services keep current and query-ready graph state separate
  ---
  duration_ms: 27.426972
  ...
# Subtest: repository teammate upsert derives storage keys from fallback field values when relationshipId is blank
ok 903 - repository teammate upsert derives storage keys from fallback field values when relationshipId is blank
  ---
  duration_ms: 0.323491
  ...
# Subtest: repository bulk teammate upsert returns early for nullish or empty input
ok 904 - repository bulk teammate upsert returns early for nullish or empty input
  ---
  duration_ms: 0.258751
  ...
# Subtest: repository hydration from Neo4j snapshot keeps only active query-ready relationships
ok 905 - repository hydration from Neo4j snapshot keeps only active query-ready relationships
  ---
  duration_ms: 2.134113
  ...
# Subtest: repository listTeamYearOptions and random-player selection cover single-player and extracted-year branches
ok 906 - repository listTeamYearOptions and random-player selection cover single-player and extracted-year branches
  ---
  duration_ms: 0.684327
  ...
# Subtest: repository team-season and team-year queries skip inactive rows by default and include them when requested
ok 907 - repository team-season and team-year queries skip inactive rows by default and include them when requested
  ---
  duration_ms: 0.569309
  ...
# Subtest: request validator and identity resolver enforce malformed-input and duplicate-identity rules
ok 908 - request validator and identity resolver enforce malformed-input and duplicate-identity rules
  ---
  duration_ms: 2.441389
  ...
# Subtest: ingestion, recovery, jobs, and query services cover duplicate, missing-player, lag, and retry branches
ok 909 - ingestion, recovery, jobs, and query services cover duplicate, missing-player, lag, and retry branches
  ---
  duration_ms: 6.234823
  ...
# Subtest: graph routes reject unauthorized callers and surface request-validation errors
ok 910 - graph routes reject unauthorized callers and surface request-validation errors
  ---
  duration_ms: 125.789358
  ...
# Subtest: player relationship repository covers fallback storage-key normalization and random-id fallback branches
ok 911 - player relationship repository covers fallback storage-key normalization and random-id fallback branches
  ---
  duration_ms: 0.571362
  ...
# Subtest: player relationship repository explicitly covers nullish season-year extraction and random-index fallbacks
ok 912 - player relationship repository explicitly covers nullish season-year extraction and random-index fallbacks
  ---
  duration_ms: 3.484812
  ...
# Subtest: ApiError details merge into the serialized response body
ok 913 - ApiError details merge into the serialized response body
  ---
  duration_ms: 6.907426
  ...
# Subtest: guest authz guard allows anonymous create and rejects non-guest retry credentials
ok 914 - guest authz guard allows anonymous create and rejects non-guest retry credentials
  ---
  duration_ms: 0.746869
  ...
# Subtest: guest models support missing, saved, updated, and redacted states
ok 915 - guest models support missing, saved, updated, and redacted states
  ---
  duration_ms: 1.924446
  ...
# Subtest: guest operational event service records provided timestamps and resets stored events
ok 916 - guest operational event service records provided timestamps and resets stored events
  ---
  duration_ms: 0.458081
  ...
# Subtest: retry window policy opens, describes, and expires quantified retry windows
ok 917 - retry window policy opens, describes, and expires quantified retry windows
  ---
  duration_ms: 0.775566
  ...
# Subtest: cooldown policy covers active cooldowns, expiry cleanup, and threshold activation
ok 918 - cooldown policy covers active cooldowns, expiry cleanup, and threshold activation
  ---
  duration_ms: 1.15635
  ...
# Subtest: guest session manager rejects invalid modes, expires retry windows, and logs reuse attempts
ok 919 - guest session manager rejects invalid modes, expires retry windows, and logs reuse attempts
  ---
  duration_ms: 2.739676
  ...
# Subtest: guest realtime integrity service covers failure, cleanup, success, and exit branches
ok 920 - guest realtime integrity service covers failure, cleanup, success, and exit branches
  ---
  duration_ms: 1.554364
  ...
# Subtest: guest start flow handles generic failures without partial session ids
ok 921 - guest start flow handles generic failures without partial session ids
  ---
  duration_ms: 0.896924
  ...
# Subtest: guest start-flow service covers safe-retry success, timeout guardrail, retry success, and retry failure
ok 922 - guest start-flow service covers safe-retry success, timeout guardrail, retry success, and retry failure
  ---
  duration_ms: 1.056329
  ...
# Subtest: guest session router forwards unexpected create failures to the error handler
ok 923 - guest session router forwards unexpected create failures to the error handler
  ---
  duration_ms: 22.161361
  ...
# Subtest: guest session router forwards unexpected delete failures to the error handler
ok 924 - guest session router forwards unexpected delete failures to the error handler
  ---
  duration_ms: 5.404676
  ...
# Subtest: join error helpers create known errors and normalize unknown failures
ok 925 - join error helpers create known errors and normalize unknown failures
  ---
  duration_ms: 2.710972
  ...
# Subtest: join match env loader reads defaults and honors explicit env overrides
ok 926 - join match env loader reads defaults and honors explicit env overrides
  ---
  duration_ms: 0.444353
  ...
# Subtest: session auth middleware resolves registered and guest sessions and rejects invalid access
ok 927 - session auth middleware resolves registered and guest sessions and rejects invalid access
  ---
  duration_ms: 1.176964
  ...
# Subtest: session auth middleware covers guest fallback alias, invalid guest headers, and fully missing auth headers
ok 928 - session auth middleware covers guest fallback alias, invalid guest headers, and fully missing auth headers
  ---
  duration_ms: 0.536802
  ...
# Subtest: session auth middleware falls back to the original registered session when presence refresh returns null
ok 929 - session auth middleware falls back to the original registered session when presence refresh returns null
  ---
  duration_ms: 0.412487
  ...
# Subtest: session auth middleware uses the default player-account model when none is provided
ok 930 - session auth middleware uses the default player-account model when none is provided
  ---
  duration_ms: 0.328523
  ...
# Subtest: join validation service normalizes valid requests and rejects invalid payloads
ok 931 - join validation service normalizes valid requests and rejects invalid payloads
  ---
  duration_ms: 1.55986
  ...
# Subtest: join deduplication service reuses matching requests and rejects conflicting payloads
ok 932 - join deduplication service reuses matching requests and rejects conflicting payloads
  ---
  duration_ms: 0.973204
  ...
# Subtest: join placement service covers private placement success, mapped private errors, and stale snapshots
ok 933 - join placement service covers private placement success, mapped private errors, and stale snapshots
  ---
  duration_ms: 3.785149
  ...
# Subtest: join placement service falls back to a visibility-only private ruleset when lobby settings are absent
ok 934 - join placement service falls back to a visibility-only private ruleset when lobby settings are absent
  ---
  duration_ms: 0.335173
  ...
# Subtest: join placement service covers random success and random rejection mappings
ok 935 - join placement service covers random success and random rejection mappings
  ---
  duration_ms: 1.77718
  ...
# Subtest: join placement service covers active/paused status mappings and random lobby-full api errors
ok 936 - join placement service covers active/paused status mappings and random lobby-full api errors
  ---
  duration_ms: 0.607416
  ...
# Subtest: join placement service uses the default clock when one is not provided
ok 937 - join placement service uses the default clock when one is not provided
  ---
  duration_ms: 0.31737
  ...
# Subtest: join match controller validates undefined request bodies as empty payload objects
ok 938 - join match controller validates undefined request bodies as empty payload objects
  ---
  duration_ms: 0.606002
  ...
# Subtest: join match controller uses the default clock when one is not provided
ok 939 - join match controller uses the default clock when one is not provided
  ---
  duration_ms: 0.574325
  ...
# Subtest: join flow logger and match channel support record/list/reset and event subscriptions
ok 940 - join flow logger and match channel support record/list/reset and event subscriptions
  ---
  duration_ms: 0.757405
  ...
# Subtest: snapshot staleness helper reports stale and fresh values
ok 941 - snapshot staleness helper reports stale and fresh values
  ---
  duration_ms: 3.273103
  ...
# Subtest: chat utility edge cases cover unsupported payloads, cleanup helpers, and explicit role inference
ok 942 - chat utility edge cases cover unsupported payloads, cleanup helpers, and explicit role inference
  ---
  duration_ms: 5.637726
  ...
# Subtest: requireLobbyParticipant resolves account and guest participants and rejects missing auth, lobbies, and participants
ok 943 - requireLobbyParticipant resolves account and guest participants and rejects missing auth, lobbies, and participants
  ---
  duration_ms: 59.143958
  ...
# Subtest: requireLobbyParticipant uses the default player-account model when none is provided
ok 944 - requireLobbyParticipant uses the default player-account model when none is provided
  ---
  duration_ms: 13.850566
  ...
# Subtest: chat send service returns duplicate reconnect results when a message was already delivered
ok 945 - chat send service returns duplicate reconnect results when a message was already delivered
  ---
  duration_ms: 2.699676
  ...
# Subtest: chat send service flush marks failed retries and emits resend diagnostics when replay delivery errors
ok 946 - chat send service flush marks failed retries and emits resend diagnostics when replay delivery errors
  ---
  duration_ms: 1.177266
  ...
# Subtest: chat send service falls back to accountId and participantId sender identities and records unknown resend failures
ok 947 - chat send service falls back to accountId and participantId sender identities and records unknown resend failures
  ---
  duration_ms: 2.081623
  ...
# Subtest: chat send service falls back to Unknown player display labels when participant identity labels are missing
ok 948 - chat send service falls back to Unknown player display labels when participant identity labels are missing
  ---
  duration_ms: 0.559822
  ...
# Subtest: chat send service defaults support disabled-chat rejections and lobby cleanup
ok 949 - chat send service defaults support disabled-chat rejections and lobby cleanup
  ---
  duration_ms: 1.171492
  ...
# Subtest: chat send service reuses locked streams and clears expired lobby history during sync
ok 950 - chat send service reuses locked streams and clears expired lobby history during sync
  ---
  duration_ms: 0.907664
  ...
# Subtest: chat send service reactivates locked streams when the authoritative match is completed
ok 951 - chat send service reactivates locked streams when the authoritative match is completed
  ---
  duration_ms: 0.550646
  ...
# Subtest: chat send service reports missing participants and rethrows unexpected history failures
ok 952 - chat send service reports missing participants and rethrows unexpected history failures
  ---
  duration_ms: 0.835238
  ...
# Subtest: chat controller duplicate responses omit existingMessage when replay metadata is unavailable
ok 953 - chat controller duplicate responses omit existingMessage when replay metadata is unavailable
  ---
  duration_ms: 1.077501
  ...
# Subtest: lobby chat socket publishes structured errors for history failures before rethrowing
ok 954 - lobby chat socket publishes structured errors for history failures before rethrowing
  ---
  duration_ms: 0.62164
  ...
# Subtest: chat policy service exposes defaults, resolves participant state, and rejects unsupported permissions
ok 955 - chat policy service exposes defaults, resolves participant state, and rejects unsupported permissions
  ---
  duration_ms: 5.956792
  ...
# Subtest: chat rate limiter opens new windows, enforces cooldown, and resets after expiry
ok 956 - chat rate limiter opens new windows, enforces cooldown, and resets after expiry
  ---
  duration_ms: 0.862057
  ...
# Subtest: chat idempotency store queues retries and updates sent, failed, and expired states
ok 957 - chat idempotency store queues retries and updates sent, failed, and expired states
  ---
  duration_ms: 2.005187
  ...
# Subtest: chat history service appends ordered messages, enforces limits, and simulates history failures
ok 958 - chat history service appends ordered messages, enforces limits, and simulates history failures
  ---
  duration_ms: 0.942663
  ...
# Subtest: chat moderation service validates payloads, blocks configured terms, and fails closed when unavailable
ok 959 - chat moderation service validates payloads, blocks configured terms, and fails closed when unavailable
  ---
  duration_ms: 1.033302
  ...
# Subtest: chat error helpers and realtime publisher expose stable cloned contracts
ok 960 - chat error helpers and realtime publisher expose stable cloned contracts
  ---
  duration_ms: 0.854561
  ...
# Subtest: lobby invite router omits deliveryChannel when no delivery attempts have been recorded
ok 961 - lobby invite router omits deliveryChannel when no delivery attempts have been recorded
  ---
  duration_ms: 22.641927
  ...
# Subtest: lobby invite router exposes the received-invite inbox for the active account
ok 962 - lobby invite router exposes the received-invite inbox for the active account
  ---
  duration_ms: 1.426808
  ...
# Subtest: lobby invite router forwards received-invite inbox failures through error middleware
ok 963 - lobby invite router forwards received-invite inbox failures through error middleware
  ---
  duration_ms: 3.35489
  ...
# Subtest: invite models expose stable expiry, reservation, delivery, and presence helpers
ok 964 - invite models expose stable expiry, reservation, delivery, and presence helpers
  ---
  duration_ms: 3.283223
  ...
# Subtest: invite realtime publisher replays events to subscribers and supports clear operations
ok 965 - invite realtime publisher replays events to subscribers and supports clear operations
  ---
  duration_ms: 1.173946
  ...
# Subtest: friend presence service lists online and offline friends and honors failure counters
ok 966 - friend presence service lists online and offline friends and honors failure counters
  ---
  duration_ms: 90.007659
  ...
# Subtest: invite delivery service queues offline invites, records delivery failures, and preserves retry attempt counts
ok 967 - invite delivery service queues offline invites, records delivery failures, and preserves retry attempt counts
  ---
  duration_ms: 1.702868
  ...
# Subtest: lobby invite service allows invite-enabled teammates and rejects unauthorized or invalid requests
ok 968 - lobby invite service allows invite-enabled teammates and rejects unauthorized or invalid requests
  ---
  duration_ms: 15.253351
  ...
# Subtest: invite delivery service supports in-app-only delivery when realtime publishing is unavailable
ok 969 - invite delivery service supports in-app-only delivery when realtime publishing is unavailable
  ---
  duration_ms: 0.400696
  ...
# Subtest: lobby repository returns null when updating an invite that does not exist
ok 970 - lobby repository returns null when updating an invite that does not exist
  ---
  duration_ms: 0.923173
  ...
# Subtest: lobby invite service covers dependency guards, duplicate invite detection, and unresolved friends
ok 971 - lobby invite service covers dependency guards, duplicate invite detection, and unresolved friends
  ---
  duration_ms: 17.806063
  ...
# Subtest: lobby invite service maps friend-list states for available, invited, retryable, and in-lobby players
ok 972 - lobby invite service maps friend-list states for available, invited, retryable, and in-lobby players
  ---
  duration_ms: 12.556123
  ...
# Subtest: lobby invite service lists actionable received invites with current invite-link metadata
ok 973 - lobby invite service lists actionable received invites with current invite-link metadata
  ---
  duration_ms: 11.733992
  ...
# Subtest: lobby invite service marks live-match inbox entries as spectator opens when late player joins are closed
ok 974 - lobby invite service marks live-match inbox entries as spectator opens when late player joins are closed
  ---
  duration_ms: 10.830423
  ...
# Subtest: lobby invite service keeps live-match inbox entries in player mode when late joins are allowed and space remains
ok 975 - lobby invite service keeps live-match inbox entries in player mode when late joins are allowed and space remains
  ---
  duration_ms: 11.233459
  ...
# Subtest: lobby invite service keeps only the newest received invite for a lobby inbox entry
ok 976 - lobby invite service keeps only the newest received invite for a lobby inbox entry
  ---
  duration_ms: 24.802741
  ...
# Subtest: lobby invite service omits received invites when the invitee is already in the lobby
ok 977 - lobby invite service omits received invites when the invitee is already in the lobby
  ---
  duration_ms: 17.504078
  ...
# Subtest: lobby invite service omits failed and expired received invites from the inbox
ok 978 - lobby invite service omits failed and expired received invites from the inbox
  ---
  duration_ms: 12.159697
  ...
# Subtest: lobby invite service omits received invites that reference a missing lobby
ok 979 - lobby invite service omits received invites that reference a missing lobby
  ---
  duration_ms: 28.926162
  ...
# Subtest: lobby invite service omits received invites when the current lobby invite credential is inactive
ok 980 - lobby invite service omits received invites when the current lobby invite credential is inactive
  ---
  duration_ms: 28.066099
  ...
# Subtest: lobby invite service omits received invites when the current lobby invite credential is missing
ok 981 - lobby invite service omits received invites when the current lobby invite credential is missing
  ---
  duration_ms: 10.391932
  ...
# Subtest: lobby invite service falls back to the inviter account id when presence lookup fails for inbox display
ok 982 - lobby invite service falls back to the inviter account id when presence lookup fails for inbox display
  ---
  duration_ms: 24.087136
  ...
# Subtest: lobby invite service falls back to the inviter account id when presence lookup returns no display name
ok 983 - lobby invite service falls back to the inviter account id when presence lookup returns no display name
  ---
  duration_ms: 10.435647
  ...
# Subtest: lobby invite acceptance succeeds without invite realtime publishing and falls back to the account id when presence lookup fails
ok 984 - lobby invite acceptance succeeds without invite realtime publishing and falls back to the account id when presence lookup fails
  ---
  duration_ms: 11.680274
  ...
# Subtest: lobby invite acceptance falls back to spectator mode when the live private match is already running
ok 985 - lobby invite acceptance falls back to spectator mode when the live private match is already running
  ---
  duration_ms: 12.187693
  ...
# Subtest: lobby invite acceptance surfaces spectator realtime failures so the invitee can retry
ok 986 - lobby invite acceptance surfaces spectator realtime failures so the invitee can retry
  ---
  duration_ms: 12.765286
  ...
# Subtest: lobby invite acceptance falls back to the default realtime failure code when spectator join throws a generic error
ok 987 - lobby invite acceptance falls back to the default realtime failure code when spectator join throws a generic error
  ---
  duration_ms: 12.329758
  ...
# Subtest: lobby invite acceptance still rejects late joins when spectator services are unavailable
ok 988 - lobby invite acceptance still rejects late joins when spectator services are unavailable
  ---
  duration_ms: 11.885819
  ...
# Subtest: expired invites are rejected before lobby join begins
ok 989 - expired invites are rejected before lobby join begins
  ---
  duration_ms: 21.25389
  ...
# Subtest: joined invitees do not consume reservation capacity when a later invite is accepted
ok 990 - joined invitees do not consume reservation capacity when a later invite is accepted
  ---
  duration_ms: 13.646311
  ...
# Subtest: already joined invitees receive a fallback reservation window when the invite was never accepted
ok 991 - already joined invitees receive a fallback reservation window when the invite was never accepted
  ---
  duration_ms: 15.327853
  ...
# Subtest: expired invites become replaceable and no longer appear as active friend-list statuses
ok 992 - expired invites become replaceable and no longer appear as active friend-list statuses
  ---
  duration_ms: 13.813534
  ...
# Subtest: createLobbyParticipant falls back to an empty powerup selection when selectedPowerupIds is not an array
ok 993 - createLobbyParticipant falls back to an empty powerup selection when selectedPowerupIds is not an array
  ---
  duration_ms: 2.883212
  ...
# Subtest: createTurnState omits turnDurationSeconds when the supplied value is not a positive integer
ok 994 - createTurnState omits turnDurationSeconds when the supplied value is not a positive integer
  ---
  duration_ms: 0.39186
  ...
# Subtest: match powerup models and small services cover validation, defaults, and cloning branches
ok 995 - match powerup models and small services cover validation, defaults, and cloning branches
  ---
  duration_ms: 19.732276
  ...
# Subtest: match powerup controller covers request validation, success handlers, and error forwarding
ok 996 - match powerup controller covers request validation, success handlers, and error forwarding
  ---
  duration_ms: 1.56043
  ...
# Subtest: feedback and opponent usage access middleware reject malformed guest authentication headers
ok 997 - feedback and opponent usage access middleware reject malformed guest authentication headers
  ---
  duration_ms: 1.267467
  ...
# Subtest: match powerup participant middleware covers trust, runtime seeding, invalid loadouts, and denial paths
ok 998 - match powerup participant middleware covers trust, runtime seeding, invalid loadouts, and denial paths
  ---
  duration_ms: 3.476667
  ...
# Subtest: match powerup participant middleware seeds runtime when debug snapshots are unavailable and selectedPowerupIds are malformed
ok 999 - match powerup participant middleware seeds runtime when debug snapshots are unavailable and selectedPowerupIds are malformed
  ---
  duration_ms: 0.593274
  ...
# Subtest: app-backed match powerup validation checks graph flags, relationship lookup, and default pass-through
ok 1000 - app-backed match powerup validation checks graph flags, relationship lookup, and default pass-through
  ---
  duration_ms: 60.407226
  ...
# Subtest: match powerup activation rejects missing participants and unknown powerups
ok 1001 - match powerup activation rejects missing participants and unknown powerups
  ---
  duration_ms: 34.528046
  ...
# Subtest: match powerup activation, feedback, and opponent usage services cover remaining small branches
ok 1002 - match powerup activation, feedback, and opponent usage services cover remaining small branches
  ---
  duration_ms: 4.610761
  ...
# Subtest: feedback and opponent usage controllers cover snapshot fallbacks and participant validation
ok 1003 - feedback and opponent usage controllers cover snapshot fallbacks and participant validation
  ---
  duration_ms: 0.934182
  ...
# Subtest: match turn websocket server relays feedback and opponent usage events and handles large payloads
ok 1004 - match turn websocket server relays feedback and opponent usage events and handles large payloads
  ---
  duration_ms: 7.66482
  ...
# Subtest: app-level block target catalog resolver skips malformed optimized team/year entries
ok 1005 - app-level block target catalog resolver skips malformed optimized team/year entries
  ---
  duration_ms: 35.115151
  ...
# Subtest: app-level block target catalog resolver falls back to relationship scans when optimized options are empty
ok 1006 - app-level block target catalog resolver falls back to relationship scans when optimized options are empty
  ---
  duration_ms: 12.841535
  ...
# Subtest: app-level block target catalog resolver covers nullish year fallbacks in optimized and relationship-scan paths
ok 1007 - app-level block target catalog resolver covers nullish year fallbacks in optimized and relationship-scan paths
  ---
  duration_ms: 11.860556
  ...
# Subtest: app-level powerup list team resolver returns sorted unique team-season options for the current player
ok 1008 - app-level powerup list team resolver returns sorted unique team-season options for the current player
  ---
  duration_ms: 10.534158
  ...
# Subtest: powerup helper services cover state-version defaults, reconnect updates, and history ordering
ok 1009 - powerup helper services cover state-version defaults, reconnect updates, and history ordering
  ---
  duration_ms: 2.411858
  ...
# Subtest: match powerup edge helpers cover default validation, fallback records, missing participants, and conflict defaults
ok 1010 - match powerup edge helpers cover default validation, fallback records, missing participants, and conflict defaults
  ---
  duration_ms: 0.807426
  ...
# Subtest: app-level list teams resolver falls back to relationship scans and string team-id ordering
ok 1011 - app-level list teams resolver falls back to relationship scans and string team-id ordering
  ---
  duration_ms: 10.580257
  ...
# Subtest: app-level list teams resolver uses optimized empty-result fallback and filters duplicates or unrelated relationships
ok 1012 - app-level list teams resolver uses optimized empty-result fallback and filters duplicates or unrelated relationships
  ---
  duration_ms: 11.181362
  ...
# Subtest: app-level list teams resolver ignores invalid optimized pairs and returns null without a current player id
ok 1013 - app-level list teams resolver ignores invalid optimized pairs and returns null without a current player id
  ---
  duration_ms: 14.923927
  ...
# Subtest: app-level list teams resolver uses default player name fallback and skips relationships with missing team ids in both fallback paths
ok 1014 - app-level list teams resolver uses default player name fallback and skips relationships with missing team ids in both fallback paths
  ---
  duration_ms: 27.589195
  ...
# Subtest: app-level list teams resolver falls back to the current player id when no canonical/default name exists
ok 1015 - app-level list teams resolver falls back to the current player id when no canonical/default name exists
  ---
  duration_ms: 23.070467
  ...
# Subtest: match powerup activation clones list-teams resolver output into runtime state and response payloads
ok 1016 - match powerup activation clones list-teams resolver output into runtime state and response payloads
  ---
  duration_ms: 26.728311
  ...
# Subtest: match powerup activation rejects malformed block targets and returns conflict payloads for near-simultaneous requests
ok 1017 - match powerup activation rejects malformed block targets and returns conflict payloads for near-simultaneous requests
  ---
  duration_ms: 27.875566
  ...
# Subtest: match powerup activation supports target-driven post-apply rollback and clearMatch invalid-id guard
ok 1018 - match powerup activation supports target-driven post-apply rollback and clearMatch invalid-id guard
  ---
  duration_ms: 41.327123
  ...
# Subtest: powerup feedback reconnect summary defaults missing snapshots and non-integer versions
ok 1019 - powerup feedback reconnect summary defaults missing snapshots and non-integer versions
  ---
  duration_ms: 0.3476
  ...
# Subtest: match powerup activation covers malformed block targets, forced apply-validation failure, and block-policy updates
ok 1020 - match powerup activation covers malformed block targets, forced apply-validation failure, and block-policy updates
  ---
  duration_ms: 1.22226
  ...
# Subtest: match powerup activation covers skip-turn publish guards and paused-turn pause notifications
ok 1021 - match powerup activation covers skip-turn publish guards and paused-turn pause notifications
  ---
  duration_ms: 4.598711
  ...
# Subtest: match powerup activation covers runtime-map fallbacks, timer fallbacks, replay cloning, and partial-effect defaults
ok 1022 - match powerup activation covers runtime-map fallbacks, timer fallbacks, replay cloning, and partial-effect defaults
  ---
  duration_ms: 6.748894
  ...
# Subtest: match powerup activation covers sync and publish early-return guards when runtime/timer channels are partially wired
ok 1023 - match powerup activation covers sync and publish early-return guards when runtime/timer channels are partially wired
  ---
  duration_ms: 1.085141
  ...
# Subtest: match powerup activation initializes missing realtime-state entries for connection and accepted-delivery paths
ok 1024 - match powerup activation initializes missing realtime-state entries for connection and accepted-delivery paths
  ---
  duration_ms: 3.486247
  ...
# Subtest: advanceTurnWithoutSubmission advances to the next participant and increments turn identifiers
ok 1025 - advanceTurnWithoutSubmission advances to the next participant and increments turn identifiers
  ---
  duration_ms: 4.224058
  ...
# Subtest: advanceTurnWithoutSubmission rejects requests from non-active participants
ok 1026 - advanceTurnWithoutSubmission rejects requests from non-active participants
  ---
  duration_ms: 1.147986
  ...
# Subtest: advanceTurnWithoutSubmission rejects eliminated participants before turn advancement
ok 1027 - advanceTurnWithoutSubmission rejects eliminated participants before turn advancement
  ---
  duration_ms: 0.566408
  ...
# Subtest: matchRatingRepository helpers
    # Subtest: returns zero when the map-like input is missing or unsupported
    ok 1 - returns zero when the map-like input is missing or unsupported
      ---
      duration_ms: 1.864108
      ...
    # Subtest: reads from Map entries and treats missing keys as zero
    ok 2 - reads from Map entries and treats missing keys as zero
      ---
      duration_ms: 0.235969
      ...
    # Subtest: reads from arrays and objects
    ok 3 - reads from arrays and objects
      ---
      duration_ms: 0.241491
      ...
    # Subtest: decrements map entries and map-reports missing keys
    ok 4 - decrements map entries and map-reports missing keys
      ---
      duration_ms: 0.270794
      ...
    # Subtest: decrements array entries and normalizes undefined values
    ok 5 - decrements array entries and normalizes undefined values
      ---
      duration_ms: 0.230952
      ...
    # Subtest: decrements object entries and initializes missing keys
    ok 6 - decrements object entries and initializes missing keys
      ---
      duration_ms: 0.17164
      ...
    # Subtest: no-ops when decrementing a missing map-like structure
    ok 7 - no-ops when decrementing a missing map-like structure
      ---
      duration_ms: 0.294144
      ...
    1..7
ok 1028 - matchRatingRepository helpers
  ---
  duration_ms: 7.432851
  type: 'suite'
  ...
# Subtest: matchRatingRepository storage helpers
    # Subtest: returns the first processing request for duplicate matches
    ok 1 - returns the first processing request for duplicate matches
      ---
      duration_ms: 1.878354
      ...
    # Subtest: findProcessingRequestByMatchId returns null when missing and returns stored records
    ok 2 - findProcessingRequestByMatchId returns null when missing and returns stored records
      ---
      duration_ms: 0.356439
      ...
    # Subtest: getProcessingRequest returns null when missing and clones stored records
    ok 3 - getProcessingRequest returns null when missing and clones stored records
      ---
      duration_ms: 0.334682
      ...
    # Subtest: returns the first processing request when the id is duplicated
    ok 4 - returns the first processing request when the id is duplicated
      ---
      duration_ms: 0.289505
      ...
    # Subtest: updateProcessingRequest returns null when the request is missing
    ok 5 - updateProcessingRequest returns null when the request is missing
      ---
      duration_ms: 0.455339
      ...
    # Subtest: lists processing requests and creates repository ids
    ok 6 - lists processing requests and creates repository ids
      ---
      duration_ms: 0.89214
      ...
    # Subtest: listParticipantAccounts handles empty and populated states
    ok 7 - listParticipantAccounts handles empty and populated states
      ---
      duration_ms: 0.488018
      ...
    # Subtest: saveParticipantRatingState accumulates multiple states for a request
    ok 8 - saveParticipantRatingState accumulates multiple states for a request
      ---
      duration_ms: 0.388283
      ...
    # Subtest: listParticipantRatingStates returns empty when no states exist and clones stored values
    ok 9 - listParticipantRatingStates returns empty when no states exist and clones stored values
      ---
      duration_ms: 0.357799
      ...
    # Subtest: listPersistenceAttempts returns the saved attempts
    ok 10 - listPersistenceAttempts returns the saved attempts
      ---
      duration_ms: 0.395379
      ...
    # Subtest: listRatingDeltaComputations returns empty when no computations exist
    ok 11 - listRatingDeltaComputations returns empty when no computations exist
      ---
      duration_ms: 0.316837
      ...
    # Subtest: accumulates persistence attempts per computation
    ok 12 - accumulates persistence attempts per computation
      ---
      duration_ms: 1.502555
      ...
    # Subtest: accumulates rating computations per request
    ok 13 - accumulates rating computations per request
      ---
      duration_ms: 0.376754
      ...
    # Subtest: manages reconciliation items and pending lists
    ok 14 - manages reconciliation items and pending lists
      ---
      duration_ms: 3.026327
      ...
    # Subtest: tracks post-match rating outcomes and applied updates
    ok 15 - tracks post-match rating outcomes and applied updates
      ---
      duration_ms: 1.285332
      ...
    # Subtest: handles rating read/update failure paths
    ok 16 - handles rating read/update failure paths
      ---
      duration_ms: 2.412511
      ...
    1..16
ok 1029 - matchRatingRepository storage helpers
  ---
  duration_ms: 15.623545
  type: 'suite'
  ...
# Subtest: MFA setup schema trims labels and tolerates non-object payloads
ok 1030 - MFA setup schema trims labels and tolerates non-object payloads
  ---
  duration_ms: 3.457105
  ...
# Subtest: auth controller returns MFA setup payloads and forwards setup failures
ok 1031 - auth controller returns MFA setup payloads and forwards setup failures
  ---
  duration_ms: 2.480832
  ...
# Subtest: MFA setup model and service cover missing rows, username labels, and default QR fallback
ok 1032 - MFA setup model and service cover missing rows, username labels, and default QR fallback
  ---
  duration_ms: 15.826842
  ...
# Subtest: login service reports TOTP and legacy MFA challenge methods
ok 1033 - login service reports TOTP and legacy MFA challenge methods
  ---
  duration_ms: 1.060494
  ...
# Subtest: MFA verification rejects replayed TOTP codes with the replay-specific guidance
ok 1034 - MFA verification rejects replayed TOTP codes with the replay-specific guidance
  ---
  duration_ms: 3.060774
  ...
# Subtest: SQLite migration runner ignores duplicate column errors and rethrows unexpected failures
ok 1035 - SQLite migration runner ignores duplicate column errors and rethrows unexpected failures
  ---
  duration_ms: 0.978965
  ...
# Subtest: operational signal repository handles empty and existing match buckets without sharing references
ok 1036 - operational signal repository handles empty and existing match buckets without sharing references
  ---
  duration_ms: 3.630505
  ...
# Subtest: hashPassword produces a non-plaintext hash that verifies correctly
ok 1037 - hashPassword produces a non-plaintext hash that verifies correctly
  ---
  duration_ms: 246.933722
  ...
# Subtest: prematch powerup loadout controller handles get and put success/error branches
ok 1038 - prematch powerup loadout controller handles get and put success/error branches
  ---
  duration_ms: 8.161207
  ...
# Subtest: requireMatchParticipant guard rejects non-participant roles and invalid guest credentials while allowing valid participant access
ok 1039 - requireMatchParticipant guard rejects non-participant roles and invalid guest credentials while allowing valid participant access
  ---
  duration_ms: 4.195413
  ...
# Subtest: private-lobby access guard covers registered, guest, fallback, and unauthorized branches
    # Subtest: private-lobby access guard uses the default player-account model when none is provided
    ok 1 - private-lobby access guard uses the default player-account model when none is provided
      ---
      duration_ms: 5.26105
      ...
    1..1
ok 1040 - private-lobby access guard covers registered, guest, fallback, and unauthorized branches
  ---
  duration_ms: 7.667019
  ...
# Subtest: private-lobby close and join handlers forward service failures to next
ok 1041 - private-lobby close and join handlers forward service failures to next
  ---
  duration_ms: 0.492058
  ...
# Subtest: private-lobby participant service removes invited participants and publishes the removal event
ok 1042 - private-lobby participant service removes invited participants and publishes the removal event
  ---
  duration_ms: 1.83832
  ...
# Subtest: private-lobby join service covers invite validation, repeat joins, late joins, full lobbies, and guest joins
ok 1043 - private-lobby join service covers invite validation, repeat joins, late joins, full lobbies, and guest joins
  ---
  duration_ms: 3.898778
  ...
# Subtest: private-lobby lifecycle service covers close, host removal, participant self-leave, and forbidden leave branches
ok 1044 - private-lobby lifecycle service covers close, host removal, participant self-leave, and forbidden leave branches
  ---
  duration_ms: 2.036622
  ...
# Subtest: private-lobby state service validates participant ids, authorization, and account fallback matches
ok 1045 - private-lobby state service validates participant ids, authorization, and account fallback matches
  ---
  duration_ms: 0.823603
  ...
# Subtest: private lobby powerup loadout service covers get/save success and validation errors
ok 1046 - private lobby powerup loadout service covers get/save success and validation errors
  ---
  duration_ms: 5.505609
  ...
# Subtest: private lobby powerup loadout service covers not-found, account fallback identity matching, locked state, and default selection limits
ok 1047 - private lobby powerup loadout service covers not-found, account fallback identity matching, locked state, and default selection limits
  ---
  duration_ms: 0.840696
  ...
# Subtest: private lobby powerup loadout handler forwards service errors for get and put operations
ok 1048 - private lobby powerup loadout handler forwards service errors for get and put operations
  ---
  duration_ms: 0.474193
  ...
# Subtest: rematch request resets matchStartedAt and transfers host when original host has left
ok 1049 - rematch request resets matchStartedAt and transfers host when original host has left
  ---
  duration_ms: 3.536658
  ...
# Subtest: rematch request keeps existing host when the owner is still active
ok 1050 - rematch request keeps existing host when the owner is still active
  ---
  duration_ms: 3.622543
  ...
# Subtest: rematch request rejects attempts before the active match is completed
ok 1051 - rematch request rejects attempts before the active match is completed
  ---
  duration_ms: 1.887093
  ...
# Subtest: rematch request reseeds prematch setup for active participants and skips participants without identity
ok 1052 - rematch request reseeds prematch setup for active participants and skips participants without identity
  ---
  duration_ms: 0.880367
  ...
# Subtest: require-role middleware rejects missing and incorrect sessions before allowing a registered host
ok 1053 - require-role middleware rejects missing and incorrect sessions before allowing a registered host
  ---
  duration_ms: 3.085822
  ...
# Subtest: idempotency middleware normalizes provided keys and falls back to null when missing
ok 1054 - idempotency middleware normalizes provided keys and falls back to null when missing
  ---
  duration_ms: 5.477866
  ...
# Subtest: lobby rate limiting emits retry metadata once the configured window is exhausted
ok 1055 - lobby rate limiting emits retry metadata once the configured window is exhausted
  ---
  duration_ms: 0.808203
  ...
# Subtest: lobby models and default middleware paths normalize optional values safely
ok 1056 - lobby models and default middleware paths normalize optional values safely
  ---
  duration_ms: 1.169093
  ...
# Subtest: lobby id and invite services generate unique values and enforce expiry semantics
ok 1057 - lobby id and invite services generate unique values and enforce expiry semantics
  ---
  duration_ms: 3.334247
  ...
# Subtest: lobby repository and publisher clone values, track public visibility, and replay published events
ok 1058 - lobby repository and publisher clone values, track public visibility, and replay published events
  ---
  duration_ms: 1.892356
  ...
# Subtest: lobby connection service records failures, disconnect grace windows, and eventual expiration
ok 1059 - lobby connection service records failures, disconnect grace windows, and eventual expiration
  ---
  duration_ms: 5.143744
  ...
# Subtest: create-app falls back to generated lobby ids after the seeded sequence is exhausted
ok 1060 - create-app falls back to generated lobby ids after the seeded sequence is exhausted
  ---
  duration_ms: 92.617046
  ...
# Subtest: lobby create service replays matching fingerprints and maps lobby-id collisions
ok 1061 - lobby create service replays matching fingerprints and maps lobby-id collisions
  ---
  duration_ms: 1.524885
  ...
# Subtest: lobby create service returns collision when invite credentials cannot be made unique
ok 1062 - lobby create service returns collision when invite credentials cannot be made unique
  ---
  duration_ms: 0.749102
  ...
# Subtest: lobby connect service rejects unknown lobbies before delegating to the connection service
ok 1063 - lobby connect service rejects unknown lobbies before delegating to the connection service
  ---
  duration_ms: 3.375776
  ...
# Subtest: lobby invite and participant services cover host-only and pre-match guard branches
ok 1064 - lobby invite and participant services cover host-only and pre-match guard branches
  ---
  duration_ms: 1.944871
  ...
# Subtest: lobby invite service returns collision when invite regeneration cannot allocate a unique code
ok 1065 - lobby invite service returns collision when invite regeneration cannot allocate a unique code
  ---
  duration_ms: 4.1634
  ...
# Subtest: lobby error catalog rejects unknown codes and route handlers forward service failures
ok 1066 - lobby error catalog rejects unknown codes and route handlers forward service failures
  ---
  duration_ms: 2.02434
  ...
# Subtest: startMatch clears stale timeout and timer state before creating a new runtime match
ok 1067 - startMatch clears stale timeout and timer state before creating a new runtime match
  ---
  duration_ms: 12.421031
  ...
# Subtest: profile summary builders create the expected payloads and win-loss totals
ok 1068 - profile summary builders create the expected payloads and win-loss totals
  ---
  duration_ms: 3.637336
  ...
# Subtest: profile summary builders normalize unknown, blank, registered, and passthrough opponent labels
ok 1069 - profile summary builders normalize unknown, blank, registered, and passthrough opponent labels
  ---
  duration_ms: 0.592383
  ...
# Subtest: profile data access service returns complete, partial, failed, and full-history outcomes
ok 1070 - profile data access service returns complete, partial, failed, and full-history outcomes
  ---
  duration_ms: 60.13382
  ...
# Subtest: profile summary service maps guest, complete, partial, and failed branches
ok 1071 - profile summary service maps guest, complete, partial, and failed branches
  ---
  duration_ms: 0.83084
  ...
# Subtest: profile error state service returns consistent response payloads
ok 1072 - profile error state service returns consistent response payloads
  ---
  duration_ms: 0.455296
  ...
# Subtest: profile session validation service accepts valid registered and guest sessions and rejects invalid ones
ok 1073 - profile session validation service accepts valid registered and guest sessions and rejects invalid ones
  ---
  duration_ms: 14.598193
  ...
# Subtest: profile router forwards history-route exceptions to the shared error handler
ok 1074 - profile router forwards history-route exceptions to the shared error handler
  ---
  duration_ms: 21.338718
  ...
# Subtest: public-lobby runtime creation copies confirmed prematch loadouts into selectedPowerupIds
ok 1075 - public-lobby runtime creation copies confirmed prematch loadouts into selectedPowerupIds
  ---
  duration_ms: 20.649267
  ...
# Subtest: public-lobby models normalize preferences, construct snapshots, and reject invalid input branches
ok 1076 - public-lobby models normalize preferences, construct snapshots, and reject invalid input branches
  ---
  duration_ms: 6.035894
  ...
# Subtest: public-lobby state service returns current snapshots and rejects missing or stale participant lookups
ok 1077 - public-lobby state service returns current snapshots and rejects missing or stale participant lookups
  ---
  duration_ms: 2.237842
  ...
# Subtest: public-lobby leave service removes the player, reopens capacity, and clears stale join outcomes
ok 1078 - public-lobby leave service removes the player, reopens capacity, and clears stale join outcomes
  ---
  duration_ms: 8.401822
  ...
# Subtest: public-lobby auth guard accepts registered or guest sessions and rate limits guest retries separately
ok 1079 - public-lobby auth guard accepts registered or guest sessions and rate limits guest retries separately
  ---
  duration_ms: 1.648854
  ...
# Subtest: public lobby auth guard uses the default player-account model when none is provided
ok 1080 - public lobby auth guard uses the default player-account model when none is provided
  ---
  duration_ms: 0.471308
  ...
# Subtest: public-lobby events publisher and matchmaking service cover listener, compatibility, retry, and denial branches
ok 1081 - public-lobby events publisher and matchmaking service cover listener, compatibility, retry, and denial branches
  ---
  duration_ms: 1.55468
  ...
# Subtest: join-attempt service deduplicates successful joins, rejects mismatched idempotency keys, and cleans up failures
ok 1082 - join-attempt service deduplicates successful joins, rejects mismatched idempotency keys, and cleans up failures
  ---
  duration_ms: 6.495737
  ...
# Subtest: join-attempt service falls back to the default clock when no override is supplied
ok 1083 - join-attempt service falls back to the default clock when no override is supplied
  ---
  duration_ms: 0.484811
  ...
# Subtest: join-attempt service falls back to default prematch slot limits when lobby settings are invalid
ok 1084 - join-attempt service falls back to default prematch slot limits when lobby settings are invalid
  ---
  duration_ms: 1.260983
  ...
# Subtest: join-attempt service gracefully handles cleanup races when failed-assignment lobby updates return null
ok 1085 - join-attempt service gracefully handles cleanup races when failed-assignment lobby updates return null
  ---
  duration_ms: 0.844994
  ...
# Subtest: join-attempt service continues assignment when post-assignment lifecycle sync update returns null
ok 1086 - join-attempt service continues assignment when post-assignment lifecycle sync update returns null
  ---
  duration_ms: 0.776537
  ...
# Subtest: join-attempt service creates runtime snapshots with empty settings payloads
ok 1087 - join-attempt service creates runtime snapshots with empty settings payloads
  ---
  duration_ms: 1.349926
  ...
# Subtest: join-attempt service creates ranked runtime matches for ranked-tagged public lobbies
ok 1088 - join-attempt service creates ranked runtime matches for ranked-tagged public lobbies
  ---
  duration_ms: 0.911072
  ...
# Subtest: join-attempt lifecycle synchronization covers missing maxPlayers fallback and random join without explicit preferences
ok 1089 - join-attempt lifecycle synchronization covers missing maxPlayers fallback and random join without explicit preferences
  ---
  duration_ms: 1.165396
  ...
# Subtest: public-lobby create service creates joinable lobbies, replays fresh idempotent requests, and rejects mismatches
ok 1090 - public-lobby create service creates joinable lobbies, replays fresh idempotent requests, and rejects mismatches
  ---
  duration_ms: 1.957781
  ...
# Subtest: public-lobby create service reports service-unavailable errors when lobby creation cannot complete
ok 1091 - public-lobby create service reports service-unavailable errors when lobby creation cannot complete
  ---
  duration_ms: 0.552259
  ...
# Subtest: public-lobby create service falls back to the default clock when no override is supplied
ok 1092 - public-lobby create service falls back to the default clock when no override is supplied
  ---
  duration_ms: 0.784209
  ...
# Subtest: public-lobby create service falls back to default selection limit for prematch setup when lobby settings are missing
ok 1093 - public-lobby create service falls back to default selection limit for prematch setup when lobby settings are missing
  ---
  duration_ms: 0.545557
  ...
# Subtest: public-lobby leave service preserves countdown fields and keeps filling status when two participants remain
ok 1094 - public-lobby leave service preserves countdown fields and keeps filling status when two participants remain
  ---
  duration_ms: 0.613241
  ...
# Subtest: public-lobby leave service keeps null countdown fields when two participants remain after leave
ok 1095 - public-lobby leave service keeps null countdown fields when two participants remain after leave
  ---
  duration_ms: 0.575184
  ...
# Subtest: realtime controllers normalize inputs, describe subscriptions, and forward failures
ok 1096 - realtime controllers normalize inputs, describe subscriptions, and forward failures
  ---
  duration_ms: 4.689498
  ...
# Subtest: post match action controller maps accepted, conflict, invalid, and thrown outcomes
ok 1097 - post match action controller maps accepted, conflict, invalid, and thrown outcomes
  ---
  duration_ms: 0.735428
  ...
# Subtest: match session guard covers registered, guest, admin, and error forwarding paths
ok 1098 - match session guard covers registered, guest, admin, and error forwarding paths
  ---
  duration_ms: 1.985521
  ...
# Subtest: realtime models and default service fallbacks cover remaining invalid and defensive branches
ok 1099 - realtime models and default service fallbacks cover remaining invalid and defensive branches
  ---
  duration_ms: 3.968764
  ...
# Subtest: realtime helper services cover ordering, validation, channel, batching, and summary branches
ok 1100 - realtime helper services cover ordering, validation, channel, batching, and summary branches
  ---
  duration_ms: 8.644767
  ...
# Subtest: realtime match service covers authorization, lifecycle, invalid actions, conflicts, and outage signals
ok 1101 - realtime match service covers authorization, lifecycle, invalid actions, conflicts, and outage signals
  ---
  duration_ms: 8.796556
  ...
# Subtest: realtime match service covers default create-match and submit-action fallback paths
ok 1102 - realtime match service covers default create-match and submit-action fallback paths
  ---
  duration_ms: 1.035819
  ...
# Subtest: realtime match service maps evaluator-only invalid and out-of-turn rejections
ok 1103 - realtime match service maps evaluator-only invalid and out-of-turn rejections
  ---
  duration_ms: 0.691497
  ...
# Subtest: realtime match service covers outage action-id fallback and empty evaluator-reason fallback
ok 1104 - realtime match service covers outage action-id fallback and empty evaluator-reason fallback
  ---
  duration_ms: 1.482497
  ...
# Subtest: registered player display name resolves username and defaults to account id
ok 1105 - registered player display name resolves username and defaults to account id
  ---
  duration_ms: 2.312899
  ...
# Subtest: registered player display name falls back when account lookups throw
ok 1106 - registered player display name falls back when account lookups throw
  ---
  duration_ms: 0.313736
  ...
# Subtest: registered player display name returns Unknown player when account id and fallback are blank
ok 1107 - registered player display name returns Unknown player when account id and fallback are blank
  ---
  duration_ms: 0.201165
  ...
# Subtest: registration metrics group counts by minute and category
ok 1108 - registration metrics group counts by minute and category
  ---
  duration_ms: 3.546505
  ...
# Subtest: normalizeRegistrationInput trims values and canonicalizes email
ok 1109 - normalizeRegistrationInput trims values and canonicalizes email
  ---
  duration_ms: 3.000095
  ...
# Subtest: validateRegistrationInput reports missing and invalid fields
ok 1110 - validateRegistrationInput reports missing and invalid fields
  ---
  duration_ms: 1.090479
  ...
# Subtest: validateRegistrationInput accepts valid input and fingerprints case-insensitive email
ok 1111 - validateRegistrationInput accepts valid input and fingerprints case-insensitive email
  ---
  duration_ms: 0.250186
  ...
# Subtest: role helpers identify guests and promote them on success
ok 1112 - role helpers identify guests and promote them on success
  ---
  duration_ms: 2.427395
  ...
# Subtest: promoteGuestToRegistered rejects invalid source roles
ok 1113 - promoteGuestToRegistered rejects invalid source roles
  ---
  duration_ms: 1.88775
  ...
# Subtest: scheduled refresh job runs publish flow when waitForActiveSnapshot uses the default implementation
ok 1114 - scheduled refresh job runs publish flow when waitForActiveSnapshot uses the default implementation
  ---
  duration_ms: 3.557435
  ...
# Subtest: scheduled refresh job blocks unsafe scheduled snapshot states before fetch begins
ok 1115 - scheduled refresh job blocks unsafe scheduled snapshot states before fetch begins
  ---
  duration_ms: 1.337355
  ...
# Subtest: scheduled refresh job blocks unsafe manual recovery snapshot states before fetch begins
ok 1116 - scheduled refresh job blocks unsafe manual recovery snapshot states before fetch begins
  ---
  duration_ms: 0.593861
  ...
# Subtest: scheduled refresh job treats missing dataset ids and non-array snapshots as unsafe when Neo4j already has active relationships
ok 1117 - scheduled refresh job treats missing dataset ids and non-array snapshots as unsafe when Neo4j already has active relationships
  ---
  duration_ms: 0.572085
  ...
# Subtest: scheduled refresh job treats blank dataset ids as unknown in ratio-based integrity failures
ok 1118 - scheduled refresh job treats blank dataset ids as unknown in ratio-based integrity failures
  ---
  duration_ms: 0.497059
  ...
# Subtest: scheduled refresh job treats nullish dataset ids as unknown in empty-snapshot integrity failures
ok 1119 - scheduled refresh job treats nullish dataset ids as unknown in empty-snapshot integrity failures
  ---
  duration_ms: 0.461466
  ...
# Subtest: security event logger redacts nested password and secret metadata
ok 1120 - security event logger redacts nested password and secret metadata
  ---
  duration_ms: 7.164409
  ...
# Subtest: prune removes only eligible candidate/published snapshots and keeps protected rows
ok 1121 - prune removes only eligible candidate/published snapshots and keeps protected rows
  ---
  duration_ms: 52.708848
  ...
# Subtest: prune uses default thresholds and reports no-op pruning when nothing is eligible
ok 1122 - prune uses default thresholds and reports no-op pruning when nothing is eligible
  ---
  duration_ms: 15.934475
  ...
# Subtest: prune tolerates cleanup failures and surfaces aggregated errors
ok 1123 - prune tolerates cleanup failures and surfaces aggregated errors
  ---
  duration_ms: 3.113549
  ...
# Subtest: prune reports reclaimed storage when used bytes decrease
ok 1124 - prune reports reclaimed storage when used bytes decrease
  ---
  duration_ms: 0.932954
  ...
# Subtest: prune reports compaction when total bytes shrink without used-byte reclamation
ok 1125 - prune reports compaction when total bytes shrink without used-byte reclamation
  ---
  duration_ms: 0.389714
  ...
# Subtest: prune stringifies non-Error cleanup failures and uses percentage fallback denominator
ok 1126 - prune stringifies non-Error cleanup failures and uses percentage fallback denominator
  ---
  duration_ms: 0.76819
  ...
# Subtest: prune tolerates missing logger warn/error methods while stats collection fails with non-Error values
ok 1127 - prune tolerates missing logger warn/error methods while stats collection fails with non-Error values
  ---
  duration_ms: 0.41064
  ...
# Subtest: prune supports logger objects without info handlers (info fallback no-op)
ok 1128 - prune supports logger objects without info handlers (info fallback no-op)
  ---
  duration_ms: 8.726087
  ...
# Subtest: prune supports default clock fallback when no clock override is provided
ok 1129 - prune supports default clock fallback when no clock override is provided
  ---
  duration_ms: 10.474954
  ...
# Subtest: spectate invite router maps friend-list, create, and accept responses and enforces registered-user gating
ok 1130 - spectate invite router maps friend-list, create, and accept responses and enforces registered-user gating
  ---
  duration_ms: 52.678176
  ...
# Subtest: spectate invite router forwards friend-list, create, and accept failures to error middleware
ok 1131 - spectate invite router forwards friend-list, create, and accept failures to error middleware
  ---
  duration_ms: 8.389703
  ...
# Subtest: spectate invite models and error helpers expose stable defaults and activity rules
ok 1132 - spectate invite models and error helpers expose stable defaults and activity rules
  ---
  duration_ms: 4.569188
  ...
# Subtest: spectate notifier, realtime publisher, retry policy, metrics, state filter, and presence adapter cover delivery branches
ok 1133 - spectate notifier, realtime publisher, retry policy, metrics, state filter, and presence adapter cover delivery branches
  ---
  duration_ms: 2.461674
  ...
# Subtest: spectate invite repository and spectator input guard cover duplicate, update, lookup, and blocking branches
ok 1134 - spectate invite repository and spectator input guard cover duplicate, update, lookup, and blocking branches
  ---
  duration_ms: 1.942155
  ...
# Subtest: spectate invite RBAC guard rejects missing or unauthorized matches and clones successful authorization context
ok 1135 - spectate invite RBAC guard rejects missing or unauthorized matches and clones successful authorization context
  ---
  duration_ms: 0.956255
  ...
# Subtest: spectate realtime join service handles existing sessions, missing matches, ended matches, realtime failures, and successful sync
ok 1136 - spectate realtime join service handles existing sessions, missing matches, ended matches, realtime failures, and successful sync
  ---
  duration_ms: 1.285351
  ...
# Subtest: spectate invite service lists actionable friends, expires stale invites, queues offline delivery, retries failed invites, and rejects invalid targets
ok 1137 - spectate invite service lists actionable friends, expires stale invites, queues offline delivery, retries failed invites, and rejects invalid targets
  ---
  duration_ms: 3.558228
  ...
# Subtest: spectate invite queue worker expires stale queued invites and delivers online queued invites
ok 1138 - spectate invite queue worker expires stale queued invites and delivers online queued invites
  ---
  duration_ms: 1.074122
  ...
# Subtest: spectate invite queue worker falls back to the registered-player label when sender presence is unavailable
ok 1139 - spectate invite queue worker falls back to the registered-player label when sender presence is unavailable
  ---
  duration_ms: 0.481834
  ...
# Subtest: spectate invite acceptance service covers not found, expiry, authorization, existing sessions, capacity, match end, realtime failures, and success
ok 1140 - spectate invite acceptance service covers not found, expiry, authorization, existing sessions, capacity, match end, realtime failures, and success
  ---
  duration_ms: 2.071759
  ...
# Subtest: spectator access guard authorizes registered and guest spectators and rejects invalid access
ok 1141 - spectator access guard authorizes registered and guest spectators and rejects invalid access
  ---
  duration_ms: 3.672436
  ...
# Subtest: spectator access guard forwards missing-header, guest-session, and identity-free failures
ok 1142 - spectator access guard forwards missing-header, guest-session, and identity-free failures
  ---
  duration_ms: 1.114502
  ...
# Subtest: spectator chain policy, metrics, retry policy, and ordering helpers cover edge branches
ok 1143 - spectator chain policy, metrics, retry policy, and ordering helpers cover edge branches
  ---
  duration_ms: 1.730732
  ...
# Subtest: spectator controllers forward explicit limit parsing and service failures
ok 1144 - spectator controllers forward explicit limit parsing and service failures
  ---
  duration_ms: 1.984157
  ...
# Subtest: spectator snapshot and resync helpers cover fallback evidence and error branches
ok 1145 - spectator snapshot and resync helpers cover fallback evidence and error branches
  ---
  duration_ms: 3.234228
  ...
# Subtest: spectator chain update publisher returns null for restricted, empty, and single-entry snapshots
ok 1146 - spectator chain update publisher returns null for restricted, empty, and single-entry snapshots
  ---
  duration_ms: 56.153796
  ...
# Subtest: spectator chain evidence uses authoritative validation-detail season and team fallbacks when primary records are missing
ok 1147 - spectator chain evidence uses authoritative validation-detail season and team fallbacks when primary records are missing
  ---
  duration_ms: 0.43592
  ...
# Subtest: spectator chain evidence derives team and season from primary-record fallbacks when one side is missing
ok 1148 - spectator chain evidence derives team and season from primary-record fallbacks when one side is missing
  ---
  duration_ms: 0.494108
  ...
# Subtest: spectator chain snapshot, resync, realtime, and controllers expose authoritative read-only data
ok 1149 - spectator chain snapshot, resync, realtime, and controllers expose authoritative read-only data
  ---
  duration_ms: 136.597592
  ...
# Subtest: GET /api/matches/:matchId/timeout returns turn-scoped timeout results when turnId is provided
ok 1150 - GET /api/matches/:matchId/timeout returns turn-scoped timeout results when turnId is provided
  ---
  duration_ms: 11.92404
  ...
# Subtest: GET /api/matches/:matchId/timeout returns latest timeout result when turnId is omitted
ok 1151 - GET /api/matches/:matchId/timeout returns latest timeout result when turnId is omitted
  ---
  duration_ms: 1.117216
  ...
# Subtest: GET /api/matches/:matchId/timeout returns timeout_result_not_found when no timeout exists
ok 1152 - GET /api/matches/:matchId/timeout returns timeout_result_not_found when no timeout exists
  ---
  duration_ms: 1.082224
  ...
# Subtest: GET /api/matches/:matchId/timeout/resync returns match_not_found when snapshot creation fails
ok 1153 - GET /api/matches/:matchId/timeout/resync returns match_not_found when snapshot creation fails
  ---
  duration_ms: 7.859287
  ...
# Subtest: timeout type helpers validate required fields and build deterministic idempotency keys
ok 1154 - timeout type helpers validate required fields and build deterministic idempotency keys
  ---
  duration_ms: 3.200965
  ...
# Subtest: timeout event mapper and realtime service emit timeout and timer-resync event payloads
ok 1155 - timeout event mapper and realtime service emit timeout and timer-resync event payloads
  ---
  duration_ms: 0.574046
  ...
# Subtest: timer service wrapper exposes authoritative expiry checks and timer snapshots
ok 1156 - timer service wrapper exposes authoritative expiry checks and timer snapshots
  ---
  duration_ms: 1.455866
  ...
# Subtest: timeout resolution service enforces not-found and not-expired branches
ok 1157 - timeout resolution service enforces not-found and not-expired branches
  ---
  duration_ms: 1.809063
  ...
# Subtest: timeout resolution service resolves elimination, deduplicates repeats, and enforces stale-turn conflicts
ok 1158 - timeout resolution service resolves elimination, deduplicates repeats, and enforces stale-turn conflicts
  ---
  duration_ms: 1.662019
  ...
# Subtest: timeout resolution service ends the match when one active participant remains
ok 1159 - timeout resolution service ends the match when one active participant remains
  ---
  duration_ms: 0.424488
  ...
# Subtest: match runtime timeout loss supports null winner completion and paused fallback when no connected replacement exists
ok 1160 - match runtime timeout loss supports null winner completion and paused fallback when no connected replacement exists
  ---
  duration_ms: 0.445027
  ...
# Subtest: match runtime timeout loss rejects non-active and already-eliminated participants
ok 1161 - match runtime timeout loss rejects non-active and already-eliminated participants
  ---
  duration_ms: 0.610696
  ...
# Subtest: timeout resolution service exposes deterministic lookup helpers and auto-creates missing timers
ok 1162 - timeout resolution service exposes deterministic lookup helpers and auto-creates missing timers
  ---
  duration_ms: 0.545246
  ...
# Subtest: timeout resolution service clearForMatch removes latest and scoped records for only the requested match
ok 1163 - timeout resolution service clearForMatch removes latest and scoped records for only the requested match
  ---
  duration_ms: 0.767407
  ...
# Subtest: timer resync service returns null for unknown matches and emits incrementing resync snapshots
ok 1164 - timer resync service returns null for unknown matches and emits incrementing resync snapshots
  ---
  duration_ms: 0.653348
  ...
# Subtest: timer resync service works without an explicit realtime publisher dependency
ok 1165 - timer resync service works without an explicit realtime publisher dependency
  ---
  duration_ms: 0.343679
  ...
# Subtest: timeout authz middleware supports participant visibility and resolution for any authorized match participant
ok 1166 - timeout authz middleware supports participant visibility and resolution for any authorized match participant
  ---
  duration_ms: 1.521894
  ...
# Subtest: auth TOTP config supports development defaults, overrides, and production enforcement
ok 1167 - auth TOTP config supports development defaults, overrides, and production enforcement
  ---
  duration_ms: 6.449732
  ...
# Subtest: TOTP helpers round-trip Base32 secrets, match RFC vectors, and detect replay
ok 1168 - TOTP helpers round-trip Base32 secrets, match RFC vectors, and detect replay
  ---
  duration_ms: 5.397668
  ...
# Subtest: TOTP helpers reject invalid Base32 input and skip negative time steps safely
ok 1169 - TOTP helpers reject invalid Base32 input and skip negative time steps safely
  ---
  duration_ms: 1.384948
  ...
# Subtest: TOTP secret sealing keeps shared secrets recoverable without storing plaintext
ok 1170 - TOTP secret sealing keeps shared secrets recoverable without storing plaintext
  ---
  duration_ms: 1.723241
  ...
# Subtest: turnGuessesController submits valid payloads and forwards status/body to the response
ok 1171 - turnGuessesController submits valid payloads and forwards status/body to the response
  ---
  duration_ms: 3.291949
  ...
# Subtest: turnGuessesController rejects missing inputText and forwards service errors to next
ok 1172 - turnGuessesController rejects missing inputText and forwards service errors to next
  ---
  duration_ms: 0.773983
  ...
# Subtest: requireSession delegates turn guess session checks to the shared match auth guard
ok 1173 - requireSession delegates turn guess session checks to the shared match auth guard
  ---
  duration_ms: 0.333488
  ...
# Subtest: UC-07 models validate required fields and normalize optional values
ok 1174 - UC-07 models validate required fields and normalize optional values
  ---
  duration_ms: 7.891487
  ...
# Subtest: rate-limit service enforces window threshold and cooldown reset behavior
ok 1175 - rate-limit service enforces window threshold and cooldown reset behavior
  ---
  duration_ms: 5.54014
  ...
# Subtest: turn timer service creates timers, supports overrides, and compares expiry ordering
ok 1176 - turn timer service creates timers, supports overrides, and compares expiry ordering
  ---
  duration_ms: 0.925329
  ...
# Subtest: validation feedback service maps full-screen, compact, and validating payloads
ok 1177 - validation feedback service maps full-screen, compact, and validating payloads
  ---
  duration_ms: 0.431463
  ...
# Subtest: turn event builders and publisher preserve event types and payload contracts
ok 1178 - turn event builders and publisher preserve event types and payload contracts
  ---
  duration_ms: 5.433298
  ...
# Subtest: turn guess service handles accepted, repeated invalid, rate-limited, and expired branches
ok 1179 - turn guess service handles accepted, repeated invalid, rate-limited, and expired branches
  ---
  duration_ms: 28.562054
  ...
# Subtest: turn guess service supports message and default rejection fallbacks when validation payloads are sparse
ok 1180 - turn guess service supports message and default rejection fallbacks when validation payloads are sparse
  ---
  duration_ms: 0.82512
  ...
# Subtest: turn guess service publishes accepted events with null next player when validation omits next participant
ok 1181 - turn guess service publishes accepted events with null next player when validation omits next participant
  ---
  duration_ms: 0.440725
  ...
# Subtest: turn guess service calls the default observability logger during rate-limit activation
ok 1182 - turn guess service calls the default observability logger during rate-limit activation
  ---
  duration_ms: 5.212997
  ...
# Subtest: turn guess service uses the default timeout realtime publisher for resolved non-duplicate expiries
ok 1183 - turn guess service uses the default timeout realtime publisher for resolved non-duplicate expiries
  ---
  duration_ms: 0.449312
  ...
# Subtest: turn guess service rejects non-string guesses after normalization path executes
ok 1184 - turn guess service rejects non-string guesses after normalization path executes
  ---
  duration_ms: 0.513836
  ...
# Subtest: turn-state event factories map payload fields to the expected event contracts
ok 1185 - turn-state event factories map payload fields to the expected event contracts
  ---
  duration_ms: 3.179034
  ...
# Subtest: turn-state publisher forwards state, desync, resync-failed, and pause events through turn channel
ok 1186 - turn-state publisher forwards state, desync, resync-failed, and pause events through turn channel
  ---
  duration_ms: 0.499107
  ...
# Subtest: turn submission controller forwards schema errors through next with ApiError metadata
ok 1187 - turn submission controller forwards schema errors through next with ApiError metadata
  ---
  duration_ms: 3.22273
  ...
# Subtest: turn submission controller returns service responses for valid submissions
ok 1188 - turn submission controller returns service responses for valid submissions
  ---
  duration_ms: 1.134598
  ...
# Subtest: turn submission controller forwards optional submittedCanonicalPlayerId to the validation service
ok 1189 - turn submission controller forwards optional submittedCanonicalPlayerId to the validation service
  ---
  duration_ms: 0.431942
  ...
# Subtest: turn submission controller forwards service exceptions through next
ok 1190 - turn submission controller forwards service exceptions through next
  ---
  duration_ms: 0.458719
  ...
# Subtest: turn submission controller resolves timeout for expired submissions and returns 409 timeout payload
ok 1191 - turn submission controller resolves timeout for expired submissions and returns 409 timeout payload
  ---
  duration_ms: 0.478368
  ...
# Subtest: turn disambiguate controller rejects missing or non-string candidate ids
ok 1192 - turn disambiguate controller rejects missing or non-string candidate ids
  ---
  duration_ms: 0.423785
  ...
# Subtest: turn disambiguate controller trims candidate ids and returns service response
ok 1193 - turn disambiguate controller trims candidate ids and returns service response
  ---
  duration_ms: 0.356005
  ...
# Subtest: turn disambiguate controller forwards service failures through next
ok 1194 - turn disambiguate controller forwards service failures through next
  ---
  duration_ms: 2.235775
  ...
# Subtest: turn error helpers build stable rejected and unavailable response payloads
ok 1195 - turn error helpers build stable rejected and unavailable response payloads
  ---
  duration_ms: 2.305597
  ...
# Subtest: turn models validate required fields and normalize optional metadata
ok 1196 - turn models validate required fields and normalize optional metadata
  ---
  duration_ms: 3.559242
  ...
# Subtest: turn input service validates text format and builds disambiguation payloads
ok 1197 - turn input service validates text format and builds disambiguation payloads
  ---
  duration_ms: 5.179087
  ...
# Subtest: duplicate and teammate wrappers return repository-backed outcomes
ok 1198 - duplicate and teammate wrappers return repository-backed outcomes
  ---
  duration_ms: 0.552774
  ...
# Subtest: availability service tracks blocked state, alert threshold, and recovery logs
ok 1199 - availability service tracks blocked state, alert threshold, and recovery logs
  ---
  duration_ms: 0.514184
  ...
# Subtest: availability service defaults are safe when no logger is provided
ok 1200 - availability service defaults are safe when no logger is provided
  ---
  duration_ms: 0.20905
  ...
# Subtest: turn advance service handles connected, skipped, and paused outcomes
ok 1201 - turn advance service handles connected, skipped, and paused outcomes
  ---
  duration_ms: 0.413777
  ...
# Subtest: chain service and turn channel create stable entries and realtime event feeds
ok 1202 - chain service and turn channel create stable entries and realtime event feeds
  ---
  duration_ms: 3.730387
  ...
# Subtest: turn submission logger records numeric blocked durations and resets cleanly
ok 1203 - turn submission logger records numeric blocked durations and resets cleanly
  ---
  duration_ms: 0.554629
  ...
# Subtest: chain type builders normalize fields and enforce required constraints
ok 1204 - chain type builders normalize fields and enforce required constraints
  ---
  duration_ms: 5.964324
  ...
# Subtest: chain snapshot service maps authoritative entries and validates actor scope
ok 1205 - chain snapshot service maps authoritative entries and validates actor scope
  ---
  duration_ms: 1.660563
  ...
# Subtest: chain snapshot service includes all stored UC-39 supporting explanation records inline
ok 1206 - chain snapshot service includes all stored UC-39 supporting explanation records inline
  ---
  duration_ms: 0.899678
  ...
# Subtest: chain snapshot service tolerates missing connection metadata records for accepted submissions
ok 1207 - chain snapshot service tolerates missing connection metadata records for accepted submissions
  ---
  duration_ms: 0.394682
  ...
# Subtest: chain snapshot service annotates supporting records with per-match connection strike counts
ok 1208 - chain snapshot service annotates supporting records with per-match connection strike counts
  ---
  duration_ms: 0.536298
  ...
# Subtest: chain snapshot service falls back to live explanation payload plus alternate metadata contexts
ok 1209 - chain snapshot service falls back to live explanation payload plus alternate metadata contexts
  ---
  duration_ms: 0.653461
  ...
# Subtest: chain snapshot service skips invalid order indices and keeps metadata optional when unavailable
ok 1210 - chain snapshot service skips invalid order indices and keeps metadata optional when unavailable
  ---
  duration_ms: 0.763142
  ...
# Subtest: chain snapshot service falls back to match createdAt when accepted submission timestamps are blank
ok 1211 - chain snapshot service falls back to match createdAt when accepted submission timestamps are blank
  ---
  duration_ms: 0.354316
  ...
# Subtest: chain snapshot service handles missing chain arrays by returning an empty normalized snapshot
ok 1212 - chain snapshot service handles missing chain arrays by returning an empty normalized snapshot
  ---
  duration_ms: 0.278786
  ...
# Subtest: chain snapshot service handles matches without a submissions object
ok 1213 - chain snapshot service handles matches without a submissions object
  ---
  duration_ms: 1.969545
  ...
# Subtest: chain snapshot service tolerates accepted submissions that omit response payloads
ok 1214 - chain snapshot service tolerates accepted submissions that omit response payloads
  ---
  duration_ms: 0.417695
  ...
# Subtest: chain snapshot service ignores empty stored explanations and tolerates explanation-store failures
ok 1215 - chain snapshot service ignores empty stored explanations and tolerates explanation-store failures
  ---
  duration_ms: 0.447648
  ...
# Subtest: chain snapshot service supports generated explanation text fallbacks and warning-only stored records
ok 1216 - chain snapshot service supports generated explanation text fallbacks and warning-only stored records
  ---
  duration_ms: 0.518958
  ...
# Subtest: chain realtime service publishes typed events and mapper fallback values
ok 1217 - chain realtime service publishes typed events and mapper fallback values
  ---
  duration_ms: 0.69072
  ...
# Subtest: chain resync service only emits realtime lifecycle events for resync contexts
ok 1218 - chain resync service only emits realtime lifecycle events for resync contexts
  ---
  duration_ms: 0.557128
  ...
# Subtest: chain routes forward unexpected resync errors to shared error middleware
ok 1219 - chain routes forward unexpected resync errors to shared error middleware
  ---
  duration_ms: 31.475065
  ...
# Subtest: UC-12 models enforce expected invariants and state guards
ok 1220 - UC-12 models enforce expected invariants and state guards
  ---
  duration_ms: 4.009751
  ...
# Subtest: UC-12 model constructors reject missing payload roots and key required identifiers
ok 1221 - UC-12 model constructors reject missing payload roots and key required identifiers
  ---
  duration_ms: 1.654835
  ...
# Subtest: UC-12 models cover remaining validation guards for required fields and enum/state mismatches
ok 1222 - UC-12 models cover remaining validation guards for required fields and enum/state mismatches
  ---
  duration_ms: 3.125133
  ...
# Subtest: UC-12 validation service covers locked, unavailable, over-limit, invalid-option, and valid branches
ok 1223 - UC-12 validation service covers locked, unavailable, over-limit, invalid-option, and valid branches
  ---
  duration_ms: 1.001538
  ...
# Subtest: UC-12 save recovery covers immediate success, temporary retry success, manual retry required, lock failure, and non-temporary throw branches
ok 1224 - UC-12 save recovery covers immediate success, temporary retry success, manual retry required, lock failure, and non-temporary throw branches
  ---
  duration_ms: 1.69698
  ...
# Subtest: UC-12 orchestration service handles missing sessions, deduplicated selections, locked outcomes, and no-loadout match start records
ok 1225 - UC-12 orchestration service handles missing sessions, deduplicated selections, locked outcomes, and no-loadout match start records
  ---
  duration_ms: 3.465741
  ...
# Subtest: UC-12 orchestration service records failed_window_locked attempts when recovery reports setup-window closure
ok 1226 - UC-12 orchestration service records failed_window_locked attempts when recovery reports setup-window closure
  ---
  duration_ms: 0.720773
  ...
# Subtest: UC-12 orchestration service returns missing-session and validation-locked save outcomes
ok 1227 - UC-12 orchestration service returns missing-session and validation-locked save outcomes
  ---
  duration_ms: 0.375379
  ...
# Subtest: UC-12 orchestration service rejects non-array selectedPowerupIds payloads during save normalization
ok 1228 - UC-12 orchestration service rejects non-array selectedPowerupIds payloads during save normalization
  ---
  duration_ms: 0.392447
  ...
# Subtest: UC-12 orchestration service falls back to empty option catalogs after interrupted session seeding
ok 1229 - UC-12 orchestration service falls back to empty option catalogs after interrupted session seeding
  ---
  duration_ms: 0.53035
  ...
# Subtest: UC-12 orchestration service propagates pending-retry source ids to match-start assignment and exposes missing snapshots safely
ok 1230 - UC-12 orchestration service propagates pending-retry source ids to match-start assignment and exposes missing snapshots safely
  ---
  duration_ms: 0.579276
  ...
# Subtest: UC-12 orchestration service treats undefined setup-window state as locked during recovery checks
ok 1231 - UC-12 orchestration service treats undefined setup-window state as locked during recovery checks
  ---
  duration_ms: 0.56838
  ...
# Subtest: UC-12 orchestration service reuses retry source ids across manual retries and locked outcomes
ok 1232 - UC-12 orchestration service reuses retry source ids across manual retries and locked outcomes
  ---
  duration_ms: 1.832788
  ...
# Subtest: UC-12 orchestration confirmed responses use selection-count fallback when persistence layer returns no confirmed loadout view
ok 1233 - UC-12 orchestration confirmed responses use selection-count fallback when persistence layer returns no confirmed loadout view
  ---
  duration_ms: 0.433818
  ...
# Subtest: UC-12 orchestration service supersedes prior confirmed loadouts even when prior confirmedAt is null
ok 1234 - UC-12 orchestration service supersedes prior confirmed loadouts even when prior confirmedAt is null
  ---
  duration_ms: 0.469642
  ...
# Subtest: UC-12 orchestration service updates option availability for missing sessions and mode-ineligible reason variants
ok 1235 - UC-12 orchestration service updates option availability for missing sessions and mode-ineligible reason variants
  ---
  duration_ms: 0.490518
  ...
# Subtest: UC-12 orchestration service treats dangling currentConfirmedLoadoutId values as no confirmed loadout
ok 1236 - UC-12 orchestration service treats dangling currentConfirmedLoadoutId values as no confirmed loadout
  ---
  duration_ms: 0.268445
  ...
# Subtest: UC-12 ensureSetupSession supports zero selection limits by seeding an intentionally empty starter default
ok 1237 - UC-12 ensureSetupSession supports zero selection limits by seeding an intentionally empty starter default
  ---
  duration_ms: 0.602476
  ...
# Subtest: UC-12 ensureSetupSession falls back to default option blueprints and selection limit for invalid inputs
ok 1238 - UC-12 ensureSetupSession falls back to default option blueprints and selection limit for invalid inputs
  ---
  duration_ms: 0.419579
  ...
# Subtest: UC-12 ensureSetupSession returns null when invoked with a custom receiver that does not seed state
ok 1239 - UC-12 ensureSetupSession returns null when invoked with a custom receiver that does not seed state
  ---
  duration_ms: 0.262995
  ...
# Subtest: UC-15 access middleware enforces authentication and participant restrictions
ok 1240 - UC-15 access middleware enforces authentication and participant restrictions
  ---
  duration_ms: 5.323701
  ...
# Subtest: UC-15 access middleware supports registered, guest, and admin review callers
ok 1241 - UC-15 access middleware supports registered, guest, and admin review callers
  ---
  duration_ms: 0.622494
  ...
# Subtest: UC-15 controller returns history, reconnect summary, and fallback recovery responses
ok 1242 - UC-15 controller returns history, reconnect summary, and fallback recovery responses
  ---
  duration_ms: 1.628326
  ...
# Subtest: UC-15 controller reports validation and not-found errors through next()
ok 1243 - UC-15 controller reports validation and not-found errors through next()
  ---
  duration_ms: 3.73495
  ...
# Subtest: UC-15 models validate required branches and normalize successful inputs
ok 1244 - UC-15 models validate required branches and normalize successful inputs
  ---
  duration_ms: 3.542115
  ...
# Subtest: UC-15 realtime gateway publishes, logs, and clears match-scoped events
ok 1245 - UC-15 realtime gateway publishes, logs, and clears match-scoped events
  ---
  duration_ms: 1.329961
  ...
# Subtest: UC-15 audience, reconnect-sync, fallback-recovery, and feedback orchestration services cover integration branches
ok 1246 - UC-15 audience, reconnect-sync, fallback-recovery, and feedback orchestration services cover integration branches
  ---
  duration_ms: 15.021201
  ...
# Subtest: UC-15 reconnect sync skips irrelevant records and still emits sorted summaries
ok 1247 - UC-15 reconnect sync skips irrelevant records and still emits sorted summaries
  ---
  duration_ms: 0.274669
  ...
# Subtest: UC-15 feedback runtime keeps default state version for invalid seeds and ignores older snapshots
ok 1248 - UC-15 feedback runtime keeps default state version for invalid seeds and ignores older snapshots
  ---
  duration_ms: 0.257335
  ...
# Subtest: UC-16 models validate required branches and normalize successful records
ok 1249 - UC-16 models validate required branches and normalize successful records
  ---
  duration_ms: 3.804661
  ...
# Subtest: UC-16 realtime gateway publishes, logs, subscribes, and clears match-scoped events
ok 1250 - UC-16 realtime gateway publishes, logs, subscribes, and clears match-scoped events
  ---
  duration_ms: 1.252143
  ...
# Subtest: UC-16 audience, presentation, review, reconnect, and orchestration services cover success and branch paths
ok 1251 - UC-16 audience, presentation, review, reconnect, and orchestration services cover success and branch paths
  ---
  duration_ms: 16.514625
  ...
# Subtest: UC-16 reconnect service skips irrelevant delivery records while preserving sorted summaries
ok 1252 - UC-16 reconnect service skips irrelevant delivery records while preserving sorted summaries
  ---
  duration_ms: 0.326491
  ...
# Subtest: UC-16 access middleware enforces authentication and participant restrictions
ok 1253 - UC-16 access middleware enforces authentication and participant restrictions
  ---
  duration_ms: 3.066677
  ...
# Subtest: UC-16 access middleware supports registered, guest, and admin-review callers
ok 1254 - UC-16 access middleware supports registered, guest, and admin-review callers
  ---
  duration_ms: 0.564032
  ...
# Subtest: UC-16 controller returns review records and reconnect summary responses
ok 1255 - UC-16 controller returns review records and reconnect summary responses
  ---
  duration_ms: 1.355606
  ...
# Subtest: UC-16 controller routes validation and service failures through next()
ok 1256 - UC-16 controller routes validation and service failures through next()
  ---
  duration_ms: 0.500001
  ...
# Subtest: rating delta computation model validates required values and optional withheld status
ok 1257 - rating delta computation model validates required values and optional withheld status
  ---
  duration_ms: 3.114323
  ...
# Subtest: processing request and persistence attempt models validate enum and numeric fields
ok 1258 - processing request and persistence attempt models validate enum and numeric fields
  ---
  duration_ms: 1.203215
  ...
# Subtest: post match rating outcome model enforces status and pending reason consistency
ok 1259 - post match rating outcome model enforces status and pending reason consistency
  ---
  duration_ms: 2.177056
  ...
# Subtest: reconciliation and participant state models validate required fields
ok 1260 - reconciliation and participant state models validate required fields
  ---
  duration_ms: 2.47611
  ...
# Subtest: operational event model defaults ids and supports clearing
ok 1261 - operational event model defaults ids and supports clearing
  ---
  duration_ms: 1.969662
  ...
# Subtest: match rating repository tracks processing requests and participant accounts
ok 1262 - match rating repository tracks processing requests and participant accounts
  ---
  duration_ms: 21.528553
  ...
# Subtest: match rating repository updates reconciliation items within existing request lists
ok 1263 - match rating repository updates reconciliation items within existing request lists
  ---
  duration_ms: 12.467263
  ...
# Subtest: match rating repository applies persistence failure controls for map and object types
ok 1264 - match rating repository applies persistence failure controls for map and object types
  ---
  duration_ms: 23.472618
  ...
# Subtest: match rating repository covers array failure control and neutralized updates
ok 1265 - match rating repository covers array failure control and neutralized updates
  ---
  duration_ms: 5.861596
  ...
# Subtest: match rating repository decrements array failures and rejects missing reversals
ok 1266 - match rating repository decrements array failures and rejects missing reversals
  ---
  duration_ms: 6.402711
  ...
# Subtest: match rating repository ignores non-collection failure controls
ok 1267 - match rating repository ignores non-collection failure controls
  ---
  duration_ms: 5.494017
  ...
# Subtest: match rating repository tolerates nullified failure controls during decrement
ok 1268 - match rating repository tolerates nullified failure controls during decrement
  ---
  duration_ms: 5.62848
  ...
# Subtest: match rating repository defaults persistence failures when none provided
ok 1269 - match rating repository defaults persistence failures when none provided
  ---
  duration_ms: 9.574435
  ...
# Subtest: match rating repository covers nullish failure branches
ok 1270 - match rating repository covers nullish failure branches
  ---
  duration_ms: 19.649238
  ...
# Subtest: match rating repository covers list defaults and failure map branches
ok 1271 - match rating repository covers list defaults and failure map branches
  ---
  duration_ms: 18.167161
  ...
# Subtest: match rating repository exercises nullish fallback branches
ok 1272 - match rating repository exercises nullish fallback branches
  ---
  duration_ms: 15.36385
  ...
# Subtest: match rating repository covers nullish list defaults and missing processing requests
ok 1273 - match rating repository covers nullish list defaults and missing processing requests
  ---
  duration_ms: 4.880305
  ...
# Subtest: match rating repository decrements with nullish failure values
ok 1274 - match rating repository decrements with nullish failure values
  ---
  duration_ms: 9.097637
  ...
# Subtest: match rating repository reuses existing lists on subsequent saves
ok 1275 - match rating repository reuses existing lists on subsequent saves
  ---
  duration_ms: 4.408874
  ...
# Subtest: match rating repository handles array failures with undefined entries
ok 1276 - match rating repository handles array failures with undefined entries
  ---
  duration_ms: 6.882387
  ...
# Subtest: match rating repository exercises map, array, and list branches explicitly
ok 1277 - match rating repository exercises map, array, and list branches explicitly
  ---
  duration_ms: 10.619629
  ...
# Subtest: participant rating state service normalizes inputs and captures missing states
ok 1278 - participant rating state service normalizes inputs and captures missing states
  ---
  duration_ms: 5.426046
  ...
# Subtest: match rating computation service enforces winner and availability rules
ok 1279 - match rating computation service enforces winner and availability rules
  ---
  duration_ms: 5.102324
  ...
# Subtest: operational event service sanitizes secret metadata
ok 1280 - operational event service sanitizes secret metadata
  ---
  duration_ms: 1.038673
  ...
# Subtest: reconciliation and hold services handle pending, resolved, and adjudication paths
ok 1281 - reconciliation and hold services handle pending, resolved, and adjudication paths
  ---
  duration_ms: 5.932702
  ...
# Subtest: match rating outcome query service handles pending, forbidden, and completed cases
ok 1282 - match rating outcome query service handles pending, forbidden, and completed cases
  ---
  duration_ms: 5.574434
  ...
# Subtest: match rating processing orchestrator handles holds, persistence retries, and completion
ok 1283 - match rating processing orchestrator handles holds, persistence retries, and completion
  ---
  duration_ms: 10.04287
  ...
# Subtest: match rating request policy enforces role and session rules
ok 1284 - match rating request policy enforces role and session rules
  ---
  duration_ms: 46.939035
  ...
# Subtest: match rating repository failure helpers cover map, array, and object branches
ok 1285 - match rating repository failure helpers cover map, array, and object branches
  ---
  duration_ms: 0.282393
  ...
# Subtest: match rating repository list helpers cover empty branches and missing duplicates
ok 1286 - match rating repository list helpers cover empty branches and missing duplicates
  ---
  duration_ms: 4.182555
  ...
# Subtest: match rating repository exercises branch fallbacks for coverage
ok 1287 - match rating repository exercises branch fallbacks for coverage
  ---
  duration_ms: 4.599008
  ...
# Subtest: match rating repository covers remaining branch outcomes
ok 1288 - match rating repository covers remaining branch outcomes
  ---
  duration_ms: 16.421224
  ...
# Subtest: participant-rating request model trims values and validates required enum and string fields
ok 1289 - participant-rating request model trims values and validates required enum and string fields
  ---
  duration_ms: 3.614827
  ...
# Subtest: participant-rating view model maps label keys and rejects inconsistent exact-rating inputs
ok 1290 - participant-rating view model maps label keys and rejects inconsistent exact-rating inputs
  ---
  duration_ms: 1.717095
  ...
# Subtest: visibility-policy evaluation model allows exact visibility across match types and rejects invalid combinations
ok 1291 - visibility-policy evaluation model allows exact visibility across match types and rejects invalid combinations
  ---
  duration_ms: 0.663845
  ...
# Subtest: retrieval-attempt and panel-state models apply defaults and validate bad inputs
ok 1292 - retrieval-attempt and panel-state models apply defaults and validate bad inputs
  ---
  duration_ms: 1.29674
  ...
# Subtest: operational-event model supports generated defaults and clear semantics
ok 1293 - operational-event model supports generated defaults and clear semantics
  ---
  duration_ms: 0.431644
  ...
# Subtest: participant-rating repository resolves roster labels, snapshots, timestamps, and unavailable-id shapes
ok 1294 - participant-rating repository resolves roster labels, snapshots, timestamps, and unavailable-id shapes
  ---
  duration_ms: 5.618425
  ...
# Subtest: participant-rating repository applies configured response delays before reading roster or failure state
ok 1295 - participant-rating repository applies configured response delays before reading roster or failure state
  ---
  duration_ms: 8.526959
  ...
# Subtest: participant-rating operational-event service removes secret and hidden fields while preserving visible metadata
ok 1296 - participant-rating operational-event service removes secret and hidden fields while preserving visible metadata
  ---
  duration_ms: 1.487141
  ...
# Subtest: participant-rating request policy validates inputs and authorizes registered and guest actors
ok 1297 - participant-rating request policy validates inputs and authorizes registered and guest actors
  ---
  duration_ms: 1.935128
  ...
# Subtest: participant-rating query service returns full temporary-unavailable payloads when every participant is unavailable on retry
ok 1298 - participant-rating query service returns full temporary-unavailable payloads when every participant is unavailable on retry
  ---
  duration_ms: 2.842851
  ...
# Subtest: participant-rating query service returns exact ratings for all guest participants with guest-session profiles
ok 1299 - participant-rating query service returns exact ratings for all guest participants with guest-session profiles
  ---
  duration_ms: 1.101839
  ...
# Subtest: participant-rating repository returns null for missing guest sessions and default guest lookups
ok 1300 - participant-rating repository returns null for missing guest sessions and default guest lookups
  ---
  duration_ms: 0.373701
  ...
# Subtest: participant-rating repository falls back to participant ids and registered labels when roster data is sparse
ok 1301 - participant-rating repository falls back to participant ids and registered labels when roster data is sparse
  ---
  duration_ms: 0.437457
  ...
# Subtest: queue service covers closeRequest and list helper branches
ok 1302 - queue service covers closeRequest and list helper branches
  ---
  duration_ms: 9.622207
  ...
# Subtest: queue service processSearchTick refreshes active requests and returns the latest request list
ok 1303 - queue service processSearchTick refreshes active requests and returns the latest request list
  ---
  duration_ms: 2.313602
  ...
# Subtest: queue service processSearchTick returns the request list when no requests are active
ok 1304 - queue service processSearchTick returns the request list when no requests are active
  ---
  duration_ms: 0.957293
  ...
# Subtest: queue service processSearchTick iterates active requests and re-evaluates selection
ok 1305 - queue service processSearchTick iterates active requests and re-evaluates selection
  ---
  duration_ms: 0.583719
  ...
# Subtest: queue service assignment resolution returns early when opponent is missing or terminal
ok 1306 - queue service assignment resolution returns early when opponent is missing or terminal
  ---
  duration_ms: 1.094271
  ...
# Subtest: request policy rethrows non-ApiError failures and rejects non-owned requests
ok 1307 - request policy rethrows non-ApiError failures and rejects non-owned requests
  ---
  duration_ms: 1.185362
  ...
# Subtest: notification and request/search model guards cover unsupported and required-field branches
ok 1308 - notification and request/search model guards cover unsupported and required-field branches
  ---
  duration_ms: 0.492953
  ...
# Subtest: event publisher covers request replay, listener notification, and unsubscribe cleanup
ok 1309 - event publisher covers request replay, listener notification, and unsubscribe cleanup
  ---
  duration_ms: 0.437027
  ...
# Subtest: repository update helpers return null for missing request and policy ids
ok 1310 - repository update helpers return null for missing request and policy ids
  ---
  duration_ms: 0.207676
  ...
# Subtest: queue service reads array overrides and set-or-array unavailable controls
ok 1311 - queue service reads array overrides and set-or-array unavailable controls
  ---
  duration_ms: 1.833538
  ...
# Subtest: repository covers duplicate creation, nullish list fallbacks, and reservation helper branches
ok 1312 - repository covers duplicate creation, nullish list fallbacks, and reservation helper branches
  ---
  duration_ms: 0.669597
  ...
# Subtest: queue service covers default clock and map or fallback rating-context branches
ok 1313 - queue service covers default clock and map or fallback rating-context branches
  ---
  duration_ms: 1.060347
  ...
# Subtest: controller covers missing-request responses and forwards status or entry errors
ok 1314 - controller covers missing-request responses and forwards status or entry errors
  ---
  duration_ms: 2.505765
  ...
# Subtest: router delegates post, get, and delete handlers to the ranked matchmaking controller
ok 1315 - router delegates post, get, and delete handlers to the ranked matchmaking controller
  ---
  duration_ms: 1.479272
  ...
# Subtest: selection service covers provisional established fallback denial and request-id tiebreak ordering
ok 1316 - selection service covers provisional established fallback denial and request-id tiebreak ordering
  ---
  duration_ms: 13.752822
  ...
# Subtest: status mapper covers null-policy initial band and creation-delay message override
ok 1317 - status mapper covers null-policy initial band and creation-delay message override
  ---
  duration_ms: 0.628492
  ...
# Subtest: telemetry service records events through logger hooks and preserves event immutability
ok 1318 - telemetry service records events through logger hooks and preserves event immutability
  ---
  duration_ms: 0.499367
  ...
# Subtest: recovery service abandonment uses expanded searching state when active band level is expanded
ok 1319 - recovery service abandonment uses expanded searching state when active band level is expanded
  ---
  duration_ms: 0.46323
  ...
# Subtest: recovery service falls back when match creation fails
ok 1320 - recovery service falls back when match creation fails
  ---
  duration_ms: 0.982194
  ...
# Subtest: recovery service resolves assignments with fallback participant ids
ok 1321 - recovery service resolves assignments with fallback participant ids
  ---
  duration_ms: 0.563449
  ...
# Subtest: recovery service allows clearing match assignment service
ok 1322 - recovery service allows clearing match assignment service
  ---
  duration_ms: 0.187064
  ...
# Subtest: recovery service resolves assignments with null participant ids when no match service
ok 1323 - recovery service resolves assignments with null participant ids when no match service
  ---
  duration_ms: 0.509362
  ...
# Subtest: ranked matchmaking match service creates and updates public lobbies
ok 1324 - ranked matchmaking match service creates and updates public lobbies
  ---
  duration_ms: 5.711723
  ...
# Subtest: ranked matchmaking match service returns null on lifecycle failures
ok 1325 - ranked matchmaking match service returns null on lifecycle failures
  ---
  duration_ms: 0.471378
  ...
# Subtest: ranked matchmaking match service handles repository fallbacks
ok 1326 - ranked matchmaking match service handles repository fallbacks
  ---
  duration_ms: 0.358577
  ...
# Subtest: ranked matchmaking match service handles empty participant maps
ok 1327 - ranked matchmaking match service handles empty participant maps
  ---
  duration_ms: 0.360678
  ...
# Subtest: ranked matchmaking match service uses created lobby when repository lookup fails
ok 1328 - ranked matchmaking match service uses created lobby when repository lookup fails
  ---
  duration_ms: 0.33205
  ...
# Subtest: leaderboard model helpers sanitize arrays and secret fields while preserving visible metadata
ok 1329 - leaderboard model helpers sanitize arrays and secret fields while preserving visible metadata
  ---
  duration_ms: 3.389043
  ...
# Subtest: leaderboard operational event model covers metadata and event-id fallback branches
ok 1330 - leaderboard operational event model covers metadata and event-id fallback branches
  ---
  duration_ms: 0.828132
  ...
# Subtest: leaderboard policy validates regional qualifiers and applies stable tie ordering
ok 1331 - leaderboard policy validates regional qualifiers and applies stable tie ordering
  ---
  duration_ms: 16.125378
  ...
# Subtest: leaderboard repository normalizes nullable totals from database and test-control rows
ok 1332 - leaderboard repository normalizes nullable totals from database and test-control rows
  ---
  duration_ms: 1.340644
  ...
# Subtest: leaderboard service rethrows non-temporary repository failures
ok 1333 - leaderboard service rethrows non-temporary repository failures
  ---
  duration_ms: 1.119149
  ...
# Subtest: leaderboard service defaults temporary-unavailable reason metadata when repository omits reason
ok 1334 - leaderboard service defaults temporary-unavailable reason metadata when repository omits reason
  ---
  duration_ms: 0.70525
  ...
# Subtest: leaderboard controller falls back to the original session when presence refresh returns null
ok 1335 - leaderboard controller falls back to the original session when presence refresh returns null
  ---
  duration_ms: 1.685771
  ...
# Subtest: practice type helpers map guest and registered session keys and response payloads
ok 1336 - practice type helpers map guest and registered session keys and response payloads
  ---
  duration_ms: 6.870233
  ...
# Subtest: practice repository creates, updates, lists, and protects attempts by session key
ok 1337 - practice repository creates, updates, lists, and protects attempts by session key
  ---
  duration_ms: 0.955755
  ...
# Subtest: practice gateway finds challenge players, direct teammates, and shortest paths
ok 1338 - practice gateway finds challenge players, direct teammates, and shortest paths
  ---
  duration_ms: 28.978183
  ...
# Subtest: practice gateway returns null when selected-player resolution is unavailable
ok 1339 - practice gateway returns null when selected-player resolution is unavailable
  ---
  duration_ms: 0.27857
  ...
# Subtest: practice gateway refreshes cached graph lookups when teammate relationships change
ok 1340 - practice gateway refreshes cached graph lookups when teammate relationships change
  ---
  duration_ms: 0.539805
  ...
# Subtest: practice gateway ignores invalid relationships and supports repositories without revision metadata
ok 1341 - practice gateway ignores invalid relationships and supports repositories without revision metadata
  ---
  duration_ms: 0.426932
  ...
# Subtest: practice gateway treats missing revision fields as null when reading cache revisions
ok 1342 - practice gateway treats missing revision fields as null when reading cache revisions
  ---
  duration_ms: 0.306161
  ...
# Subtest: practice gateway returns null when shortest-path reconstruction loses a predecessor
ok 1343 - practice gateway returns null when shortest-path reconstruction loses a predecessor
  ---
  duration_ms: 0.455042
  ...
# Subtest: challenge generation policy supports queued outcomes, connected graph generation, and log resets
ok 1344 - challenge generation policy supports queued outcomes, connected graph generation, and log resets
  ---
  duration_ms: 5.701088
  ...
# Subtest: challenge generation policy computes queued success path lengths and records invalid queued challenge retries
ok 1345 - challenge generation policy computes queued success path lengths and records invalid queued challenge retries
  ---
  duration_ms: 2.792773
  ...
# Subtest: challenge generation policy fails when no playable connected component or positive shortest path exists
ok 1346 - challenge generation policy fails when no playable connected component or positive shortest path exists
  ---
  duration_ms: 0.537953
  ...
# Subtest: practice rejection and completion helpers cover supported and unsupported branches
ok 1347 - practice rejection and completion helpers cover supported and unsupported branches
  ---
  duration_ms: 0.889689
  ...
# Subtest: submission outcome timing service reports empty and populated summaries
ok 1348 - submission outcome timing service reports empty and populated summaries
  ---
  duration_ms: 0.550894
  ...
# Subtest: practice access middleware rejects invalid sessions and attaches session keys for valid callers
ok 1349 - practice access middleware rejects invalid sessions and attaches session keys for valid callers
  ---
  duration_ms: 1.807684
  ...
# Subtest: submit connection service rethrows unexpected teammate evidence errors
ok 1350 - submit connection service rethrows unexpected teammate evidence errors
  ---
  duration_ms: 1.172471
  ...
# Subtest: submit connection service surfaces inactive attempts with a null completion payload when none exists
ok 1351 - submit connection service surfaces inactive attempts with a null completion payload when none exists
  ---
  duration_ms: 0.567162
  ...
# Subtest: practice search service reuses shared fuzzy search for active attempts and returns empty results otherwise
ok 1352 - practice search service reuses shared fuzzy search for active attempts and returns empty results otherwise
  ---
  duration_ms: 2.375778
  ...
# Subtest: submit connection service accepts a selected canonical player when dropdown selection is provided
ok 1353 - submit connection service accepts a selected canonical player when dropdown selection is provided
  ---
  duration_ms: 3.18072
  ...
# Subtest: practice search handler forwards the session-scoped query to the search service
ok 1354 - practice search handler forwards the session-scoped query to the search service
  ---
  duration_ms: 1.06302
  ...
# Subtest: practice search handler defaults a missing query string to empty text
ok 1355 - practice search handler defaults a missing query string to empty text
  ---
  duration_ms: 0.305981
  ...
# Subtest: submit connection service retries dependency-unavailable evidence until recovery before the window closes
ok 1356 - submit connection service retries dependency-unavailable evidence until recovery before the window closes
  ---
  duration_ms: 0.825349
  ...
# Subtest: submit connection service finalizes dependency-unavailable outcomes at the retry-window boundary
ok 1357 - submit connection service finalizes dependency-unavailable outcomes at the retry-window boundary
  ---
  duration_ms: 0.677937
  ...
# Subtest: submit connection service finalizes dependency-unavailable outcomes before re-querying once the retry window has already elapsed
ok 1358 - submit connection service finalizes dependency-unavailable outcomes before re-querying once the retry window has already elapsed
  ---
  duration_ms: 0.577583
  ...
# Subtest: practice submit handler normalizes missing submittedPlayerText to an empty string
ok 1359 - practice submit handler normalizes missing submittedPlayerText to an empty string
  ---
  duration_ms: 1.284897
  ...
# Subtest: practice submit handler forwards async submission errors to next middleware
ok 1360 - practice submit handler forwards async submission errors to next middleware
  ---
  duration_ms: 0.343268
  ...
# Subtest: full-path review returns the minimum-length optimal path instead of the submitted chain
ok 1361 - full-path review returns the minimum-length optimal path instead of the submitted chain
  ---
  duration_ms: 22.080784
  ...
# Subtest: full-path review rejects attempts that are not yet completed with a valid stored chain
ok 1362 - full-path review rejects attempts that are not yet completed with a valid stored chain
  ---
  duration_ms: 1.814371
  ...
# Subtest: full-path review rejects completed attempts whose optimal solution cannot be recomputed
ok 1363 - full-path review rejects completed attempts whose optimal solution cannot be recomputed
  ---
  duration_ms: 0.285579
  ...
# Subtest: full-path review rejects completed attempts whose stored chain no longer has qualifying link evidence
ok 1364 - full-path review rejects completed attempts whose stored chain no longer has qualifying link evidence
  ---
  duration_ms: 0.268653
  ...
# Subtest: full-path review treats malformed teammate evidence as unavailable instead of showing a path
ok 1365 - full-path review treats malformed teammate evidence as unavailable instead of showing a path
  ---
  duration_ms: 0.261084
  ...
# Subtest: full-path review classifies transient graph lookups as temporary unavailability
ok 1366 - full-path review classifies transient graph lookups as temporary unavailability
  ---
  duration_ms: 0.346239
  ...
# Subtest: full-path review rethrows non-temporary lookup failures
ok 1367 - full-path review rethrows non-temporary lookup failures
  ---
  duration_ms: 0.636338
  ...
# Subtest: closeFullPathView acknowledges the close without mutating stored attempt data
ok 1368 - closeFullPathView acknowledges the close without mutating stored attempt data
  ---
  duration_ms: 0.287278
  ...
# Subtest: nhl validation gateway returns shortest-path ids and lengths for connected practice players
ok 1369 - nhl validation gateway returns shortest-path ids and lengths for connected practice players
  ---
  duration_ms: 29.967203
  ...
# Subtest: give-up service finalizes an active attempt into completed optimal-solution review state
ok 1370 - give-up service finalizes an active attempt into completed optimal-solution review state
  ---
  duration_ms: 1.915191
  ...
# Subtest: give-up service rejects inactive attempts with the shared not-active payload
ok 1371 - give-up service rejects inactive attempts with the shared not-active payload
  ---
  duration_ms: 0.86867
  ...
# Subtest: give-up service normalizes missing completion details when the attempt is inactive
ok 1372 - give-up service normalizes missing completion details when the attempt is inactive
  ---
  duration_ms: 0.319864
  ...
# Subtest: give-up handler delegates to the service and forwards the response body
ok 1373 - give-up handler delegates to the service and forwards the response body
  ---
  duration_ms: 1.665983
  ...
# Subtest: match runtime createMatch preserves a provided createdAt timestamp
ok 1374 - match runtime createMatch preserves a provided createdAt timestamp
  ---
  duration_ms: 3.155623
  ...
# Subtest: connection submission schema reports missing and max-length validation errors
ok 1375 - connection submission schema reports missing and max-length validation errors
  ---
  duration_ms: 1.306739
  ...
# Subtest: connection submission schema accepts valid optional canonical ids and rejects malformed values
ok 1376 - connection submission schema accepts valid optional canonical ids and rejects malformed values
  ---
  duration_ms: 2.985766
  ...
# Subtest: connection submission schema omits blank optional canonical ids and rejects non-string canonical ids
ok 1377 - connection submission schema omits blank optional canonical ids and rejects non-string canonical ids
  ---
  duration_ms: 0.291384
  ...
# Subtest: player identity resolution normalizes names and resolves one contextual candidate safely
ok 1378 - player identity resolution normalizes names and resolves one contextual candidate safely
  ---
  duration_ms: 16.07528
  ...
# Subtest: player identity resolution verifies selected canonical candidates against submitted text
ok 1379 - player identity resolution verifies selected canonical candidates against submitted text
  ---
  duration_ms: 4.624851
  ...
# Subtest: player identity resolution skips malformed canonical records and rejects empty selected ids
ok 1380 - player identity resolution skips malformed canonical records and rejects empty selected ids
  ---
  duration_ms: 0.52829
  ...
# Subtest: player identity resolution tolerates invalid search revision payloads and skips blank normalized aliases
ok 1381 - player identity resolution tolerates invalid search revision payloads and skips blank normalized aliases
  ---
  duration_ms: 0.299679
  ...
# Subtest: player identity resolution converts non-integer search revisions to null values
ok 1382 - player identity resolution converts non-integer search revisions to null values
  ---
  duration_ms: 0.317794
  ...
# Subtest: player identity resolution enriches ambiguous candidates with contextual season and team metadata
ok 1383 - player identity resolution enriches ambiguous candidates with contextual season and team metadata
  ---
  duration_ms: 0.51877
  ...
# Subtest: player identity resolution falls back to evidence source team labels when team ids are unknown
ok 1384 - player identity resolution falls back to evidence source team labels when team ids are unknown
  ---
  duration_ms: 0.454835
  ...
# Subtest: player identity resolution sorts contextual evidence by season then team then game-type then game-id
ok 1385 - player identity resolution sorts contextual evidence by season then team then game-type then game-id
  ---
  duration_ms: 3.768603
  ...
# Subtest: player identity resolution ties identical context by supporting game id ordering
ok 1386 - player identity resolution ties identical context by supporting game id ordering
  ---
  duration_ms: 0.289412
  ...
# Subtest: player identity resolution covers contextual fallback normalization for game type, game id, and season label
ok 1387 - player identity resolution covers contextual fallback normalization for game type, game id, and season label
  ---
  duration_ms: 0.394559
  ...
# Subtest: player identity resolution normalizes blank team, game type, and game id tie-break values
ok 1388 - player identity resolution normalizes blank team, game type, and game id tie-break values
  ---
  duration_ms: 0.295167
  ...
# Subtest: nhl evidence lookup uses overrides, filters non-qualifying candidates, and surfaces outages
ok 1389 - nhl evidence lookup uses overrides, filters non-qualifying candidates, and surfaces outages
  ---
  duration_ms: 14.491551
  ...
# Subtest: validation evidence and latency metrics keep deterministic accepted evidence and summary counts
ok 1390 - validation evidence and latency metrics keep deterministic accepted evidence and summary counts
  ---
  duration_ms: 1.708765
  ...
# Subtest: validation publisher notifies subscribers and match runtime enforces duplicate submission safety
ok 1391 - validation publisher notifies subscribers and match runtime enforces duplicate submission safety
  ---
  duration_ms: 1.207481
  ...
# Subtest: match submission auth guard accepts registered, guest, and admin evidence viewers
ok 1392 - match submission auth guard accepts registered, guest, and admin evidence viewers
  ---
  duration_ms: 3.597605
  ...
# Subtest: submissions controller surfaces invalid payloads and service exceptions through next
ok 1393 - submissions controller surfaces invalid payloads and service exceptions through next
  ---
  duration_ms: 0.824815
  ...
# Subtest: match runtime and validation service cover replay, forbidden, not-found, and upstream error branches
ok 1394 - match runtime and validation service cover replay, forbidden, not-found, and upstream error branches
  ---
  duration_ms: 5.05917
  ...
# Subtest: validation service accepted path covers default metadata no-ops without changing accepted responses
ok 1395 - validation service accepted path covers default metadata no-ops without changing accepted responses
  ---
  duration_ms: 2.335277
  ...
# Subtest: validation service rejects submissions that would reuse an exhausted team/year connection
ok 1396 - validation service rejects submissions that would reuse an exhausted team/year connection
  ---
  duration_ms: 11.85338
  ...
# Subtest: validation service default turn channel tolerates paused accepted outcomes without explicit pause publisher injection
ok 1397 - validation service default turn channel tolerates paused accepted outcomes without explicit pause publisher injection
  ---
  duration_ms: 0.634315
  ...
# Subtest: match runtime default advance pauses when all participants are disconnected
ok 1398 - match runtime default advance pauses when all participants are disconnected
  ---
  duration_ms: 0.309183
  ...
# Subtest: validation service default ambiguous resolver accepts selected candidate and skips turn-state publish when latest match is missing
ok 1399 - validation service default ambiguous resolver accepts selected candidate and skips turn-state publish when latest match is missing
  ---
  duration_ms: 1.000792
  ...
# Subtest: validation service uses default unavailable retry context when NHL lookup is temporarily unavailable
ok 1400 - validation service uses default unavailable retry context when NHL lookup is temporarily unavailable
  ---
  duration_ms: 0.811604
  ...
# Subtest: validation service default disambiguation resolver handles missing and matching candidate ids
ok 1401 - validation service default disambiguation resolver handles missing and matching candidate ids
  ---
  duration_ms: 1.340737
  ...
# Subtest: match runtime rejects blocked-ambiguity transitions to disallowed outcomes
ok 1402 - match runtime rejects blocked-ambiguity transitions to disallowed outcomes
  ---
  duration_ms: 0.421638
  ...
# Subtest: player relationship repository derives a stable fallback relationship id when callers omit one
ok 1403 - player relationship repository derives a stable fallback relationship id when callers omit one
  ---
  duration_ms: 0.243626
  ...
# Subtest: match runtime advanceTurnWithoutSubmission rejects inactive matches and spectators
ok 1404 - match runtime advanceTurnWithoutSubmission rejects inactive matches and spectators
  ---
  duration_ms: 0.566765
  ...
# Subtest: connection metadata models normalize missing fields and derive review reasons
ok 1405 - connection metadata models normalize missing fields and derive review reasons
  ---
  duration_ms: 6.987226
  ...
# Subtest: connection metadata repository stores records and summarizes empty or populated latency samples
ok 1406 - connection metadata repository stores records and summarizes empty or populated latency samples
  ---
  duration_ms: 0.981236
  ...
# Subtest: connection metadata access service allows admin review and blocks participant-less non-admin requests
ok 1407 - connection metadata access service allows admin review and blocks participant-less non-admin requests
  ---
  duration_ms: 0.941222
  ...
# Subtest: connection metadata contexts API returns results and forwards service failures
ok 1408 - connection metadata contexts API returns results and forwards service failures
  ---
  duration_ms: 0.535518
  ...
# Subtest: connection metadata channel publishes cloned payloads and unsubscribes listeners cleanly
ok 1409 - connection metadata channel publishes cloned payloads and unsubscribes listeners cleanly
  ---
  duration_ms: 0.597461
  ...
# Subtest: connection metadata service records incomplete snapshots, deduplicates alternates, and rejects non-accepted replay lookups
ok 1410 - connection metadata service records incomplete snapshots, deduplicates alternates, and rejects non-accepted replay lookups
  ---
  duration_ms: 16.833059
  ...
# Subtest: connection explanation models normalize fields and view-model defaults
ok 1411 - connection explanation models normalize fields and view-model defaults
  ---
  duration_ms: 4.140949
  ...
# Subtest: connection explanation repository stores records and summarizes latency observations
ok 1412 - connection explanation repository stores records and summarizes latency observations
  ---
  duration_ms: 0.893558
  ...
# Subtest: connection explanation access service allows admin review and blocks participant-less non-admin requests
ok 1413 - connection explanation access service allows admin review and blocks participant-less non-admin requests
  ---
  duration_ms: 0.960378
  ...
# Subtest: connection explanation API controllers return results and forward service failures
ok 1414 - connection explanation API controllers return results and forward service failures
  ---
  duration_ms: 0.71505
  ...
# Subtest: connection explanation channel publishes cloned payloads and unsubscribes listeners cleanly
ok 1415 - connection explanation channel publishes cloned payloads and unsubscribes listeners cleanly
  ---
  duration_ms: 0.537076
  ...
# Subtest: connection explanation service records complete and warning snapshots and enforces accepted-only retrieval
ok 1416 - connection explanation service records complete and warning snapshots and enforces accepted-only retrieval
  ---
  duration_ms: 2.190673
  ...
# Subtest: connection explanation service emits incomplete and unavailable warning payloads from metadata fallbacks
ok 1417 - connection explanation service emits incomplete and unavailable warning payloads from metadata fallbacks
  ---
  duration_ms: 0.926186
  ...
# Subtest: connection explanation service raises unavailable when metadata cannot be materialized after acceptance
ok 1418 - connection explanation service raises unavailable when metadata cannot be materialized after acceptance
  ---
  duration_ms: 0.293124
  ...
# Subtest: connection explanation service hydrates missing stored explanations from accepted metadata on read
ok 1419 - connection explanation service hydrates missing stored explanations from accepted metadata on read
  ---
  duration_ms: 0.537506
  ...
# Subtest: connection explanation service marks explanation-text-only gaps as unavailable and falls back to clock/empty-context defaults
ok 1420 - connection explanation service marks explanation-text-only gaps as unavailable and falls back to clock/empty-context defaults
  ---
  duration_ms: 0.847534
  ...
# Subtest: connection explanation service builds primary explanation text from teamId when team name is unavailable
ok 1421 - connection explanation service builds primary explanation text from teamId when team name is unavailable
  ---
  duration_ms: 0.508531
  ...
# Subtest: connection explanation supporting-record response falls back to snapshot when repository lacks a primary supporting record
ok 1422 - connection explanation supporting-record response falls back to snapshot when repository lacks a primary supporting record
  ---
  duration_ms: 0.529486
  ...
# Subtest: request controller covers admin, forbidden, not-found, throttled, matched, and queued branches
ok 1423 - request controller covers admin, forbidden, not-found, throttled, matched, and queued branches
  ---
  duration_ms: 5.832195
  ...
# Subtest: retry controller covers missing-session and delegated retry outcomes
ok 1424 - retry controller covers missing-session and delegated retry outcomes
  ---
  duration_ms: 0.632519
  ...
# Subtest: matchmaking access control covers terminated guests, guest fallback, and admin resolution
ok 1425 - matchmaking access control covers terminated guests, guest fallback, and admin resolution
  ---
  duration_ms: 0.863578
  ...
# Subtest: matchmaking policy treats closed-no-retry as terminal
ok 1426 - matchmaking policy treats closed-no-retry as terminal
  ---
  duration_ms: 0.248784
  ...
# Subtest: concurrent matchmaking service covers retry ownership and ineligible retry branches
ok 1427 - concurrent matchmaking service covers retry ownership and ineligible retry branches
  ---
  duration_ms: 2.687314
  ...
# Subtest: concurrent matchmaking service covers reconnect passthrough and missing retry branches
ok 1428 - concurrent matchmaking service covers reconnect passthrough and missing retry branches
  ---
  duration_ms: 0.578313
  ...
# Subtest: concurrent matchmaking service covers closeActiveMatch invocation and inactive disconnects
ok 1429 - concurrent matchmaking service covers closeActiveMatch invocation and inactive disconnects
  ---
  duration_ms: 0.726683
  ...
# Subtest: concurrent matchmaking service closes missed reconnect windows during request reads
ok 1430 - concurrent matchmaking service closes missed reconnect windows during request reads
  ---
  duration_ms: 0.336645
  ...
# Subtest: concurrent matchmaking service reports zero measurable failure rate before tracked samples exist
ok 1431 - concurrent matchmaking service reports zero measurable failure rate before tracked samples exist
  ---
  duration_ms: 0.401059
  ...
# Subtest: concurrent matchmaking service auto-enters capacity mode when request volume reaches the policy ceiling
ok 1432 - concurrent matchmaking service auto-enters capacity mode when request volume reaches the policy ceiling
  ---
  duration_ms: 12.983997
  ...
# Subtest: concurrent matchmaking service expires overdue queued requests during reads
ok 1433 - concurrent matchmaking service expires overdue queued requests during reads
  ---
  duration_ms: 0.428541
  ...
# Subtest: concurrent matchmaking service skips queue processing while unavailable
ok 1434 - concurrent matchmaking service skips queue processing while unavailable
  ---
  duration_ms: 0.303945
  ...
# Subtest: concurrent matchmaking service exposes null snapshots, empty retry streams, and non-available summary triggers
ok 1435 - concurrent matchmaking service exposes null snapshots, empty retry streams, and non-available summary triggers
  ---
  duration_ms: 4.651117
  ...
# Subtest: concurrent matchmaking service covers duplicate reflection records and snapshots
ok 1436 - concurrent matchmaking service covers duplicate reflection records and snapshots
  ---
  duration_ms: 0.803239
  ...
# Subtest: concurrent matchmaking service closes missed retry windows and emits retry recovery events
ok 1437 - concurrent matchmaking service closes missed retry windows and emits retry recovery events
  ---
  duration_ms: 0.644958
  ...
# Subtest: sync access control supports guest subscription and blocks unauthorized admin diagnostics review
ok 1438 - sync access control supports guest subscription and blocks unauthorized admin diagnostics review
  ---
  duration_ms: 3.44646
  ...
# Subtest: sync diagnostics routes return summary and incident payloads with query filters
ok 1439 - sync diagnostics routes return summary and incident payloads with query filters
  ---
  duration_ms: 8.359203
  ...
# Subtest: connection submission schema handles omitted canonical ids and rejects non-string canonical ids
ok 1440 - connection submission schema handles omitted canonical ids and rejects non-string canonical ids
  ---
  duration_ms: 0.468673
  ...
# Subtest: sync channel router delegates sync-event listing to the broadcast service
ok 1441 - sync channel router delegates sync-event listing to the broadcast service
  ---
  duration_ms: 0.314486
  ...
# Subtest: player relationship repository excludes inactive teammate edges unless explicitly requested
ok 1442 - player relationship repository excludes inactive teammate edges unless explicitly requested
  ---
  duration_ms: 13.791201
  ...
# Subtest: sync models enforce input invariants for desync incidents, state transitions, and event payloads
ok 1443 - sync models enforce input invariants for desync incidents, state transitions, and event payloads
  ---
  duration_ms: 2.655484
  ...
# Subtest: sync services cover reconnect policy, diagnostics summaries, ordering validation, and listener lifecycle
ok 1444 - sync services cover reconnect policy, diagnostics summaries, ordering validation, and listener lifecycle
  ---
  duration_ms: 3.265814
  ...
# Subtest: match turn websocket server handles invalid upgrades, unauthorized requests, and successful subscriptions
ok 1445 - match turn websocket server handles invalid upgrades, unauthorized requests, and successful subscriptions
  ---
  duration_ms: 4.219601
  ...
# Subtest: match turn websocket server keeps subscriptions when snapshot retrieval fails
ok 1446 - match turn websocket server keeps subscriptions when snapshot retrieval fails
  ---
  duration_ms: 0.568813
  ...
# Subtest: match turn websocket server ignores malformed or non-deliverable powerup events
ok 1447 - match turn websocket server ignores malformed or non-deliverable powerup events
  ---
  duration_ms: 0.656488
  ...
# Subtest: ranked matchmaking websocket server handles invalid upgrades, unauthorized requests, and event replay
ok 1448 - ranked matchmaking websocket server handles invalid upgrades, unauthorized requests, and event replay
  ---
  duration_ms: 1.263829
  ...
# Subtest: ranked matchmaking websocket server stops replay when the socket closes during buffered sends
ok 1449 - ranked matchmaking websocket server stops replay when the socket closes during buffered sends
  ---
  duration_ms: 0.417418
  ...
# Subtest: sync access control default review path and invalid registered or guest sessions return authentication errors
ok 1450 - sync access control default review path and invalid registered or guest sessions return authentication errors
  ---
  duration_ms: 0.709568
  ...
# Subtest: sync channel router clones connection events and returns null when a sync event is absent
ok 1451 - sync channel router clones connection events and returns null when a sync event is absent
  ---
  duration_ms: 0.412342
  ...
# Subtest: sync models cover unsupported event, invalid timestamp, non-monotonic incident input, and no-turn-change updates
ok 1452 - sync models cover unsupported event, invalid timestamp, non-monotonic incident input, and no-turn-change updates
  ---
  duration_ms: 0.571995
  ...
# Subtest: match turn websocket server encodes large payload frames using 64-bit websocket lengths
ok 1453 - match turn websocket server encodes large payload frames using 64-bit websocket lengths
  ---
  duration_ms: 0.87869
  ...
# Subtest: ranked matchmaking websocket server rejects non-registered sessions and encodes medium plus large replay frames
ok 1454 - ranked matchmaking websocket server rejects non-registered sessions and encodes medium plus large replay frames
  ---
  duration_ms: 0.932202
  ...
# Subtest: sync services cover default clock branches, snapshot fallback nulls, connected timeout outcomes, and diagnostics filtering windows
ok 1455 - sync services cover default clock branches, snapshot fallback nulls, connected timeout outcomes, and diagnostics filtering windows
  ---
  duration_ms: 1.039674
  ...
# Subtest: sync access control default branches cover registered fallback, guest fallback, and participant denial
ok 1456 - sync access control default branches cover registered fallback, guest fallback, and participant denial
  ---
  duration_ms: 0.640983
  ...
# Subtest: sync channel router returns an empty connection event list when no connection history exists
ok 1457 - sync channel router returns an empty connection event list when no connection history exists
  ---
  duration_ms: 0.26382
  ...
# Subtest: match turn websocket server covers medium frame encoding and authorization fallback responses
ok 1458 - match turn websocket server covers medium frame encoding and authorization fallback responses
  ---
  duration_ms: 0.81411
  ...
# Subtest: ranked matchmaking websocket server covers host and url fallbacks, missing upgrade header, and missing session id
ok 1459 - ranked matchmaking websocket server covers host and url fallbacks, missing upgrade header, and missing session id
  ---
  duration_ms: 0.390743
  ...
# Subtest: sync diagnostics repository handles non-object reconnect records and match-id reconnect plus incident filtering
ok 1460 - sync diagnostics repository handles non-object reconnect records and match-id reconnect plus incident filtering
  ---
  duration_ms: 0.402175
  ...
# Subtest: reconnect orchestrator executes the default clock when no clock override is supplied
ok 1461 - reconnect orchestrator executes the default clock when no clock override is supplied
  ---
  duration_ms: 0.234237
  ...
# Subtest: match turn websocket server covers guest query-header mapping plus snapshot and request fallbacks
ok 1462 - match turn websocket server covers guest query-header mapping plus snapshot and request fallbacks
  ---
  duration_ms: 0.683537
  ...
# Subtest: sync access control covers guest session lookup defaults and participant query-null branches
ok 1463 - sync access control covers guest session lookup defaults and participant query-null branches
  ---
  duration_ms: 0.616817
  ...
# Subtest: sync access control falls back to the original registered session when presence refresh returns null
ok 1464 - sync access control falls back to the original registered session when presence refresh returns null
  ---
  duration_ms: 0.410353
  ...
# Subtest: UC-42 models validate policy, state transitions, and event invariants
ok 1465 - UC-42 models validate policy, state transitions, and event invariants
  ---
  duration_ms: 6.609582
  ...
# Subtest: UC-42 services enforce version ordering, match isolation, reconnect orchestration, and stale-update handling
ok 1466 - UC-42 services enforce version ordering, match isolation, reconnect orchestration, and stale-update handling
  ---
  duration_ms: 6.494914
  ...
# Subtest: UC-42 sync access control authorizes participants and rejects invalid sessions
ok 1467 - UC-42 sync access control authorizes participants and rejects invalid sessions
  ---
  duration_ms: 2.253333
  ...
# Subtest: UC-43 helper utilities provide deterministic fingerprints, ordering, and outcome mapping
ok 1468 - UC-43 helper utilities provide deterministic fingerprints, ordering, and outcome mapping
  ---
  duration_ms: 12.469408
  ...
# Subtest: UC-43 validators, audit helpers, and policies cover suspicious, invalid, and replay branches
ok 1469 - UC-43 validators, audit helpers, and policies cover suspicious, invalid, and replay branches
  ---
  duration_ms: 7.854844
  ...
# Subtest: UC-43 middleware, accepted action apply, and resync snapshot cover remaining branches
ok 1470 - UC-43 middleware, accepted action apply, and resync snapshot cover remaining branches
  ---
  duration_ms: 1.254829
  ...
# Subtest: uc44 signal access guard forwards submission-not-found errors
ok 1471 - uc44 signal access guard forwards submission-not-found errors
  ---
  duration_ms: 4.521723
  ...
# Subtest: uc44 submission auth guard rejects invalid registered sessions and invalid guest sessions
ok 1472 - uc44 submission auth guard rejects invalid registered sessions and invalid guest sessions
  ---
  duration_ms: 0.956019
  ...
# Subtest: uc44 submission auth guard signal viewer requires participant id for non-admin actors
ok 1473 - uc44 submission auth guard signal viewer requires participant id for non-admin actors
  ---
  duration_ms: 0.469567
  ...
# Subtest: uc44 submission auth guard accepts active guest participants
ok 1474 - uc44 submission auth guard accepts active guest participants
  ---
  duration_ms: 0.348425
  ...
# Subtest: uc44 submission auth guard requires participant id for active sessions
ok 1475 - uc44 submission auth guard requires participant id for active sessions
  ---
  duration_ms: 0.309077
  ...
# Subtest: normalizePlayerSubmissionText trims, collapses whitespace, and lowercases lookup text
ok 1476 - normalizePlayerSubmissionText trims, collapses whitespace, and lowercases lookup text
  ---
  duration_ms: 2.824033
  ...
# Subtest: selectGuidance maps player-not-found and validation-unavailable states
ok 1477 - selectGuidance maps player-not-found and validation-unavailable states
  ---
  duration_ms: 0.566791
  ...
# Subtest: evaluateRetryBoundary keeps auto retry active through exactly 30000 milliseconds
ok 1478 - evaluateRetryBoundary keeps auto retry active through exactly 30000 milliseconds
  ---
  duration_ms: 1.139539
  ...
# Subtest: message-group lifecycle replaces active groups and prunes expired groups
ok 1479 - message-group lifecycle replaces active groups and prunes expired groups
  ---
  duration_ms: 1.251093
  ...
# Subtest: operationalSignalsService records reason, timer, and retry-terminal signals per submission
ok 1480 - operationalSignalsService records reason, timer, and retry-terminal signals per submission
  ---
  duration_ms: 2.489136
  ...
# Subtest: playerSubmissionValidationService builds rejected, unavailable, retry, reconnect, and cancel responses
ok 1481 - playerSubmissionValidationService builds rejected, unavailable, retry, reconnect, and cancel responses
  ---
  duration_ms: 1.431438
  ...
# Subtest: aggregateValidationErrors includes duplicate submission details
ok 1482 - aggregateValidationErrors includes duplicate submission details
  ---
  duration_ms: 2.775095
  ...
# Subtest: operational signals controller forwards invalid request errors and skips service execution
ok 1483 - operational signals controller forwards invalid request errors and skips service execution
  ---
  duration_ms: 3.386346
  ...
# Subtest: submission cancel controller forwards invalid request errors and skips service execution
ok 1484 - submission cancel controller forwards invalid request errors and skips service execution
  ---
  duration_ms: 2.47926
  ...
# Subtest: submission cancel controller returns service response on valid input
ok 1485 - submission cancel controller returns service response on valid input
  ---
  duration_ms: 0.394234
  ...
# Subtest: submission retry controller forwards invalid request errors and skips service execution
ok 1486 - submission retry controller forwards invalid request errors and skips service execution
  ---
  duration_ms: 0.369121
  ...
# Subtest: submission schema validates required fields and canonical ids
ok 1487 - submission schema validates required fields and canonical ids
  ---
  duration_ms: 2.620755
  ...
# Subtest: submission params validation reports missing fields
ok 1488 - submission params validation reports missing fields
  ---
  duration_ms: 0.355271
  ...
# Subtest: session auth enforces participant identity and supports admin access
ok 1489 - session auth enforces participant identity and supports admin access
  ---
  duration_ms: 2.537729
  ...
# Subtest: session auth resolves guest sessions when role is guest_user
ok 1490 - session auth resolves guest sessions when role is guest_user
  ---
  duration_ms: 0.537312
  ...
# Subtest: session auth rejects invalid guest sessions
ok 1491 - session auth rejects invalid guest sessions
  ---
  duration_ms: 1.201921
  ...
# Subtest: session auth rejects missing participant for registered actor after session resolution
ok 1492 - session auth rejects missing participant for registered actor after session resolution
  ---
  duration_ms: 0.744369
  ...
# Subtest: session auth rejects missing sessions and participant ids
ok 1493 - session auth rejects missing sessions and participant ids
  ---
  duration_ms: 0.595403
  ...
# Subtest: session auth default branches cover registered fallback, guest fallback, and participant denial
ok 1494 - session auth default branches cover registered fallback, guest fallback, and participant denial
  ---
  duration_ms: 4.265112
  ...
# Subtest: session auth rejects inactive or non-player registered sessions
ok 1495 - session auth rejects inactive or non-player registered sessions
  ---
  duration_ms: 0.578392
  ...
# Subtest: session auth rejects guest-role requests that omit the guest session id
ok 1496 - session auth rejects guest-role requests that omit the guest session id
  ---
  duration_ms: 0.332743
  ...
# Subtest: submission controllers forward invalid request errors
ok 1497 - submission controllers forward invalid request errors
  ---
  duration_ms: 3.737953
  ...
# Subtest: conflict precedence compares timestamps then submission ids
ok 1498 - conflict precedence compares timestamps then submission ids
  ---
  duration_ms: 29.655621
  ...
# Subtest: conflict resolution store records and lists conflicts
ok 1499 - conflict resolution store records and lists conflicts
  ---
  duration_ms: 1.16808
  ...
# Subtest: used player reservation store tracks pending, confirmed, and duplicate reservations
ok 1500 - used player reservation store tracks pending, confirmed, and duplicate reservations
  ---
  duration_ms: 1.731417
  ...
# Subtest: used player reservation store handles invalid and unavailable scenarios
ok 1501 - used player reservation store handles invalid and unavailable scenarios
  ---
  duration_ms: 1.147462
  ...
# Subtest: used player reservation store returns null when confirmation sees a mismatched reservation
ok 1502 - used player reservation store returns null when confirmation sees a mismatched reservation
  ---
  duration_ms: 0.757274
  ...
# Subtest: used player reservation store preserves confirmed reservations when released later
ok 1503 - used player reservation store preserves confirmed reservations when released later
  ---
  duration_ms: 0.263548
  ...
# Subtest: used player reservation store clears match reservations and removes related pending entries
ok 1504 - used player reservation store clears match reservations and removes related pending entries
  ---
  duration_ms: 0.385826
  ...
# Subtest: dependency policy evaluator reports fallback decisions
ok 1505 - dependency policy evaluator reports fallback decisions
  ---
  duration_ms: 0.476256
  ...
# Subtest: dependency policy evaluator reports available dependencies
ok 1506 - dependency policy evaluator reports available dependencies
  ---
  duration_ms: 0.791812
  ...
# Subtest: dependency policy evaluator handles only-used-player unavailability and missing records
ok 1507 - dependency policy evaluator handles only-used-player unavailability and missing records
  ---
  duration_ms: 0.708924
  ...
# Subtest: canonical player resolver returns null display name without lookup helper
ok 1508 - canonical player resolver returns null display name without lookup helper
  ---
  duration_ms: 0.256549
  ...
# Subtest: submission latency metrics summarize percentiles
ok 1509 - submission latency metrics summarize percentiles
  ---
  duration_ms: 0.702691
  ...
# Subtest: unavailable guidance service builds structured guidance
ok 1510 - unavailable guidance service builds structured guidance
  ---
  duration_ms: 0.417829
  ...
# Subtest: match progress snapshot service compares snapshots
ok 1511 - match progress snapshot service compares snapshots
  ---
  duration_ms: 0.531253
  ...
# Subtest: match progress snapshot service applies default fields and clones null snapshots
ok 1512 - match progress snapshot service applies default fields and clones null snapshots
  ---
  duration_ms: 0.19736
  ...
# Subtest: canonical player resolver resolves selected ids and honors unavailability
ok 1513 - canonical player resolver resolves selected ids and honors unavailability
  ---
  duration_ms: 0.390644
  ...
# Subtest: submission validation service covers fallback, duplicate, acceptance, and cancel branches
ok 1514 - submission validation service covers fallback, duplicate, acceptance, and cancel branches
  ---
  duration_ms: 5.002386
  ...
# Subtest: submission validation service handles unavailable dependencies and releases reservations on rejection
ok 1515 - submission validation service handles unavailable dependencies and releases reservations on rejection
  ---
  duration_ms: 0.825244
  ...
# Subtest: submission validation service returns unavailable when canonical resolution is unavailable
ok 1516 - submission validation service returns unavailable when canonical resolution is unavailable
  ---
  duration_ms: 0.46629
  ...
# Subtest: submission validation service handles reservation-store unavailability
ok 1517 - submission validation service handles reservation-store unavailability
  ---
  duration_ms: 0.506318
  ...
# Subtest: submission validation service replays accepted responses and preserves accepted timestamps
ok 1518 - submission validation service replays accepted responses and preserves accepted timestamps
  ---
  duration_ms: 0.438674
  ...
# Subtest: submission validation service replays stored responses unchanged and releases reservations on thrown validation errors
ok 1519 - submission validation service replays stored responses unchanged and releases reservations on thrown validation errors
  ---
  duration_ms: 0.610166
  ...
# Subtest: submission validation service uses fallback match values for resolver, seed, and duplicate messaging
ok 1520 - submission validation service uses fallback match values for resolver, seed, and duplicate messaging
  ---
  duration_ms: 0.719506
  ...
# Subtest: submission validation cancel errors cover forbidden and non-cancelable branches
ok 1521 - submission validation cancel errors cover forbidden and non-cancelable branches
  ---
  duration_ms: 0.744485
  ...
# Subtest: submission feedback publisher records events and clears state
ok 1522 - submission feedback publisher records events and clears state
  ---
  duration_ms: 0.345102
  ...
# Subtest: connectionStatePolicy transitions maintain eligibility branches
ok 1523 - connectionStatePolicy transitions maintain eligibility branches
  ---
  duration_ms: 3.086012
  ...
# Subtest: reconnectIdentityGuard enforces registered and guest identity matches
ok 1524 - reconnectIdentityGuard enforces registered and guest identity matches
  ---
  duration_ms: 0.400814
  ...
# Subtest: matchEventPublisher publishes, lists, and unsubscribes listeners
ok 1525 - matchEventPublisher publishes, lists, and unsubscribes listeners
  ---
  duration_ms: 0.664815
  ...
# Subtest: connectionStatusGateway subscribe receives opponent events
ok 1526 - connectionStatusGateway subscribe receives opponent events
  ---
  duration_ms: 0.570586
  ...
# Subtest: disconnectDiagnosticsRecorder summarizes counts and rates
ok 1527 - disconnectDiagnosticsRecorder summarizes counts and rates
  ---
  duration_ms: 0.582994
  ...
# Subtest: turnTimerAuthorityService advances timers and rotates turns on expiry
ok 1528 - turnTimerAuthorityService advances timers and rotates turns on expiry
  ---
  duration_ms: 3.491732
  ...
# Subtest: timeoutOutcomeResolver covers disconnected, unresponsive, and both-disconnected paths
ok 1529 - timeoutOutcomeResolver covers disconnected, unresponsive, and both-disconnected paths
  ---
  duration_ms: 0.976741
  ...
# Subtest: timeoutOutcomeResolver covers unresponsive participants, string trigger timestamps, and legacy turn ids
ok 1530 - timeoutOutcomeResolver covers unresponsive participants, string trigger timestamps, and legacy turn ids
  ---
  duration_ms: 0.30737
  ...
# Subtest: timeoutOutcomeResolver handles missing participant and state collections
ok 1531 - timeoutOutcomeResolver handles missing participant and state collections
  ---
  duration_ms: 0.26109
  ...
# Subtest: timeoutResultDeliveryService publishes per-recipient delivery metadata
ok 1532 - timeoutResultDeliveryService publishes per-recipient delivery metadata
  ---
  duration_ms: 3.583925
  ...
# Subtest: timeout result delivery and gateway handle empty recipients and null winners
ok 1533 - timeout result delivery and gateway handle empty recipients and null winners
  ---
  duration_ms: 4.089659
  ...
# Subtest: uc46 default clock branches cover gateways and services without injected clocks
ok 1534 - uc46 default clock branches cover gateways and services without injected clocks
  ---
  duration_ms: 0.91093
  ...
# Subtest: resyncSnapshotGateway defaults missing state fields
ok 1535 - resyncSnapshotGateway defaults missing state fields
  ---
  duration_ms: 0.247801
  ...
# Subtest: turnTimerAuthorityService initializes missing state object
ok 1536 - turnTimerAuthorityService initializes missing state object
  ---
  duration_ms: 0.20256
  ...
# Subtest: reconnectService returns timer-expired and match-not-active responses
ok 1537 - reconnectService returns timer-expired and match-not-active responses
  ---
  duration_ms: 3.227869
  ...
# Subtest: reconnectService default clock branch restores eligible participants and returns restoredAt
ok 1538 - reconnectService default clock branch restores eligible participants and returns restoredAt
  ---
  duration_ms: 0.538788
  ...
# Subtest: reconnectService returns the default identity-mismatch reason when the guard omits one
ok 1539 - reconnectService returns the default identity-mismatch reason when the guard omits one
  ---
  duration_ms: 0.298152
  ...
# Subtest: GET /api/competitive-rating returns the current stored rating for registered users
ok 1540 - GET /api/competitive-rating returns the current stored rating for registered users
  ---
  duration_ms: 57.353747
  ...
# Subtest: GET /api/competitive-rating returns 409 for missing ratings and 403 for guest access
ok 1541 - GET /api/competitive-rating returns 409 for missing ratings and 403 for guest access
  ---
  duration_ms: 17.497472
  ...
# Subtest: POST /api/competitive-rating/ensure returns guest_restricted payloads for guest callers
ok 1542 - POST /api/competitive-rating/ensure returns guest_restricted payloads for guest callers
  ---
  duration_ms: 89.626965
  ...
# Subtest: POST /api/competitive-rating/ensure returns temporary-unavailable storage outcomes per context
ok 1543 - POST /api/competitive-rating/ensure returns temporary-unavailable storage outcomes per context
  ---
  duration_ms: 26.976464
  ...
# Subtest: POST /api/competitive-rating/ensure returns existing-record-invalid without baseline overwrite
ok 1544 - POST /api/competitive-rating/ensure returns existing-record-invalid without baseline overwrite
  ---
  duration_ms: 11.428215
  ...
# Subtest: POST /api/competitive-rating/ensure returns baseline_created then existing_rating
ok 1545 - POST /api/competitive-rating/ensure returns baseline_created then existing_rating
  ---
  duration_ms: 74.760671
  ...
# Subtest: POST /api/competitive-rating/ensure rejects invalid contexts and missing sessions
ok 1546 - POST /api/competitive-rating/ensure rejects invalid contexts and missing sessions
  ---
  duration_ms: 15.032863
  ...
# Subtest: GET /api/matchmaking/ranked/requests/{requestId} returns canonical matched payloads
ok 1547 - GET /api/matchmaking/ranked/requests/{requestId} returns canonical matched payloads
  ---
  duration_ms: 107.865626
  ...
# Subtest: GET ranked status reports expanded-search and timeout outcomes without duplicate terminal events
ok 1548 - GET ranked status reports expanded-search and timeout outcomes without duplicate terminal events
  ---
  duration_ms: 85.149822
  ...
# Subtest: POST /api/matchmaking/ranked/requests accepts registered callers and deduplicates active requests
ok 1549 - POST /api/matchmaking/ranked/requests accepts registered callers and deduplicates active requests
  ---
  duration_ms: 116.143685
  ...
# Subtest: POST /api/matchmaking/ranked/requests rejects guest, admin, and unauthenticated callers
ok 1550 - POST /api/matchmaking/ranked/requests rejects guest, admin, and unauthenticated callers
  ---
  duration_ms: 19.827463
  ...
# Subtest: POST ranked queue entry preserves provisional rating semantics in accepted responses
ok 1551 - POST ranked queue entry preserves provisional rating semantics in accepted responses
  ---
  duration_ms: 74.973015
  ...
# Subtest: ranked event stream emits creation-delay then requeue outcomes with preserved progress semantics
ok 1552 - ranked event stream emits creation-delay then requeue outcomes with preserved progress semantics
  ---
  duration_ms: 94.762161
  ...
# Subtest: GET /api/leaderboards/competitive returns ordered populated rows for global and regional requests
ok 1553 - GET /api/leaderboards/competitive returns ordered populated rows for global and regional requests
  ---
  duration_ms: 74.51861
  ...
# Subtest: GET /api/leaderboards/competitive validates qualifiers and source values
ok 1554 - GET /api/leaderboards/competitive validates qualifiers and source values
  ---
  duration_ms: 25.490892
  ...
# Subtest: GET /api/leaderboards/competitive enforces invalid-session and forbidden-role responses
ok 1555 - GET /api/leaderboards/competitive enforces invalid-session and forbidden-role responses
  ---
  duration_ms: 21.816863
  ...
# Subtest: GET /api/leaderboards/competitive returns highlighted, separate-rank, and unranked own-rank contexts
ok 1556 - GET /api/leaderboards/competitive returns highlighted, separate-rank, and unranked own-rank contexts
  ---
  duration_ms: 99.657878
  ...
# Subtest: GET /api/leaderboards/competitive omits guest personalization and keeps admin output player-facing
ok 1557 - GET /api/leaderboards/competitive omits guest personalization and keeps admin output player-facing
  ---
  duration_ms: 18.448155
  ...
# Subtest: GET /api/leaderboards/competitive returns temporary-unavailable payloads with retry semantics
ok 1558 - GET /api/leaderboards/competitive returns temporary-unavailable payloads with retry semantics
  ---
  duration_ms: 94.959838
  ...
# Subtest: GET /api/leaderboards/competitive returns empty states with fallback views and suppresses stale requests
ok 1559 - GET /api/leaderboards/competitive returns empty states with fallback views and suppresses stale requests
  ---
  duration_ms: 55.825208
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings returns exact-rating payloads for registered and allowed guest participants
ok 1560 - GET /api/matches/:matchId/participants/ratings returns exact-rating payloads for registered and allowed guest participants
  ---
  duration_ms: 100.286327
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings denies admin and non-participant viewers with match-scoped errors
ok 1561 - GET /api/matches/:matchId/participants/ratings denies admin and non-participant viewers with match-scoped errors
  ---
  duration_ms: 20.112621
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings returns provisional-or-unrated items without fabricated exact values
ok 1562 - GET /api/matches/:matchId/participants/ratings returns provisional-or-unrated items without fabricated exact values
  ---
  duration_ms: 68.251204
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings hides exact-rating items for non-ranked or privacy-restricted matches
ok 1563 - GET /api/matches/:matchId/participants/ratings hides exact-rating items for non-ranked or privacy-restricted matches
  ---
  duration_ms: 213.7334
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings returns retryable temporary-unavailable payloads and recovers on later attempts
ok 1564 - GET /api/matches/:matchId/participants/ratings returns retryable temporary-unavailable payloads and recovers on later attempts
  ---
  duration_ms: 102.81063
  ...
# Subtest: GET /api/matches/:matchId/participants/ratings returns partial-success payloads when only part of the roster is unavailable
ok 1565 - GET /api/matches/:matchId/participants/ratings returns partial-success payloads when only part of the roster is unavailable
  ---
  duration_ms: 31.381235
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome returns finalized self-only outcomes
ok 1566 - GET /api/ranked-matches/{matchId}/rating-outcome returns finalized self-only outcomes
  ---
  duration_ms: 100.358672
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access
ok 1567 - GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access
  ---
  duration_ms: 20.580292
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome returns processing-not-started pending state
ok 1568 - GET /api/ranked-matches/{matchId}/rating-outcome returns processing-not-started pending state
  ---
  duration_ms: 79.446948
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome returns adjudication and missing-state holds
ok 1569 - GET /api/ranked-matches/{matchId}/rating-outcome returns adjudication and missing-state holds
  ---
  duration_ms: 53.542322
  ...
# Subtest: GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access
ok 1570 - GET /api/ranked-matches/{matchId}/rating-outcome denies guest, admin, and non-participant access
  ---
  duration_ms: 18.065284
  ...
# Subtest: finalized outcomes label provisional participants without exposing opponent data
ok 1571 - finalized outcomes label provisional participants without exposing opponent data
  ---
  duration_ms: 78.83065
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process completes finalized processing for system callers
ok 1572 - POST /api/ranked-matches/{matchId}/rating-outcomes/process completes finalized processing for system callers
  ---
  duration_ms: 77.366068
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers
ok 1573 - POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers
  ---
  duration_ms: 14.567957
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process returns pending persistence when storage fails
ok 1574 - POST /api/ranked-matches/{matchId}/rating-outcomes/process returns pending persistence when storage fails
  ---
  duration_ms: 94.691624
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process holds adjudication results
ok 1575 - POST /api/ranked-matches/{matchId}/rating-outcomes/process holds adjudication results
  ---
  duration_ms: 15.242711
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process holds missing participant rating state
ok 1576 - POST /api/ranked-matches/{matchId}/rating-outcomes/process holds missing participant rating state
  ---
  duration_ms: 13.479525
  ...
# Subtest: POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers
ok 1577 - POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers
  ---
  duration_ms: 13.049214
  ...
# Subtest: GET spectator chain returns an authoritative snapshot and evidence payload
ok 1578 - GET spectator chain returns an authoritative snapshot and evidence payload
  ---
  duration_ms: 141.203212
  ...
# Subtest: GET spectator chain returns the exact restricted-live message without partial chain data
ok 1579 - GET spectator chain returns the exact restricted-live message without partial chain data
  ---
  duration_ms: 15.083822
  ...
# Subtest: GET spectator powerup feed returns spectator-visible review history without participant auth
ok 1580 - GET spectator powerup feed returns spectator-visible review history without participant auth
  ---
  duration_ms: 15.898513
  ...
# Subtest: spectator chain realtime channel emits update, snapshot, and resync-required payloads
ok 1581 - spectator chain realtime channel emits update, snapshot, and resync-required payloads
  ---
  duration_ms: 124.276964
  ...
# Subtest: spectator chain realtime channel emits restricted and error payloads for blocked or failed snapshots
ok 1582 - spectator chain realtime channel emits restricted and error payloads for blocked or failed snapshots
  ---
  duration_ms: 24.391216
  ...
# Subtest: history explanation retrieval returns the stored accepted snapshot contract
ok 1583 - history explanation retrieval returns the stored accepted snapshot contract
  ---
  duration_ms: 171.928222
  ...
# Subtest: accepted submissions publish the documented live explanation payload to all active participants
ok 1584 - accepted submissions publish the documented live explanation payload to all active participants
  ---
  duration_ms: 208.333908
  ...
# Subtest: rejected submissions show invalid feedback and never emit accepted explanation events or history snapshots
ok 1585 - rejected submissions show invalid feedback and never emit accepted explanation events or history snapshots
  ---
  duration_ms: 136.436368
  ...
# Subtest: supporting-record retrieval returns additional records for multi-record accepted submissions and an explicit empty array otherwise
ok 1586 - supporting-record retrieval returns additional records for multi-record accepted submissions and an explicit empty array otherwise
  ---
  duration_ms: 143.986227
  ...
# Subtest: live and history payloads preserve incomplete and unavailable transparency warnings for accepted moves
ok 1587 - live and history payloads preserve incomplete and unavailable transparency warnings for accepted moves
  ---
  duration_ms: 149.014265
  ...
# Subtest: connection-status events include required disconnect/reconnect payload fields
ok 1588 - connection-status events include required disconnect/reconnect payload fields
  ---
  duration_ms: 60.494469
  ...
# Subtest: turn timer remains authoritative when disconnected participant is turn owner
ok 1589 - turn timer remains authoritative when disconnected participant is turn owner
  ---
  duration_ms: 12.848995
  ...
# Subtest: reconnect endpoint returns blocked-until-resync success response
ok 1590 - reconnect endpoint returns blocked-until-resync success response
  ---
  duration_ms: 32.587489
  ...
# Subtest: reconnect identity mismatch is rejected with 403
ok 1591 - reconnect identity mismatch is rejected with 403
  ---
  duration_ms: 22.666174
  ...
# Subtest: timeout outcome payload includes delivery timing fields within deadline
ok 1592 - timeout outcome payload includes delivery timing fields within deadline
  ---
  duration_ms: 13.478714
  ...
# Subtest: disconnect diagnostics endpoint returns summary payload
ok 1593 - disconnect diagnostics endpoint returns summary payload
  ---
  duration_ms: 15.598372
  ...
# Subtest: UC-15 contract: partial-effect payload distinguishes applied and unapplied details
ok 1594 - UC-15 contract: partial-effect payload distinguishes applied and unapplied details
  ---
  duration_ms: 132.45993
  ...
# Subtest: UC-15 contract: fallback recovery returns corrected authoritative summary and validates failure reason
ok 1595 - UC-15 contract: fallback recovery returns corrected authoritative summary and validates failure reason
  ---
  duration_ms: 27.132055
  ...
# Subtest: UC-15 contract: reconnect summary returns one authoritative replacement and aligned state snapshot
ok 1596 - UC-15 contract: reconnect summary returns one authoritative replacement and aligned state snapshot
  ---
  duration_ms: 141.029008
  ...
# Subtest: UC-15 contract: reconnect summary route rejects admin and outsider callers
ok 1597 - UC-15 contract: reconnect summary route rejects admin and outsider callers
  ---
  duration_ms: 14.103107
  ...
# Subtest: UC-15 contract: live feedback delivery is participant-scoped and history supports approved review access
ok 1598 - UC-15 contract: live feedback delivery is participant-scoped and history supports approved review access
  ---
  duration_ms: 130.487602
  ...
# Subtest: UC-15 contract: close-succession outcomes remain ordered and distinguishable in history
ok 1599 - UC-15 contract: close-succession outcomes remain ordered and distinguishable in history
  ---
  duration_ms: 20.953407
  ...
# Subtest: UC-16 contract: text fallback is delivered when recipient presentation mode requires fallback
ok 1600 - UC-16 contract: text fallback is delivered when recipient presentation mode requires fallback
  ---
  duration_ms: 160.330669
  ...
# Subtest: UC-16 contract: rejected activations produce no successful opponent-usage event
ok 1601 - UC-16 contract: rejected activations produce no successful opponent-usage event
  ---
  duration_ms: 30.275294
  ...
# Subtest: UC-16 contract: admin access remains non-live and review-only
ok 1602 - UC-16 contract: admin access remains non-live and review-only
  ---
  duration_ms: 32.481516
  ...
# Subtest: UC-16 contract: successful opponent usage is delivered to every non-activating participant and review records follow access rules
ok 1603 - UC-16 contract: successful opponent usage is delivered to every non-activating participant and review records follow access rules
  ---
  duration_ms: 99.637026
  ...
# Subtest: UC-16 contract: rapid-sequence successful uses remain separate and ordered by sequenceNumber
ok 1604 - UC-16 contract: rapid-sequence successful uses remain separate and ordered by sequenceNumber
  ---
  duration_ms: 32.463248
  ...
# Subtest: UC-16 contract: reconnect summary replaces missed live notices for disconnected participants
ok 1605 - UC-16 contract: reconnect summary replaces missed live notices for disconnected participants
  ---
  duration_ms: 89.238103
  ...
# Subtest: UC-16 contract: reconnect summary returns one ordered entry per missed successful use
ok 1606 - UC-16 contract: reconnect summary returns one ordered entry per missed successful use
  ---
  duration_ms: 38.244038
  ...
# Subtest: UC-16 contract: reconnect summary endpoint rejects admin review and outsider callers
ok 1607 - UC-16 contract: reconnect summary endpoint rejects admin review and outsider callers
  ---
  duration_ms: 30.485695
  ...
# Subtest: practice exit returns abandoned for active attempts and completed for finished attempts
ok 1608 - practice exit returns abandoned for active attempts and completed for finished attempts
  ---
  duration_ms: 90.870175
  ...
# Subtest: GET /api/practice/single-player/:practiceAttemptId returns the documented in-progress payload
ok 1609 - GET /api/practice/single-player/:practiceAttemptId returns the documented in-progress payload
  ---
  duration_ms: 103.294288
  ...
# Subtest: GET /api/practice/single-player/:practiceAttemptId/player-search returns documented candidate payloads
ok 1610 - GET /api/practice/single-player/:practiceAttemptId/player-search returns documented candidate payloads
  ---
  duration_ms: 88.290062
  ...
# Subtest: practice routes reject missing sessions and cross-session attempt access
ok 1611 - practice routes reject missing sessions and cross-session attempt access
  ---
  duration_ms: 154.560378
  ...
# Subtest: POST /api/practice/single-player/start returns the documented success, failure, and timeout payloads
ok 1612 - POST /api/practice/single-player/start returns the documented success, failure, and timeout payloads
  ---
  duration_ms: 88.970126
  ...
# Subtest: accepted practice submissions return the documented active and completed payload shapes
ok 1613 - accepted practice submissions return the documented active and completed payload shapes
  ---
  duration_ms: 109.736104
  ...
# Subtest: practice rejections return the documented structured payload fields
ok 1614 - practice rejections return the documented structured payload fields
  ---
  duration_ms: 2173.787126
  ...
# Subtest: repeated completed-practice reads return the same solution step count
ok 1615 - repeated completed-practice reads return the same solution step count
  ---
  duration_ms: 97.488072
  ...
# Subtest: repeated active-practice reads preserve the same unavailable solution-details equivalent
ok 1616 - repeated active-practice reads preserve the same unavailable solution-details equivalent
  ---
  duration_ms: 102.955143
  ...
# Subtest: completed practice state exposes a positive step count as the UC-31 solution-details equivalent
ok 1617 - completed practice state exposes a positive step count as the UC-31 solution-details equivalent
  ---
  duration_ms: 126.954078
  ...
# Subtest: dependency-unavailable practice attempts keep solution details unavailable with no numeric count
ok 1618 - dependency-unavailable practice attempts keep solution details unavailable with no numeric count
  ---
  duration_ms: 2097.257674
  ...
# Subtest: active, invalid, and missing practice attempts do not expose solution step counts
ok 1619 - active, invalid, and missing practice attempts do not expose solution step counts
  ---
  duration_ms: 86.503277
  ...
# Subtest: UC-33 full-path contract returns ordered path data for the owner and blocks non-owner access
ok 1620 - UC-33 full-path contract returns ordered path data for the owner and blocks non-owner access
  ---
  duration_ms: 119.848116
  ...
# Subtest: UC-33 unavailable and close contracts return non-misleading review payloads
ok 1621 - UC-33 unavailable and close contracts return non-misleading review payloads
  ---
  duration_ms: 15.721645
  ...
# Subtest: UC-33 temporary-unavailable contract preserves retry metadata for recoverable retrieval failures
ok 1622 - UC-33 temporary-unavailable contract preserves retry metadata for recoverable retrieval failures
  ---
  duration_ms: 15.994635
  ...
# Subtest: accepted evidence references are available to the submitter and admin but not other participants
ok 1623 - accepted evidence references are available to the submitter and admin but not other participants
  ---
  duration_ms: 134.564676
  ...
# Subtest: accepted submissions return the documented evidence-backed payload
ok 1624 - accepted submissions return the documented evidence-backed payload
  ---
  duration_ms: 213.275593
  ...
# Subtest: ambiguous submissions return the documented disambiguation payload
ok 1625 - ambiguous submissions return the documented disambiguation payload
  ---
  duration_ms: 139.867028
  ...
# Subtest: unsupported submissions return the documented no-evidence rejection payload
ok 1626 - unsupported submissions return the documented no-evidence rejection payload
  ---
  duration_ms: 114.435694
  ...
# Subtest: temporary validation outages return the documented unavailable contract payload
ok 1627 - temporary validation outages return the documented unavailable contract payload
  ---
  duration_ms: 128.98295
  ...
# Subtest: authoritative validation-result events expose the documented unavailable payload
ok 1628 - authoritative validation-result events expose the documented unavailable payload
  ---
  duration_ms: 95.58664
  ...
# Subtest: additional valid contexts return the primary metadata and stable alternate contexts
ok 1629 - additional valid contexts return the primary metadata and stable alternate contexts
  ---
  duration_ms: 130.785432
  ...
# Subtest: history metadata is available to authorized participants and admins after match completion but blocked for outsiders
ok 1630 - history metadata is available to authorized participants and admins after match completion but blocked for outsiders
  ---
  duration_ms: 117.153954
  ...
# Subtest: history metadata retrieval returns the stored accepted snapshot contract
ok 1631 - history metadata retrieval returns the stored accepted snapshot contract
  ---
  duration_ms: 121.069254
  ...
# Subtest: incomplete metadata stays accepted, exposes a transparency notice, and preserves null fields
ok 1632 - incomplete metadata stays accepted, exposes a transparency notice, and preserves null fields
  ---
  duration_ms: 193.730549
  ...
# Subtest: accepted submissions publish the documented live metadata payload to all active participants
ok 1633 - accepted submissions publish the documented live metadata payload to all active participants
  ---
  duration_ms: 131.405527
  ...
# Subtest: rejection messages include next-step guidance and avoid disallowed jargon
ok 1634 - rejection messages include next-step guidance and avoid disallowed jargon
  ---
  duration_ms: 191.491469
  ...
# Subtest: signal reads reject other participants and allow admins
ok 1635 - signal reads reject other participants and allow admins
  ---
  duration_ms: 161.845448
  ...
# Subtest: operational signals include rejection reasons, timer integrity, and retry terminal outcomes
ok 1636 - operational signals include rejection reasons, timer integrity, and retry terminal outcomes
  ---
  duration_ms: 134.143432
  ...
# Subtest: duplicate and blocked validations appear as separate messages in the same rejection event
ok 1637 - duplicate and blocked validations appear as separate messages in the same rejection event
  ---
  duration_ms: 124.613341
  ...
# Subtest: resync payload includes the active invalid-submission context after a rejection
ok 1638 - resync payload includes the active invalid-submission context after a rejection
  ---
  duration_ms: 101.215653
  ...
# Subtest: retry status stays automatic through 30000ms and switches immediately after the boundary
ok 1639 - retry status stays automatic through 30000ms and switches immediately after the boundary
  ---
  duration_ms: 115.538118
  ...
# Subtest: retry-status and cancel routes reject unauthenticated access
ok 1640 - retry-status and cancel routes reject unauthenticated access
  ---
  duration_ms: 111.158637
  ...
# Subtest: unknown players return grouped rejection metadata and corrective guidance
ok 1641 - unknown players return grouped rejection metadata and corrective guidance
  ---
  duration_ms: 103.207672
  ...
# Subtest: valid non-duplicate submissions return accepted response metadata
ok 1642 - valid non-duplicate submissions return accepted response metadata
  ---
  duration_ms: 128.077996
  ...
# Subtest: dependency evaluation endpoint exposes availability and fallback policy
ok 1643 - dependency evaluation endpoint exposes availability and fallback policy
  ---
  duration_ms: 110.577551
  ...
# Subtest: duplicate submissions return a deterministic rejection payload
ok 1644 - duplicate submissions return a deterministic rejection payload
  ---
  duration_ms: 92.858579
  ...
# Subtest: duplicate-check unavailability returns structured retry guidance
ok 1645 - duplicate-check unavailability returns structured retry guidance
  ---
  duration_ms: 82.66456
  ...
# Subtest: first competitive-profile access creates one baseline rating and exposes it through retrieval
ok 1646 - first competitive-profile access creates one baseline rating and exposes it through retrieval
  ---
  duration_ms: 107.719055
  ...
# Subtest: existing ratings are reused consistently across all approved competitive contexts
ok 1647 - existing ratings are reused consistently across all approved competitive contexts
  ---
  duration_ms: 144.935049
  ...
# Subtest: temporary ensure failures warn profile access and block ranked contexts until persistence succeeds
ok 1648 - temporary ensure failures warn profile access and block ranked contexts until persistence succeeds
  ---
  duration_ms: 76.927447
  ...
# Subtest: duplicate initialization races emit suppression evidence and keep one rating record
ok 1649 - duplicate initialization races emit suppression evidence and keep one rating record
  ---
  duration_ms: 88.095105
  ...
# Subtest: first-time ranked-match ensure creates a baseline and keeps match projection read-only
ok 1650 - first-time ranked-match ensure creates a baseline and keeps match projection read-only
  ---
  duration_ms: 109.228378
  ...
# Subtest: guest requests are restricted and registered retries recover once storage is available
ok 1651 - guest requests are restricted and registered retries recover once storage is available
  ---
  duration_ms: 79.896201
  ...
# Subtest: invalid existing rating records return temporary-unavailable and preserve persisted value
ok 1652 - invalid existing rating records return temporary-unavailable and preserve persisted value
  ---
  duration_ms: 104.64396
  ...
# Subtest: match-context projection remains read-only while returning server-authoritative rating data
ok 1653 - match-context projection remains read-only while returning server-authoritative rating data
  ---
  duration_ms: 89.243151
  ...
# Subtest: operational events capture outage, invalid-record, and duplicate suppression with redacted metadata
ok 1654 - operational events capture outage, invalid-record, and duplicate suppression with redacted metadata
  ---
  duration_ms: 82.995918
  ...
# Subtest: both disconnected resolves loss by first timer expiry (turn owner)
ok 1655 - both disconnected resolves loss by first timer expiry (turn owner)
  ---
  duration_ms: 59.034252
  ...
# Subtest: connection status messages include identity and correct state labels
ok 1656 - connection status messages include identity and correct state labels
  ---
  duration_ms: 74.204658
  ...
# Subtest: AT-46-01 disconnect detection keeps match stable for remaining players
ok 1657 - AT-46-01 disconnect detection keeps match stable for remaining players
  ---
  duration_ms: 98.601687
  ...
# Subtest: AT-46-02 timer continues and disconnected turn owner can lose a turn
ok 1658 - AT-46-02 timer continues and disconnected turn owner can lose a turn
  ---
  duration_ms: 98.951458
  ...
# Subtest: AT-46-03 reconnect restores participant and emits status updates
ok 1659 - AT-46-03 reconnect restores participant and emits status updates
  ---
  duration_ms: 107.364493
  ...
# Subtest: AT-46-04 reconnect delivers resync snapshot with latest state
ok 1660 - AT-46-04 reconnect delivers resync snapshot with latest state
  ---
  duration_ms: 107.231639
  ...
# Subtest: within-window reconnect success rate meets 95% target
ok 1661 - within-window reconnect success rate meets 95% target
  ---
  duration_ms: 125.874231
  ...
# Subtest: AT-46-05 timeout loss applies to disconnected participant
ok 1662 - AT-46-05 timeout loss applies to disconnected participant
  ---
  duration_ms: 52.554789
  ...
# Subtest: FR-007 timeout result delivery stays within 2000ms deadline
ok 1663 - FR-007 timeout result delivery stays within 2000ms deadline
  ---
  duration_ms: 108.23942
  ...
# Subtest: AT-46-06 timeout fallback resolves unresponsive participant without explicit disconnect
ok 1664 - AT-46-06 timeout fallback resolves unresponsive participant without explicit disconnect
  ---
  duration_ms: 78.087312
  ...
# Subtest: assignment attempts are abandoned and requests resume searching when availability changes
ok 1665 - assignment attempts are abandoned and requests resume searching when availability changes
  ---
  duration_ms: 188.72158
  ...
# Subtest: AT-28-01 selects an in-band opponent using connection-priority and creates one match assignment
ok 1666 - AT-28-01 selects an in-band opponent using connection-priority and creates one match assignment
  ---
  duration_ms: 186.116527
  ...
# Subtest: AT-28-02 widens search when no initial opponent fits and then matches under expanded policy
ok 1667 - AT-28-02 widens search when no initial opponent fits and then matches under expanded policy
  ---
  duration_ms: 86.850406
  ...
# Subtest: AT-28-03 provisional players prefer provisional opponents when one is available
ok 1668 - AT-28-03 provisional players prefer provisional opponents when one is available
  ---
  duration_ms: 110.970223
  ...
# Subtest: AT-28-04 creation failure emits delay or requeue signals and later matches on the same request ids
ok 1669 - AT-28-04 creation failure emits delay or requeue signals and later matches on the same request ids
  ---
  duration_ms: 109.222232
  ...
# Subtest: connection quality ranks higher than ELO closeness when both candidates are in-band
ok 1670 - connection quality ranks higher than ELO closeness when both candidates are in-band
  ---
  duration_ms: 112.748543
  ...
# Subtest: equal top connection quality falls back to the smallest ELO difference
ok 1671 - equal top connection quality falls back to the smallest ELO difference
  ---
  duration_ms: 17.58292
  ...
# Subtest: duplicate assignment prevention keeps reserved players out of overlapping assignment attempts
ok 1672 - duplicate assignment prevention keeps reserved players out of overlapping assignment attempts
  ---
  duration_ms: 88.83152
  ...
# Subtest: provisional requests match established opponents only when provisional fallback policy allows it
ok 1673 - provisional requests match established opponents only when provisional fallback policy allows it
  ---
  duration_ms: 82.489335
  ...
# Subtest: queue reconnect/resync recovers canonical state and avoids duplicate contradictory terminal events
ok 1674 - queue reconnect/resync recovers canonical state and avoids duplicate contradictory terminal events
  ---
  duration_ms: 95.038072
  ...
# Subtest: ranked queue entry denies guest, admin, and missing-session callers
ok 1675 - ranked queue entry denies guest, admin, and missing-session callers
  ---
  duration_ms: 80.848383
  ...
# Subtest: timed-out requests return no-match outcomes and never create forced assignments
ok 1676 - timed-out requests return no-match outcomes and never create forced assignments
  ---
  duration_ms: 105.598707
  ...
# Subtest: timed-out re-entry generates a new request id and restarts from the initial search band
ok 1677 - timed-out re-entry generates a new request id and restarts from the initial search band
  ---
  duration_ms: 86.944719
  ...
# Subtest: own-rank context supports highlighted and unranked integration paths
ok 1678 - own-rank context supports highlighted and unranked integration paths
  ---
  duration_ms: 76.496121
  ...
# Subtest: guest sessions can read leaderboard rows without personalized own-rank context
ok 1679 - guest sessions can read leaderboard rows without personalized own-rank context
  ---
  duration_ms: 12.856751
  ...
# Subtest: temporary failures recover through retry while preserving canonical state keys
ok 1680 - temporary failures recover through retry while preserving canonical state keys
  ---
  duration_ms: 95.978823
  ...
# Subtest: empty views preserve fallback access and overlapping requests keep one current result
ok 1681 - empty views preserve fallback access and overlapping requests keep one current result
  ---
  duration_ms: 61.801566
  ...
# Subtest: leaderboard endpoint rejects missing sessions and non-player roles in integration flows
ok 1682 - leaderboard endpoint rejects missing sessions and non-player roles in integration flows
  ---
  duration_ms: 54.411712
  ...
# Subtest: view switching keeps the latest selected leaderboard view as current
ok 1683 - view switching keeps the latest selected leaderboard view as current
  ---
  duration_ms: 83.156102
  ...
# Subtest: leaderboard repository reads SQLite-backed rows when no test override dataset is provided
ok 1684 - leaderboard repository reads SQLite-backed rows when no test override dataset is provided
  ---
  duration_ms: 24.087596
  ...
# Subtest: pre-match, in-match, and guest-enabled views show exact opponent ELO beside the correct participant identities
ok 1685 - pre-match, in-match, and guest-enabled views show exact opponent ELO beside the correct participant identities
  ---
  duration_ms: 132.425756
  ...
# Subtest: participants without established ratings are labeled provisional_or_unrated without fabricated exact ELO
ok 1686 - participants without established ratings are labeled provisional_or_unrated without fabricated exact ELO
  ---
  duration_ms: 67.375823
  ...
# Subtest: full-request temporary failures expose retry controls, then recover on later retries while recording operational events
ok 1687 - full-request temporary failures expose retry controls, then recover on later retries while recording operational events
  ---
  duration_ms: 82.935509
  ...
# Subtest: non-ranked matches hide exact ratings while preserving participant labels
ok 1688 - non-ranked matches hide exact ratings while preserving participant labels
  ---
  duration_ms: 85.141033
  ...
# Subtest: partially unavailable participants never keep stale exactEloRating values while available roster entries remain readable
ok 1689 - partially unavailable participants never keep stale exactEloRating values while available roster entries remain readable
  ---
  duration_ms: 86.275894
  ...
# Subtest: mixed rosters preserve registered exact, guest exact, and provisional states per participant identity
ok 1690 - mixed rosters preserve registered exact, guest exact, and provisional states per participant identity
  ---
  duration_ms: 86.350691
  ...
# Subtest: refreshes keep rating states attached to current participant identities and remove departed roster members
ok 1691 - refreshes keep rating states attached to current participant identities and remove departed roster members
  ---
  duration_ms: 77.635566
  ...
# Subtest: public-lobby matches hide exact ratings after the live match runtime is created
ok 1692 - public-lobby matches hide exact ratings after the live match runtime is created
  ---
  duration_ms: 131.809544
  ...
# Subtest: reconnect reload refreshes current roster membership after partial failure and records dropped-participant suppression events
ok 1693 - reconnect reload refreshes current roster membership after partial failure and records dropped-participant suppression events
  ---
  duration_ms: 86.479653
  ...
# Subtest: adjudication holds resume to finalized outcomes
ok 1694 - adjudication holds resume to finalized outcomes
  ---
  duration_ms: 84.018607
  ...
# Subtest: AT-26-01 applies outcome-driven ELO updates and returns self-only finalized outcomes
ok 1695 - AT-26-01 applies outcome-driven ELO updates and returns self-only finalized outcomes
  ---
  duration_ms: 114.942422
  ...
# Subtest: invalidated results withhold final outcomes and neutralize mid-processing updates
ok 1696 - invalidated results withhold final outcomes and neutralize mid-processing updates
  ---
  duration_ms: 126.237203
  ...
# Subtest: persistence failures surface pending outcomes and recover without duplication
ok 1697 - persistence failures surface pending outcomes and recover without duplication
  ---
  duration_ms: 117.614211
  ...
# Subtest: mixed provisional and established participants receive policy-specific deltas
ok 1698 - mixed provisional and established participants receive policy-specific deltas
  ---
  duration_ms: 87.964713
  ...
# Subtest: duplicate processing for the same finalized match does not apply ELO changes twice
ok 1699 - duplicate processing for the same finalized match does not apply ELO changes twice
  ---
  duration_ms: 87.812086
  ...
# Subtest: retrieval before processing returns pending, and missing state holds the entire match
ok 1700 - retrieval before processing returns pending, and missing state holds the entire match
  ---
  duration_ms: 81.35562
  ...
# Subtest: provisional participants see provisional labels while opponents see standard labels
ok 1701 - provisional participants see provisional labels while opponents see standard labels
  ---
  duration_ms: 90.277593
  ...
# Subtest: spectator chain snapshots preserve all entries when the chain exceeds fifty players
ok 1702 - spectator chain snapshots preserve all entries when the chain exceeds fifty players
  ---
  duration_ms: 110.469711
  ...
# Subtest: spectator chain load and update timings remain below the UC-22 thresholds
ok 1703 - spectator chain load and update timings remain below the UC-22 thresholds
  ---
  duration_ms: 148.265918
  ...
# Subtest: registered and guest spectators are blocked from match submission routes
ok 1704 - registered and guest spectators are blocked from match submission routes
  ---
  duration_ms: 96.905906
  ...
# Subtest: out-of-order update detection requests a resync and restores the exact authoritative chain
ok 1705 - out-of-order update detection requests a resync and restores the exact authoritative chain
  ---
  duration_ms: 72.732681
  ...
# Subtest: spectator chain resync succeeds across repeated attempts
ok 1706 - spectator chain resync succeeds across repeated attempts
  ---
  duration_ms: 64.958455
  ...
# Subtest: spectator chain retry policy requires manual retry after three failures
ok 1707 - spectator chain retry policy requires manual retry after three failures
  ---
  duration_ms: 53.635228
  ...
# Subtest: single-entry spectator chains return the starting player as the full chain
ok 1708 - single-entry spectator chains return the starting player as the full chain
  ---
  duration_ms: 80.220644
  ...
# Subtest: spectators see the starting player, then the accepted chain update, through read-only endpoints
ok 1709 - spectators see the starting player, then the accepted chain update, through read-only endpoints
  ---
  duration_ms: 121.836419
  ...
# Subtest: restricted-live spectator chain requests never return partial chain data
ok 1710 - restricted-live spectator chain requests never return partial chain data
  ---
  duration_ms: 14.376781
  ...
# Subtest: explanation latency observations summarize how many accepted connections meet the 1-second target
ok 1711 - explanation latency observations summarize how many accepted connections meet the 1-second target
  ---
  duration_ms: 120.891924
  ...
# Subtest: accepted explanations persist one authoritative snapshot for live and history while advancing to the next turn
ok 1712 - accepted explanations persist one authoritative snapshot for live and history while advancing to the next turn
  ---
  duration_ms: 120.726935
  ...
# Subtest: invalid submissions return rejection feedback only and do not create accepted explanation artifacts
ok 1713 - invalid submissions return rejection feedback only and do not create accepted explanation artifacts
  ---
  duration_ms: 116.96032
  ...
# Subtest: participants can review additional supporting records without mutating the primary accepted explanation
ok 1714 - participants can review additional supporting records without mutating the primary accepted explanation
  ---
  duration_ms: 132.330264
  ...
# Subtest: incomplete and unavailable explanation warnings stay non-blocking and replay identically in history
ok 1715 - incomplete and unavailable explanation warnings stay non-blocking and replay identically in history
  ---
  duration_ms: 131.988366
  ...
# Subtest: UC-15 integration: partial-effect outcomes keep applied and unapplied messaging explicit
ok 1716 - UC-15 integration: partial-effect outcomes keep applied and unapplied messaging explicit
  ---
  duration_ms: 136.322108
  ...
# Subtest: UC-15 integration: malformed payload recovery provides fallback notice and corrected summary while clearing stale presentation
ok 1717 - UC-15 integration: malformed payload recovery provides fallback notice and corrected summary while clearing stale presentation
  ---
  duration_ms: 32.822712
  ...
# Subtest: UC-15 integration: successful explicit feedback is published within the 2-second target window
ok 1718 - UC-15 integration: successful explicit feedback is published within the 2-second target window
  ---
  duration_ms: 82.149867
  ...
# Subtest: UC-15 integration: reconnect summaries restore missed outcomes within 5 seconds
ok 1719 - UC-15 integration: reconnect summaries restore missed outcomes within 5 seconds
  ---
  duration_ms: 18.383126
  ...
# Subtest: UC-15 integration: reconnect summary replaces missed explicit feedback and keeps one current authoritative outcome
ok 1720 - UC-15 integration: reconnect summary replaces missed explicit feedback and keeps one current authoritative outcome
  ---
  duration_ms: 91.856633
  ...
# Subtest: UC-15 integration: connected participants do not receive reconnect summaries for already delivered explicit events
ok 1721 - UC-15 integration: connected participants do not receive reconnect summaries for already delivered explicit events
  ---
  duration_ms: 16.365057
  ...
# Subtest: UC-15 integration: successful feedback reaches explicit recipients while state-only recipients receive state updates only
ok 1722 - UC-15 integration: successful feedback reaches explicit recipients while state-only recipients receive state updates only
  ---
  duration_ms: 80.99322
  ...
# Subtest: UC-15 integration: close-succession feedback outcomes stay distinguishable and ordered by authoritative version
ok 1723 - UC-15 integration: close-succession feedback outcomes stay distinguishable and ordered by authoritative version
  ---
  duration_ms: 16.259296
  ...
# Subtest: UC-16 integration: fallback and rich variants remain materially consistent without exact-count disclosure
ok 1724 - UC-16 integration: fallback and rich variants remain materially consistent without exact-count disclosure
  ---
  duration_ms: 76.732074
  ...
# Subtest: UC-16 integration: rejected activation keeps opponent usage silent while admin can review non-live records only
ok 1725 - UC-16 integration: rejected activation keeps opponent usage silent while admin can review non-live records only
  ---
  duration_ms: 20.141625
  ...
# Subtest: UC-16 integration: successful live notice delivery aligns with receiving view and review records
ok 1726 - UC-16 integration: successful live notice delivery aligns with receiving view and review records
  ---
  duration_ms: 80.314468
  ...
# Subtest: UC-16 integration: close-successions preserve separate ordered notices for each recipient
ok 1727 - UC-16 integration: close-successions preserve separate ordered notices for each recipient
  ---
  duration_ms: 16.63961
  ...
# Subtest: UC-16 integration: successful live opponent notices publish within the 2-second target window
ok 1728 - UC-16 integration: successful live opponent notices publish within the 2-second target window
  ---
  duration_ms: 72.644709
  ...
# Subtest: UC-16 integration: rapid-sequence notices remain ordered without merge or replacement
ok 1729 - UC-16 integration: rapid-sequence notices remain ordered without merge or replacement
  ---
  duration_ms: 31.351467
  ...
# Subtest: UC-16 integration: reconnect summaries restore missed usage within the 5-second target window
ok 1730 - UC-16 integration: reconnect summaries restore missed usage within the 5-second target window
  ---
  duration_ms: 15.399809
  ...
# Subtest: UC-16 integration: reconnect summary replaces missed live notice and is not replayed as stale live
ok 1731 - UC-16 integration: reconnect summary replaces missed live notice and is not replayed as stale live
  ---
  duration_ms: 89.338196
  ...
# Subtest: UC-16 integration: reconnect summary returns ordered entries for multiple missed uses
ok 1732 - UC-16 integration: reconnect summary returns ordered entries for multiple missed uses
  ---
  duration_ms: 28.14774
  ...
# Subtest: cross-session practice access is denied and leaves the owner state unchanged
ok 1733 - cross-session practice access is denied and leaves the owner state unchanged
  ---
  duration_ms: 84.6369
  ...
# Subtest: practice startup retries failed generations, succeeds on a later retry, and avoids attempts on timeout
ok 1734 - practice startup retries failed generations, succeeds on a later retry, and avoids attempts on timeout
  ---
  duration_ms: 87.118789
  ...
# Subtest: accepted practice submissions advance the chain and completed attempts lock with final metrics
ok 1735 - accepted practice submissions advance the chain and completed attempts lock with final metrics
  ---
  duration_ms: 238.958519
  ...
# Subtest: practice rejections preserve state and exit semantics keep active and completed attempts distinct
ok 1736 - practice rejections preserve state and exit semantics keep active and completed attempts distinct
  ---
  duration_ms: 2133.697272
  ...
# Subtest: practice player search suggests direct teammates and excludes already accepted chain players
ok 1737 - practice player search suggests direct teammates and excludes already accepted chain players
  ---
  duration_ms: 121.982092
  ...
# Subtest: repeated solution-detail reads stay stable for both available and unavailable equivalents
ok 1738 - repeated solution-detail reads stay stable for both available and unavailable equivalents
  ---
  duration_ms: 132.054491
  ...
# Subtest: immediate post-completion solution-detail reads resolve within the bounded window and stay stable
ok 1739 - immediate post-completion solution-detail reads resolve within the bounded window and stay stable
  ---
  duration_ms: 95.5226
  ...
# Subtest: cross-session access to solution details is denied without mutating the owner view
ok 1740 - cross-session access to solution details is denied without mutating the owner view
  ---
  duration_ms: 81.017276
  ...
# Subtest: invalid and incomplete practice attempts keep solution details unavailable and preserve prior progress
ok 1741 - invalid and incomplete practice attempts keep solution details unavailable and preserve prior progress
  ---
  duration_ms: 105.297266
  ...
# Subtest: completed practice results show the stored solution step count and keep it aligned with the accepted chain
ok 1742 - completed practice results show the stored solution step count and keep it aligned with the accepted chain
  ---
  duration_ms: 97.37872
  ...
# Subtest: UC-33 completed attempts return repeated identical full-path content
ok 1743 - UC-33 completed attempts return repeated identical full-path content
  ---
  duration_ms: 95.621043
  ...
# Subtest: UC-33 keeps any owned completed attempt viewable even when it is not the most recent one
ok 1744 - UC-33 keeps any owned completed attempt viewable even when it is not the most recent one
  ---
  duration_ms: 26.813868
  ...
# Subtest: UC-33 returns unavailable semantics before completion so partial results are never exposed
ok 1745 - UC-33 returns unavailable semantics before completion so partial results are never exposed
  ---
  duration_ms: 17.669154
  ...
# Subtest: UC-33 supports temporary failure retry recovery for otherwise valid completed attempts
ok 1746 - UC-33 supports temporary failure retry recovery for otherwise valid completed attempts
  ---
  duration_ms: 16.261556
  ...
# Subtest: UC-33 close requests remain read-only before and after the path is displayed
ok 1747 - UC-33 close requests remain read-only before and after the path is displayed
  ---
  duration_ms: 22.371725
  ...
# Subtest: UC-33 preserves endpoint order for direct two-player completed paths
ok 1748 - UC-33 preserves endpoint order for direct two-player completed paths
  ---
  duration_ms: 13.141048
  ...
# Subtest: accepted submissions advance the chain, rotate the turn, and persist an evidence reference
ok 1749 - accepted submissions advance the chain, rotate the turn, and persist an evidence reference
  ---
  duration_ms: 111.372017
  ...
# Subtest: accepted validation results are delivered consistently to every subscribed participant
ok 1750 - accepted validation results are delivered consistently to every subscribed participant
  ---
  duration_ms: 133.528657
  ...
# Subtest: participants can fetch the accepted evidence-review payload after successful validation
ok 1751 - participants can fetch the accepted evidence-review payload after successful validation
  ---
  duration_ms: 123.18285
  ...
# Subtest: rejected and ambiguous submissions leave the chain and turn unchanged
ok 1752 - rejected and ambiguous submissions leave the chain and turn unchanged
  ---
  duration_ms: 109.388627
  ...
# Subtest: validation-unavailable results are delivered consistently to every subscribed participant
ok 1753 - validation-unavailable results are delivered consistently to every subscribed participant
  ---
  duration_ms: 106.722184
  ...
# Subtest: temporary validation outages preserve match state and allow accepted retry after recovery
ok 1754 - temporary validation outages preserve match state and allow accepted retry after recovery
  ---
  duration_ms: 124.366833
  ...
# Subtest: available accepted and rejected outcomes are tracked for the 2-second latency goal
ok 1755 - available accepted and rejected outcomes are tracked for the 2-second latency goal
  ---
  duration_ms: 836.024293
  ...
# Subtest: alternate-context review returns stable additional contexts without changing the primary accepted snapshot
ok 1756 - alternate-context review returns stable additional contexts without changing the primary accepted snapshot
  ---
  duration_ms: 163.472171
  ...
# Subtest: history replay returns the same primary snapshot after match completion
ok 1757 - history replay returns the same primary snapshot after match completion
  ---
  duration_ms: 212.795517
  ...
# Subtest: incomplete metadata records a review flag and preserves unresolved values as null
ok 1758 - incomplete metadata records a review flag and preserves unresolved values as null
  ---
  duration_ms: 120.03582
  ...
# Subtest: metadata latency observations summarize how many accepted connections meet the 1-second target
ok 1759 - metadata latency observations summarize how many accepted connections meet the 1-second target
  ---
  duration_ms: 154.923655
  ...
# Subtest: accepted primary metadata is stored once and replayed identically through history and the validation event
ok 1760 - accepted primary metadata is stored once and replayed identically through history and the validation event
  ---
  duration_ms: 122.521803
  ...
# Subtest: canceling an ambiguous submission keeps turn and chain state unchanged
ok 1761 - canceling an ambiguous submission keeps turn and chain state unchanged
  ---
  duration_ms: 111.477398
  ...
# Subtest: resync restores the active unavailable retry context for the reconnecting participant
ok 1762 - resync restores the active unavailable retry context for the reconnecting participant
  ---
  duration_ms: 136.675683
  ...
# Subtest: invalid feedback returns within 2 seconds for unknown-player submissions
ok 1763 - invalid feedback returns within 2 seconds for unknown-player submissions
  ---
  duration_ms: 127.377821
  ...
# Subtest: a later invalid rejection replaces the prior visible message group
ok 1764 - a later invalid rejection replaces the prior visible message group
  ---
  duration_ms: 109.737608
  ...
# Subtest: unknown players reject immediately, keep state unchanged, and allow a corrected resubmit
ok 1765 - unknown players reject immediately, keep state unchanged, and allow a corrected resubmit
  ---
  duration_ms: 133.76181
  ...
# Subtest: canceling a pending submission leaves match state unchanged
ok 1766 - canceling a pending submission leaves match state unchanged
  ---
  duration_ms: 79.422707
  ...
# Subtest: tie-break selects lexicographically smaller submission id on equal timestamps
ok 1767 - tie-break selects lexicographically smaller submission id on equal timestamps
  ---
  duration_ms: 116.035462
  ...
# Subtest: duplicate feedback latency stays under 100ms at p95 for 200 events
ok 1768 - duplicate feedback latency stays under 100ms at p95 for 200 events
  ---
  duration_ms: 599.209162
  ...
# Subtest: duplicate submissions leave chain and turn state unchanged
ok 1769 - duplicate submissions leave chain and turn state unchanged
  ---
  duration_ms: 71.291957
  ...
# Subtest: dependency unavailability triggers validation-unavailable rejection
ok 1770 - dependency unavailability triggers validation-unavailable rejection
  ---
  duration_ms: 54.61129
  ...
# Subtest: accepted submissions create a reservation record
ok 1771 - accepted submissions create a reservation record
  ---
  duration_ms: 74.271735
  ...
1..1771
# tests 1797
# suites 2
# pass 1797
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 43259.618306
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
  authTotp.js                          |     100 |      100 |     100 |     100 |                   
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
  MfaTotpSetup.js                      |     100 |      100 |     100 |     100 |                   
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
  totp.js                              |     100 |      100 |     100 |     100 |                   
  totpSecretSealer.js                  |     100 |      100 |     100 |     100 |                   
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
  MfaTotpSetupService.js               |     100 |      100 |     100 |     100 |                   
  MfaVerificationService.js            |     100 |      100 |     100 |     100 |                   
  ProfileCompletenessService.js        |     100 |      100 |     100 |     100 |                   
  QrCodeSvgRenderer.js                 |     100 |      100 |     100 |     100 |                   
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

 ✓ src/services/privateLobbyService.test.ts (16 tests) 34ms
 ✓ src/services/publicLobbyApi.test.ts (10 tests) 32ms
 ✓ src/state/matchPowerupStore.test.ts (11 tests) 20ms
 ✓ src/services/practice/singlePlayerPracticeClient.test.ts (12 tests) 71ms
 ✓ src/components/spectator/SpectatorPowerupFeed/SpectatorPowerupFeed.test.tsx (15 tests) 401ms
 ✓ src/state/matchmaking/rankedMatchmakingState.test.ts (6 tests) 14ms
 ✓ src/pages/PrivateLobbyInvitePage.test.tsx (17 tests) 1177ms
 ✓ src/pages/PreMatchRoomPage.test.tsx (7 tests) 414ms
 ✓ src/components/spectator/SpectatorChainView/SpectatorChainView.test.tsx (16 tests) 1161ms
   ✓ SpectatorChainView > renders restricted and single-entry states, and collapses long history until expanded 550ms
 ✓ src/components/JoinPublicLobby/JoinPublicLobby.test.tsx (20 tests) 1979ms
   ✓ JoinPublicLobby > submits the selected preferred lobby size and defaults to a 10-player lobby when unchanged 303ms
   ✓ JoinPublicLobby > handles no-lobby options, explicit create confirmation, and return-to-menu callbacks 422ms
 ✓ src/components/TurnSubmissionPanel/TurnSubmissionPanel.test.tsx (21 tests) 1534ms
 ✓ src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.test.tsx (11 tests) 1959ms
   ✓ LobbyChatPanel > shows contextual guidance when the lobby or session is unavailable and blocks unauthenticated sends 432ms
   ✓ LobbyChatPanel > handles queued reconnect sends, duplicate suppression, and error-driven permission updates 376ms
   ✓ LobbyChatPanel > handles duplicate sends and unavailable send failures without clearing the draft 305ms
   ✓ LobbyChatPanel > handles queued resend duplicate, error, and thrown retry flows 395ms
 ✓ src/pages/MatchPage.test.tsx (14 tests) 1244ms
   ✓ MatchPage > shows and auto-dismisses powerup usage popup notifications after 3 seconds 307ms
 ✓ src/services/directMessages/directMessageClient.test.ts (7 tests) 21ms
 ✓ tests/integration/directMessages/directMessageThread.integration.test.tsx (7 tests) 1668ms
   ✓ FriendsDirectMessagesPage > loads friends, opens a thread, hides it locally, and reopens it from the hidden section 354ms
   ✓ FriendsDirectMessagesPage > keeps sending available after history failures and surfaces pending, duplicate, and blocked-send states 642ms
   ✓ FriendsDirectMessagesPage > merges realtime deliveries, handles hide failures, and keeps online sends out of the pending state 463ms
 ✓ src/components/chain-panel/ChainEntryRow.test.tsx (10 tests) 440ms
 ✓ src/App.test.tsx (27 tests) 2771ms
   ✓ App > renders a three-card home dashboard with auth buttons and corner tabs 399ms
 ✓ src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.test.tsx (8 tests) 739ms
 ✓ tests/integration/friends-ui.test.tsx (17 tests) 2557ms
   ✓ FriendsPanel > loads friends and handles send, accept, decline, and remove flows 662ms
   ✓ FriendsPanel > surfaces load, search, and action errors from result unions and thrown failures 751ms
 ✓ src/pages/RankedQueuePage.test.tsx (9 tests) 339ms
 ✓ src/state/matchPowerupFeedbackStore.test.ts (7 tests) 11ms
 ✓ src/components/chain-panel/teamLogo.test.ts (13 tests) 26ms
 ✓ src/services/connectionValidationApi.test.ts (5 tests) 20ms
 ✓ src/pages/PrivateLobbyPage.test.tsx (27 tests) 3252ms
   ✓ PrivateLobbyPage > restores a stored host lobby and reconnects automatically after refresh 332ms
 ✓ src/pages/FriendsDirectMessagesPage.test.tsx (6 tests) 513ms
 ✓ src/components/practice/CompletionResultPanel/CompletionResultPanel.test.tsx (10 tests) 556ms
 ✓ src/services/turnSubmission.test.ts (7 tests) 25ms
 ✓ src/services/notificationWebSocket.test.ts (6 tests) 71ms
 ✓ src/services/prematchPowerupLoadoutService.test.ts (7 tests) 38ms
 ✓ src/services/friendsClient.test.ts (2 tests) 41ms
 ✓ src/state/matchParticipantRatings/matchParticipantRatingsState.test.ts (6 tests) 18ms
 ✓ src/state/competitiveLeaderboardState.test.ts (6 tests) 22ms
 ✓ src/services/connectionExplanationClient.test.ts (4 tests) 27ms
 ✓ src/components/chain-panel/ChainPanel.test.tsx (12 tests) 3847ms
   ✓ ChainPanel > updates chain entries through stale polling when realtime events are not delivered 3355ms
 ✓ src/services/matchmaking/rankedMatchmakingApiClient.test.ts (4 tests) 24ms
 ✓ src/services/lobbyChat/lobbyChatClient.test.ts (5 tests) 19ms
 ✓ src/services/lobbyInviteApi.test.ts (5 tests) 38ms
 ✓ src/components/PrivateLobbyPowerupLoadoutPanel/PrivateLobbyPowerupLoadoutPanel.test.tsx (9 tests) 630ms
 ✓ src/services/spectatorChain.test.ts (4 tests) 34ms
 ✓ src/services/spectateInviteClient.test.ts (4 tests) 51ms
 ✓ src/services/connectionMetadataClient.test.ts (4 tests) 43ms
 ✓ src/state/opponentPowerupUsageStore.test.ts (6 tests) 38ms
 ✓ src/components/ProfilePage/ProfilePage.test.tsx (10 tests) 686ms
 ✓ src/services/competitiveRating/competitiveRatingApiClient.test.ts (4 tests) 27ms
 ✓ src/services/chain/chainViewState.test.ts (3 tests) 11ms
 ✓ src/components/RegistrationForm/RegistrationForm.test.tsx (7 tests) 2606ms
   ✓ RegistrationForm > submits the current field values 608ms
   ✓ RegistrationForm > collects account details first, then prepares MFA setup before final submission 571ms
   ✓ RegistrationForm > renders setup failures and QR fallback messaging during the MFA step 389ms
   ✓ RegistrationForm > surfaces MFA setup field errors and handles refresh failures from the authenticator step 436ms
   ✓ RegistrationForm > returns to account details when account field errors arrive during the MFA step 390ms
 ✓ src/pages/guest/GuestEntryPage/GuestEntryPage.test.tsx (4 tests) 783ms
   ✓ GuestEntryPage > handles retry failure and termination states gracefully 335ms
 ✓ src/services/notificationsClient.test.ts (3 tests) 21ms
 ✓ src/components/InviteFriends/InviteFriends.test.tsx (5 tests) 648ms
   ✓ InviteFriends > allows selecting inviteable friends, disables non-inviteable ones, and clears selection after success 443ms
 ✓ src/components/spectator/SpectatorMatchShell/SpectatorMatchShell.test.tsx (4 tests) 391ms
 ✓ src/pages/PrematchPowerupLoadoutPage.test.tsx (7 tests) 417ms
 ✓ src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx (6 tests) 140ms
 ✓ src/components/gameplay/ConnectionExplanation/ConnectionExplanation.test.tsx (8 tests) 246ms
 ✓ src/pages/auth/LoginPage.test.tsx (5 tests) 2479ms
   ✓ LoginPage > shows the success state, concurrent-session notice, and logout flow 616ms
   ✓ LoginPage > handles MFA retry, expiry, and profile retry branches 934ms
   ✓ LoginPage > transitions from MFA verification into the success state 365ms
   ✓ LoginPage > accepts a refreshed MFA challenge returned from MFA verification 348ms
 ✓ src/services/authClient.test.ts (4 tests) 19ms
 ✓ src/pages/MatchResultsPage.test.tsx (7 tests) 160ms
 ✓ src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.test.tsx (4 tests) 285ms
 ✓ tests/integration/profile-page.integration.test.tsx (4 tests) 449ms
 ✓ src/pages/practice/SinglePlayerPracticePage.test.tsx (31 tests) 7664ms
   ✓ SinglePlayerPracticePage > resolves exact candidates from visible and cached search results and tolerates cache maintenance branches 4069ms
   ✓ SinglePlayerPracticePage > restores an existing attempt, completes the chain, preserves completed results on exit, and starts a new challenge 330ms
 ✓ src/services/competitiveLeaderboardApi.test.ts (3 tests) 26ms
 ✓ src/services/chain/chainApi.test.ts (3 tests) 25ms
 ✓ src/services/matchParticipantRatings/matchParticipantRatingsApiClient.test.ts (3 tests) 36ms
 ✓ src/services/guest/guestSessionApiClient.test.ts (3 tests) 33ms
 ✓ src/services/currentMatchApi.test.ts (7 tests) 22ms
 ✓ src/components/friends/PrivateLobbyInvites.test.tsx (3 tests) 341ms
 ✓ src/state/competitiveRating/competitiveRatingState.test.ts (4 tests) 18ms
 ✓ tests/integration/timeout-ui.test.tsx (2 tests) 65ms
 ✓ src/pages/CompetitiveProfilePage.test.tsx (6 tests) 160ms
 ✓ src/state/competitiveRating/matchRatingOutcomeState.test.ts (4 tests) 10ms
 ✓ src/services/profileApiClient.test.ts (3 tests) 21ms
 ✓ src/services/matchPowerupFeedbackService.test.ts (3 tests) 52ms
 ✓ src/services/registrationService.test.ts (5 tests) 37ms
 ✓ src/components/spectateInvite/SpectateInvitePanel.test.tsx (3 tests) 629ms
   ✓ SpectateInvitePanel > allows selecting inviteable friends, disables blocked rows, and clears selection after invite updates 320ms
 ✓ src/services/timeout/timeoutApi.test.ts (4 tests) 27ms
 ✓ src/features/uc44/state/submissionFeedbackSlice.test.ts (6 tests) 6ms
 ✓ src/components/TurnGuessInput/TurnGuessInput.test.tsx (5 tests) 291ms
 ✓ src/services/turnStateWebSocket.test.ts (3 tests) 17ms
 ✓ src/services/matchTurnState.test.ts (5 tests) 14ms
 ✓ src/services/matchmaking/rankedMatchmakingWebSocket.test.ts (3 tests) 23ms
 ✓ src/services/competitiveRating/matchRatingOutcomeApiClient.test.ts (2 tests) 16ms
 ✓ tests/integration/spectate-invite-ui.test.tsx (1 test) 310ms
   ✓ spectate invite UI integration > loads inviteable friends, submits invites, and keeps spectator inputs disabled 308ms
 ✓ src/pages/JoinMatchPage.test.tsx (1 test) 531ms
   ✓ JoinMatchPage > handles random/private submit flows and only retries supported rejected actions 527ms
 ✓ src/services/sync/live-sync-client.test.ts (5 tests) 11ms
 ✓ src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.test.tsx (6 tests) 95ms
 ✓ src/components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner.test.tsx (4 tests) 70ms
 ✓ src/components/gameplay/ResumedMatchTerminalPanel.test.tsx (2 tests) 288ms
 ✓ src/components/gameplay/ConnectionMetadata/ConnectionMetadata.test.tsx (4 tests) 283ms
 ✓ tests/integration/lobbyChatPanel.integration.test.tsx (2 tests) 731ms
   ✓ LobbyChatPanel integration > shares optimistic realtime delivery and locked-state transitions across lobby participants 460ms
 ✓ tests/integration/chain-panel-realtime.test.tsx (2 tests) 930ms
   ✓ ChainPanel realtime integration > supports long-chain collapse, resync-required refresh, and retry after resync failure 756ms
 ✓ src/services/timeout/timeoutViewState.test.ts (5 tests) 7ms
 ✓ src/features/uc44/services/submissionApi.test.ts (2 tests) 26ms
 ✓ src/services/opponentPowerupUsageService.test.ts (3 tests) 25ms
 ✓ src/services/matchPowerupService.test.ts (3 tests) 16ms
 ✓ src/services/turnStateApi.test.ts (5 tests) 35ms
 ✓ src/services/matchJoin.test.ts (5 tests) 31ms
 ✓ src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.test.tsx (5 tests) 59ms
 ✓ src/services/turnGuessApi.test.ts (2 tests) 38ms
 ✓ src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.test.tsx (3 tests) 66ms
 ✓ src/services/chain/chainResync.test.ts (2 tests) 13ms
 ✓ src/components/lobby/PowerupOptionCard/PowerupOptionCard.test.tsx (4 tests) 189ms
 ✓ src/pages/page-exports.test.tsx (7 tests) 290ms
 ✓ src/services/turnStateEvents.test.ts (4 tests) 8ms
 ✓ src/components/JoinMatchStatus/JoinMatchStatus.test.tsx (5 tests) 296ms
 ✓ src/services/timeout/timeoutResync.test.ts (3 tests) 8ms
 ✓ src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.test.tsx (4 tests) 893ms
   ✓ LobbyChatComposer > validates blank drafts and clears the composer after a successful send 590ms
 ✓ src/state/connectionValidationStore.test.ts (2 tests) 11ms
 ✓ src/components/RegisterPage/RegisterPage.test.tsx (2 tests) 1352ms
   ✓ RegisterPage > shows the success state and notifies listeners after registration succeeds 900ms
   ✓ RegisterPage > renders validation, throttle, and creation-failure feedback states 450ms
 ✓ src/components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice.test.tsx (6 tests) 184ms
 ✓ src/components/spectator/SpectatorChainEntry/SpectatorChainEntry.test.tsx (4 tests) 255ms
 ✓ src/components/friends/SpectateInvites.test.tsx (3 tests) 259ms
 ✓ src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.test.tsx (5 tests) 238ms
 ✓ tests/guest/guestEntryPage.integration.test.tsx (2 tests) 363ms
 ✓ src/components/chain-panel/ChainEntryList.test.tsx (3 tests) 418ms
 ✓ src/components/timeout/TimeoutResultBanner.test.tsx (5 tests) 59ms
 ✓ src/services/sharedMatchRealtimeSocket.test.ts (1 test) 11ms
 ✓ src/components/friends/FriendsList.test.tsx (2 tests) 315ms
 ✓ src/components/timeout/TimeoutTimerDisplay.test.tsx (4 tests) 54ms
 ✓ src/components/gameplay/ConnectionExplanation/ConnectionExplanationHistory.test.tsx (3 tests) 121ms
 ✓ src/App.coverage.test.tsx (1 test) 266ms
 ✓ src/components/chain-panel/ChainValidationDetail.test.tsx (3 tests) 67ms
 ✓ src/components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge.test.tsx (5 tests) 63ms
 ✓ src/components/TurnIndicator/TurnIndicator.resync.test.tsx (4 tests) 135ms
 ✓ src/services/apiClient.test.ts (4 tests) 14ms
 ✓ src/components/notifications/NotificationsTray.test.tsx (2 tests) 337ms
 ✓ src/components/friends/FriendRequests.test.tsx (2 tests) 249ms
 ✓ src/components/notifications/NotificationToasts.test.tsx (2 tests) 171ms
 ✓ src/components/TurnIndicator/TurnIndicator.test.tsx (5 tests) 115ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationFeedback.rejected.test.tsx (3 tests) 121ms
 ✓ src/services/turnEvents.test.ts (1 test) 10ms
 ✓ src/components/directMessages/DirectMessageComposer/DirectMessageComposer.test.tsx (3 tests) 478ms
   ✓ DirectMessageComposer > blocks empty drafts and clears the composer after a successful send 310ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationEvidencePanel.test.tsx (2 tests) 218ms
 ✓ src/components/gameplay/ConnectionMetadata/ConnectionMetadataHistory.test.tsx (3 tests) 82ms
 ✓ src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.test.tsx (2 tests) 51ms
 ✓ src/components/matchPowerups/OpponentPowerupNotice/OpponentPowerupNotice.test.tsx (3 tests) 49ms
 ✓ src/components/matchPowerups/ListTeamsPowerupPopup/ListTeamsPowerupPopup.test.tsx (4 tests) 48ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationFeedback.accepted.test.tsx (2 tests) 276ms
 ✓ src/state/matchConnectionState.test.ts (2 tests) 5ms
 ✓ src/components/PrivateLobbyInvitePanel/PrivateLobbyInvitePanel.test.tsx (3 tests) 274ms
 ✓ src/features/uc44/components/ValidationRetryStatus/ValidationRetryStatus.test.tsx (3 tests) 127ms
 ✓ src/components/gameplay/ReconnectStatusNotice.test.tsx (2 tests) 45ms
 ✓ src/components/spectateInvite/SpectatorModeBanner.test.tsx (3 tests) 99ms
 ✓ src/components/directMessages/DirectMessageThreadPanel/DirectMessageThreadPanel.test.tsx (2 tests) 231ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationFeedback.test.tsx (2 tests) 174ms
 ✓ src/state/submissionFeedbackStore.test.ts (4 tests) 11ms
 ✓ src/components/leaderboard/LeaderboardFilterTabs/LeaderboardFilterTabs.test.tsx (3 tests) 239ms
 ✓ src/services/timeout/timeoutRealtime.test.ts (1 test) 5ms
 ✓ src/components/chain-panel/TeamConnections.test.tsx (3 tests) 151ms
 ✓ src/components/player-search/playerSearchPresentation.test.ts (4 tests) 6ms
 ✓ src/components/friends/AddFriendForm.test.tsx (2 tests) 408ms
 ✓ src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.test.tsx (3 tests) 441ms
   ✓ PrivateLobbyCreateForm > submits the selected lobby settings and powerup slot count 386ms
 ✓ src/components/PrivateLobbyParticipants/PrivateLobbyParticipants.test.tsx (1 test) 165ms
 ✓ src/state/matchProgressStore.test.ts (4 tests) 14ms
 ✓ src/services/mfaSetupService.test.ts (2 tests) 27ms
 ✓ src/services/chain/chainRealtime.test.ts (1 test) 12ms
 ✓ src/components/turn-timer-sync-panel/turn-timer-sync-panel.test.tsx (2 tests) 50ms
 ✓ src/components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel.test.tsx (2 tests) 48ms
 ✓ src/components/matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary.test.tsx (2 tests) 127ms
 ✓ src/components/conflictAndRejoinFeedback/conflictAndRejoinFeedback.test.tsx (3 tests) 44ms
 ✓ src/components/directMessages/DirectMessageThreadListItem/DirectMessageThreadListItem.test.tsx (3 tests) 192ms
 ✓ src/components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner.test.tsx (1 test) 48ms
 ✓ src/components/TurnValidationFeedback/TurnValidationFeedback.test.tsx (3 tests) 48ms
 ✓ src/state/reconnectLifecycleState.test.ts (3 tests) 13ms
 ✓ src/components/ParticipantList/ParticipantList.test.tsx (2 tests) 62ms
 ✓ src/components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning.test.tsx (2 tests) 58ms
 ✓ src/components/leaderboard/OwnRankSummary/OwnRankSummary.test.tsx (4 tests) 50ms
 ✓ src/components/practice/ConnectionChainPanel/ConnectionChainPanel.test.tsx (2 tests) 59ms
 ✓ src/components/leaderboard/LeaderboardEntryRow/LeaderboardEntryRow.test.tsx (2 tests) 48ms
 ✓ src/services/turnRealtimeSync.test.ts (1 test) 9ms
 ✓ src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.test.tsx (2 tests) 168ms
 ✓ src/components/player-search/PlayerSearchSuggestions.test.tsx (2 tests) 175ms
 ✓ src/components/ResyncBanner/ResyncBanner.test.tsx (4 tests) 146ms
 ✓ src/components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge.test.tsx (2 tests) 71ms
 ✓ src/components/gameplay/ValidationFeedback/ValidationFeedback.unavailable.test.tsx (1 test) 121ms
 ✓ src/components/matchPowerups/PowerupTargetPicker/PowerupTargetPicker.test.tsx (2 tests) 172ms
 ✓ src/components/liveMatchView/liveMatchView.test.tsx (2 tests) 61ms
 ✓ src/components/connection-status-banner/connection-status-banner.test.tsx (2 tests) 52ms
 ✓ src/services/realtime/versionGuard.test.ts (1 test) 3ms
 ✓ src/components/gameplay/ConnectionStatusBanner.test.tsx (2 tests) 45ms
 ✓ src/components/TurnRateLimitNotice/TurnRateLimitNotice.test.tsx (3 tests) 54ms
 ✓ src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx (2 tests) 43ms
 ✓ src/services/directMessages/directMessageRealtimeClient.test.ts (1 test) 4ms
 ✓ src/components/practice/SubmissionErrorBanner/SubmissionErrorBanner.test.tsx (2 tests) 47ms
 ✓ src/components/auth/LoginForm/LoginForm.test.tsx (2 tests) 514ms
   ✓ LoginForm > submits the current email, password, and remember-me values 489ms
 ✓ src/utils/playerHeadshots.test.ts (2 tests) 4ms
 ✓ src/components/matchPowerups/PowerupInventoryBadge/PowerupInventoryBadge.test.tsx (2 tests) 60ms
 ✓ src/components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome.test.tsx (2 tests) 60ms
 ✓ src/components/RecentGamesList/RecentGamesList.test.tsx (3 tests) 138ms
 ✓ src/components/auth/MfaChallengeForm/MfaChallengeForm.test.tsx (2 tests) 274ms
 ✓ src/components/matchPowerups/OpponentPowerupFallbackNotice/OpponentPowerupFallbackNotice.test.tsx (2 tests) 45ms
 ✓ src/components/matchPowerups/PowerupFallbackNotice/PowerupFallbackNotice.test.tsx (2 tests) 46ms
 ✓ src/services/realtimeMatchSync.test.ts (1 test) 6ms
 ✓ src/components/SpectatorInputOverlay/SpectatorInputOverlay.test.tsx (3 tests) 44ms
 ✓ src/components/submission/UnavailableGuidanceBanner/UnavailableGuidanceBanner.test.tsx (2 tests) 54ms
 ✓ src/services/realtime/reconnectAndOutageClient.test.ts (2 tests) 6ms
 ✓ src/services/realtime/lobbyEvents.test.ts (1 test) 10ms
 ✓ src/components/RegistrationForm/ThrottleNotice.test.tsx (3 tests) 49ms
 ✓ src/components/desync-warning-panel/desync-warning-panel.test.tsx (2 tests) 37ms
 ✓ src/components/auth/ProfileRetryNotice/ProfileRetryNotice.test.tsx (2 tests) 52ms
 ✓ src/services/turnCountdown.test.ts (2 tests) 4ms
 ✓ src/components/auth/ConcurrentSessionNotice/ConcurrentSessionNotice.test.tsx (1 test) 47ms
 ✓ src/components/matchPowerups/PowerupRecoveryBanner/PowerupRecoveryBanner.test.tsx (2 tests) 37ms
 ✓ src/components/gameplay/ConnectionExplanation/index.test.ts (1 test) 3ms
 ✓ src/components/RegistrationForm/CreationFailureNotice.test.tsx (2 tests) 26ms
 ✓ src/components/competitiveRating/RatingPendingStatus/RatingPendingStatus.test.tsx (2 tests) 41ms
 ✓ src/pages/CompetitiveLeaderboardPage.test.tsx (1 test) 77ms
 ✓ src/services/lobbyChat/index.test.ts (1 test) 2ms
 ✓ src/constants/turnCopy.test.ts (1 test) 3ms
 ✓ src/components/lobby-chat/index.test.ts (1 test) 3ms
 ✓ src/services/prematchPowerupLoadoutTypes.test.ts (1 test) 2ms

 Test Files  209 passed (209)
      Tests  951 passed (951)
   Start at  17:23:21
   Duration  26.89s (transform 9.45s, setup 24.12s, collect 40.98s, tests 64.56s, environment 152.33s, prepare 27.90s)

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
  ...tupService.ts |     100 |      100 |     100 |     100 |                   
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
