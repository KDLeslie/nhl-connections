## UC-01

## Question 1: What registration rate-limiting policy should apply after repeated failed attempts?
Options
- A: No explicit rate limit for registration attempts
- B: Apply moderate registration throttling (temporary cooldown after repeated failed attempts)
- C: Apply strict throttling (quick lockout after few failed attempts)
- D: Require manual recovery after lockout
- Short: Provide a different short answer (<=5 words)

#### My response: B
----------------------------------------

## Question 2: What password policy should registration enforce?
Options
- A: Minimal rule (no explicit complexity beyond non-empty password)
- B: Standard rule (minimum 8 chars, letters + number)
- C: Strong rule (minimum 12 chars, upper/lower/number/symbol)
- D: Passphrase-only (minimum 14 chars, no composition rules)
- Short: Provide a different short answer (<=5 words)

#### My response: B
----------------------------------------

## Question 3: What account activation state should follow successful registration?
Options
- A: Account becomes active immediately after successful registration (no email verification gate)
- B: Account is created immediately but marked unverified until email verification
- C: Account remains inactive until email verification is completed
- D: Email verification required only for suspicious-risk registrations
- Short: Provide a different short answer (<=5 words)

#### My response: A
----------------------------------------

## Question 4: How should email uniqueness be evaluated during registration?
Options
- A: Email uniqueness is case-sensitive
- B: Email uniqueness is case-insensitive
- C: Email is normalized to lowercase before uniqueness check
- D: Email uniqueness handled manually by admin review
- Short: Provide a different short answer (<=5 words)

#### My response: B
----------------------------------------

## Question 5: How should repeated identical submissions be handled while a registration request is in progress?
Options
- A: Allow duplicate submissions; rely on user to retry carefully
- B: Reject any second submit while first is processing, but do not guarantee idempotency
- C: Enforce idempotent registration so repeated identical submits create at most one account
- D: Queue all submits and resolve duplicates later
- Short: Provide a different short answer (<=5 words)

#### My response: C
----------------------------------------
