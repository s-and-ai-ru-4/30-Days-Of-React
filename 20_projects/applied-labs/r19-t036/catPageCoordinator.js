/**
 * Extracted responsibility: stale-safe paginated cat-gallery loader & local fixtures.
 *
 * Refactoring note:
 * Initially, page fetch sequencing, simulated retry failures, and stale-response
 * guards lived inline inside the React gallery component. Extracting
 * `createStaleSafePageLoader` isolates request-ordering and retry behavior from
 * UI rendering while preserving the exact behavioral contract.
 */

function makeCatSvg(label, bg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><rect width="120" height="80" rx="8" fill="${bg}"/><text x="60" y="45" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle" fill="#0f172a">${label}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const CAT_BREED_PAGES = {
  1: [
    {
      id: 'abys',
      name: 'Abyssinian',
      origin: 'Egypt',
      temperament: 'Active, Energetic',
      imageUrl: makeCatSvg('Abyssinian', '#fde68a'),
    },
    {
      id: 'aege',
      name: 'Aegean',
      origin: 'Greece',
      temperament: 'Affectionate, Social',
      imageUrl: makeCatSvg('Aegean', '#bfdbfe'),
    },
  ],
  2: [
    {
      id: 'beng',
      name: 'Bengal',
      origin: 'United States',
      temperament: 'Alert, Agile',
      imageUrl: makeCatSvg('Bengal', '#fecaca'),
    },
    {
      id: 'birm',
      name: 'Birman',
      origin: 'France',
      temperament: 'Affectionate, Gentle',
      imageUrl: makeCatSvg('Birman', '#ddd6fe'),
    },
  ],
  3: [
    {
      id: 'char',
      name: 'Chartreux',
      origin: 'France',
      temperament: 'Loyal, Quiet',
      imageUrl: makeCatSvg('Chartreux', '#bbf7d0'),
    },
    {
      id: 'crex',
      name: 'Cornish Rex',
      origin: 'United Kingdom',
      temperament: 'Curious, Playful',
      imageUrl: makeCatSvg('Cornish Rex', '#fed7aa'),
    },
  ],
}

export const TOTAL_PAGES = Object.keys(CAT_BREED_PAGES).length

/**
 * Deterministic local fixture source.
 * - Page 2 fails on its first request in default mode, then succeeds on retry.
 * - When `slowPageTwo` is enabled, Page 2 resolves slowly (450ms) so fast Page 3
 *   (20ms) finishes first, exercising stale-response protection.
 */
export function createFixtureCatSource(options = {}) {
  const {
    failPageTwoFirstAttempt = true,
    slowPageTwoDelayMs = 450,
    normalDelayMs = 20,
  } = options

  let pageTwoAttempts = 0
  let slowPageTwoEnabled = false

  return {
    setSlowPageTwo(enabled) {
      slowPageTwoEnabled = Boolean(enabled)
    },
    resetAttempts() {
      pageTwoAttempts = 0
    },
    async fetchPage(pageNumber) {
      const records = CAT_BREED_PAGES[pageNumber]
      if (!records) {
        throw new Error(`Unknown fixture page: ${pageNumber}`)
      }

      if (pageNumber === 2) {
        pageTwoAttempts += 1
        if (slowPageTwoEnabled) {
          await new Promise((resolve) => setTimeout(resolve, slowPageTwoDelayMs))
          return records
        }
        await new Promise((resolve) => setTimeout(resolve, normalDelayMs))
        if (failPageTwoFirstAttempt && pageTwoAttempts === 1) {
          throw new Error('Fixture network error on Page 2 (attempt 1)')
        }
        return records
      }

      await new Promise((resolve) => setTimeout(resolve, normalDelayMs))
      return records
    },
  }
}

/**
 * Coordinates page loads so:
 * 1. Changing page replaces the previous records cleanly.
 * 2. A failed page exposes an explicit error and can be retried.
 * 3. Only the latest issued requestId may commit to state; stale responses are ignored.
 */
export function createStaleSafePageLoader(fetchPage, onStateChange) {
  let latestRequestId = 0
  let state = {
    page: 1,
    status: 'idle',
    records: [],
    error: null,
    staleDiscardedCount: 0,
  }

  const emit = (patch) => {
    state = { ...state, ...patch }
    if (typeof onStateChange === 'function') {
      onStateChange(state)
    }
    return state
  }

  const loadPage = async (pageNumber) => {
    latestRequestId += 1
    const requestId = latestRequestId

    emit({
      page: pageNumber,
      status: 'loading',
      records: [],
      error: null,
    })

    try {
      const records = await fetchPage(pageNumber)
      if (requestId !== latestRequestId) {
        emit({ staleDiscardedCount: state.staleDiscardedCount + 1 })
        return { stale: true, state }
      }
      return {
        stale: false,
        state: emit({
          page: pageNumber,
          status: 'success',
          records,
          error: null,
        }),
      }
    } catch (err) {
      if (requestId !== latestRequestId) {
        emit({ staleDiscardedCount: state.staleDiscardedCount + 1 })
        return { stale: true, state }
      }
      return {
        stale: false,
        state: emit({
          page: pageNumber,
          status: 'error',
          records: [],
          error: err instanceof Error ? err.message : String(err),
        }),
      }
    }
  }

  const retry = () => loadPage(state.page)
  const getState = () => state

  return { loadPage, retry, getState }
}
