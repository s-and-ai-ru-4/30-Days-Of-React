import React, { useEffect, useRef, useState } from 'react'
import {
  TOTAL_PAGES,
  createFixtureCatSource,
  createStaleSafePageLoader,
} from './catPageCoordinator.js'

export default function CatGalleryRecoveryLab() {
  const sourceRef = useRef(null)
  const loaderRef = useRef(null)
  const [slowPageTwo, setSlowPageTwo] = useState(false)

  const [galleryState, setGalleryState] = useState({
    page: 1,
    status: 'loading',
    records: [],
    error: null,
    staleDiscardedCount: 0,
  })

  if (sourceRef.current === null) {
    sourceRef.current = createFixtureCatSource()
  }
  if (loaderRef.current === null) {
    loaderRef.current = createStaleSafePageLoader(
      (pageNumber) => sourceRef.current.fetchPage(pageNumber),
      setGalleryState
    )
  }

  useEffect(() => {
    loaderRef.current.loadPage(1)
  }, [])

  const handleToggleSlowPageTwo = (event) => {
    const checked = event.target.checked
    setSlowPageTwo(checked)
    sourceRef.current.setSlowPageTwo(checked)
  }

  const goToPage = (pageNumber) => {
    loaderRef.current.loadPage(pageNumber)
  }

  const handleRetry = () => {
    loaderRef.current.retry()
  }

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: '620px',
        margin: '32px auto',
        padding: '0 16px',
      }}
    >
      <h1>Cat Gallery Failure Recovery</h1>
      <p style={{ color: '#475569' }}>
        Fixture-backed paginated cat gallery. Changing pages replaces records,
        Page 2 fails once and recovers on retry, and stale responses cannot
        overwrite the latest selected page.
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        {[1, 2, 3].map((num) => (
          <button
            key={num}
            type="button"
            aria-current={galleryState.page === num ? 'page' : undefined}
            onClick={() => goToPage(num)}
            style={{
              fontWeight: galleryState.page === num ? 700 : 400,
              backgroundColor:
                galleryState.page === num ? '#dbeafe' : '#f8fafc',
              border: '1px solid #94a3b8',
              borderRadius: '6px',
              padding: '6px 12px',
              cursor: 'pointer',
            }}
          >
            Page {num}
          </button>
        ))}

        <label style={{ marginLeft: 'auto', fontSize: '0.9rem' }}>
          <input
            type="checkbox"
            checked={slowPageTwo}
            onChange={handleToggleSlowPageTwo}
          />{' '}
          Slow Page 2 Race Fixture (450ms)
        </label>
      </div>

      <section
        data-testid="gallery-status"
        style={{
          padding: '10px 12px',
          borderRadius: '8px',
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          marginBottom: '14px',
        }}
      >
        <span data-testid="active-page">
          Active page: <strong>{galleryState.page}</strong> / {TOTAL_PAGES}
        </span>{' '}
        ·{' '}
        <span data-testid="load-status">
          Status: <strong>{galleryState.status}</strong>
        </span>{' '}
        ·{' '}
        <span data-testid="stale-count">
          Stale responses ignored:{' '}
          <strong>{galleryState.staleDiscardedCount}</strong>
        </span>
      </section>

      {galleryState.status === 'loading' && (
        <p data-testid="loading-indicator">
          Loading Page {galleryState.page}...
        </p>
      )}

      {galleryState.status === 'error' && (
        <div
          role="alert"
          data-testid="error-panel"
          style={{
            padding: '12px',
            borderRadius: '8px',
            border: '1px solid #fca5a5',
            backgroundColor: '#fef2f2',
            marginBottom: '12px',
          }}
        >
          <p style={{ margin: '0 0 8px' }}>{galleryState.error}</p>
          <button type="button" onClick={handleRetry}>
            Retry Page {galleryState.page}
          </button>
        </div>
      )}

      {galleryState.status === 'success' && (
        <div
          data-testid="cat-records"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
          }}
        >
          {galleryState.records.map((cat) => (
            <article
              key={cat.id}
              data-testid="cat-card"
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '12px',
              }}
            >
              <img
                src={cat.imageUrl}
                alt={cat.name}
                width={120}
                height={80}
                style={{ display: 'block', marginBottom: '8px' }}
              />
              <h2 style={{ margin: '0 0 4px', fontSize: '1.05rem' }}>
                {cat.name}
              </h2>
              <p style={{ margin: '0 0 2px', color: '#475569' }}>
                Origin: {cat.origin}
              </p>
              <p style={{ margin: 0, color: '#475569' }}>
                Temperament: {cat.temperament}
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
