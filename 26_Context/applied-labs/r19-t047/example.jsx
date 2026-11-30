import React, { createContext, useContext, useState } from 'react'
import { createRoot } from 'react-dom/client'

export const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  setCustomTheme: () => {},
  error: null,
})

export function ThemeProvider({ initialTheme = 'light', children }) {
  const [theme, setTheme] = useState(initialTheme)
  const [error, setError] = useState(null)

  const toggleTheme = () => {
    setError(null)
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  const setCustomTheme = (name) => {
    const trimmed = (name || '').trim().toLowerCase()
    if (!trimmed) {
      setError('Theme name cannot be empty.')
      return false
    }
    const valid = ['light', 'dark', 'solarized']
    if (!valid.includes(trimmed)) {
      setError(`Invalid theme "${name}". Allowed: ${valid.join(', ')}.`)
      return false
    }
    setError(null)
    setTheme(trimmed)
    return true
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setCustomTheme, error }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function ThemeConsumer({ id, label }) {
  const { theme } = useContext(ThemeContext)
  const isDark = theme === 'dark'
  const isSolar = theme === 'solarized'

  const bg = isDark ? '#1e293b' : isSolar ? '#fdf6e3' : '#f8fafc'
  const color = isDark ? '#f8fafc' : isSolar ? '#657b83' : '#0f172a'

  return (
    <div
      data-testid={`consumer-${id}`}
      data-theme={theme}
      style={{
        padding: '0.75rem',
        borderRadius: '6px',
        background: bg,
        color: color,
        border: '1px solid #cbd5e1',
        marginBottom: '0.5rem',
      }}
    >
      <strong>{label}:</strong> Current theme is <span data-testid={`theme-value-${id}`}>{theme}</span>
    </div>
  )
}

export function ThemeManager() {
  const { theme, toggleTheme, setCustomTheme, error } = useContext(ThemeContext)
  const [inputVal, setInputVal] = useState('')

  const handleApply = (e) => {
    e.preventDefault()
    setCustomTheme(inputVal)
  }

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <button
          onClick={toggleTheme}
          aria-label="Toggle Root Theme"
          style={{ padding: '0.5rem 1rem', cursor: 'pointer', marginRight: '0.5rem' }}
        >
          Toggle Root Theme ({theme})
        </button>
      </div>

      <ThemeConsumer id="root-1" label="Root Consumer 1" />
      <ThemeConsumer id="root-2" label="Root Consumer 2" />

      {/* Independently scoped subtree */}
      <section
        aria-label="Nested Subtree"
        data-testid="nested-subtree"
        style={{ marginTop: '1.5rem', padding: '1rem', border: '2px dashed #94a3b8', borderRadius: '8px' }}
      >
        <h3 style={{ marginTop: 0 }}>Independent Nested Subtree Provider</h3>
        <ThemeProvider initialTheme="dark">
          <NestedSubtreeContent />
        </ThemeProvider>
      </section>

      {/* Failure and Recovery Section */}
      <section
        aria-label="Theme Customizer"
        data-testid="theme-customizer"
        style={{ marginTop: '1.5rem', padding: '1rem', background: '#f1f5f9', borderRadius: '8px' }}
      >
        <h3 style={{ marginTop: 0 }}>Contribution Focus: Failure & Recovery</h3>
        <p>Attempting to apply an empty or invalid theme displays an error state; entering a valid theme recovers immediately.</p>
        <form onSubmit={handleApply} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <label htmlFor="theme-input" style={{ fontWeight: 600 }}>Set Theme:</label>
          <input
            id="theme-input"
            aria-label="Custom Theme Input"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="e.g. solarized, dark, light"
            style={{ padding: '0.4rem', borderRadius: '4px', border: '1px solid #94a3b8' }}
          />
          <button type="submit" aria-label="Apply Custom Theme" style={{ padding: '0.4rem 0.8rem', cursor: 'pointer' }}>
            Apply
          </button>
        </form>

        {error && (
          <div
            role="alert"
            data-testid="theme-error"
            style={{ marginTop: '0.75rem', padding: '0.5rem', background: '#fee2e2', color: '#b91c1c', borderRadius: '4px' }}
          >
            {error}
          </div>
        )}
      </section>
    </div>
  )
}

function NestedSubtreeContent() {
  const { theme, toggleTheme } = useContext(ThemeContext)
  return (
    <div>
      <button
        onClick={toggleTheme}
        aria-label="Toggle Nested Theme"
        style={{ padding: '0.4rem 0.8rem', cursor: 'pointer', marginBottom: '0.5rem' }}
      >
        Toggle Nested Theme ({theme})
      </button>
      <ThemeConsumer id="nested-1" label="Nested Consumer" />
    </div>
  )
}

export function App() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '1.5rem', maxWidth: '640px', margin: '0 auto' }}>
      <header>
        <h1>Day 26 Applied Lab: Context Scope & Independent Subtrees</h1>
        <p>Demonstrating React Context scoping, tree independence, and error-recovery lifecycle.</p>
      </header>

      <ThemeProvider initialTheme="light">
        <ThemeManager />
      </ThemeProvider>
    </main>
  )
}

if (typeof document !== 'undefined') {
  const container = document.getElementById('root')
  if (container) {
    const root = createRoot(container)
    root.render(<App />)
  }
}
