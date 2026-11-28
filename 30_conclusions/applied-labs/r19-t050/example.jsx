// Day 30 applied lab R19-T050: a fixture-backed task board with add, complete and filter.
import React, { useId, useReducer, useState } from 'react'
import { createRoot } from 'react-dom/client'
import defaultFixture from './fixtures.json'

export const FILTERS = ['All', 'Active', 'Completed']

export const matchesFilter = (task, filter) =>
  filter === 'All' || (filter === 'Completed' ? task.completed : !task.completed)

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// All changes go through one reducer, so every action also says what to announce.
export function boardReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const title = action.title.trim()
      if (title === '') return { ...state, error: 'Task title cannot be empty.' }
      const id = state.tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1
      return { ...state, tasks: [...state.tasks, { id, title, completed: false }], error: null, announcement: `Added "${title}".` }
    }
    case 'toggle': {
      const tasks = state.tasks.map((t) => (t.id === action.id ? { ...t, completed: !t.completed } : t))
      const task = tasks.find((t) => t.id === action.id)
      return { ...state, tasks, announcement: `${task.completed ? 'Completed' : 'Reopened'} "${task.title}".` }
    }
    case 'filter': {
      const shown = state.tasks.filter((t) => matchesFilter(t, action.filter)).length
      const label = action.filter === 'All' ? '' : `${action.filter.toLowerCase()} `
      return { ...state, filter: action.filter, announcement: `Showing ${plural(shown, `${label}task`)}.` }
    }
    default:
      return state
  }
}

export function TaskBoard({ initialTasks }) {
  const [state, dispatch] = useReducer(boardReducer, {
    tasks: initialTasks,
    filter: 'All',
    error: null,
    announcement: '',
  })
  const [draft, setDraft] = useState('')
  const inputId = useId()
  const errorId = useId()

  const handleSubmit = (e) => {
    e.preventDefault()
    dispatch({ type: 'add', title: draft })
    if (draft.trim() !== '') setDraft('')
  }

  const visible = state.tasks.filter((t) => matchesFilter(t, state.filter))
  const done = state.tasks.filter((t) => t.completed).length

  return (
    <div className='App'>
      <h1>Task board</h1>
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor={inputId}>New task</label>
        <input
          id={inputId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-invalid={state.error ? 'true' : 'false'}
          aria-describedby={state.error ? errorId : undefined}
        />
        <button type='submit'>Add task</button>
        {state.error && (
          <p id={errorId} role='alert'>
            {state.error}
          </p>
        )}
      </form>

      <div role='group' aria-label='Filter tasks'>
        {FILTERS.map((filter) => (
          <button
            key={filter}
            type='button'
            aria-pressed={state.filter === filter}
            onClick={() => dispatch({ type: 'filter', filter })}
          >
            {filter}
          </button>
        ))}
      </div>

      <p data-testid='summary'>
        {plural(state.tasks.length, 'task')}, {done} completed
      </p>
      <ul aria-label='Tasks'>
        {visible.map((task) => (
          <li key={task.id}>
            <label>
              <input type='checkbox' checked={task.completed} onChange={() => dispatch({ type: 'toggle', id: task.id })} />{' '}
              {task.title}
            </label>
          </li>
        ))}
      </ul>
      <p role='status'>{state.announcement}</p>
    </div>
  )
}

const rootElement = typeof document !== 'undefined' && document.getElementById('root')
if (rootElement) {
  const options = window.__LAB__ || {}
  const fixture = options.fixture || defaultFixture
  createRoot(rootElement).render(<TaskBoard initialTasks={fixture.tasks} />)
}
