// Day 22 applied lab R19-T054: a form-driven feed that subscribes with useEffect and cleans up.
import React, { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

export const CHANNELS = ['news', 'sports']

// A tiny event source. It can report exactly which listeners are attached,
// which is what lets the check test the cleanup instead of trusting it.
export function createEventSource() {
  const listeners = new Map()
  return {
    subscribe(channel, listener) {
      if (!listeners.has(channel)) listeners.set(channel, new Set())
      listeners.get(channel).add(listener)
      return () => {
        listeners.get(channel).delete(listener)
      }
    },
    emit(channel, message) {
      for (const listener of listeners.get(channel) || []) listener(message)
    },
    activeListeners() {
      const counts = {}
      for (const [channel, set] of listeners) if (set.size > 0) counts[channel] = set.size
      return counts
    },
  }
}

// Invariant: while the feed is mounted the source has exactly one listener, on the
// selected channel, and the list shows only messages sent on that channel since it
// was selected. When the feed is unmounted the source has zero listeners.
export function ChannelFeed({ source, channel }) {
  const [messages, setMessages] = useState([])

  useEffect(() => {
    setMessages([])
    const unsubscribe = source.subscribe(channel, (message) => {
      setMessages((prev) => [...prev, message])
    })
    // Runs before the next subscription when `channel` changes, and on unmount.
    return unsubscribe
  }, [source, channel])

  return (
    <section aria-label='Feed'>
      <h2>#{channel}</h2>
      {messages.length === 0 ? (
        <p>No messages yet.</p>
      ) : (
        <ul data-testid='messages'>
          {messages.map((message, i) => (
            <li key={i}>{message}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function App({ source }) {
  const [channel, setChannel] = useState(CHANNELS[0])
  const [showFeed, setShowFeed] = useState(true)
  const [draft, setDraft] = useState('')

  const handleSend = (e) => {
    e.preventDefault()
    if (draft.trim() === '') return
    source.emit(channel, draft.trim())
    setDraft('')
  }

  return (
    <div className='App'>
      <h1>Channel feed</h1>
      <form onSubmit={handleSend}>
        <label htmlFor='channel'>Channel: </label>
        <select id='channel' name='channel' value={channel} onChange={(e) => setChannel(e.target.value)}>
          {CHANNELS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <label>
          <input type='checkbox' checked={showFeed} onChange={(e) => setShowFeed(e.target.checked)} /> Show feed
        </label>
        <label htmlFor='draft'>Message: </label>
        <input id='draft' name='draft' value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button type='submit'>Send</button>
      </form>
      {showFeed && <ChannelFeed source={source} channel={channel} />}
    </div>
  )
}

const rootElement = typeof document !== 'undefined' && document.getElementById('root')
if (rootElement) {
  const source = (window.__labSource = createEventSource())
  // StrictMode mounts, unmounts and remounts effects in development, so a missing
  // cleanup shows up as a second listener straight away.
  createRoot(rootElement).render(
    <StrictMode>
      <App source={source} />
    </StrictMode>,
  )
}
