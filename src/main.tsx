import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { initApiClient } from "./api/client";
import App from "./App";
import { AuthProvider } from "./auth/AuthProvider";
import { loadConfig } from "./config";
import { ThemeProvider } from "./theme/ThemeProvider";

const root = createRoot(document.getElementById("root")!);

loadConfig()
  .then((config) => {
    // The API client needs the base URL, so it starts only after config loads.
    initApiClient(config.apiBaseUrl);
    root.render(
      <StrictMode>
        <ThemeProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ThemeProvider>
      </StrictMode>,
    );
  })
  .catch((error: unknown) =>
    root.render(
      <p className="p-6 text-red-600">
        App configuration error:{" "}
        {error instanceof Error ? error.message : "unknown"}
      </p>,
    ),
  );
