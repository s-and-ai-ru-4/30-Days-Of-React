import React, { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

export function CounterLab({ initialCount = 0 }) {
  const startValue =
    typeof window !== 'undefined' &&
    window.__LAB__ &&
    typeof window.__LAB__.initialCount === 'number'
      ? window.__LAB__.initialCount
      : initialCount

  const [count, setCount] = useState(startValue)
  const [operations, setOperations] = useState(0)
  const renderCount = useRef(0)
  renderCount.current += 1

  const incrementOnce = () => {
    setCount((prev) => prev + 1)
    setOperations((ops) => ops + 1)
  }

  const incrementTwice = () => {
    setCount((prev) => prev + 1)
    setCount((prev) => prev + 1)
    setOperations((ops) => ops + 2)
  }

  const reset = () => {
    setCount(startValue)
    setOperations((ops) => ops + 1)
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '1.5rem', maxWidth: '600px', margin: '0 auto' }}>
      <header>
        <h1>Day 21 Applied Lab: State-Hook Functional Updates</h1>
        <p>Demonstrating queued functional updates with useState, prop-based reset, and bounded interaction counts.</p>
      </header>

      <section
        aria-label="Counter Controls"
        style={{
          marginTop: '1.5rem',
          padding: '1.25rem',
          border: '1px solid #cbd5e1',
          borderRadius: '8px',
          background: '#f8fafc',
        }}
      >
        <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
          Count: <span data-testid="count-value">{count}</span>
        </div>
        <div style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '1rem' }}>
          Initial prop: <span data-testid="initial-value">{startValue}</span> |{' '}
          Operations: <span data-testid="operation-count">{operations}</span> |{' '}
          Renders: <span data-testid="render-count">{renderCount.current}</span>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={incrementOnce}
            aria-label="Increment +1"
            style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}
          >
            Increment +1
          </button>
          <button
            onClick={incrementTwice}
            aria-label="Queue +2"
            style={{ padding: '0.5rem 1rem', cursor: 'pointer', fontWeight: 600 }}
          >
            Queue +2
          </button>
          <button
            onClick={reset}
            aria-label="Reset"
            style={{ padding: '0.5rem 1rem', cursor: 'pointer', background: '#e2e8f0', border: '1px solid #94a3b8' }}
          >
            Reset
          </button>
        </div>
      </section>
    </main>
  )
}

if (typeof document !== 'undefined') {
  const container = document.getElementById('root')
  if (container) {
    const root = createRoot(container)
    root.render(<CounterLab />)
  }
}
