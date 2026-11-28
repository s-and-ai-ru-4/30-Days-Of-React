// Day 13 applied lab R19-T052: an uncontrolled lookup form that never shows a stale answer.
import React, { Component } from 'react'
import { createRoot } from 'react-dom/client'

// Local fixture data. Nothing in this lab talks to a real API.
export const USERS = {
  ada: { id: 'ada', name: 'Ada Lovelace', country: 'United Kingdom' },
  bob: { id: 'bob', name: 'Bob Kahn', country: 'United States' },
}

// Default fetcher: answers from the fixture after an injected delay per id.
export function createDelayedFetcher(users, delays = {}) {
  return (id) =>
    new Promise((resolve) => {
      setTimeout(() => resolve(users[id] ?? null), delays[id] ?? 0)
    })
}

// Manual fetcher for tests: each request waits until the test resolves it, in any order.
export function createManualFetcher(users) {
  const pending = []
  const fetchUser = (id) =>
    new Promise((resolve) => {
      pending.push({ id, resolve: () => resolve(users[id] ?? null) })
    })
  return { fetchUser, pending }
}

// Ids are letters only. Returns an error message, or null when the id may be requested.
export function validateId(id) {
  if (id === '') return 'Enter a user id.'
  if (!/^[a-z]+$/.test(id)) return 'User ids use letters only.'
  return null
}

export class UserLookup extends Component {
  idInput = React.createRef()
  latestRequest = 0
  mounted = false
  state = { status: 'idle', user: null, message: 'Search for a user id.' }

  componentDidMount() {
    this.mounted = true
  }

  componentWillUnmount() {
    // Anything still in flight resolves into a component that no longer exists.
    this.mounted = false
  }

  handleSubmit = (e) => {
    e.preventDefault()
    const { fetchUser, onEvent } = this.props
    const id = this.idInput.current.value.trim().toLowerCase()

    // Every submit, valid or not, becomes the latest request. A rejected submit therefore
    // also retires whatever was in flight: the screen answers the last thing the user asked.
    const request = ++this.latestRequest

    const problem = validateId(id)
    if (problem) {
      onEvent({ type: 'rejected', input: id, request })
      this.setState({ status: 'invalid', user: null, message: problem })
      return
    }

    onEvent({ type: 'request', id, request })
    this.setState({ status: 'loading', user: null, message: `Loading "${id}"...` })

    fetchUser(id).then((user) => {
      // The boundary: a response is applied only if it belongs to the latest request
      // and the component is still mounted. Equal request numbers apply; anything older is dropped.
      if (!this.mounted || request !== this.latestRequest) {
        onEvent({ type: 'ignored', id, request, reason: this.mounted ? 'superseded' : 'unmounted' })
        return
      }
      onEvent({ type: 'applied', id, request })
      if (user) this.setState({ status: 'found', user, message: `${user.name} (${user.country})` })
      else this.setState({ status: 'missing', user: null, message: `No user found for "${id}".` })
    })
  }

  render() {
    return (
      <form onSubmit={this.handleSubmit}>
        <label htmlFor='userId'>User id: </label>
        <input type='text' id='userId' name='userId' placeholder='ada' ref={this.idInput} />
        <button type='submit'>Look up</button>
        <p role='status' data-status={this.state.status}>
          {this.state.message}
        </p>
      </form>
    )
  }
}

export class App extends Component {
  state = { showLookup: true }

  toggle = () => this.setState((prev) => ({ showLookup: !prev.showLookup }))

  render() {
    return (
      <div className='App'>
        <h1>User lookup</h1>
        <label>
          <input type='checkbox' checked={this.state.showLookup} onChange={this.toggle} /> Show lookup
        </label>
        {this.state.showLookup && <UserLookup fetchUser={this.props.fetchUser} onEvent={this.props.onEvent} />}
      </div>
    )
  }
}

const rootElement = typeof document !== 'undefined' && document.getElementById('root')
if (rootElement) {
  const options = window.__LAB__ || {}
  const events = (window.__labEvents = [])
  let fetchUser
  if (options.manual) {
    const manual = createManualFetcher(USERS)
    fetchUser = manual.fetchUser
    window.__labRequests = () => manual.pending.map((p) => p.id)
    window.__labResolve = (index) => manual.pending[index].resolve()
  } else {
    fetchUser = createDelayedFetcher(USERS, options.delays)
  }
  createRoot(rootElement).render(<App fetchUser={fetchUser} onEvent={(event) => events.push(event)} />)
}
