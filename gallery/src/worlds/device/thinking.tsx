/**
 * Thinking, Device's addition: five small dots after the word, and a light passing along them while the agent thinks.
 * They go when the thought ends. Under reduced motion they stand still.
 */
function Dots() {
  return (
    <span data-body="device" aria-hidden="true" className="ms-1 flex shrink-0 items-center gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="size-1 animate-pulse rounded-pill bg-fg motion-reduce:animate-none motion-reduce:opacity-50 forced-colors:bg-[CanvasText]" /* matter-allow: a loading signal, as the spinner is */
          style={{ animationDelay: `calc(var(--stagger) * ${i * 4 - 20})` }}
        />
      ))}
    </span>
  );
}

export const THINKING_DEVICE = { active: "text-fg ", Tail: Dots };
