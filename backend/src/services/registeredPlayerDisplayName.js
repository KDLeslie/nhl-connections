/* Purpose: Resolve registered-player display names from account records before falling back to internal ids. */

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Resolve the best available visible name for one registered player account.
 * @param {{
 *   accountId?: string | null,
 *   fallback?: string | null,
 *   playerAccountModel?: { findById: (accountId: string) => { username?: string | null } | null }
 * }} options
 */
export function resolveRegisteredPlayerDisplayName({
  accountId = null,
  fallback = null,
  playerAccountModel = {
    findById() {
      return null;
    }
  }
}) {
  const normalizedAccountId = normalizeOptionalString(accountId);
  const normalizedFallback = normalizeOptionalString(fallback);

  if (normalizedAccountId) {
    try {
      const account = playerAccountModel.findById(normalizedAccountId);
      const username = normalizeOptionalString(account?.username);
      if (username) {
        return username;
      }
    } catch {
      // Fall through to the provided fallback when account lookups are unavailable.
    }
  }

  return normalizedFallback ?? normalizedAccountId ?? 'Unknown player';
}
