import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react";

interface UseModalOptions {
  onClose: () => void;
  /** False while something is in progress (e.g. a delete request). */
  canClose?: boolean;
  /** The element that gets focus when the modal opens. */
  initialFocusRef: RefObject<HTMLElement | null>;
}

/**
 * Keyboard and focus behavior shared by every modal: focus moves in on open
 * and back to the opener on close, Escape closes, and Tab can't leave.
 */
export function useModal({
  onClose,
  canClose = true,
  initialFocusRef,
}: UseModalOptions) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    initialFocusRef.current?.focus();
    return () => opener?.focus();
  }, [initialFocusRef]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && canClose) {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      "button:not([disabled]), a[href]",
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return { dialogRef, onKeyDown };
}
