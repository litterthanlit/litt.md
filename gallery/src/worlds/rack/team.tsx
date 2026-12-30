/**
 * Team, Rack's seats: every seat is a tile, and an empty seat is an empty place. A person's tile is their letters in the
 * hue their name picks, as in the list; someone invited who has not come yet has a grey one. Under it, the count in words.
 */
import type { Member } from "@/blocks/team";
import { Avatar } from "@/components/avatar";
import { inWords, sentence } from "@/motion/words";

export function SeatsRackBody({ members, seats }: { members: Member[]; seats: number }) {
  return (
    <div data-body="rack" className="grid gap-3">
      <p className="text-small text-fg-muted">
        {members.length >= seats ? `All ${inWords(seats)} seats are taken` : `${sentence(inWords(members.length))} of ${inWords(seats)} seats taken`}
      </p>
      <ul aria-hidden="true" className="m-0 grid list-none p-0" style={{ gridTemplateColumns: `repeat(${seats}, minmax(0, 1fr))` }}>
        {Array.from({ length: seats }, (_, i) => {
          const m = members[i];
          return (
            <li key={m?.id ?? i} className="@container grid aspect-square bg-slot shadow-[inset_0_0_0_1px_var(--canvas)] forced-colors:border">
              {m && !m.invited && <Avatar name={m.name} className="size-full! *:size-full! *:size-full! **:text-[length:max(var(--type-caption-size),34cqi)]! **:font-title" />}
              {m?.invited && <span className="grid size-full place-items-center bg-block text-[length:max(var(--type-caption-size),34cqi)] font-title text-fg-muted">{m.email.charAt(0).toUpperCase()}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
