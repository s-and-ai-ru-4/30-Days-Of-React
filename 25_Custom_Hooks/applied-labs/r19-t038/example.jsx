import React, { useCallback, useState } from 'react'
import { parseExplicitToggleInput } from './toggleContract.js'

/**
 * Reusable custom hook with a stable interface and error/recovery state.
 * Calling setValue with an invalid non-boolean surfaces an error without
 * mutating `value`, and the next valid call clears the error.
 */
export function useToggle(initialValue = false) {
  const defaultBool = Boolean(initialValue)
  const [value, setInternalValue] = useState(defaultBool)
  const [error, setError] = useState(null)

  const toggle = useCallback(() => {
    setError(null)
    setInternalValue((prev) => !prev)
  }, [])

  const setTrue = useCallback(() => {
    setError(null)
    setInternalValue(true)
  }, [])

  const setFalse = useCallback(() => {
    setError(null)
    setInternalValue(false)
  }, [])

  const setValue = useCallback((nextValue) => {
    if (typeof nextValue !== 'boolean') {
      setError('Invalid toggle value: expected a boolean.')
      return false
    }
    setError(null)
    setInternalValue(nextValue)
    return true
  }, [])

  const reset = useCallback(() => {
    setError(null)
    setInternalValue(defaultBool)
  }, [defaultBool])

  const applyRawInput = useCallback((rawInput) => {
    const parsed = parseExplicitToggleInput(rawInput)
    if (!parsed.ok) {
      setError(parsed.error)
      return false
    }
    setError(null)
    setInternalValue(parsed.value)
    return true
  }, [])

  return {
    value,
    error,
    toggle,
    setTrue,
    setFalse,
    setValue,
    reset,
    applyRawInput,
  }
}

function IndependentTogglePanel({ panelId, title, initialValue }) {
  const {
    value,
    error,
    toggle,
    setTrue,
    setFalse,
    reset,
    applyRawInput,
  } = useToggle(initialValue)
  const [explicitInput, setExplicitInput] = useState('')

  const handleApplyExplicit = (event) => {
    event.preventDefault()
    const applied = applyRawInput(explicitInput)
    if (applied) {
      setExplicitInput('')
    }
  }

  return (
    <section
      data-testid={panelId}
      style={{
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        padding: '14px',
        marginBottom: '12px',
        backgroundColor: value ? '#f0fdf4' : '#f8fafc',
      }}
    >
      <h2 style={{ margin: '0 0 8px', fontSize: '1.05rem' }}>{title}</h2>
      <p data-testid={`${panelId}-state`} style={{ margin: '0 0 10px' }}>
        Status: <strong>{value ? 'ON' : 'OFF'}</strong>
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '10px',
        }}
      >
        <button type="button" aria-pressed={value} onClick={toggle}>
          Toggle
        </button>
        <button type="button" onClick={setTrue}>
          Set ON
        </button>
        <button type="button" onClick={setFalse}>
          Set OFF
        </button>
        <button type="button" onClick={reset}>
          Reset
        </button>
      </div>

      <form
        onSubmit={handleApplyExplicit}
        noValidate
        style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
      >
        <label htmlFor={`${panelId}-explicit-input`}>Explicit value:</label>
        <input
          id={`${panelId}-explicit-input`}
          type="text"
          value={explicitInput}
          placeholder="true or false"
          onChange={(e) => setExplicitInput(e.target.value)}
          style={{ padding: '4px 8px', width: '130px' }}
        />
        <button type="submit">Apply</button>
      </form>

      {error && (
        <p
          role="alert"
          data-testid={`${panelId}-error`}
          style={{ color: '#b91c1c', margin: '8px 0 0', fontSize: '0.9rem' }}
        >
          {error}
        </p>
      )}
    </section>
  )
}

export default function CustomHookFailureRecoveryLab() {
  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: '560px',
        margin: '32px auto',
        padding: '0 16px',
      }}
    >
      <h1>useToggle Failure & Recovery Lab</h1>
      <p style={{ color: '#475569' }}>
        Two independent panels share <code>useToggle</code>. Invalid or empty
        explicit commands surface an inline error without corrupting state or
        affecting the sibling panel, and the next valid command recovers in the
        same session.
      </p>

      <IndependentTogglePanel
        panelId="panel-a"
        title="Panel A: Feature Gate"
        initialValue={false}
      />
      <IndependentTogglePanel
        panelId="panel-b"
        title="Panel B: Audit Stream"
        initialValue={true}
      />
    </main>
  )
}
