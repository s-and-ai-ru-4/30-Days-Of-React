// Day 16 applied lab R19-T053: list and detail panels with one state owner and a HOC.
import React, { Component, PureComponent } from 'react'
import { createRoot } from 'react-dom/client'

// Local fixture records.
export const RECORDS = [
  { id: 'a', name: 'Finland', capital: 'Helsinki' },
  { id: 'b', name: 'Japan', capital: 'Tokyo' },
  { id: 'c', name: 'Kenya', capital: 'Nairobi' },
]

// Higher order component: takes a component and returns a pure class wrapper that
// reports each commit (mount or update) under `name`. Because the wrapper is a
// PureComponent, the wrapped component only re-renders when its props change.
export const withRenderCount = (WrappedComponent, name) => {
  return class WithRenderCount extends PureComponent {
    static displayName = `withRenderCount(${name})`
    componentDidMount() {
      this.props.onRender(name)
    }
    componentDidUpdate() {
      this.props.onRender(name)
    }
    render() {
      const { onRender, ...rest } = this.props
      return <WrappedComponent {...rest} />
    }
  }
}

// Presentational: knows nothing about which record is selected.
const RecordList = ({ records, onSelect }) => (
  <nav aria-label='Countries'>
    <ul>
      {records.map((record) => (
        <li key={record.id}>
          <button type='button' onClick={() => onSelect(record.id)}>
            {record.name}
          </button>
        </li>
      ))}
    </ul>
  </nav>
)

// Presentational: shows one record, or its empty state when `record` is null.
const RecordDetail = ({ record, onClear }) => (
  <section aria-label='Details' aria-live='polite'>
    {record ? (
      <>
        <h2 data-testid='detail-title'>{record.name}</h2>
        <p data-testid='detail-body'>Capital: {record.capital}</p>
        <button type='button' onClick={onClear}>
          Clear selection
        </button>
      </>
    ) : (
      <>
        <h2 data-testid='detail-title'>No record selected</h2>
        <p data-testid='detail-body'>Pick a country from the list.</p>
      </>
    )}
  </section>
)

export const CountedList = withRenderCount(RecordList, 'RecordList')
export const CountedDetail = withRenderCount(RecordDetail, 'RecordDetail')

// The only owner of selection state. Children receive data and callbacks, never state.
export class RecordBrowser extends Component {
  state = { selectedId: null }

  // Class fields keep these functions stable, so the list's props never change.
  select = (id) => this.setState({ selectedId: id })
  clear = () => this.setState({ selectedId: null })

  render() {
    const { records, onRender } = this.props
    const selected = records.find((record) => record.id === this.state.selectedId) || null
    return (
      <div className='App'>
        <h1>Countries</h1>
        <CountedList records={records} onSelect={this.select} onRender={onRender} />
        <CountedDetail record={selected} onClear={this.clear} onRender={onRender} />
      </div>
    )
  }
}

const rootElement = typeof document !== 'undefined' && document.getElementById('root')
if (rootElement) {
  const renders = (window.__labRenders = { RecordList: 0, RecordDetail: 0 })
  const onRender = (name) => {
    renders[name] += 1
  }
  createRoot(rootElement).render(<RecordBrowser records={RECORDS} onRender={onRender} />)
}
