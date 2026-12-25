/**
 * Rule builder, Plain's words (proposals/plain.md): the rule reads as a sentence. The join stands at the start of each
 * line after the first, and a group is introduced by "one of these" or "all of these". The line layout is Plain's
 * rules in tokens.css; the rows, the keys and the drag are rule-builder.tsx's.
 */
import type { RuleBuilderJoin } from "@/components/rule-builder";

/** The "and" or "or" before a line. A press changes it for the whole group. */
function RulePlainJoin({ join, disabled, onJoinChange }: { join: RuleBuilderJoin; disabled: boolean; onJoinChange: (join: RuleBuilderJoin) => void }) {
  const next = join === "and" ? "or" : "and";
  return (
    <button
      type="button"
      data-body="plain"
      data-hook="rule-join"
      disabled={disabled}
      aria-label={`Joined with ${join}. Change to ${next}`}
      onClick={() => onJoinChange(next)}
      className={
        "matter-target relative cursor-pointer bg-transparent text-body text-fg-muted underline decoration-(--underline) decoration-1 underline-offset-[0.3em] " +
        "matter-press hover:text-fg disabled:cursor-not-allowed disabled:no-underline " +
        "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-4 focus-visible:outline-focus"
      }
    >
      {join}
    </button>
  );
}

/** What stands where a group's title would: which of its lines have to be true. */
function RulePlainGroupName({ join }: { join: RuleBuilderJoin }) {
  return (
    <span data-body="plain" className="text-body text-fg">
      {join === "or" ? "one of these" : "all of these"}
    </span>
  );
}

/** The words that make the rule a sentence, reached through byWorld. */
export const rulePlainWords = { Join: RulePlainJoin, GroupName: RulePlainGroupName };
