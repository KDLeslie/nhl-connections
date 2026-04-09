/* Purpose: Implement RFC 6238-compatible TOTP generation, verification, and otpauth provisioning helpers. */
import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const DEFAULT_ALGORITHM = 'sha1';
const DEFAULT_DIGITS = 6;
const DEFAULT_PERIOD_SECONDS = 30;
const DEFAULT_TIME_ORIGIN = 0;

function normalizeBase32Secret(secret) {
  return secret
    .replace(/\s+/gu, '')
    .replace(/=+$/u, '')
    .toUpperCase();
}

export function encodeBase32(bytes) {
  let bitBuffer = 0;
  let bitCount = 0;
  let encoded = '';

  for (const byte of bytes) {
    bitBuffer = (bitBuffer << 8) | byte;
    bitCount += 8;

    while (bitCount >= 5) {
      const index = (bitBuffer >> (bitCount - 5)) & 0x1f;
      encoded += BASE32_ALPHABET[index];
      bitCount -= 5;
    }
  }

  if (bitCount > 0) {
    encoded += BASE32_ALPHABET[(bitBuffer << (5 - bitCount)) & 0x1f];
  }

  return encoded;
}

export function decodeBase32(secret) {
  const normalized = normalizeBase32Secret(secret);
  let bitBuffer = 0;
  let bitCount = 0;
  const decoded = [];

  for (const character of normalized) {
    const index = BASE32_ALPHABET.indexOf(character);
    if (index < 0) {
      throw new Error('Invalid Base32 secret supplied.');
    }

    bitBuffer = (bitBuffer << 5) | index;
    bitCount += 5;

    if (bitCount >= 8) {
      decoded.push((bitBuffer >> (bitCount - 8)) & 0xff);
      bitCount -= 8;
    }
  }

  return Buffer.from(decoded);
}

export function generateBase32Secret(secretLengthBytes = 20) {
  return encodeBase32(randomBytes(secretLengthBytes));
}

export function getTotpTimeStep({
  date = new Date(),
  periodSeconds = DEFAULT_PERIOD_SECONDS,
  timeOrigin = DEFAULT_TIME_ORIGIN,
} = {}) {
  const unixTimeSeconds = Math.floor(date.getTime() / 1000);
  return Math.floor((unixTimeSeconds - timeOrigin) / periodSeconds);
}

function createCounterBuffer(timeStep) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(timeStep));
  return counter;
}

function createTotpValue({
  algorithm = DEFAULT_ALGORITHM,
  digits = DEFAULT_DIGITS,
  secret,
  timeStep,
}) {
  const secretBytes = decodeBase32(secret);
  const hmac = createHmac(algorithm, secretBytes)
    .update(createCounterBuffer(timeStep))
    .digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const truncated =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const otp = truncated % 10 ** digits;
  return String(otp).padStart(digits, '0');
}

function isTimingSafeMatch(expected, actual) {
  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
}

export function generateTotpCode({
  algorithm = DEFAULT_ALGORITHM,
  date = new Date(),
  digits = DEFAULT_DIGITS,
  periodSeconds = DEFAULT_PERIOD_SECONDS,
  secret,
  timeOrigin = DEFAULT_TIME_ORIGIN,
}) {
  return createTotpValue({
    algorithm,
    digits,
    secret,
    timeStep: getTotpTimeStep({
      date,
      periodSeconds,
      timeOrigin,
    }),
  });
}

export function verifyTotpCode({
  algorithm = DEFAULT_ALGORITHM,
  code,
  date = new Date(),
  digits = DEFAULT_DIGITS,
  lastUsedTimeStep = null,
  periodSeconds = DEFAULT_PERIOD_SECONDS,
  secret,
  timeOrigin = DEFAULT_TIME_ORIGIN,
  verificationWindowSteps = 1,
}) {
  const currentTimeStep = getTotpTimeStep({
    date,
    periodSeconds,
    timeOrigin,
  });

  for (
    let offset = -verificationWindowSteps;
    offset <= verificationWindowSteps;
    offset += 1
  ) {
    const candidateTimeStep = currentTimeStep + offset;
    if (candidateTimeStep < 0) {
      continue;
    }

    const candidateCode = createTotpValue({
      algorithm,
      digits,
      secret,
      timeStep: candidateTimeStep,
    });

    if (!isTimingSafeMatch(candidateCode, code)) {
      continue;
    }

    if (
      Number.isInteger(lastUsedTimeStep) &&
      candidateTimeStep <= lastUsedTimeStep
    ) {
      return {
        isValid: false,
        matchedTimeStep: candidateTimeStep,
        reason: 'reused',
      };
    }

    return {
      isValid: true,
      matchedTimeStep: candidateTimeStep,
      reason: 'valid',
    };
  }

  return {
    isValid: false,
    matchedTimeStep: null,
    reason: 'invalid',
  };
}

/**
 * Build a provisioning URI compatible with authenticator apps that accept
 * the otpauth scheme.
 */
export function createTotpProvisioningUri({
  accountName,
  algorithm = DEFAULT_ALGORITHM,
  digits = DEFAULT_DIGITS,
  issuer,
  periodSeconds = DEFAULT_PERIOD_SECONDS,
  secret,
}) {
  const normalizedIssuer = issuer.trim();
  const normalizedAccountName = accountName.trim();
  const label = `${normalizedIssuer}:${normalizedAccountName}`;
  const params = new URLSearchParams({
    algorithm: algorithm.toUpperCase(),
    digits: String(digits),
    issuer: normalizedIssuer,
    period: String(periodSeconds),
    secret,
  });

  return `otpauth://totp/${encodeURIComponent(label)}?${params.toString()}`;
}
