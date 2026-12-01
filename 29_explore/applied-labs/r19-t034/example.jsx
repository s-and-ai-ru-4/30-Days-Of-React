import React, { useEffect, useState } from 'react'
import {
  DEFAULT_ITEMS,
  findNextEnabledId,
  resolveSelectionInvariant,
} from './contract.js'

export { DEFAULT_ITEMS, findNextEnabledId, resolveSelectionInvariant }

export function SelectableList({
  items = [],
  selectedId = null,
  onSelect,
  emptyMessage = 'No items available',
}) {
  const { effectiveId } = resolveSelectionInvariant(items, selectedId)
  const [activeId, setActiveId] = useState(() => effectiveId)

  useEffect(() => {
    const activeStillEnabled = items.some(
      (item) => item.id === activeId && !item.disabled
    )
    if (effectiveId !== null) {
      setActiveId(effectiveId)
    } else if (!activeStillEnabled) {
      setActiveId(null)
    }
  }, [items, effectiveId, activeId])

  const commitSelection = (item) => {
    if (!item || item.disabled) return
    setActiveId(item.id)
    if (typeof onSelect === 'function') {
      onSelect(item.id)
    }
  }

  const handleKeyDown = (event) => {
    if (items.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const nextId = findNextEnabledId(items, activeId, 1)
      setActiveId(nextId)
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      const prevId = findNextEnabledId(items, activeId, -1)
      setActiveId(prevId)
      return
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const candidate = items.find(
        (item) => item.id === activeId && !item.disabled
      )
      if (candidate) {
        commitSelection(candidate)
      }
    }
  }

  if (items.length === 0) {
    return (
      <div
        role="listbox"
        aria-label="Selectable component items"
        tabIndex={0}
        data-testid="selectable-list"
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: '8px',
          padding: '12px',
          color: '#64748b',
        }}
      >
        <p data-testid="empty-state" style={{ margin: 0 }}>
          {emptyMessage}
        </p>
      </div>
    )
  }

  return (
    <ul
      role="listbox"
      aria-label="Selectable component items"
      aria-activedescendant={activeId ? `option-${activeId}` : undefined}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      data-testid="selectable-list"
      style={{
        listStyle: 'none',
        margin: 0,
        padding: '6px',
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        outlineColor: '#2563eb',
      }}
    >
      {items.map((item) => {
        const isSelected = effectiveId === item.id
        const isActive = activeId === item.id
        const isDisabled = Boolean(item.disabled)

        return (
          <li
            key={item.id}
            id={`option-${item.id}`}
            role="option"
            aria-selected={isSelected}
            aria-disabled={isDisabled}
            data-item-id={item.id}
            data-active={isActive ? 'true' : 'false'}
            onClick={() => commitSelection(item)}
            style={{
              padding: '8px 12px',
              marginBottom: '4px',
              borderRadius: '6px',
              cursor: isDisabled ? 'not-allowed' : 'pointer',
              opacity: isDisabled ? 0.5 : 1,
              backgroundColor: isSelected
                ? '#dbeafe'
                : isActive
                  ? '#f1f5f9'
                  : 'transparent',
              border: isActive ? '1px solid #3b82f6' : '1px solid transparent',
              fontWeight: isSelected ? 600 : 400,
            }}
          >
            {item.label}
          </li>
        )
      })}
    </ul>
  )
}

export default function SelectableListContractLab() {
  const [items, setItems] = useState(DEFAULT_ITEMS)
  const [selectedId, setSelectedId] = useState(null)

  const invariant = resolveSelectionInvariant(items, selectedId)

  const handleLoadEmpty = () => {
    setItems([])
    setSelectedId(null)
  }

  const handleRestoreItems = () => {
    setItems(DEFAULT_ITEMS)
    setSelectedId(null)
  }

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: '520px',
        margin: '32px auto',
        padding: '0 16px',
      }}
    >
      <h1>Selectable List Component Contract</h1>
      <p style={{ color: '#475569' }}>
        Use ArrowUp/ArrowDown + Enter/Space or click options. Disabled items
        cannot be selected, and external controlled updates immediately reflect in
        the listbox and invariant monitor.
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '16px',
        }}
      >
        <button type="button" onClick={() => setSelectedId('alpha')}>
          Controlled: Select Alpha
        </button>
        <button type="button" onClick={() => setSelectedId('gamma')}>
          Controlled: Select Gamma
        </button>
        <button type="button" onClick={() => setSelectedId(null)}>
          Controlled: Clear
        </button>
        <button type="button" onClick={handleLoadEmpty}>
          Load Empty List
        </button>
        <button type="button" onClick={handleRestoreItems}>
          Restore Sample List
        </button>
      </div>

      <SelectableList
        items={items}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <section
        aria-label="Invariant monitor"
        data-testid="invariant-monitor"
        style={{
          marginTop: '16px',
          padding: '12px',
          borderRadius: '8px',
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
        }}
      >
        <p data-testid="selected-output" style={{ margin: '0 0 6px' }}>
          Selected: <strong>{invariant.resolvedLabel}</strong>
        </p>
        <p data-testid="selected-id" style={{ margin: '0 0 6px' }}>
          Selected ID: <code>{invariant.effectiveId ?? 'null'}</code>
        </p>
        <p data-testid="list-count" style={{ margin: '0 0 6px' }}>
          Item count: <strong>{items.length}</strong>
        </p>
        <p data-testid="invariant-status" style={{ margin: 0 }}>
          Invariant: <strong>{invariant.invariantHolds ? 'PASS' : 'FAIL'}</strong>
        </p>
      </section>
    </main>
  )
}
