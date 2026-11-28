import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
const initial = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Ben" },
  { id: "c", name: "Casey" },
];
function RecordRow({ record, onNameChange, onMove }) {
  return (
    <li>
      <label>
        Name for record {record.id}
        <input
          value={record.name}
          onChange={(e) => onNameChange(record.id, e.target.value)}
        />
      </label>
      <button
        aria-label={`Move record ${record.id} up`}
        onClick={() => onMove(record.id, -1)}
      >
        Move up
      </button>
      <button
        aria-label={`Move record ${record.id} down`}
        onClick={() => onMove(record.id, 1)}
      >
        Move down
      </button>
    </li>
  );
}
function EditableRecordList() {
  const [records, setRecords] = useState(initial);
  const change = (id, name) =>
    setRecords((items) =>
      items.map((item) => (item.id === id ? { ...item, name } : item)),
    );
  const move = (id, step) =>
    setRecords((items) => {
      const from = items.findIndex((item) => item.id === id),
        to = from + step;
      if (to < 0 || to >= items.length) return items;
      const next = [...items];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  return (
    <main>
      <h1>Editable records</h1>
      <p>Edit a name, then reorder its record.</p>
      <ol>
        {records.map((record) => (
          <RecordRow
            key={record.id}
            record={record}
            onNameChange={change}
            onMove={move}
          />
        ))}
      </ol>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<EditableRecordList />);
