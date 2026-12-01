/**
 * Deterministic local fixtures for the R19-T035 useToggle lab.
 * Injecting clock and storage removes wall-clock and browser localStorage drift
 * so two isolated runs produce identical outputs.
 */

export const PANEL_FIXTURES = [
  {
    id: 'panel-a',
    title: 'Panel A: Live Alerts',
    storageKey: 'toggle:panel-a',
    initialValue: false,
  },
  {
    id: 'panel-b',
    title: 'Panel B: Auto Sync',
    storageKey: 'toggle:panel-b',
    initialValue: true,
  },
]

export function createDeterministicClock(
  startEpochMs = 1700000000000,
  stepMs = 1000
) {
  let ticks = 0
  return {
    now() {
      const current = startEpochMs + ticks * stepMs
      ticks += 1
      return current
    },
    peek() {
      return startEpochMs + ticks * stepMs
    },
  }
}

export function createMemoryStorage(initialEntries = {}) {
  const store = new Map(Object.entries(initialEntries))
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(key, String(value))
    },
    snapshot() {
      return Object.fromEntries(
        Array.from(store.entries()).sort(([a], [b]) => a.localeCompare(b))
      )
    },
  }
}

export function createToggleFixtureEnv() {
  return {
    clock: createDeterministicClock(),
    storage: createMemoryStorage(),
  }
}
