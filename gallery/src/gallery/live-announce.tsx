/**
 * App-level polite live region so cross-world fallback notices ("X isn't in Y — opened Button instead.")
 * survive world transitions and are spoken once without repeating.
 */
import { useEffect, useState } from "react";

type Listener = (text: string) => void;
const listeners = new Set<Listener>();
let current = "";
let timer: ReturnType<typeof setTimeout> | null = null;

/** Announces a message once in the app's polite live region, then clears it so later DOM updates never repeat it. */
export function announcePolite(message: string) {
  if (timer) clearTimeout(timer);
  current = "";
  for (const fn of listeners) fn("");
  requestAnimationFrame(() => {
    current = message;
    for (const fn of listeners) fn(message);
    timer = setTimeout(() => {
      current = "";
      for (const fn of listeners) fn("");
      timer = null;
    }, 5000);
  });
}

export function LiveAnnouncer() {
  const [message, setMessage] = useState(current);
  useEffect(() => {
    listeners.add(setMessage);
    return () => {
      listeners.delete(setMessage);
    };
  }, []);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-world-notice=""
      className="sr-only"
    >
      {message}
    </div>
  );
}
