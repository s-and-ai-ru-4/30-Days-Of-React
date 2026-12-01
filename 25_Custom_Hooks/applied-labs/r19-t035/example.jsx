import React, { useCallback, useRef, useState } from 'react'
import { PANEL_FIXTURES, createToggleFixtureEnv } from './fixtures.js'

/**
 * Custom hook with a stable interface and injectable time/storage dependencies.
 * @param {boolean} initialValue
 * @param {{ storageKey?: string, storage?: { getItem: Function, setItem: Function }, now?: () => number }} options
 */
export function useToggle(initialValue = false, options = {}) {
  const defaultBool = Boolean(initialValue)
  const { storageKey, storage, now = () => Date.now() } = options

  const readInitial = () => {
    if (storage && storageKey) {
      const raw = storage.getItem(storageKey)
      if (raw === 'true') return true
      if (raw === 'false') return false
    }
    return defaultBool
  }

  const [value, setInternalValue] = useState(readInitial)
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() =>
    storage && storageKey && storage.getItem(storageKey) !== null ? now() : 0
  )

  const persist = useCallback(
    (nextValue) => {
      const timestamp = now()
      if (storage && storageKey) {
        storage.setItem(storageKey, String(nextValue))
      }
      setLastUpdatedAt(timestamp)
    },
    [storage, storageKey, now]
  )

  const toggle = useCallback(() => {
    setInternalValue((prev) => {
      const next = !prev
      persist(next)
      return next
    })
  }, [persist])

  const setTrue = useCallback(() => {
    setInternalValue(true)
    persist(true)
  }, [persist])

  const setFalse = useCallback(() => {
    setInternalValue(false)
    persist(false)
  }, [persist])

  const setValue = useCallback(
    (nextValue) => {
      const coerced = Boolean(nextValue)
      setInternalValue(coerced)
      persist(coerced)
    },
    [persist]
  )

  const reset = useCallback(() => {
    setInternalValue(defaultBool)
    persist(defaultBool)
  }, [defaultBool, persist])

  return {
    value,
    toggle,
    setTrue,
    setFalse,
    setValue,
    reset,
    lastUpdatedAt,
  }
}

function TogglePanel({ fixture, env, onMutation }) {
  const toggleState = useToggle(fixture.initialValue, {
    storageKey: fixture.storageKey,
    storage: env.storage,
    now: env.clock.now,
  })

  const runAction = (actionFn) => {
    actionFn()
    onMutation()
  }

  return (
    <section
      data-testid={fixture.id}
      style={{
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        padding: '14px',
        marginBottom: '12px',
        backgroundColor: toggleState.value ? '#f0fdf4' : '#f8fafc',
      }}
    >
      <h2 style={{ margin: '0 0 8px', fontSize: '1.05rem' }}>{fixture.title}</h2>
      <p data-testid={`${fixture.id}-state`} style={{ margin: '0 0 6px' }}>
        Status: <strong>{toggleState.value ? 'ON' : 'OFF'}</strong>
      </p>
      <p
        data-testid={`${fixture.id}-timestamp`}
        style={{ margin: '0 0 10px', color: '#475569', fontSize: '0.9rem' }}
      >
        Last transition tick: <code>{toggleState.lastUpdatedAt}</code>
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <button
          type="button"
          aria-pressed={toggleState.value}
          onClick={() => runAction(toggleState.toggle)}
        >
          Toggle
        </button>
        <button type="button" onClick={() => runAction(toggleState.setTrue)}>
          Set ON
        </button>
        <button type="button" onClick={() => runAction(toggleState.setFalse)}>
          Set OFF
        </button>
        <button type="button" onClick={() => runAction(toggleState.reset)}>
          Reset
        </button>
      </div>
    </section>
  )
}

function IsolatedPanelsRun({ envFactory }) {
  const envRef = useRef(null)
  if (envRef.current === null) {
    envRef.current = envFactory()
  }
  const [, setRevision] = useState(0)
  const triggerSync = () => setRevision((count) => count + 1)

  const snapshot = envRef.current.storage.snapshot()

  return (
    <>
      {PANEL_FIXTURES.map((fixture) => (
        <TogglePanel
          key={fixture.id}
          fixture={fixture}
          env={envRef.current}
          onMutation={triggerSync}
        />
      ))}

      <section
        style={{
          padding: '12px',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#f8fafc',
        }}
      >
        <h3 style={{ margin: '0 0 6px', fontSize: '0.95rem' }}>
          Injected Storage Snapshot
        </h3>
        <pre data-testid="storage-snapshot" style={{ margin: 0 }}>
          {JSON.stringify(snapshot, null, 2)}
        </pre>
      </section>
    </>
  )
}

export default function CustomHookDeterministicLab({
  envFactory = createToggleFixtureEnv,
}) {
  const [runId, setRunId] = useState(1)

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: '540px',
        margin: '32px auto',
        padding: '0 16px',
      }}
    >
      <h1>useToggle Deterministic Fixture Lab</h1>
      <p style={{ color: '#475569' }}>
        Each panel calls <code>useToggle</code> independently with injected
        in-memory storage and a deterministic clock. Starting a new isolated run
        resets both fixtures cleanly.
      </p>

      <div style={{ marginBottom: '14px' }}>
        <span data-testid="run-id" style={{ marginRight: '12px' }}>
          Run #{runId}
        </span>
        <button type="button" onClick={() => setRunId((id) => id + 1)}>
          Start Fresh Isolated Run
        </button>
      </div>

      <IsolatedPanelsRun key={runId} envFactory={envFactory} />
    </main>
  )
}
