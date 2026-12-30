/**
 * Conversation, Message, MessageText and MessageActions: a chat between a person and an agent, read top to
 * bottom with the newest turn at the foot (taste/anatomies.md, "Message"). The loud thing is the words.
 *
 * - The agent's turn has no bubble and no paper in any world. Its words sit on the page at the body size in --fg-muted (Depth:
 *   ink, so the answer leads), in a
 *   measure of about 68ch, because the answer is the content and a box around long prose cramps it. The parts of a turn
 *   (thinking, a plan, tool calls, the answer, its actions) are children of one Message and sit --space-3 apart.
 * - The person's turn is a bubble on the right (Depth: a soft neutral one with ink words; Matte: its grey well with ink words, so the answer reads first; the other worlds keep their raised bubble), padding --space-3 and --space-4, at most 80% of the column (85% on compact screens) and 32rem. No tail and
 *   no accent fill: the accent stays on Send. Its children are the text, which becomes the bubble, and any elements (such as
 *   the Composer's file chips), which sit above the bubble.
 * - Who is speaking: the side says it. Each turn is an `article` named by a heading that is visually hidden ("You", or the
 *   agent's name). No names or avatars when two talk. `name` shows that heading instead, at the small size in --fg (never
 *   colored), with an sm Avatar beside it (hidden from assistive tech, as the name is written next to it), for a thread
 *   with more than one agent or person.
 * - MessageActions: sm ghost icon-only buttons with tooltips (Copy swaps to a check and a polite live region says "Copied",
 *   Retry, and the caller's own). Put it in the turn's children. It shows on hover and focus-within, always under the last
 *   turn of the Conversation, and always on a coarse pointer, where the buttons grow to 44px. It draws nothing while the turn
 *   streams or has stopped.
 * - Edit: pass `onEdit` on the person's turn and a pencil stands beside the bubble, shown on hover and focus. On a coarse
 *   pointer it always shows, beside the person's latest turn only, so older bubbles keep the room; the latest is the last
 *   one among its siblings, so put the turns straight into the Conversation. It opens the words in a field with Cancel and
 *   Send. Enter sends (on touch, Send does) and Esc cancels; either way focus goes back to the pencil.
 * - Rating: pass `onRate` on MessageActions and "Did this help? Yes No" ends the row. An answer replaces the question with
 *   a quiet thank you, which takes focus, so it is read once. A Retry asks again.
 * - Error: a turn that stopped says so in one line of --danger words with a Retry sm ghost button, in place of the actions.
 *   In Matte a stop the person asked for (`stopped`) is grey: red is for what failed.
 *   The line is an alert when the turn is not inside a Conversation, whose own live region says it stopped.
 * - Conversation: a labelled region that scrolls on its own and holds the turns in a column up to 48rem wide,
 *   centered, so the composer under it can share the column. It keeps the latest line in view while content grows
 *   (a ResizeObserver) unless the reader has scrolled up. Then a "Jump to latest" sm secondary button with an
 *   ArrowDown icon floats --space-4 above the bottom, centered, and jumps without a smooth scroll. It is aria-busy
 *   while the agent answers, and a polite live region says when a turn starts and ends, never the words.
 * - Motion: a turn never animates in, and nothing moves while text streams: there is no caret, no fade per word and
 *   no shimmer. The Jump button fades on the responsive tier. The actions' reveal is a color-family fade on the instant tier.
 * - Device: the bubble is a plate with a tight lift and a new one of yours comes up into place; a stopped turn shows the failed
 *   mark before its words, and Copy stays down while it says Copied.
 * - Phones: the bubble is 85% wide on compact screens, the actions, the Retry and the Jump button are 44px on
 *   coarse pointers, and the actions are always visible there. Both signals come from useDevice, so
 *   <DeviceProvider mode="phone"> previews them with a mouse.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  Children,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type MouseEvent,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { ArrowDownIcon, CheckIcon, CopyIcon, EditIcon, RetryIcon, StatusIcon } from "@/components/icons";
import { Textarea } from "@/components/input";
import { Tooltip } from "@/components/tooltip";
import { byWorld, useDevice, useExit, useMaterial, useTransition, useTravel } from "@/motion";
import { MessageMatteTurn } from "@/worlds/matte/message";

/* Device's latched key, on a Button: its face and words sit the whole press down, the face a step darker. */
const LATCH =
  "[--key:color-mix(in_oklab,var(--block),var(--tray)_55%)]! [--key-edge:var(--block-press),0_0_0_1px_color-mix(in_oklab,black_18%,transparent)]! " +
  "[&>[data-part=key]]:translate-y-(--press-depth)! [&>[data-part=key]+span]:translate-y-(--press-depth)!";

/* ----------------------------------------------------------------- conversation */

type ConversationContextValue = {
  /** The agent's name: the hidden heading of an agent turn, and the live region's words. */
  agentName: string;
  /** False until the Conversation has mounted, so a turn that was already there is history: only one that arrives later follows to the foot. */
  mounted: { current: boolean };
  /** Scrolls to the foot and keeps following, as when the person sends a message. */
  follow: () => void;
  /** A turn reported that it stopped, so the live region says so instead of "answered". */
  noteError: () => void;
};

const ConversationContext = createContext<ConversationContextValue | null>(null);

export type ConversationProps = {
  /** What the region is called for screen readers, such as "Conversation with Matter". Required, because it is a landmark. */
  label: string;
  /** True while the agent answers. It sets aria-busy on the region and makes the live region say the turn started and ended. */
  busy?: boolean;
  /** The agent's name, used in the live region ("Matter is answering", "Matter answered") and as the hidden heading of its turns. */
  agentName?: string;
  /** Extra classes for the whole conversation. Give it a height (h-96, or flex-1 min-h-0 in a column), because the region scrolls inside it. */
  className?: string;
  /** The turns: Message elements, in order. A first-use state, such as an Empty with suggestions, goes here too. */
  children?: ReactNode;
  /** The scrolling region, for a caller that needs to move it. */
  ref?: Ref<HTMLDivElement>;
};

/** How far from the foot still counts as the foot, in px. Fractional scroll positions land a pixel short. */
const NEAR_FOOT = 2;

/**
 * A chat's scrolling region and its centered column. It keeps the newest line in view while the answer grows, until the
 * reader scrolls up, and then offers "Jump to latest". Put Message elements inside it, and mark it busy while the agent answers.
 */
export function Conversation({ label, busy = false, agentName = "Matter", className = "", children, ref }: ConversationProps) {
  const scroller = useRef<HTMLDivElement | null>(null);
  const column = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);
  const lastTop = useRef(0);
  const mounted = useRef(false);
  const errored = useRef(false);
  const wasBusy = useRef<boolean | null>(null);
  const [away, setAway] = useState(false);
  const [said, setSaid] = useState("");

  const { coarse } = useDevice();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");

  const setScroller = useCallback(
    (el: HTMLDivElement | null) => {
      scroller.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    },
    [ref],
  );

  /* Start at the latest line, then follow the column and the frame as either one changes size. */
  useLayoutEffect(() => {
    const el = scroller.current;
    const col = column.current;
    if (!el || !col) return;
    mounted.current = true;
    el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
    const follow = () => {
      if (stuck.current) el.scrollTop = el.scrollHeight;
      /* A thread with nothing to scroll lets the page have the wheel. */
      el.style.overscrollBehaviorY = el.scrollHeight > el.clientHeight ? "" : "auto";
    };
    const watch = new ResizeObserver(follow);
    watch.observe(col);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  /* At the foot means following. A step up, past the tolerance, means the reader has taken over. */
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (gap < NEAR_FOOT) stuck.current = true;
    else if (el.scrollTop < lastTop.current) stuck.current = false;
    lastTop.current = el.scrollTop;
    setAway(!stuck.current);
  };

  const follow = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    stuck.current = true;
    el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
    setAway(false);
  }, []);

  const jump = () => {
    follow();
    /* The button is about to leave. Keep a keyboard where it was reading. */
    scroller.current?.focus({ preventScroll: true });
  };

  /* The start and the end of a turn, once each. The words never reach the live region. */
  useEffect(() => {
    if (busy) {
      errored.current = false;
      setSaid(`${agentName} is answering`);
    } else if (wasBusy.current) {
      setSaid(errored.current ? `${agentName} stopped answering` : `${agentName} answered`);
    }
    wasBusy.current = busy;
    /* The name is read when the turn starts or ends, and a change of name is no reason to say it again. */
  }, [busy]);

  const value = useMemo<ConversationContextValue>(
    () => ({ agentName, mounted, follow, noteError: () => void (errored.current = true) }),
    [agentName, follow],
  );

  return (
    <ConversationContext.Provider value={value}>
      <div className={`relative flex min-h-0 flex-col ${className}`}>
        <div
          ref={setScroller}
          role="region"
          aria-label={label}
          aria-busy={busy || undefined}
          tabIndex={0}
          onScroll={onScroll}
          className={
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 [scroll-behavior:auto] " +
            "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
          }
        >
          <div ref={column} className="mx-auto flex w-full max-w-[48rem] flex-col gap-8 py-6">
            {children}
          </div>
        </div>

        <AnimatePresence>
          {away && (
            <motion.div
              key="jump"
              className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: enter }}
              exit={{ opacity: 0, transition: exit }}
            >
              <Button
                size="sm"
                variant="secondary"
                icon={<ArrowDownIcon />}
                onClick={jump}
                data-coarse={coarse ? "" : undefined}
                className="pointer-events-auto pointer-coarse:h-control-md data-coarse:h-control-md"
              >
                Jump to latest
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {said}
        </p>
      </div>
    </ConversationContext.Provider>
  );
}

/* ----------------------------------------------------------------- message */

/** What a turn tells its MessageActions: whether they should draw at all. */
const TurnContext = createContext<{ quiet: boolean }>({ quiet: false });

export type MessageProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Who is speaking. The person's turn is a bubble on the right. The agent's turn is words on the page. */
  from?: "user" | "agent";
  /** A name and an Avatar above the turn, for a thread with more than two speakers. It becomes the visible heading. Without it the heading is hidden: "You", or the Conversation's agentName. */
  name?: string;
  /** True while this turn's text is still arriving. The actions wait until it ends. */
  streaming?: boolean;
  /** Says the turn stopped, in one line of red words with a Retry button in place of the actions. Pass true for "The answer stopped.", or the reason as words. */
  error?: ReactNode;
  /** The person stopped this turn, so `error`'s words report their own choice and nothing failed: Matte says them in grey, not red. */
  stopped?: boolean;
  /** Called by the error line's Retry button. Without it the line has no button. */
  onRetry?: () => void;
  /** For the person's turn: adds an Edit button beside the bubble. Pass it on every turn that may be edited: on touch only the latest shows it. Send calls this with the new words; put them in the turn's children and ask again. */
  onEdit?: (text: string) => void;
  /** The parts of the turn, in order: thinking, a plan, tool calls, a MessageText, then a MessageActions. For the person's turn, the text they wrote (the bubble) and any attachments, which sit above it. */
  children?: ReactNode;
  /** Extra classes for the article. */
  className?: string;
};

function MessagePressTurn({ children }: { children: ReactNode }) {
  return <div data-hook="answer" className="flex flex-col gap-3 text-body text-fg-muted in-[[data-material=flat]]:text-fg">{children}</div>;
}

/** The turn's column: the person's to the end, the agent's as its world draws it. */
function Turn({ person, agent: Agent, children }: { person: boolean; agent: (props: { children: ReactNode }) => ReactNode; children: ReactNode }) {
  return person ? <div data-hook="person" className="flex flex-col items-end gap-3">{children}</div> : <Agent>{children}</Agent>;
}

/** The person's words back in a field. Send hands them on as they now are, changed or not. */
function Editor({ text, onCancel, onSend }: { text: string; onCancel: () => void; onSend: (text: string) => void }) {
  const [draft, setDraft] = useState(text);
  const field = useRef<HTMLTextAreaElement>(null);
  const { coarse } = useDevice();
  const words = draft.trim();
  const send = () => words && onSend(words);
  useLayoutEffect(() => {
    field.current?.focus();
    field.current?.setSelectionRange(text.length, text.length);
  }, []);
  const size = coarse ? "md" : "sm";
  return (
    <div data-part="editor" className="grid w-full max-w-[32rem] grid-cols-[minmax(0,1fr)] gap-2">
      <Textarea
        ref={field}
        label={<span className="sr-only">Edit message</span>}
        /* As tall as its words, so one line stands where the bubble stood. */
        rows={2}
        className="max-h-60 field-sizing-content supports-[field-sizing:content]:resize-none!"
        value={draft}
        onValueChange={setDraft}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onCancel();
          } else if (e.key === "Enter" && !e.shiftKey && (!coarse || e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            send();
          }
        }}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button size={size} variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button size={size} variant="primary" disabled={!words} onClick={send}>
          Send
        </Button>
      </div>
    </div>
  );
}

/**
 * One turn: an article named by a heading. The agent's words sit bare on the page, the person's in a bubble on the right.
 * The person's own turn scrolls the Conversation to the foot when it arrives.
 */
export function Message({ from = "agent", name, streaming = false, error, stopped = false, onRetry, onEdit, className = "", children, ...rest }: MessageProps) {
  const conversation = useContext(ConversationContext);
  const headingId = useId();
  const { compact, coarse } = useDevice();
  const material = useMaterial();
  const AgentTurn = byWorld(material, { press: MessagePressTurn, matte: MessageMatteTurn });

  /* A turn that mounts with the Conversation is history. One that arrives later is new, and the person's own scrolls to the foot (nothing fades in). */
  const [fresh] = useState(() => conversation?.mounted.current ?? false);
  const follow = conversation?.follow;
  useLayoutEffect(() => {
    if (fresh && from === "user") follow?.();
    /* Only when the turn arrives. */
  }, []);

  const failed = error !== undefined && error !== null && error !== false;
  const noteError = conversation?.noteError;
  useEffect(() => {
    if (failed) noteError?.();
  }, [failed, noteError]);

  const person = from === "user";
  const hidden = person ? "You" : (conversation?.agentName ?? "Matter");
  const words = error === true ? "The answer stopped." : error;
  const named = name !== undefined && name !== null && name !== "";
  const quiet = streaming || failed;
  const turn = useMemo(() => ({ quiet }), [quiet]);

  /* The person's text is the bubble; anything that is not text, such as a file chip, sits above it. */
  const parts = person ? Children.toArray(children) : [];
  const text = parts.filter((c) => typeof c === "string" || typeof c === "number");
  const attached = parts.filter((c) => typeof c !== "string" && typeof c !== "number");

  const [editing, setEditing] = useState(false);
  const pencil = useRef<HTMLButtonElement>(null);
  const edited = useRef(false);
  useEffect(() => {
    if (editing || !edited.current) return;
    edited.current = false;
    pencil.current?.focus({ preventScroll: true });
  }, [editing]);
  const edit = (open: boolean) => {
    edited.current = true;
    setEditing(open);
  };

  /* Device: what you send comes up into place from the composer below. History stands where it is. */
  const lands = fresh && material === "device";
  const travel = useTravel();
  const enter = useTransition("responsive");
  const bubble = text.length > 0 && (
    <motion.div
      initial={lands && travel > 0 ? { opacity: 0, y: travel } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={enter}
      data-hook="said"
      className={
        "matter-raised px-4 py-3 text-body text-fg whitespace-pre-wrap [overflow-wrap:anywhere] " +
        /* Device: a plate of the body with a tight lift, not a soft cloud under it. */
        "in-[[data-material=device]]:rounded-surface in-[[data-material=device]]:shadow-(--block-lift) in-[[data-material=device]]:forced-colors:border " +
        "in-[[data-material=flat]]:rounded-surface in-[[data-material=flat]]:bg-(--flat-bubble) in-[[data-material=matte]]:bg-surface-3 in-[[data-material=matte]]:text-fg " +
        "in-[[data-material=flat],[data-material=matte]]:shadow-none in-[[data-material=flat],[data-material=matte]]:forced-colors:border " +
        (compact ? "max-w-[min(85%,32rem)]" : "max-w-[min(80%,32rem)]")
      }
    >
      {text}
    </motion.div>
  );

  return (
    <article
      {...rest}
      aria-labelledby={headingId}
      data-from={from}
      data-coarse={coarse ? "" : undefined}
      className={`group/turn ${className}`}
    >
      <TurnContext value={turn}>
        <Turn person={person} agent={AgentTurn}>
          {named ? (
            <div className={`flex items-center gap-2 ${person ? "justify-end" : ""}`}>
              <Avatar name={name} size="sm" aria-hidden />
              <h3 id={headingId} className="text-small font-title text-fg">
                {name}
              </h3>
            </div>
          ) : (
            <h3 id={headingId} className="sr-only">
              {hidden}
            </h3>
          )}

          {person ? (
            <>
              {attached.length > 0 && <div className="flex max-w-full flex-wrap justify-end gap-2">{attached}</div>}
              {!onEdit || !bubble ? (
                bubble
              ) : editing ? (
                <Editor
                  text={text.join("")}
                  onCancel={() => edit(false)}
                  onSend={(next) => {
                    edit(false);
                    onEdit(next);
                  }}
                />
              ) : (
                /* Plain sets the person's words at the start, so the pencil follows them. */
                <div className="flex items-center justify-end gap-1.5 self-stretch in-[[data-material=plain]]:flex-row-reverse">
                  <Tooltip content="Edit">
                    <Button
                      ref={pencil}
                      icon={<EditIcon />}
                      size="sm"
                      variant="ghost"
                      aria-label="Edit message"
                      onClick={() => edit(true)}
                      data-coarse={coarse ? "" : undefined}
                      className={
                        "opacity-0 group-hover/turn:opacity-100 group-focus-within/turn:opacity-100 pointer-coarse:opacity-100 data-coarse:opacity-100 " +
                        "pointer-coarse:size-control-md data-coarse:size-control-md " +
                        /* A finger has no hover: only the person's latest turn keeps its pencil. */
                        "pointer-coarse:group-has-[~[data-from=user]]/turn:hidden data-coarse:group-has-[~[data-from=user]]/turn:hidden"
                      }
                    />
                  </Tooltip>
                  {bubble}
                </div>
              )}
            </>
          ) : (
            <>
              {children}

              {failed && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {/* status-ok: the approved anatomy says an error is one line of red words, in place of the actions. */}
                  {material === "device" && <StatusIcon status="failed" className="-me-1 shrink-0 text-danger-mark forced-colors:text-[CanvasText]" />}
                  <p role={conversation ? undefined : "alert"} className={"min-w-0 text-small " + (stopped && material === "matte" ? "text-fg-muted" : "text-danger")}>
                    {words}
                  </p>
                  {onRetry && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={onRetry}
                      data-coarse={coarse ? "" : undefined}
                      className="pointer-coarse:h-control-md data-coarse:h-control-md"
                    >
                      Retry
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </Turn>
      </TurnContext>
    </article>
  );
}

/* ----------------------------------------------------------------- message text */

/* What a markdown renderer puts inside an answer. Every rule is a descendant selector, so any renderer works, and each
   color, size and radius is a matter token. Weights are set here by role (R8), so an app without the base styles gets them too. */
const PROSE = [
  "flex min-w-0 max-w-(--measure) flex-col gap-3 text-body [&>*]:min-w-0 [&_p]:text-pretty",
  /* Headings: the body size at the title weight in --fg. Weight and ink are the hierarchy, as everywhere (R8). */
  "[&_:is(h1,h2,h3,h4)]:text-body [&_:is(h1,h2,h3,h4)]:font-title [&_:is(h1,h2,h3,h4)]:text-fg [&>:is(h1,h2,h3,h4):not(:first-child)]:mt-2",
  /* Lists: the marker steps back to --fg-subtle. A nested list tucks under its item. */
  "[&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:ps-6 [&_li+li]:mt-1 [&_li::marker]:text-fg-subtle [&_li_:is(ul,ol)]:mt-1",
  /* Links: accent text, always underlined, so color is never the only mark. */
  "[&_a]:text-accent-text [&_a]:underline [&_a]:decoration-[color-mix(in_oklab,var(--accent-text)_40%,transparent)] [&_a]:underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:[&_a:hover]:decoration-accent-text",
  /* Strong steps to the title weight in --fg, never bold, and emphasis steps to --fg. No italic (R8). */
  "[&_:is(strong,b)]:font-title [&_:is(strong,b)]:text-fg [&_:is(em,i)]:not-italic [&_:is(em,i)]:text-fg",
  /* Inline code: the mono on fg 6% at the control radius. A pre resets it below. */
  "[&_code]:rounded-control [&_code]:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:font-normal [&_code]:text-small [&_code]:text-fg [&_code]:box-decoration-clone [&_code]:[overflow-wrap:anywhere]",
  /* A pre: a quiet mono block on --surface-2. It wraps, so it never needs a scrollbar. CodeBlock is for code to read or copy. */
  "[&_pre]:whitespace-pre-wrap [&_pre]:rounded-surface [&_pre]:bg-surface-2 [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-small [&_pre]:text-fg [&_pre]:shadow-[inset_0_0_0_1px_var(--line)] [&_pre]:[overflow-wrap:anywhere] [&_pre]:[tab-size:2]",
  "[&_pre_code]:rounded-none [&_pre_code]:bg-transparent [&_pre_code]:p-0",
  /* A blockquote: indented and a step quieter. No rail and no tint. */
  "[&_blockquote]:grid [&_blockquote]:gap-3 [&_blockquote]:ps-4 [&_blockquote]:text-fg-subtle",
  "[&_hr]:my-1 [&_hr]:border-line",
  "[&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-surface",
  /* Depth and Matte: the answer is words on the page, so a pre sits on a step lighter than the page's grey and inline code is a grey pill. */
  "in-[[data-material=flat],[data-material=matte]]:[&_code]:bg-surface-2 in-[[data-material=flat],[data-material=matte]]:[&_code]:rounded-[calc(var(--radius-surface)-4px)] in-[[data-material=flat],[data-material=matte]]:[&_pre_code]:rounded-none in-[[data-material=flat],[data-material=matte]]:[&_pre]:bg-surface-2 in-[[data-material=flat],[data-material=matte]]:[&_pre]:shadow-none in-[[data-material=flat],[data-material=matte]]:[&_tr]:border-0 in-[[data-material=flat],[data-material=matte]]:[&_hr]:border-0",
  /* A table: hairlines between rows, headings in --fg, cells that wrap instead of scrolling. */
  "[&_table]:w-full [&_table]:border-collapse [&_table]:text-small [&_tr]:border-b [&_tr]:border-line [&_table:has(+hr)_tbody_tr:last-child]:border-b-0",
  "[&_th]:py-2 [&_th]:pe-4 [&_th]:text-start [&_th]:text-caption [&_th]:text-fg [&_td]:py-2 [&_td]:pe-4 [&_td]:align-top [&_:is(th,td)]:[overflow-wrap:anywhere]",
].join(" ");

export type MessageTextProps = {
  /** What a markdown renderer produced (p, h1 to h4, ul, ol, li, a, code, pre, blockquote, strong, em, hr, table), or a plain string, which becomes one paragraph. */
  children?: ReactNode;
  /** Extra classes for the text block. */
  className?: string;
};

/**
 * The prose of an answer: a column of at most 68ch with the markdown elements styled in Matter UI's tokens. Give it your renderer's
 * output, or a string for one paragraph.
 */
export function MessageText({ children, className = "" }: MessageTextProps) {
  return <div className={`${PROSE} ${className}`}>{typeof children === "string" ? <p>{children}</p> : children}</div>;
}

/* ----------------------------------------------------------------- message actions */

/** Puts text on the clipboard. The async API needs a secure context and a permission, so a hidden field and execCommand stand behind it. */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall through to the older route */
  }
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.setAttribute("aria-hidden", "true");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    const ok = document.execCommand("copy");
    field.remove();
    return ok;
  } catch {
    return false;
  } finally {
    focused?.focus({ preventScroll: true });
  }
}

export type MessageActionsProps = {
  /** The text the Copy button puts on the clipboard. Without it there is no Copy button. */
  copyText?: string;
  /** Called by the Retry button. Without it there is no Retry button. */
  onRetry?: () => void;
  /** Ends the row with "Did this help? Yes No", and is called with the answer. The question then gives way to a thank you. */
  onRate?: (helped: boolean) => void;
  /** The group's name for screen readers. */
  label?: string;
  /** Your own buttons, after Copy and Retry: sm ghost icon-only Buttons, each in a Tooltip and with an aria-label. */
  children?: ReactNode;
  /** Extra classes for the row. */
  className?: string;
};

/** How long the check stays in place of the copy icon, in ms. An interaction delay, not an animation. */
const COPIED_FOR = 2000;

/**
 * The row under a finished agent turn: Copy (it swaps to a check and says "Copied" politely), Retry, and your own buttons.
 * Put it last among a Message's children. It shows under the last turn, on hover and focus under older ones, and always on touch.
 */
export function MessageActions({ copyText, onRetry, onRate, label = "Message actions", children, className = "" }: MessageActionsProps) {
  const { coarse } = useDevice();
  const { quiet } = useContext(TurnContext);
  const [copied, setCopied] = useState(false);
  const [said, setSaid] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  /* A Retry that starts the turn again takes its own button away: the thread takes focus, not the page. */
  const home = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!quiet || !home.current) return;
    if (!document.activeElement || document.activeElement === document.body) home.current.focus({ preventScroll: true });
    home.current = null;
  }, [quiet]);
  /* The answer's two buttons leave, so the thanks take the focus, and are read by that alone. */
  const [rated, setRated] = useState(false);
  const thanks = useRef<HTMLParagraphElement>(null);
  const askId = useId();
  useEffect(() => {
    if (quiet) setRated(false);
  }, [quiet]);
  useEffect(() => {
    if (rated) thanks.current?.focus({ preventScroll: true });
  }, [rated]);
  const rate = (helped: boolean) => {
    setRated(true);
    onRate?.(helped);
  };

  const retry = (e: MouseEvent<HTMLButtonElement>) => {
    home.current = e.currentTarget === document.activeElement ? e.currentTarget.closest<HTMLElement>('[role="region"]') : null;
    onRetry?.();
  };

  async function copy() {
    if (copyText === undefined) return;
    const ok = await writeClipboard(copyText);
    window.clearTimeout(timer.current);
    setCopied(ok);
    setSaid(ok ? "Copied" : "Could not copy");
    timer.current = window.setTimeout(() => {
      setCopied(false);
      setSaid("");
    }, COPIED_FOR);
  }

  /* Device keeps Copy down while it says so. */
  const held = useMaterial() === "device" && copied;

  /* A streaming or stopped turn has no actions. */
  if (quiet) return null;

  return (
    <div
      role="group"
      aria-label={label}
      data-coarse={coarse ? "" : undefined}
      className={
        /* The first icon lines up with the text's edge, so the hover fill hangs out into the gutter. Hidden at rest and
           shown on hover or focus, always under the last turn and on a coarse pointer. */
        "-ms-2 pointer-coarse:-ms-3.5 data-coarse:-ms-3.5 flex flex-wrap items-center gap-1 " +
        "opacity-0 transition-[opacity] duration-(--dur-instant) ease-matter " +
        "group-hover/turn:opacity-100 group-focus-within/turn:opacity-100 group-last/turn:opacity-100 pointer-coarse:opacity-100 data-coarse:opacity-100 " +
        "pointer-coarse:[&_button]:h-control-md pointer-coarse:[&_button]:w-control-md " +
        "data-coarse:[&_button]:h-control-md data-coarse:[&_button]:w-control-md " +
        className
      }
    >
      {copyText !== undefined && (
        <Tooltip content={copied ? "Copied" : "Copy"}>
          <Button icon={copied ? <CheckIcon /> : <CopyIcon />} size="sm" variant={held ? "secondary" : "ghost"} aria-label="Copy" className={held ? LATCH : ""} onClick={copy} />
        </Tooltip>
      )}
      {onRetry && (
        <Tooltip content="Retry">
          <Button icon={<RetryIcon />} size="sm" variant="ghost" aria-label="Retry" onClick={retry} />
        </Tooltip>
      )}
      {children}
      {onRate &&
        (rated ? (
          <p
            ref={thanks}
            tabIndex={-1}
            className="ms-auto flex min-h-control-sm items-center rounded-control text-small text-fg-muted focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
          >
            Thanks for the feedback
          </p>
        ) : (
          <div role="group" aria-labelledby={askId} className="ms-auto flex flex-wrap items-baseline justify-end">
            <span id={askId} className="me-1 text-small text-fg-muted">
              Did this help?
            </span>
            <span className="-me-3.5 flex">
              {[true, false].map((helped) => (
                /* The row makes its icon buttons square under a finger; these two are words. */
                <Button key={String(helped)} size="sm" variant="ghost" className="min-w-11 w-auto! text-fg!" onClick={() => rate(helped)}>
                  {helped ? "Yes" : "No"}
                </Button>
              ))}
            </span>
          </div>
        ))}
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </span>
    </div>
  );
}
