import React, { createContext, useContext, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
const Theme = createContext({ theme: "light" });
function Consumer({ label }) {
  const { theme } = useContext(Theme),
    renders = useRef(0);
  renders.current++;
  return (
    <p data-testid={label} data-renders={renders.current}>
      {label}: {theme}
    </p>
  );
}
function Shared() {
  const [theme, set] = useState("light"),
    value = { theme };
  return (
    <Theme.Provider value={value}>
      <section>
        <h2>Shared provider</h2>
        <button onClick={() => set((t) => (t === "light" ? "dark" : "light"))}>
          Toggle shared theme
        </button>
        <Consumer label="Main nested consumer" />
      </section>
    </Theme.Provider>
  );
}
function Independent() {
  const [theme, set] = useState("sepia");
  return (
    <Theme.Provider value={{ theme }}>
      <section>
        <h2>Independent provider</h2>
        <button onClick={() => set((t) => (t === "sepia" ? "light" : "sepia"))}>
          Toggle independent theme
        </button>
        <Consumer label="Independent consumer" />
      </section>
    </Theme.Provider>
  );
}
function App() {
  return (
    <main>
      <h1>Theme provider scopes</h1>
      <Shared />
      <Independent />
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
