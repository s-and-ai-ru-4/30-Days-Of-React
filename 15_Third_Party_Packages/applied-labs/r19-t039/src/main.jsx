import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

// Local stand-in for the small display package. Keeping this component tiny lets
// the adapter contract be exercised without a network service or package lock-in.
function ThirdPartyBadge({ children, tone }) {
  return <span className={`badge badge-${tone}`} data-tone={tone}>{children}</span>;
}

function StatusAdapter({ value }) {
  const normalized = typeof value === 'string' ? value.trim() : '';
  const label = normalized || 'No value provided';
  const tone = normalized ? 'positive' : 'neutral';
  return <ThirdPartyBadge tone={tone}>{label}</ThirdPartyBadge>;
}

function App() {
  const [value, setValue] = useState('Active');
  const renders = useRef(0);
  renders.current += 1;
  return <main>
    <h1>Third-party display boundary</h1>
    <p>Type a status to see the application adapter translate it for the badge.</p>
    <label htmlFor="status">Status value</label>
    <input id="status" value={value} onChange={(event) => setValue(event.target.value)} />
    <p>Display: <StatusAdapter value={value} /></p>
    <p>Adapter renders: <output data-testid="render-count">{renders.current}</output></p>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
