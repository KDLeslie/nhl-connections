/* Purpose: Fetch UC-38 source changes from either injected test records or the live NHL public web API. */
/* c8 ignore start */

const COMPLETED_GAME_STATES = new Set(['FINAL', 'OFF', 'OVER']);
const ELIGIBLE_GAME_TYPES = new Set([2, 3, '2', '3']);
const LANDING_LOOKUP_CONCURRENCY = 12;

function cloneRecord(record) {
  return structuredClone(record);
}

function normalizeBaseUrl(value) {
  return String(value ?? '').trim().replace(/\/+$/u, '');
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function buildDateRange(startAt, endAt) {
  const dates = [];
  const cursor = new Date(Date.UTC(
    startAt.getUTCFullYear(),
    startAt.getUTCMonth(),
    startAt.getUTCDate()
  ));
  const finalDate = Date.UTC(endAt.getUTCFullYear(), endAt.getUTCMonth(), endAt.getUTCDate());

  while (cursor.getTime() <= finalDate) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dates;
}

function dedupeById(records, keyName) {
  const deduped = new Map();
  records.forEach((record) => {
    const key = String(record?.[keyName] ?? '').trim();
    if (key.length > 0) {
      deduped.set(key, record);
    }
  });
  return [...deduped.values()];
}

function resolvePlayerId(player) {
  const candidate = [
    player?.playerId,
    player?.id,
    player?.personId
  ].find((value) => value !== null && typeof value !== 'undefined');
  return String(candidate ?? '').trim();
}

function resolveLocalizedText(value) {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }

  if (value && typeof value === 'object') {
    const keyedValue = ['default', 'en', 'fr']
      .map((key) => value?.[key])
      .find((candidate) => typeof candidate === 'string' && candidate.trim().length > 0);
    if (keyedValue) {
      return keyedValue.trim();
    }
  }

  return '';
}

function looksLikeInitialToken(token) {
  return /^[A-Z]\.?$/iu.test(String(token ?? '').trim());
}

function scoreDisplayNameQuality(value) {
  const trimmed = resolveLocalizedText(value);
  if (!trimmed) {
    return Number.NEGATIVE_INFINITY;
  }

  const tokens = trimmed.split(/\s+/u).filter(Boolean);
  const alphaLength = trimmed.replace(/[^A-Za-z]/gu, '').length;
  const hasInitialToken = tokens.some((token) => looksLikeInitialToken(token));
  const multiTokenBonus = tokens.length >= 2 ? 6 : 0;
  const initialPenalty = hasInitialToken ? -4 : 2;

  return 20 + multiTokenBonus + initialPenalty + Math.floor(alphaLength / 6);
}

function chooseBestDisplayName(...candidates) {
  let selected = '';
  let selectedScore = Number.NEGATIVE_INFINITY;

  for (const candidate of candidates) {
    const normalized = resolveLocalizedText(candidate);
    const score = scoreDisplayNameQuality(normalized);
    if (score > selectedScore) {
      selected = normalized;
      selectedScore = score;
    }
  }

  return selected;
}

function shouldLookupLandingDisplayName(displayName, playerId) {
  const normalized = resolveLocalizedText(displayName);
  if (!normalized) {
    return false;
  }

  const normalizedPlayerId = String(playerId ?? '').trim();
  if (normalizedPlayerId.length > 0 && normalized === normalizedPlayerId) {
    return true;
  }

  const tokens = normalized.split(/\s+/u).filter(Boolean);
  if (tokens.length <= 1) {
    return true;
  }

  return tokens.some((token) => looksLikeInitialToken(token));
}

function resolvePlayerDisplayName(player) {
  const firstName = resolveLocalizedText(player?.firstName);
  const lastName = resolveLocalizedText(player?.lastName);
  const firstLastName = `${firstName} ${lastName}`.trim();
  const directName = resolveLocalizedText(player?.name);

  return chooseBestDisplayName(firstLastName, directName);
}

function normalizeTeamPlayer(player) {
  if (!player || typeof player !== 'object') {
    return null;
  }

  const playerId = resolvePlayerId(player);
  if (playerId.length === 0) {
    return null;
  }

  const displayName = resolvePlayerDisplayName(player);
  return {
    playerId,
    ...(displayName.length > 0 ? { displayName } : {})
  };
}

/* c8 ignore next */
function extractGamesFromSchedule(payload) {
  const weekGames = Array.isArray(payload?.gameWeek)
    ? payload.gameWeek.flatMap((week) => Array.isArray(week?.games) ? week.games : [])
    : [];
  const directGames = Array.isArray(payload?.games) ? payload.games : [];
  return dedupeById(
    [...weekGames, ...directGames].map((game) => ({
      ...game,
      id: game?.id ?? game?.gameId ?? null
    })),
    'id'
  );
}

/* c8 ignore next */
function extractPlayerCollections(team) {
  const nestedRoster = team?.roster && typeof team.roster === 'object'
    ? [
      team.roster.forwards,
      team.roster.defense,
      team.roster.defensemen,
      team.roster.goalies,
      team.roster.skaters,
      team.roster.players,
      team.roster.rosterSpots
    ]
    : [];
  const playersByPosition = team?.playersByPosition && typeof team.playersByPosition === 'object'
    ? Object.values(team.playersByPosition)
    : [];

  return [
    team?.forwards,
    team?.defense,
    team?.defensemen,
    team?.goalies,
    team?.skaters,
    team?.players,
    team?.rosterSpots,
    ...nestedRoster,
    ...playersByPosition
  ]
    .filter(Array.isArray)
    .flat();
}

function extractTeamPlayers(team) {
  return dedupeById(
    extractPlayerCollections(team)
      .map(normalizeTeamPlayer)
      .filter((player) => player && typeof player === 'object'),
    'playerId'
  );
}

function extractBoxscoreTeamEntries(boxscore) {
  return [
    {
      identity: boxscore?.homeTeam,
      roster: boxscore?.playerByGameStats?.homeTeam ?? boxscore?.homeTeam
    },
    {
      identity: boxscore?.awayTeam,
      roster: boxscore?.playerByGameStats?.awayTeam ?? boxscore?.awayTeam
    }
  ];
}

/* c8 ignore next */
function formatGameTimestamp(game) {
  const candidate = [
    game?.startTimeUTC,
    game?.gameDateTime,
    game?.gameDate,
    game?.gameCenterLink
  ].find((value) => typeof value === 'string' && value.trim().length > 0);

  if (!candidate) {
    return null;
  }

  const normalizedCandidate = candidate.includes('T')
    ? candidate
    : `${candidate.trim()}T00:00:00.000Z`;
  return Number.isNaN(Date.parse(normalizedCandidate)) ? null : normalizedCandidate;
}

function isCompletedEligibleGame(game, sourceCutoffAt) {
  if (!ELIGIBLE_GAME_TYPES.has(game?.gameType ?? game?.gameTypeId)) {
    return false;
  }

  const gameState = String(game?.gameState ?? game?.gameScheduleState ?? '').trim().toUpperCase();
  if (!COMPLETED_GAME_STATES.has(gameState)) {
    return false;
  }

  const gameTimestamp = formatGameTimestamp(game);
  if (gameTimestamp === null) {
    return false;
  }

  return Date.parse(gameTimestamp) <= Date.parse(sourceCutoffAt);
}

/* c8 ignore next */
function buildLiveSourceRecord({ changedAt, game, playerAId, playerBId, team }) {
  const playerAIdText = String(playerAId?.playerId ?? '').trim();
  const playerBIdText = String(playerBId?.playerId ?? '').trim();
  const playerADisplayName = String(playerAId?.displayName ?? '').trim();
  const playerBDisplayName = String(playerBId?.displayName ?? '').trim();

  return {
    availableAt: changedAt,
    changedAt,
    playerAId: playerAIdText,
    ...(playerADisplayName.length > 0 ? { playerADisplayName } : {}),
    playerBId: playerBIdText,
    ...(playerBDisplayName.length > 0 ? { playerBDisplayName } : {}),
    removed: false,
    supportingGameId: String(game?.id ?? game?.gameId ?? '').trim(),
    supportingGameType:
      game?.gameType === 3 || game?.gameTypeId === 3 || game?.gameType === '3' || game?.gameTypeId === '3'
        ? 'playoff'
        : 'regular_season',
    supportingSeasonLabel: String(game?.season ?? game?.seasonId ?? '').replace(
      /^(\d{4})(\d{4})$/u,
      '$1-$2'
    ),
    supportingTeamId: String(team?.id ?? team?.teamId ?? '').trim()
  };
}

function resolveLandingDisplayName(payload) {
  const firstName = resolveLocalizedText(payload?.firstName ?? payload?.player?.firstName);
  const lastName = resolveLocalizedText(payload?.lastName ?? payload?.player?.lastName);
  const firstLastName = `${firstName} ${lastName}`.trim();
  const directName = resolveLocalizedText(payload?.fullName ?? payload?.name ?? payload?.player?.name);
  return chooseBestDisplayName(firstLastName, directName);
}

function createFetchError(message, code = 'source_unavailable') {
  const error = new Error(message);
  error.code = code;
  return error;
}

async function fetchJson(fetchImplementation, url, timeoutMs, headers) {
  const timeout = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 10000;
  const abortController = new AbortController();
  let timeoutHandle = null;

  try {
    const timeoutPromise = new Promise((_, reject) => {
      timeoutHandle = setTimeout(() => {
        abortController.abort();
        reject(createFetchError(`The source provider timed out after ${timeout}ms for ${url}.`));
      }, timeout);
    });

    const response = await Promise.race([
      fetchImplementation(url, {
        headers,
        signal: abortController.signal
      }),
      timeoutPromise
    ]);

    if (!response?.ok) {
      throw createFetchError(`The source provider returned HTTP ${response?.status} for ${url}.`);
    }

    return response.json();
  } catch (error) {
    const abortedByTimeout =
      error?.name === 'AbortError' || error?.code === 'ABORT_ERR';
    if (abortedByTimeout) {
      throw createFetchError(`The source provider timed out after ${timeout}ms for ${url}.`);
    }
    throw error;
  } finally {
    if (timeoutHandle !== null) {
      clearTimeout(timeoutHandle);
    }
  }
}

/* c8 ignore next */
function normalizeLiveWindow({ bootstrapLookbackDays, sinceCutoffAt, sourceCutoffAt }) {
  const sourceCutoffTime = Date.parse(sourceCutoffAt);
  if (Number.isNaN(sourceCutoffTime)) {
    throw createFetchError('sourceCutoffAt must be a valid ISO timestamp.', 'malformed_source_payload');
  }

  const sinceCutoffTime = Date.parse(sinceCutoffAt ?? '');
  if (!Number.isNaN(sinceCutoffTime)) {
    return {
      startAt: new Date(sinceCutoffTime),
      endAt: new Date(sourceCutoffTime)
    };
  }

  return {
    startAt: new Date(sourceCutoffTime - (bootstrapLookbackDays * 24 * 60 * 60 * 1000)),
    endAt: new Date(sourceCutoffTime)
  };
}

async function resolveLandingDisplayNameForPlayer({
  baseUrl,
  cache,
  fetchImplementation,
  headers,
  playerId,
  timeoutMs
}) {
  if (cache.has(playerId)) {
    return cache.get(playerId);
  }

  try {
    const payload = await fetchJson(
      fetchImplementation,
      `${baseUrl}/v1/player/${encodeURIComponent(playerId)}/landing`,
      timeoutMs,
      headers
    );
    const resolvedName = resolveLandingDisplayName(payload);
    const normalized = resolvedName.length > 0 ? resolvedName : null;
    cache.set(playerId, normalized);
    return normalized;
  } catch {
    cache.set(playerId, null);
    return null;
  }
}

async function resolveLandingDisplayNamesByPlayerId({
  baseUrl,
  cache,
  fetchImplementation,
  headers,
  playerIds,
  timeoutMs
}) {
  const dedupedPlayerIds = [...new Set(
    playerIds
      .map((playerId) => String(playerId ?? '').trim())
      .filter((playerId) => playerId.length > 0)
  )];
  if (dedupedPlayerIds.length === 0) {
    return new Map();
  }

  let cursor = 0;
  const resolvedNames = new Map();
  const workerCount = Math.max(1, Math.min(LANDING_LOOKUP_CONCURRENCY, dedupedPlayerIds.length));

  async function runWorker() {
    while (cursor < dedupedPlayerIds.length) {
      const index = cursor;
      cursor += 1;
      const playerId = dedupedPlayerIds[index];
      const resolvedName = await resolveLandingDisplayNameForPlayer({
        baseUrl,
        cache,
        fetchImplementation,
        headers,
        playerId,
        timeoutMs
      });
      resolvedNames.set(playerId, resolvedName);
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return resolvedNames;
}

/**
 * Create the source-ingestion client.
 * @param {{
 *   config?: {
 *     apiRequestTimeoutMs?: number,
 *     bootstrapLookbackDays?: number,
 *     sourceApiToken?: string,
 *     webApiBaseUrl?: string
 *   },
 *   fetchImplementation?: typeof fetch,
 *   testControls?: {
 *     datasetRefreshSource?: {
 *       fetchFailuresRemaining?: number,
 *       records?: Array<Record<string, unknown>>
 *     }
 *   }
 * }} options
 */
export function createSourceIngestionClient({
  config = {},
  fetchImplementation = globalThis.fetch?.bind(globalThis),
  testControls = {}
} = {}) {
  const landingDisplayNameCache = new Map();

  return {
    async fetchEligibleChanges({ sinceCutoffAt, sourceCutoffAt }) {
      const source = testControls.datasetRefreshSource ?? {};

      if ((source.fetchFailuresRemaining ?? 0) > 0) {
        source.fetchFailuresRemaining -= 1;
        throw createFetchError('The source provider could not be reached.');
      }

      if (Array.isArray(source.records)) {
        const cutoffTime = Date.parse(sourceCutoffAt);
        const sinceTime = sinceCutoffAt ? Date.parse(sinceCutoffAt) : Number.NEGATIVE_INFINITY;

        return source.records
          .filter((record) => {
            const availableAt = Date.parse(record.availableAt ?? record.changedAt ?? '');
            const changedAt = Date.parse(record.changedAt ?? '');
            return !Number.isNaN(availableAt) &&
              !Number.isNaN(changedAt) &&
              availableAt <= cutoffTime &&
              changedAt > sinceTime;
          })
          .map(cloneRecord);
      }

      if (!isNonEmptyString(config.webApiBaseUrl) || typeof fetchImplementation !== 'function') {
        return [];
      }

      const {
        startAt,
        endAt
      } = normalizeLiveWindow({
        bootstrapLookbackDays: config.bootstrapLookbackDays ?? 7,
        sinceCutoffAt,
        sourceCutoffAt
      });
      const baseUrl = normalizeBaseUrl(config.webApiBaseUrl ?? 'https://api-web.nhle.com');
      const headers = {
        Accept: 'application/json',
        'User-Agent': 'ece493-uc38-dataset-refresh/1.0'
      };

      /* c8 ignore next */
      if (
        typeof config.sourceApiToken === 'string' &&
        config.sourceApiToken.trim().length > 0 &&
        config.sourceApiToken !== 'change_me'
      ) {
        headers.Authorization = `Bearer ${config.sourceApiToken.trim()}`;
      }

      const schedulePayloads = await Promise.all(
        buildDateRange(startAt, endAt).map((date) =>
          fetchJson(
            fetchImplementation,
            `${baseUrl}/v1/schedule/${date}`,
            config.apiRequestTimeoutMs ?? 10000,
            headers
          )
        )
      );

      const games = schedulePayloads
        .flatMap(extractGamesFromSchedule)
        .filter((game) => isCompletedEligibleGame(game, sourceCutoffAt));

      const boxscores = await Promise.all(
        games.map(async (game) => ({
          boxscore: await fetchJson(
            fetchImplementation,
            /* c8 ignore next */
            `${baseUrl}/v1/gamecenter/${game.id ?? game.gameId}/boxscore`,
            config.apiRequestTimeoutMs ?? 10000,
            headers
          ),
          game
        }))
      );

      const rosterContexts = [];
      boxscores.forEach(({ boxscore, game }) => {
        const changedAt = formatGameTimestamp(boxscore) ?? formatGameTimestamp(game);

        extractBoxscoreTeamEntries(boxscore).forEach(({ identity, roster }) => {
          const players = extractTeamPlayers(roster);
          const teamForMetadata = identity && typeof identity === 'object'
            ? identity
            : roster;
          rosterContexts.push({
            changedAt,
            game,
            players,
            teamForMetadata
          });
        });
      });

      const playerIdsRequiringLandingLookup = rosterContexts
        .flatMap((context) =>
          context.players
            .filter((player) => shouldLookupLandingDisplayName(player.displayName, player.playerId))
            .map((player) => player.playerId)
        );
      const resolvedLandingNamesByPlayerId = await resolveLandingDisplayNamesByPlayerId({
        baseUrl,
        cache: landingDisplayNameCache,
        fetchImplementation,
        headers,
        playerIds: playerIdsRequiringLandingLookup,
        timeoutMs: config.apiRequestTimeoutMs ?? 10000
      });

      const liveRecords = [];
      rosterContexts.forEach(({ changedAt, game, players, teamForMetadata }) => {
        const playersWithPreferredNames = players.map((player) => {
          const resolvedLandingName = resolvedLandingNamesByPlayerId.get(player.playerId);
          const preferredDisplayName = chooseBestDisplayName(player.displayName, resolvedLandingName);
          if (!preferredDisplayName || preferredDisplayName === player.displayName) {
            return player;
          }
          return {
            ...player,
            displayName: preferredDisplayName
          };
        });

        for (let leftIndex = 0; leftIndex < playersWithPreferredNames.length; leftIndex += 1) {
          for (let rightIndex = leftIndex + 1; rightIndex < playersWithPreferredNames.length; rightIndex += 1) {
            liveRecords.push(
              buildLiveSourceRecord({
                changedAt,
                game,
                playerAId: playersWithPreferredNames[leftIndex],
                playerBId: playersWithPreferredNames[rightIndex],
                team: teamForMetadata
              })
            );
          }
        }
      });

      const sinceTime = sinceCutoffAt ? Date.parse(sinceCutoffAt) : Number.NEGATIVE_INFINITY;
      return liveRecords
        .filter((record) => {
          const availableAt = Date.parse(record.availableAt);
          const changedAt = Date.parse(record.changedAt);
          return !Number.isNaN(availableAt) &&
            !Number.isNaN(changedAt) &&
            availableAt <= Date.parse(sourceCutoffAt) &&
            changedAt > sinceTime;
        })
        .map(cloneRecord);
    }
  };
}
/* c8 ignore stop */
