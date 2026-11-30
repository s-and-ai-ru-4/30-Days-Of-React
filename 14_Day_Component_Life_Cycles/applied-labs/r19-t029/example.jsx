import React, { useState } from 'react'

const rows = Array.from({ length: 25 }, (_, index) => ({ id: index + 1, name: `Local item ${index + 1}` }))

// The adapter is injected so the example and its checks never call a live API.
export function makeFixtureAdapter() {
  let retryCalls = 0
  return async (scenario, size) => {
    if (scenario === 'error') throw new Error('Fixture request failed')
    if (scenario === 'retry' && retryCalls++ === 0) throw new Error('Fixture request failed once')
    return rows.slice(0, size)
  }
}

export function RemoteDataExample({ fetchAdapter = makeFixtureAdapter() }) {
  const [scenario, setScenario] = useState('success')
  const [size, setSize] = useState(1)
  const [state, setState] = useState({ status: 'idle', items: [] })

  async function load() {
    setState({ status: 'loading', items: [] })
    try {
      const items = await fetchAdapter(scenario, size)
      setState({ status: 'success', items })
    } catch {
      setState({ status: 'error', items: [] })
    }
  }

  return <main>
    <h1>Remote data states</h1>
    <label htmlFor="scenario">Fixture</label>
    <select id="scenario" value={scenario} onChange={event => { setScenario(event.target.value); setState({ status: 'idle', items: [] }) }}>
      <option value="success">200 success</option><option value="error">Rejected request</option><option value="retry">Retry succeeds</option>
    </select>
    <label htmlFor="size">Input size</label>
    <select id="size" value={size} onChange={event => setSize(Number(event.target.value))}>
      <option value="1">1 item</option><option value="10">10 items</option><option value="25">25 items</option>
    </select>
    <button onClick={load}>Load data</button>
    {state.status === 'loading' && <p role="status">Loading…</p>}
    {state.status === 'error' && <div role="alert"><p>Could not load items.</p><button onClick={load}>Retry</button></div>}
    {state.status === 'success' && <section aria-label="Results">
      <p role="status">Loaded {state.items.length} items; operations: {state.items.length}</p>
      <ul>{state.items.map(item => <li key={item.id}>{item.name}</li>)}</ul>
    </section>}
  </main>
}
