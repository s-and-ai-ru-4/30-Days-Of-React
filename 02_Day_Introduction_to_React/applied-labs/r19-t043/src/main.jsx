import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const initialRecords = Object.freeze([
  Object.freeze({ id: 'invoice-a', label: 'Invoice A', amount: 10, paid: true }),
  Object.freeze({ id: 'invoice-b', label: 'Invoice B', amount: 5, paid: true }),
  Object.freeze({ id: 'invoice-c', label: 'Invoice C', amount: 20, paid: false }),
]);

function PaidTotal({ records }) {
  const total = records.filter((record) => record.paid).reduce((sum, record) => sum + record.amount, 0);
  return <p className="total">Paid total: <output aria-live="polite" data-testid="total">{total}</output></p>;
}

function App() {
  const [records, setRecords] = useState(initialRecords);
  function togglePaid(id) {
    setRecords((current) => current.map((record) => record.id === id ? { ...record, paid: !record.paid } : record));
  }
  return <main>
    <h1>Paid invoice total</h1>
    <PaidTotal records={records} />
    <ul>{records.map((record) => <li key={record.id}>
      <span>{record.label}: ${record.amount}</span>
      <button type="button" aria-label={`${record.paid ? 'Mark' : 'Mark'} ${record.label} ${record.paid ? 'unpaid' : 'paid'}`} onClick={() => togglePaid(record.id)}>
        {record.paid ? 'Paid' : 'Unpaid'}
      </button>
    </li>)}</ul>
    <details><summary>Original input records</summary><output data-testid="source-snapshot">{JSON.stringify(initialRecords)}</output></details>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
