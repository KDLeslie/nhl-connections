/* Purpose: Resolve NHL team names and season-aware logos for compact chain-link explanation cards. */
import type { ChainSupportingExplanationRecord } from '../../services/chain/chainViewState';

const DEFAULT_TEAM_LOGO_URL =
  'https://www.nhl.com/assets/icons/fav/nhl/favicon-apple-touch-icon.png';
const NHL_TEAM_DIRECTORY_URL = 'https://api.nhle.com/stats/rest/en/team';
const NHL_STANDINGS_URL_PREFIX = 'https://api-web.nhle.com/v1/standings/';
const NHL_FETCH_TIMEOUT_MS = 4_000;

interface TeamDirectoryEntry {
  fullName: string;
  triCode: string;
}

interface TeamSeasonBranding {
  logoUrl: string | null;
  teamName: string | null;
}

const TEAM_DIRECTORY_SEED: Record<string, TeamDirectoryEntry> = Object.freeze({
  '1': { fullName: 'New Jersey Devils', triCode: 'NJD' },
  '2': { fullName: 'New York Islanders', triCode: 'NYI' },
  '3': { fullName: 'New York Rangers', triCode: 'NYR' },
  '4': { fullName: 'Philadelphia Flyers', triCode: 'PHI' },
  '5': { fullName: 'Pittsburgh Penguins', triCode: 'PIT' },
  '6': { fullName: 'Boston Bruins', triCode: 'BOS' },
  '7': { fullName: 'Buffalo Sabres', triCode: 'BUF' },
  '8': { fullName: 'Montreal Canadiens', triCode: 'MTL' },
  '9': { fullName: 'Ottawa Senators', triCode: 'OTT' },
  '10': { fullName: 'Toronto Maple Leafs', triCode: 'TOR' },
  '11': { fullName: 'Atlanta Thrashers', triCode: 'ATL' },
  '12': { fullName: 'Carolina Hurricanes', triCode: 'CAR' },
  '13': { fullName: 'Florida Panthers', triCode: 'FLA' },
  '14': { fullName: 'Tampa Bay Lightning', triCode: 'TBL' },
  '15': { fullName: 'Washington Capitals', triCode: 'WSH' },
  '16': { fullName: 'Chicago Blackhawks', triCode: 'CHI' },
  '17': { fullName: 'Detroit Red Wings', triCode: 'DET' },
  '18': { fullName: 'Nashville Predators', triCode: 'NSH' },
  '19': { fullName: 'St. Louis Blues', triCode: 'STL' },
  '20': { fullName: 'Calgary Flames', triCode: 'CGY' },
  '21': { fullName: 'Colorado Avalanche', triCode: 'COL' },
  '22': { fullName: 'Edmonton Oilers', triCode: 'EDM' },
  '23': { fullName: 'Vancouver Canucks', triCode: 'VAN' },
  '24': { fullName: 'Anaheim Ducks', triCode: 'ANA' },
  '25': { fullName: 'Dallas Stars', triCode: 'DAL' },
  '26': { fullName: 'Los Angeles Kings', triCode: 'LAK' },
  '27': { fullName: 'Phoenix Coyotes', triCode: 'PHX' },
  '28': { fullName: 'San Jose Sharks', triCode: 'SJS' },
  '29': { fullName: 'Columbus Blue Jackets', triCode: 'CBJ' },
  '30': { fullName: 'Minnesota Wild', triCode: 'MIN' },
  '31': { fullName: 'Minnesota North Stars', triCode: 'MNS' },
  '32': { fullName: 'Quebec Nordiques', triCode: 'QUE' },
  '33': { fullName: 'Winnipeg Jets (1979)', triCode: 'WIN' },
  '34': { fullName: 'Hartford Whalers', triCode: 'HFD' },
  '35': { fullName: 'Colorado Rockies', triCode: 'CLR' },
  '36': { fullName: 'Ottawa Senators (1917)', triCode: 'SEN' },
  '37': { fullName: 'Hamilton Tigers', triCode: 'HAM' },
  '38': { fullName: 'Pittsburgh Pirates', triCode: 'PIR' },
  '39': { fullName: 'Philadelphia Quakers', triCode: 'QUA' },
  '40': { fullName: 'Detroit Cougars', triCode: 'DCG' },
  '41': { fullName: 'Montreal Wanderers', triCode: 'MWN' },
  '42': { fullName: 'Quebec Bulldogs', triCode: 'QBD' },
  '43': { fullName: 'Montreal Maroons', triCode: 'MMR' },
  '44': { fullName: 'New York Americans', triCode: 'NYA' },
  '45': { fullName: 'St. Louis Eagles', triCode: 'SLE' },
  '46': { fullName: 'Oakland Seals', triCode: 'OAK' },
  '47': { fullName: 'Atlanta Flames', triCode: 'AFM' },
  '48': { fullName: 'Kansas City Scouts', triCode: 'KCS' },
  '49': { fullName: 'Cleveland Barons', triCode: 'CLE' },
  '50': { fullName: 'Detroit Falcons', triCode: 'DFL' },
  '51': { fullName: 'Brooklyn Americans', triCode: 'BRK' },
  '52': { fullName: 'Winnipeg Jets', triCode: 'WPG' },
  '53': { fullName: 'Arizona Coyotes', triCode: 'ARI' },
  '54': { fullName: 'Vegas Golden Knights', triCode: 'VGK' },
  '55': { fullName: 'Seattle Kraken', triCode: 'SEA' },
  '56': { fullName: 'California Golden Seals', triCode: 'CGS' },
  '57': { fullName: 'Toronto Arenas', triCode: 'TAN' },
  '58': { fullName: 'Toronto St. Patricks', triCode: 'TSP' },
  '59': { fullName: 'Utah Hockey Club', triCode: 'UTA' },
  '68': { fullName: 'Utah Mammoth', triCode: 'UTA' },
  '70': { fullName: 'To be determined', triCode: 'TBD' },
  '99': { fullName: 'NHL', triCode: 'NHL' }
});

let teamDirectoryById = new Map(Object.entries(TEAM_DIRECTORY_SEED));
let teamDirectoryRefreshPromise: Promise<void> | null = null;
let seasonBrandingByKey = new Map<string, Promise<TeamSeasonBranding | null>>();

const TEAM_TRICODE_BY_NORMALIZED_NAME = Object.freeze(
  Object.fromEntries(
    Object.values(TEAM_DIRECTORY_SEED).map((entry) => [entry.fullName.toLowerCase(), entry.triCode])
  )
);

function normalizeOptionalString(value: string | null | undefined) {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }

  return trimmed.toLowerCase() === 'unknown' ? null : trimmed;
}

function normalizeTeamId(teamId: string | null) {
  const normalized = normalizeOptionalString(teamId);
  return normalized ? normalized : null;
}

function normalizeSeasonToEightDigits(seasonLabel: string | null) {
  const normalized = normalizeOptionalString(seasonLabel);
  if (!normalized) {
    return null;
  }

  const compactSeason = normalized.replace(/[^0-9]/gu, '');
  if (/^\d{8}$/u.test(compactSeason)) {
    return compactSeason;
  }

  const matched = normalized.match(/^(\d{4})-(\d{2})$/u);
  if (!matched) {
    return null;
  }

  const startYear = matched[1];
  const endYear = `${startYear.slice(0, 2)}${matched[2]}`;
  return `${startYear}${endYear}`;
}

function buildDefaultLogoUrl(triCode: string | null) {
  if (!triCode) {
    return DEFAULT_TEAM_LOGO_URL;
  }

  return `https://assets.nhle.com/logos/nhl/svg/${triCode}_dark.svg`;
}

function normalizeLogoUrl(rawLogoUrl: string | null, triCode: string | null) {
  const fallback = buildDefaultLogoUrl(triCode);
  const normalized = normalizeOptionalString(rawLogoUrl);
  if (!normalized) {
    return fallback;
  }

  return normalized.replace('_light.svg', '_dark.svg').replace('_secondary_', '_');
}

async function fetchJsonWithTimeout(url: string) {
  const abortController = new AbortController();
  const timeoutId = globalThis.setTimeout(() => abortController.abort(), NHL_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: abortController.signal
    });
    if (!response.ok) {
      throw new Error(`Team metadata request failed: ${response.status}`);
    }

    return await response.json();
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

async function ensureTeamDirectoryLoaded() {
  if (teamDirectoryRefreshPromise) {
    return teamDirectoryRefreshPromise;
  }

  teamDirectoryRefreshPromise = (async () => {
    try {
      const payload = await fetchJsonWithTimeout(NHL_TEAM_DIRECTORY_URL);
      const rows = Array.isArray((payload as { data?: unknown[] }).data)
        ? ((payload as { data: unknown[] }).data)
        : [];
      rows.forEach((row) => {
        if (!row || typeof row !== 'object') {
          return;
        }

        const rawId = (row as { id?: unknown }).id;
        const teamId = normalizeOptionalString(String(rawId ?? ''));
        const fullName = normalizeOptionalString(String((row as { fullName?: unknown }).fullName ?? ''));
        const triCode = normalizeOptionalString(String((row as { triCode?: unknown }).triCode ?? ''));

        if (teamId && fullName && triCode) {
          teamDirectoryById.set(teamId, {
            fullName,
            triCode: triCode.toUpperCase()
          });
        }
      });
    } catch {
      // Keep bundled seed data if NHL API is temporarily unavailable.
    } finally {
      teamDirectoryRefreshPromise = null;
    }
  })();

  return teamDirectoryRefreshPromise;
}

function toFallbackTeamDisplayName(record: ChainSupportingExplanationRecord) {
  const explicitTeamName = normalizeOptionalString(record.teamDisplayName);
  if (explicitTeamName) {
    return explicitTeamName;
  }

  const teamId = normalizeTeamId(record.teamId);
  if (!teamId) {
    return 'Unknown Team';
  }

  const directoryEntry = teamDirectoryById.get(teamId);
  if (directoryEntry) {
    return directoryEntry.fullName;
  }

  return `Team ${teamId}`;
}

function inferTriCode(record: ChainSupportingExplanationRecord) {
  const teamId = normalizeTeamId(record.teamId);
  if (teamId) {
    const directoryEntry = teamDirectoryById.get(teamId);
    if (directoryEntry) {
      return directoryEntry.triCode;
    }
  }

  const explicitTeamName = normalizeOptionalString(record.teamDisplayName);
  if (!explicitTeamName) {
    return null;
  }

  return TEAM_TRICODE_BY_NORMALIZED_NAME[explicitTeamName.toLowerCase()] ?? null;
}

async function resolveSeasonBranding(triCode: string | null, seasonLabel: string | null) {
  if (!triCode) {
    return null;
  }

  const normalizedSeason = normalizeSeasonToEightDigits(seasonLabel);
  if (!normalizedSeason) {
    return null;
  }

  const standingsDate = `${normalizedSeason.slice(4, 8)}-01-15`;
  const cacheKey = `${triCode}::${normalizedSeason}`;

  if (!seasonBrandingByKey.has(cacheKey)) {
    seasonBrandingByKey.set(
      cacheKey,
      (async () => {
        try {
          const payload = await fetchJsonWithTimeout(`${NHL_STANDINGS_URL_PREFIX}${standingsDate}`);
          const standingsRows = Array.isArray((payload as { standings?: unknown[] }).standings)
            ? ((payload as { standings: unknown[] }).standings)
            : [];
          const matchingRow = standingsRows.find((row) => {
            if (!row || typeof row !== 'object') {
              return false;
            }

            const rowTriCode = normalizeOptionalString(
              String(
                (row as { teamAbbrev?: { default?: unknown } }).teamAbbrev?.default ?? ''
              )
            );
            return rowTriCode?.toUpperCase() === triCode;
          });

          if (!matchingRow || typeof matchingRow !== 'object') {
            return null;
          }

          const rowTeamName = normalizeOptionalString(
            String((matchingRow as { teamName?: { default?: unknown } }).teamName?.default ?? '')
          );
          const rowLogo = normalizeOptionalString(String((matchingRow as { teamLogo?: unknown }).teamLogo ?? ''));

          return {
            logoUrl: normalizeLogoUrl(rowLogo, triCode),
            teamName: rowTeamName
          };
        } catch {
          return null;
        }
      })()
    );
  }

  return seasonBrandingByKey.get(cacheKey)!;
}

export function getTeamDisplayName(record: ChainSupportingExplanationRecord) {
  return toFallbackTeamDisplayName(record);
}

export function getTeamLogoUrl(record: ChainSupportingExplanationRecord) {
  const triCode = inferTriCode(record);
  return normalizeLogoUrl(null, triCode);
}

export async function resolveTeamConnection(record: ChainSupportingExplanationRecord) {
  await ensureTeamDirectoryLoaded();

  const teamId = normalizeTeamId(record.teamId);
  const directoryEntry = teamId ? teamDirectoryById.get(teamId) : undefined;
  const triCode = directoryEntry?.triCode ?? inferTriCode(record);
  const fallbackName = directoryEntry?.fullName ?? toFallbackTeamDisplayName(record);
  const fallbackLogoUrl = normalizeLogoUrl(null, triCode);
  const seasonalBranding = await resolveSeasonBranding(triCode ?? null, record.seasonLabel);

  return {
    teamDisplayName: seasonalBranding?.teamName ?? fallbackName,
    teamLogoUrl: seasonalBranding?.logoUrl ?? fallbackLogoUrl
  };
}

export function __resetTeamBrandingCachesForTests() {
  teamDirectoryById = new Map(Object.entries(TEAM_DIRECTORY_SEED));
  teamDirectoryRefreshPromise = null;
  seasonBrandingByKey = new Map();
}

export { DEFAULT_TEAM_LOGO_URL };
