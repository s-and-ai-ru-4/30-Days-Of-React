import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
const records = { ada: { name: "Ada Lovelace", role: "Mathematician" } },
  path = location.pathname,
  match = path.match(/^\/records\/([^/]+)$/),
  record = match ? records[decodeURIComponent(match[1])] : null;
function App() {
  if (path === "/" || path === "/home")
    return (
      <main>
        <h1>Record home</h1>
        <p>Choose a local record.</p>
        <nav aria-label="Records">
          <a href="/records/ada">View Ada Lovelace</a>
          <a href="/records/missing">View unknown record</a>
        </nav>
      </main>
    );
  if (record)
    return (
      <main>
        <h1>{record.name}</h1>
        <p>{record.role}</p>
        <a href="/home">Home</a>
      </main>
    );
  return (
    <main>
      <h1>Not found</h1>
      <p>No record matches this address.</p>
      <a href="/home">Home</a>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
