import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    function handleKeyDown(event) {
      const target = event.target;
      const isEditing = target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (event.key === 'ArrowUp' && !event.repeat && !isEditing) {
        event.preventDefault();
        setCount((current) => current + 1);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return <main>
    <h1>One counter, two controls</h1>
    <p>Count: <output aria-live="polite" data-testid="count">{count}</output></p>
    <button type="button" onClick={() => setCount((current) => current + 1)}>Increment</button>
    <p><kbd>ArrowUp</kbd> increments once. Other keys do nothing.</p>
    <label htmlFor="notes">Typing boundary</label>
    <input id="notes" placeholder="ArrowUp while typing does not increment" />
  </main>;
}

createRoot(document.getElementById('root')).render(<Counter />);
