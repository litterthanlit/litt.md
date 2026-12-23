import type { ReactNode } from "react";
import { AgentChat } from "@/blocks/agent";
import { DeviceProvider } from "@/motion";
import { HALO_PICTURE } from "../halo-picture";
import { Page, Stage, useReplay, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "agent",
  title: "Agent",
  lede: "A chat with an agent beside the work it makes.",
  order: 30.5, group: "Blocks",
  verbs: ["watch", "type"],
  summary:
    "Matter, a studio's agent, fixes the failing Halo build and waits for you at the deploy. Beside the chat stands the thing it made most recently: the changed files after the edit, then the site once the build passes. On a phone the work fills the screen and words come from the bottom.",
  tiers: ["instant", "responsive"],
  block: "agent",
};

/** A window onto the app: the page's own canvas with a hairline, so the person's bubble reads as it does in an app. */
function Frame({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={"flex w-full min-w-0 flex-col overflow-hidden rounded-surface bg-canvas outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0 " + className}
    >
      {children}
    </div>
  );
}

function DesktopDemo({ onRestart }: { onRestart: () => void }) {
  return (
    <Frame label="Halo build chat" className="h-180">
      <AgentChat onRestart={onRestart} picture={HALO_PICTURE} />
    </Frame>
  );
}

function PhoneDemo({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[24.375rem]">
      <DeviceProvider mode="phone">
        <Frame label="Halo build chat on a phone" className="h-176">
          <AgentChat onRestart={onRestart} label="Conversation with Matter on a phone" picture={HALO_PICTURE} />
        </Frame>
      </DeviceProvider>
    </div>
  );
}

export default function AgentPage() {
  const [run, replayRun] = useReplay();
  const [phone, replayPhone] = useReplay();
  return (
    <Page meta={meta}>
      <Stage
        title="The run, on a desktop"
        tier="responsive"
        size="lg"
        code="DesktopDemo"
        onReplay={replayRun}
        caption="The stage is empty until Matter has made something, so the chat starts with the whole frame. After the edit the changed files stand beside it, with Keep and Undo. Once the build passes the site takes their place, and the files are one press away. The other runs open from the words that count them. While the approval waits, its answer is the one accent fill."
      >
        <div className="w-full min-w-0">
          <DesktopDemo key={run} onRestart={replayRun} />
        </div>
      </Stage>

      <Stage
        title="On a phone"
        tier="responsive"
        size="lg"
        code="PhoneDemo"
        onReplay={replayPhone}
        caption="The work is the ground. When Matter asks, the question and two buttons come up from the bottom, with the command it wants to run. Otherwise one message field waits there. Drag the handle up to read the conversation, or press it, and press the run's title to switch runs."
      >
        <PhoneDemo key={phone} onRestart={replayPhone} />
      </Stage>
    </Page>
  );
}
