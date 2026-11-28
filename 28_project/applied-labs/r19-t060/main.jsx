import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import mark from "./course-mark.svg";
const BASE = "/course/",
  path = location.pathname,
  isCoursePath = path.startsWith(BASE),
  item = `${BASE}items/42`;
function App() {
  if (!isCoursePath)
    return (
      <main>
        <h1>Not found</h1>
        <a href={BASE}>Go to course home</a>
      </main>
    );
  if (path === item)
    return (
      <main>
        <img src={mark} alt="Course mark" />
        <h1>Course item 42</h1>
        <p>Loaded beneath the course base path.</p>
        <a href={BASE}>Course home</a>
      </main>
    );
  if (path === BASE || path === `${BASE}index.html`)
    return (
      <main>
        <img src={mark} alt="Course mark" />
        <h1>Course home</h1>
        <a href={item}>Open item 42</a>
      </main>
    );
  return (
    <main>
      <h1>Not found</h1>
      <a href={BASE}>Course home</a>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
