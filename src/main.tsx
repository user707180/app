import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { loadConfig } from "./config";

const root = createRoot(document.getElementById("root")!);

// Render only once the config is known. If it can't be loaded, show a clear
// message instead of a blank page.
loadConfig()
  .then((config) =>
    root.render(
      <StrictMode>
        <App apiBaseUrl={config.apiBaseUrl} />
      </StrictMode>,
    ),
  )
  .catch((error: unknown) =>
    root.render(
      <p className="p-6 text-red-600">
        App configuration error:{" "}
        {error instanceof Error ? error.message : "unknown"}
      </p>,
    ),
  );
