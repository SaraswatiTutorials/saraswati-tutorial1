import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App, { preloadRoute } from "./App.jsx";
import ScrollToTop from "./components/ScrollToTop";
import { ThemeProvider } from "./context/ThemeContext";
import "./index.css";

const container = document.getElementById("root");

function start() {
  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <BrowserRouter>
        <ScrollToTop />
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </BrowserRouter>
    </React.StrictMode>
  );
}

// The home page and the tuition/area pages arrive prerendered (scripts/prerender.mjs).
// Their code is downloaded first, while the prerendered page stays on screen, so React
// replaces it with the same page instead of a brief "Loading...".
if (container.hasChildNodes()) {
  preloadRoute(window.location.pathname).catch(() => {}).finally(start);
} else {
  start();
}
