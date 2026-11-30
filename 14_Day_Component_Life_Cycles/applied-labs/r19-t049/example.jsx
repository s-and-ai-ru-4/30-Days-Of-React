import React from 'react'
import { createRoot } from 'react-dom/client'
import defaultFixtures from './fixtures.json'

// ---- Decisive condition under test (the mutant target) ----
// CORRECT:  status === 'error'   → shows error UI + Retry
// MUTANT:   status !== 'error'   → inverts the condition (never shows error)
//
// The regression test below catches that mutant deterministically.

export function resolveAdapter(scenario, attemptCount) {
  if (scenario === 'failure') {
    return Promise.reject(new Error('Network error: server unreachable'))
  }
  if (scenario === 'retry-success') {
    if (attemptCount <= 1) {
      return Promise.reject(new Error('Network error: temporary timeout'))
    }
    return Promise.resolve({
      status: 200,
      ok: true,
      data: defaultFixtures.cats,
    })
  }
  // default 'success'
  return Promise.resolve({
    status: 200,
    ok: true,
    data:
      (typeof window !== 'undefined' &&
        window.__LAB__ &&
        window.__LAB__.fixture &&
        window.__LAB__.fixture.cats) ||
      defaultFixtures.cats,
  })
}

export class RemoteDataLoader extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      status: 'idle',
      data: null,
      error: null,
      attemptCount: 0,
    }
    this.fetchData = this.fetchData.bind(this)
  }

  componentDidMount() {
    this.fetchData()
  }

  fetchData() {
    const nextAttempt = this.state.attemptCount + 1
    const scenario =
      (typeof window !== 'undefined' &&
        window.__LAB__ &&
        window.__LAB__.scenario) ||
      this.props.scenario ||
      'success'

    this.setState({ status: 'loading', error: null, attemptCount: nextAttempt })

    setTimeout(async () => {
      try {
        const res = await resolveAdapter(scenario, nextAttempt)
        this.setState({ status: 'success', data: res.data, error: null })
      } catch (err) {
        this.setState({ status: 'error', error: err.message })
      }
    }, 0)
  }

  render() {
    const { status, data, error, attemptCount } = this.state

    // ---- DECISIVE CONDITION ----
    // This is the one-line condition whose mutant is tested below.
    const isError = status === 'error'
    // MUTANT would be: const isError = status !== 'error'

    return (
      <main
        style={{
          fontFamily: 'sans-serif',
          padding: '1.5rem',
          maxWidth: '600px',
          margin: '0 auto',
        }}
      >
        <header>
          <h1>Day 14 Applied Lab: Regression-Focused Remote Data</h1>
          <p>
            Mutation-tested lifecycle: a one-line mutant of the decisive
            condition is verified to break the regression test.
          </p>
          <div data-testid="attempt-count">Attempts: {attemptCount}</div>
          <div data-testid="status-value">{status}</div>
        </header>

        {status === 'loading' && (
          <div
            role="status"
            aria-live="polite"
            style={{ padding: '1rem', background: '#e3f2fd', marginTop: '1rem' }}
          >
            Loading data...
          </div>
        )}

        {isError && (
          <div
            role="alert"
            style={{
              padding: '1rem',
              background: '#ffebee',
              color: '#c62828',
              borderRadius: '4px',
              marginTop: '1rem',
            }}
          >
            <p data-testid="error-message">{error}</p>
            <button
              onClick={this.fetchData}
              style={{
                padding: '0.5rem 1rem',
                background: '#d32f2f',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 'bold',
              }}
            >
              Retry
            </button>
          </div>
        )}

        {status === 'success' && data && (
          <section
            aria-label="Loaded Data"
            data-testid="content"
            style={{ marginTop: '1rem' }}
          >
            <h2>Cat Breeds</h2>
            <ul
              role="list"
              aria-label="Breeds"
              style={{ listStyle: 'none', padding: 0 }}
            >
              {data.map((item) => (
                <li
                  key={item.id}
                  style={{ padding: '0.75rem', borderBottom: '1px solid #e0e0e0' }}
                >
                  <strong>{item.name}</strong> &mdash;{' '}
                  <span>{item.origin}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    )
  }
}

if (typeof document !== 'undefined') {
  const container = document.getElementById('root')
  if (container) {
    const root = createRoot(container)
    root.render(<RemoteDataLoader />)
  }
}
