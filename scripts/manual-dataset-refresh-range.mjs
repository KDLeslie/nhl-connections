#!/usr/bin/env node
/* Purpose: Trigger spec-compliant UC-38 manual dataset refresh runs for an inclusive UTC date range. */

import fs from 'node:fs'
import path from 'node:path'

const TERMINAL_RUN_STATUSES = new Set([
  'published',
  'completed_no_change',
  'failed_fetch',
  'failed_integrity'
])

function printUsage() {
  console.log([
    'Usage:',
    '  node scripts/manual-dataset-refresh-range.mjs --start YYYY-MM-DD --end YYYY-MM-DD [options]',
    '',
    'Required:',
    '  --start <date>      Inclusive UTC start date (YYYY-MM-DD)',
    '  --end <date>        Inclusive UTC end date (YYYY-MM-DD)',
    '',
    'Optional:',
    '  --base-url <url>    Base URL for API calls (default: http://127.0.0.1)',
    '  --env-file <path>   Env file containing DATASET_REFRESH_INTERNAL_CALLER_SECRET',
    '  --poll-ms <ms>      Status poll interval in ms (default: 1000)',
    '  --timeout-ms <ms>   Per-day status wait timeout in ms (default: 120000)',
    '  --help              Show help'
  ].join('\n'))
}

function normalizeBaseUrl(value) {
  return String(value ?? '').trim().replace(/\/+$/u, '')
}

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function parseCliArgs(argv) {
  const options = new Map()
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]
    if (!token.startsWith('--')) {
      continue
    }
    const key = token.slice(2)
    const value = argv[index + 1]?.startsWith('--') ? undefined : argv[index + 1]
    if (value !== undefined) {
      options.set(key, value)
      index += 1
      continue
    }
    options.set(key, true)
  }
  return options
}

function parseUtcDate(dateString, fieldName) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(dateString)) {
    throw new Error(`${fieldName} must use YYYY-MM-DD format.`)
  }
  const parsed = new Date(`${dateString}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${fieldName} must be a valid calendar date.`)
  }
  return parsed
}

function formatDayEndIso(datePart) {
  return `${datePart}T23:59:59.999Z`
}

function* iterateUtcDatePartsInclusive(startDate, endDate) {
  const cursor = new Date(startDate)
  const finish = endDate.getTime()
  while (cursor.getTime() <= finish) {
    yield cursor.toISOString().slice(0, 10)
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
}

function parseEnvFile(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    return {}
  }

  const parsed = {}
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/u)
  lines.forEach((line) => {
    const trimmed = line.trim()
    if (trimmed.length === 0 || trimmed.startsWith('#')) {
      return
    }
    const separatorIndex = trimmed.indexOf('=')
    if (separatorIndex < 0) {
      return
    }
    const key = trimmed.slice(0, separatorIndex).trim()
    const value = trimmed.slice(separatorIndex + 1).trim()
    parsed[key] = value
  })
  return parsed
}

function resolveSecret({ envFilePath }) {
  const envFromFile = parseEnvFile(envFilePath)
  const secret =
    process.env.DATASET_REFRESH_INTERNAL_CALLER_SECRET ??
    envFromFile.DATASET_REFRESH_INTERNAL_CALLER_SECRET

  if (typeof secret !== 'string' || secret.trim().length === 0) {
    throw new Error(
      'DATASET_REFRESH_INTERNAL_CALLER_SECRET is required. Provide it via environment variable or --env-file.'
    )
  }
  return secret.trim()
}

function sleep(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds)
  })
}

async function parseJsonResponse(response) {
  const text = await response.text()
  try {
    return {
      body: JSON.parse(text),
      text
    }
  } catch {
    return {
      body: null,
      text
    }
  }
}

function buildHeaders(secret) {
  return {
    'content-type': 'application/json',
    'x-internal-caller-secret': secret,
    'x-player-role': 'backend_service'
  }
}

async function triggerManualRun({ baseUrl, dayEndIso, secret }) {
  const response = await fetch(`${baseUrl}/api/admin/dataset-refresh/runs`, {
    body: JSON.stringify({
      scheduledStartAt: dayEndIso,
      sourceCutoffAt: dayEndIso,
      triggerType: 'manual_recovery'
    }),
    headers: buildHeaders(secret),
    method: 'POST'
  })

  const parsed = await parseJsonResponse(response)
  return {
    parsed,
    response
  }
}

async function triggerManualRunWithRetry({
  baseUrl,
  dayEndIso,
  maxAttempts = 30,
  pollIntervalMs,
  secret
}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const result = await triggerManualRun({
      baseUrl,
      dayEndIso,
      secret
    })

    const errorCode = result.parsed.body?.errorCode
    if (!(result.response.status === 409 && errorCode === 'dataset_refresh_run_in_progress')) {
      return result
    }

    if (attempt >= maxAttempts) {
      throw new Error(
        `A refresh run stayed in progress after ${maxAttempts} attempts while waiting to start slot ${dayEndIso}.`
      )
    }

    await sleep(pollIntervalMs)
  }

  throw new Error(`Failed to start slot ${dayEndIso}.`)
}

async function readRunStatus({ baseUrl, refreshRunId, secret }) {
  const response = await fetch(`${baseUrl}/api/admin/dataset-refresh/runs/${refreshRunId}`, {
    headers: {
      'x-internal-caller-secret': secret,
      'x-player-role': 'backend_service'
    },
    method: 'GET'
  })
  const parsed = await parseJsonResponse(response)
  if (!response.ok) {
    throw new Error(
      `Failed to read run status for ${refreshRunId} (HTTP ${response.status}): ${parsed.text}`
    )
  }
  return parsed.body
}

async function waitForTerminalStatus({
  baseUrl,
  refreshRunId,
  secret,
  pollIntervalMs,
  timeoutMs
}) {
  const startedAt = Date.now()
  while (Date.now() - startedAt <= timeoutMs) {
    const statusPayload = await readRunStatus({
      baseUrl,
      refreshRunId,
      secret
    })
    const runStatus = statusPayload?.runStatus
    if (TERMINAL_RUN_STATUSES.has(runStatus)) {
      return statusPayload
    }
    await sleep(pollIntervalMs)
  }
  throw new Error(`Timed out waiting for terminal status for run ${refreshRunId}.`)
}

function describeDuplicateResponse({ dayEndIso, parsed }) {
  const errorCode = parsed.body?.errorCode
  if (errorCode === 'dataset_refresh_slot_already_started') {
    return `Duplicate manual slot ${dayEndIso}; skipped.`
  }
  return `Request for slot ${dayEndIso} was rejected with conflict (${errorCode ?? 'unknown_conflict'}).`
}

async function run() {
  const args = parseCliArgs(process.argv.slice(2))
  if (args.has('help')) {
    printUsage()
    return
  }

  const startRaw = String(args.get('start') ?? '').trim()
  const endRaw = String(args.get('end') ?? '').trim()
  if (startRaw.length === 0 || endRaw.length === 0) {
    printUsage()
    throw new Error('--start and --end are required.')
  }

  const startDate = parseUtcDate(startRaw, '--start')
  const endDate = parseUtcDate(endRaw, '--end')
  if (endDate.getTime() < startDate.getTime()) {
    throw new Error('--end must be on or after --start.')
  }

  const envFilePath = args.get('env-file')
    ? path.resolve(String(args.get('env-file')))
    : path.resolve(process.cwd(), 'deploy/production/backend.env')
  const secret = resolveSecret({ envFilePath })
  const baseUrl = normalizeBaseUrl(args.get('base-url') ?? process.env.DATASET_REFRESH_MANUAL_BASE_URL ?? 'http://127.0.0.1')
  const pollIntervalMs = parsePositiveInteger(args.get('poll-ms'), 1000)
  const timeoutMs = parsePositiveInteger(args.get('timeout-ms'), 120000)

  const allDays = [...iterateUtcDatePartsInclusive(startDate, endDate)]
  console.log(`Starting manual ingestion for ${allDays.length} day(s): ${startRaw} -> ${endRaw}`)
  console.log(`Base URL: ${baseUrl}`)
  console.log(`Env file: ${envFilePath}`)

  let successCount = 0
  let duplicateCount = 0
  const failures = []

  for (const datePart of allDays) {
    const dayEndIso = formatDayEndIso(datePart)
    process.stdout.write(`\n[${datePart}] triggering manual refresh slot ${dayEndIso} ... `)

    try {
      const { response, parsed } = await triggerManualRunWithRetry({
        baseUrl,
        dayEndIso,
        pollIntervalMs,
        secret
      })

      if (response.status === 409) {
        duplicateCount += 1
        console.log(describeDuplicateResponse({
          dayEndIso,
          parsed
        }))
        continue
      }

      if (!response.ok || typeof parsed.body?.refreshRunId !== 'string') {
        throw new Error(`Start request failed (HTTP ${response.status}): ${parsed.text}`)
      }

      const refreshRunId = parsed.body.refreshRunId
      console.log(`started ${refreshRunId}`)
      const terminalStatus = await waitForTerminalStatus({
        baseUrl,
        pollIntervalMs,
        refreshRunId,
        secret,
        timeoutMs
      })
      const runStatus = terminalStatus?.runStatus ?? 'unknown'
      const publication = terminalStatus?.publicationSummary?.publicationOutcomeReason ?? 'unknown'
      console.log(`[${datePart}] completed with status=${runStatus}, outcome=${publication}`)

      if (runStatus === 'failed_fetch' || runStatus === 'failed_integrity') {
        failures.push({
          datePart,
          detail: `${runStatus} (${publication})`,
          refreshRunId
        })
        continue
      }

      successCount += 1
    } catch (error) {
      failures.push({
        datePart,
        detail: error instanceof Error ? error.message : String(error),
        refreshRunId: null
      })
      console.log('failed')
      console.error(`  ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  console.log('\nSummary:')
  console.log(`  Successful days: ${successCount}`)
  console.log(`  Duplicate days skipped: ${duplicateCount}`)
  console.log(`  Failed days: ${failures.length}`)

  if (failures.length > 0) {
    failures.forEach((failure) => {
      console.log(`  - ${failure.datePart}: ${failure.detail}`)
    })
    process.exitCode = 1
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
