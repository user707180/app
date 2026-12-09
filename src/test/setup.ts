import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom doesn't implement matchMedia, but ThemeProvider uses it to follow the
// OS light/dark setting. This stub behaves like a browser set to "light" whose
// setting never changes, which is all the tests need.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {}, // deprecated, but part of the MediaQueryList type
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
});

// Without Vitest globals, Testing Library can't clean up automatically.
afterEach(() => cleanup());