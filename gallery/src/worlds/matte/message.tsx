/** Message, the Matte body of an agent's turn (the part is components/message.tsx): the answer is ink. Thinking and working lines keep their grey. */
import type { ReactNode } from "react";

export function MessageMatteTurn({ children }: { children: ReactNode }) {
  return <div data-body="matte" className="flex flex-col gap-3 text-body text-fg">{children}</div>;
}
