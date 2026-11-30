import React, { useState } from 'react'

const STATUSES = {
  pending: { label: 'Pending', tone: 'pending' },
  success: { label: 'Success', tone: 'success' },
  error: { label: 'Error', tone: 'error' },
}

export function StatusBadge({ status }) {
  const knownStatus = typeof status === 'string' ? STATUSES[status] : undefined
  const badge = knownStatus || { label: 'Unknown status', tone: 'unknown' }

  return (
    <span className={`badge badge--${badge.tone}`} role="status" data-testid="status-badge" data-tone={badge.tone}>
      {badge.label}
    </span>
  )
}

export default function App() {
  const [status, setStatus] = useState('pending')

  return (
    <main>
      <h1>Reusable status badge</h1>
      <p>Known statuses have one shared badge style and label.</p>
      <ul aria-label="Known status badges">
        {Object.keys(STATUSES).map((value) => (
          <li key={value}>
            <code>{value}</code> <StatusBadge status={value} />
          </li>
        ))}
      </ul>
      <label htmlFor="status-input">Try a status value</label>
      <input id="status-input" value={status} onChange={(event) => setStatus(event.target.value)} />
      <StatusBadge status={status} />
      <p id="boundary-note">Boundary: only the exact lowercase strings pending, success, and error are recognized. Empty, padded, differently cased, and unknown values use the fallback.</p>
    </main>
  )
}
