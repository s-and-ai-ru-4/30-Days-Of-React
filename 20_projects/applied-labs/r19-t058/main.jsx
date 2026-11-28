import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
const fixtures = {
    1: [
      { id: "1a", name: "Miso" },
      { id: "1b", name: "Pip" },
    ],
    2: [
      { id: "2a", name: "Juniper" },
      { id: "2b", name: "Toast" },
    ],
    3: [{ id: "3a", name: "Clover" }],
  },
  attempts = {};
function load(p) {
  const n = (attempts[p] = (attempts[p] || 0) + 1);
  return new Promise((resolve, reject) =>
    setTimeout(
      () =>
        p === 3 && n === 1
          ? reject(Error("Fixture temporarily unavailable"))
          : resolve(fixtures[p]),
      p === 1 ? 500 : 60,
    ),
  );
}
function Gallery() {
  const [page, setPage] = useState(1),
    [retry, setRetry] = useState(0),
    [cats, setCats] = useState([]),
    [status, setStatus] = useState("loading"),
    request = useRef(0);
  useEffect(() => {
    const id = ++request.current;
    setStatus("loading");
    load(page)
      .then((rows) => {
        if (request.current !== id) return;
        setCats(rows);
        setStatus("ready");
      })
      .catch((error) => {
        if (request.current !== id) return;
        setCats([]);
        setStatus(error.message);
      });
    return () => {
      request.current++;
    };
  }, [page, retry]);
  return (
    <main>
      <h1>Fixture cat gallery</h1>
      <nav aria-label="Gallery pages">
        {[1, 2, 3].map((n) => (
          <button key={n} aria-label={`Page ${n}`} onClick={() => setPage(n)}>
            Page {n}
          </button>
        ))}
      </nav>
      <p role="status">
        {status === "loading"
          ? `Loading page ${page}`
          : status === "ready"
            ? `Page ${page}`
            : ""}
      </p>
      {status !== "ready" && status !== "loading" && (
        <div role="alert">
          <p>
            Could not load page {page}: {status}
          </p>
          <button onClick={() => setRetry((v) => v + 1)}>
            Retry page {page}
          </button>
        </div>
      )}
      <ul aria-label="Cats">
        {cats.map((cat) => (
          <li key={cat.id}>{cat.name}</li>
        ))}
      </ul>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<Gallery />);
