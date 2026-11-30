import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { visibleTasks } from './filterTasks.js';
import './style.css';

function App() {
  const [tasks, setTasks] = useState([]);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState('Add a task to get started.');
  const shown = useMemo(() => visibleTasks(tasks, filter), [tasks, filter]);

  function addTask(event) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) { setMessage('Enter a task before adding it.'); return; }
    setTasks((current) => [...current, { id: `${Date.now()}-${current.length}`, title, completed: false }]);
    setDraft('');
    setMessage(`Added ${title}.`);
  }

  function toggleTask(id) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, completed: !task.completed } : task));
    setMessage('Task status updated.');
  }

  return <main>
    <h1>Local task board</h1>
    <form onSubmit={addTask}>
      <label htmlFor="new-task">New task</label>
      <div className="add-row"><input id="new-task" value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button type="submit">Add task</button></div>
    </form>
    <p role="status" aria-live="polite" data-testid="feedback">{message}</p>
    <label htmlFor="filter">Show</label>
    <select id="filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
      <option value="all">All tasks</option><option value="completed">Completed</option>
    </select>
    <ul aria-label="Tasks">{shown.map((task) => <li key={task.id}>
      <span>{task.title}</span><button type="button" aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`} onClick={() => toggleTask(task.id)}>
        {task.completed ? 'Completed' : 'Complete'}</button>
    </li>)}</ul>
    <p data-testid="visible-count">{shown.length} visible task{shown.length === 1 ? '' : 's'}</p>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
