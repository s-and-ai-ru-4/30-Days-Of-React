import React, { useState } from 'react'

const resultItems = ['Component reuse', 'Conditional rendering']
const suppliedStates = ['loading', 'empty', 'success', 'error']

export function StateView({ state }) {
  switch (state) {
    case 'loading':
      return <section data-view="loading"><p role="status">Loading results.</p></section>
    case 'empty':
      return <section data-view="empty"><p role="status">No results.</p></section>
    case 'success':
      return <section data-view="success"><ul aria-label="Results">{resultItems.map((item) => <li key={item}>{item}</li>)}</ul></section>
    case 'error':
      return <section data-view="error"><p role="alert">Could not load results.</p></section>
    default:
      return <section data-view="unknown"><p role="status">Unknown state.</p></section>
  }
}

export default function App() {
  const [state, setState] = useState('loading')

  return (
    <main>
      <h1>Conditional result views</h1>
      <label htmlFor="view-state">Choose a state</label>
      <select id="view-state" value={state} onChange={(event) => setState(event.target.value)}>
        {suppliedStates.map((value) => <option key={value} value={value}>{value}</option>)}
      </select>
      <StateView state={state} />

      <h2>Expected result reference</h2>
      <table aria-label="Expected result reference">
        <thead><tr><th>State</th><th>View</th><th>Expected output</th></tr></thead>
        <tbody>
          <tr><td>loading</td><td>message</td><td>Loading results.</td></tr>
          <tr><td>empty</td><td>message</td><td>No results.</td></tr>
          <tr><td>success</td><td>result list</td><td>Component reuse; Conditional rendering</td></tr>
          <tr><td>error</td><td>message</td><td>Could not load results.</td></tr>
        </tbody>
      </table>
    </main>
  )
}
