import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'

export const defaultProduct = {
  title: 'Minimalist Desk Lamp',
  imageUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="%23e2e8f0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23475569">Lamp Preview</text></svg>',
  imageAlt: 'Adjustable warm LED desk lamp with matte black metal finish',
  defaultDescription: '<script>alert(1)</script>',
}

export function ProductCard({ initialDescription = defaultProduct.defaultDescription }) {
  const [description, setDescription] = useState(
    (typeof window !== 'undefined' && window.__LAB__ && window.__LAB__.description !== undefined)
      ? window.__LAB__.description
      : initialDescription
  )

  const intermediateRepresentation = {
    type: 'p',
    props: {
      'data-testid': 'product-description',
      children: description,
    },
    domTarget: 'DOM TextNode (safe textContent assignment, not innerHTML)',
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '1.5rem', maxWidth: '640px', margin: '0 auto' }}>
      <header>
        <h1>Day 3 Applied Lab: JSX Escaping & Product Card</h1>
        <p>Demonstrating automatic XSS prevention and accessible alternative text in React.</p>
      </header>

      {/* Product Card */}
      <article
        role="article"
        aria-label="Product Card"
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
          marginTop: '1.5rem',
          background: '#ffffff',
        }}
      >
        <img
          src={defaultProduct.imageUrl}
          alt={defaultProduct.imageAlt}
          data-testid="product-image"
          style={{ width: '100%', height: '200px', objectFit: 'cover', display: 'block' }}
        />
        <div style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.85rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Home Office</span>
          <h2 data-testid="product-title" style={{ margin: '0.25rem 0 0.75rem', fontSize: '1.4rem' }}>
            {defaultProduct.title}
          </h2>
          <label htmlFor="user-description" style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.25rem' }}>
            User-supplied description:
          </label>
          <p
            id="user-description"
            data-testid="product-description"
            style={{
              padding: '0.75rem',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '4px',
              fontFamily: 'monospace',
              margin: 0,
            }}
          >
            {description}
          </p>
        </div>
      </article>

      {/* Interactive controls */}
      <section style={{ marginTop: '1.5rem' }}>
        <label htmlFor="edit-description" style={{ display: 'block', fontWeight: 600, marginBottom: '0.5rem' }}>
          Edit description input:
        </label>
        <textarea
          id="edit-description"
          aria-label="Edit description input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          style={{ width: '100%', padding: '0.5rem', boxSizing: 'border-box', fontFamily: 'monospace' }}
        />
      </section>

      {/* Worked explanation: Input -> Intermediate State -> Output */}
      <section
        aria-label="Worked Explanation"
        data-testid="worked-explanation"
        style={{ marginTop: '2rem', padding: '1rem', background: '#f1f5f9', borderRadius: '6px' }}
      >
        <h3 style={{ marginTop: 0 }}>Worked Explanation: JSX Escaping Pipeline</h3>
        <ol style={{ paddingLeft: '1.2rem', lineHeight: 1.6 }}>
          <li data-testid="step-input">
            <strong>Input:</strong> User supplies raw text: <code data-testid="raw-input-value">{description}</code>.
          </li>
          <li data-testid="step-intermediate">
            <strong>Intermediate State:</strong> JSX converts <code>&lt;p&gt;{'{description}'}&lt;/p&gt;</code> into a React Element:
            <pre data-testid="intermediate-ast" style={{ background: '#fff', padding: '0.5rem', borderRadius: '4px', overflowX: 'auto' }}>
              {JSON.stringify(intermediateRepresentation, null, 2)}
            </pre>
          </li>
          <li data-testid="step-output">
            <strong>Output:</strong> The renderer creates a DOM <code>TextNode</code> with nodeValue matching the raw string. Injected tags (like <code>&lt;script&gt;</code>) are treated as literal text and never parsed as executable HTML tags.
          </li>
        </ol>
      </section>
    </main>
  )
}

if (typeof document !== 'undefined') {
  const container = document.getElementById('root')
  if (container) {
    const root = createRoot(container)
    root.render(<ProductCard />)
  }
}
