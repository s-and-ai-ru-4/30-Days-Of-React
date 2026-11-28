// Day 8 applied lab R19-T055: a quantity control built with class component state.
import React from 'react'
import { createRoot } from 'react-dom/client'

export const MIN_QUANTITY = 0
export const STORAGE_KEY = 'quantity'

// The whole rule lives in one pure function so the component cannot drift from it.
export function nextQuantity(quantity, action) {
  if (action === 'increment') return quantity + 1
  if (action === 'decrement') return Math.max(MIN_QUANTITY, quantity - 1)
  return quantity
}

// Storage is injected. The default keeps values in memory, so a fresh page always
// starts from the same place and two runs cannot leak state into each other.
export function createMemoryStorage(seed = {}) {
  const data = { ...seed }
  const writes = []
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value)
      writes.push([key, String(value)])
    },
    writes,
  }
}

// A stored value that is missing, negative or not a whole number starts at zero.
export function readQuantity(storage, key = STORAGE_KEY) {
  const raw = storage.getItem(key)
  if (raw === null || !/^\d+$/.test(raw)) return MIN_QUANTITY
  return Number(raw)
}

export class QuantityControl extends React.Component {
  state = { quantity: readQuantity(this.props.storage) }

  // Functional setState: each click is applied to the latest quantity, not a stale copy.
  change = (action) => {
    this.setState((prev) => ({ quantity: nextQuantity(prev.quantity, action) }))
  }

  increment = () => this.change('increment')
  decrement = () => this.change('decrement')

  componentDidUpdate(_prevProps, prevState) {
    if (prevState.quantity !== this.state.quantity) {
      this.props.storage.setItem(STORAGE_KEY, this.state.quantity)
    }
  }

  render() {
    return (
      <div className='quantity'>
        <h1>Quantity</h1>
        <button type='button' aria-label='Decrease quantity' onClick={this.decrement}>
          -
        </button>
        <output aria-live='polite' data-testid='quantity'>
          {this.state.quantity}
        </output>
        <button type='button' aria-label='Increase quantity' onClick={this.increment}>
          +
        </button>
      </div>
    )
  }
}

const rootElement = typeof document !== 'undefined' && document.getElementById('root')
if (rootElement) {
  const options = window.__LAB__ || {}
  const storage = createMemoryStorage(options.storageSeed)
  window.__labStorage = storage
  createRoot(rootElement).render(<QuantityControl storage={storage} />)
}
