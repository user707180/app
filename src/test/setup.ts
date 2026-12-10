import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, vi } from "vitest";

// jsdom doesn't implement matchMedia, but ThemeProvider uses it to follow the
// OS light/dark setting. This behaves like a browser set to "light".
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
});

// jsdom has no object URLs (used for image previews before upload).
URL.createObjectURL = () => "blob:test";
URL.revokeObjectURL = () => {};

// Real pointer dragging can't run in jsdom, so dnd-kit is replaced by
// inert stand-ins. Everything else (assigning slots, uploading) is real.
vi.mock("@dnd-kit/react", () => ({
  DragDropProvider: ({ children }: { children?: ReactNode }) => children,
  DragOverlay: () => null,
  useDraggable: () => ({ ref: () => {}, isDragging: false }),
  useDroppable: () => ({ ref: () => {}, isDropTarget: false }),
}));
vi.mock("@dnd-kit/dom", () => ({
  PointerSensor: { configure: () => ({}) },
  KeyboardSensor: class {},
  PointerActivationConstraints: { Delay: class {}, Distance: class {} },
}));

// Without Vitest globals, Testing Library can't clean up automatically.
afterEach(() => cleanup());
