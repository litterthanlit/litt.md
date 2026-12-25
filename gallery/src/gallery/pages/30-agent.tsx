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
    "Matter, a studio's agent, fixes the failing Halo build and waits for you at the deploy. At any moment there is the work, one sentence and one thing to do; how it got there folds into one line. On a phone the work fills the screen and words come from the bottom.",
  tiers: ["instant", "responsive"],
  block: "agent",
};

/** A window onto the app: the page's own canvas with a hairline, so the person's bubble reads as it does in an app. In Matte the app is a white window on a grey mat. */
function Frame({ label, phone = false, className = "", children }: { label: string; phone?: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      data-screen-frame={phone ? "phone" : ""}
      className={"flex w-full min-w-0 flex-col overflow-hidden rounded-surface bg-canvas outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0 in-[[data-material=matte]]:p-2 sm:in-[[data-material=matte]]:p-5 " + className}
    >
      <div className="min-h-0 w-full min-w-0 flex-1 in-[[data-material=matte]]:overflow-hidden in-[[data-material=matte]]:rounded-surface in-[[data-material=matte]]:shadow-(--block-lift)">{children}</div>
    </div>
  );
}

function DesktopDemo() {
  return (
    <Frame label="Halo build chat" className="h-180">
      <AgentChat picture={HALO_PICTURE} />
    </Frame>
  );
}

function PhoneDemo() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[24.375rem]">
      <DeviceProvider mode="phone">
        <Frame label="Halo build chat on a phone" phone className="h-176">
          <AgentChat label="Conversation with Matter on a phone" picture={HALO_PICTURE} />
        </Frame>
      </DeviceProvider>
    </div>
  );
}

export default function AgentPage() {
  const [run, replayRun] = useReplay();
  const [phone, replayPhone] = useReplay();
  return (
    <Page
      meta={meta}
      /* A tile holds still, so it shows the run's end: Halo live, and not the empty chat it starts from. */
      tile={
        <Frame label="Halo build chat" className="h-180">
          <AgentChat finished picture={HALO_PICTURE} />
        </Frame>
      }
    >
      <Stage
        title="The run, on a desktop"
        tier="responsive"
        size="lg"
        code="DesktopDemo"
        onReplay={replayRun}
        caption="The chat starts with the whole frame, because nothing is made yet. After the edit the changed files stand beside it, with Keep and Undo. Once the build passes the site takes their place, and the files are one press away. The thought, the plan and the calls are behind one grey line. The question names the command it will run, and its answer is the one accent fill."
      >
        <div className="w-full min-w-0">
          <DesktopDemo key={run} />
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
        <PhoneDemo key={phone} />
      </Stage>
    </Page>
  );
}
