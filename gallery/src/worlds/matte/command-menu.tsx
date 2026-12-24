/**
 * Command menu, Matte's body: a palette of white paper at the 18px popover corner, held by a 0.5px ring with a glow
 * along its top edge, a soft fall of shadow and a dim scrim behind it, no borders anywhere inside.
 *
 * - The search is a grey well that runs edge to edge across the top, 48px tall, with no padding round it: a magnifier,
 *   the words, and an esc keycap on the right (a Cancel button on a touch screen instead). No line under it.
 * - Rows are 42px tall, 44px under a finger, at the 14px control corner, 12px apart from their icon, with no lines between groups, only a
 *   quiet 13px group label. The row under the keys or the hand is the grey well (--matte-well, never blue) with its words
 *   in the ink, and a ↵ keycap says what Enter will do. Its shortcut is a small grey keycap: paper, a 0.5px ring, 12px words.
 *   An icon is grey (--matte-icon). The blue keyboard ring of the other worlds is not drawn: the words and the ↵ say which.
 * - A search with no match says so in words, in the muted ink, with what to try, above any fallback rows ("Search the
 *   docs for teel"). No footer of hints: the keys are on the rows.
 * - Opens in 180ms of cubic-bezier(.23, 1, .32, 1), scaling up from 0.97 out of its opener while it fades; a keyboard open
 *   shows at once. The state, the keys, the listbox ARIA, the focus trap and Esc are command-menu.tsx's.
 */
import { SearchIcon } from "@/components/icons";
import { Button } from "@/components/button";
import { GLIDE_ROW } from "@/components/glide";
import { Kbd } from "@/components/kbd";
import { useDevice } from "@/motion";
import { RowLabel, type CommandPanelBodyProps } from "@/components/command-menu";

/** The dim behind the palette: 28% black with a 3px softening, in both themes (--matte-backdrop). */
export const MATTE_SCRIM = "fixed inset-0 z-50 bg-(--matte-backdrop) [-webkit-backdrop-filter:blur(3px)] [backdrop-filter:blur(3px)]";

/** The palette's surface: paper at the popover corner on the modal shadow, clipping the well to its corners. */
export const MATTE_SHELL = "pointer-events-auto w-full max-w-140 origin-top overflow-hidden rounded-[calc(var(--radius-surface)-4px)] bg-surface-1 text-fg shadow-(--matte-modal-shadow) outline-none forced-colors:border";

/** Small grey keycaps: the shared Kbd, drawn as paper on a 0.5px ring with 12px grey words, never a bordered chip. */
const KEYS = "[&_kbd]:rounded-[calc(var(--radius-control)-8px)] [&_kbd]:border-0 [&_kbd]:bg-surface-1 [&_kbd]:px-1.5 [&_kbd]:text-fg-muted [&_kbd]:shadow-(--matte-key-shadow)";

export function CommandPanelMatteBody({
  uid, listId, query, onQueryChange, onCancel, sections, flat, nothing, placeholder, current, active, glide, optionId, onKeyDown, onPick, autoFocus, onSelect,
}: CommandPanelBodyProps) {
  const { coarse } = useDevice();
  return (
    <div data-body="matte" data-depth-part="command-menu" className={"flex min-h-0 flex-col " + KEYS}>
      <div data-command-search="" className={"flex h-12 shrink-0 items-center gap-3 bg-surface-3 " + (coarse && onCancel ? "pl-5 pr-2" : "px-5")}>
        <SearchIcon className="shrink-0 text-(--matte-icon)" />
        <input
          role="combobox"
          aria-label={placeholder}
          aria-expanded={flat.length > 0}
          aria-controls={flat.length > 0 ? listId : undefined}
          aria-activedescendant={active ? optionId(active) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            onQueryChange(e.target.value);
            onPick();
          }}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 truncate bg-transparent text-reading font-normal text-fg outline-none placeholder:text-fg-muted pointer-coarse:text-(length:--control-text-lg)"
        />
        {coarse && onCancel ? (
          <Button variant="ghost" size="md" onClick={onCancel}>
            Cancel
          </Button>
        ) : (
          <span aria-hidden="true"><Kbd>esc</Kbd></span>
        )}
      </div>

      <div role="status" className={nothing ? "px-6 pt-6 pb-2 text-center text-body font-normal text-fg-muted" : "sr-only"}>
        {nothing ? <span className="break-words">Nothing called {query.trim()}</span> : ""}
      </div>

      {flat.length > 0 && (
        <div
          id={listId}
          role="listbox"
          data-depth-part="command-menu"
          aria-label="Results"
          ref={glide.ref}
          {...glide.props}
          onMouseDown={(e) => e.preventDefault()}
          className={
            "relative max-h-[var(--cmd-list-max,min(55dvh,22rem))] min-h-0 overflow-y-auto overscroll-contain p-2 " +
            /* The one highlight is the grey well, never a ring and never blue. */
            "[&>[data-ring]]:rounded-control [&>[data-ring]]:bg-surface-3! [&>[data-ring]]:shadow-none! forced-colors:[&>[data-ring]]:bg-[Highlight]!"
          }
        >
          {glide.highlight}
          {sections.map((s) => (
            <div key={s.id} role="group" aria-labelledby={`${uid}-g-${s.id}`}>
              <div id={`${uid}-g-${s.id}`} className={s.hideHeading ? "sr-only" : "flex h-8 items-end px-3 pb-1 text-small font-normal text-fg-muted"}>
                <span className="truncate">{s.heading}</span>
              </div>
              {s.rows.map((r) => {
                const on = r.index === current;
                return (
                  <div
                    key={r.id}
                    id={optionId(r)}
                    role="option"
                    aria-selected={on}
                    aria-disabled={r.disabled || undefined}
                    data-active={on || undefined}
                    {...GLIDE_ROW}
                    onClick={() => {
                      if (r.disabled) return;
                      onSelect(r);
                    }}
                    className={
                      "group/opt relative flex h-(--matte-h-row) pointer-coarse:h-11 scroll-mt-8 scroll-mb-2 cursor-pointer items-center gap-3 rounded-control px-3 text-body font-normal text-(--matte-text) " +
                      "matter-press data-[active]:text-fg aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled " +
                      "forced-colors:data-[active]:[forced-color-adjust:none] forced-colors:data-[active]:text-[HighlightText] forced-colors:data-[active]:**:text-[HighlightText]"
                    }
                  >
                    {r.icon !== undefined && (
                      <span className="grid size-4 shrink-0 place-items-center text-(--matte-icon) group-aria-disabled/opt:text-fg-disabled">{r.icon}</span>
                    )}
                    <span className="min-w-0 truncate">
                      {r.fallback ? <RowLabel row={r} query={query} /> : r.label}
                    </span>
                    {r.note && <span className="ml-auto shrink-0 pl-4 text-small text-fg-muted">{r.note}</span>}
                    {!coarse && (r.shortcut || on) && (
                      <span className={"flex shrink-0 items-center gap-2 " + (r.note ? "" : "ml-auto pl-4")}>
                        {r.shortcut && <Kbd>{r.shortcut}</Kbd>}
                        {on && !r.disabled && (
                          <span aria-hidden="true" className="[&_kbd]:text-fg">
                            <Kbd>↵</Kbd>
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
