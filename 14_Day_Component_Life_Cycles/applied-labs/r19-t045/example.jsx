import React from 'react'
import { createRoot } from 'react-dom/client'
import defaultFixtures from './fixtures.json'

export function resolveAdapter(scenario, attemptCount) {
  if (scenario === 'failure') {
    return Promise.reject(new Error('Network error: server unreachable (500)'))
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
  // default / 'success'
  return Promise.resolve({
    status: 200,
    ok: true,
    data: (window.__LAB__ && window.__LAB__.fixture && window.__LAB__.fixture.cats) || defaultFixtures.cats,
  })
}

export class RemoteDataLoader extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      status: 'idle', // 'idle' | 'loading' | 'success' | 'error'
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
    const scenario = (window.__LAB__ && window.__LAB__.scenario) || this.props.scenario || 'success'
    const delay = (window.__LAB__ && window.__LAB__.delay) || 0

    this.setState({ status: 'loading', error: null, attemptCount: nextAttempt })

    setTimeout(async () => {
      try {
        const res = await resolveAdapter(scenario, nextAttempt)
        this.setState({ status: 'success', data: res.data, error: null })
      } catch (err) {
        this.setState({ status: 'error', error: err.message })
      }
    }, delay)
  }

  render() {
    const { status, data, error, attemptCount } = this.state

    return (
      <main style={{ fontFamily: 'sans-serif', padding: '1.5rem', maxWidth: '600px', margin: '0 auto' }}>
        <header>
          <h1>Day 14 Applied Lab: Remote Data Lifecycle</h1>
          <p>Deterministic local fixture lab demonstrating loading, error, and retry states.</p>
          <div data-testid="attempt-count">Attempts: {attemptCount}</div>
        </header>

        {status === 'loading' && (
          <div role="status" aria-live="polite" style={{ padding: '1rem', background: '#e3f2fd', marginTop: '1rem' }}>
            Loading data...
          </div>
        )}

        {status === 'error' && (
          <div role="alert" style={{ padding: '1rem', background: '#ffebee', color: '#c62828', borderRadius: '4px', marginTop: '1rem' }}>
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
          <section aria-label="Loaded Data" data-testid="content" style={{ marginTop: '1rem' }}>
            <h2>Cat Breeds</h2>
            <ul role="list" aria-label="Breeds" style={{ listStyle: 'none', padding: 0 }}>
              {data.map((item) => (
                <li key={item.id} style={{ padding: '0.75rem', borderBottom: '1px solid #e0e0e0' }}>
                  <strong>{item.name}</strong> &mdash; <span>{item.origin}</span>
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
