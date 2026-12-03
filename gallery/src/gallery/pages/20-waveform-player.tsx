import { WaveformPlayer, type WaveformTake } from "@/components/waveform-player";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "waveform-player",
  title: "Waveform player",
  lede: "A frameless Device waveform scrubber with a signal-red playhead, sculpted micro-keycaps, and smoked-LCD timecode.",
  order: 1.02,
  group: "Agents",
  worlds: ["device"],
  verbs: ["drag", "press", "watch"],
  summary:
    "Scrub and play voice notes, agent audio takes, or field recordings on a clean frameless screen parted by 1px hairlines. Drag anywhere along the monochrome waveform or step with arrow keys to move the knife-thin red playhead; sculpted 2px-skirt micro-keycaps control transport and speed beside a compact smoked-LCD timecode readout. Built for Device.",
  tiers: ["instant"],
  mechanism:
    "The waveform is a native slider with 1:1 pointer capture and keyboard scrubbing (1s per arrow, 5s with Shift, Space to play or pause). The red playhead moves strictly by transform inside a clipped track. Nothing moves or sounds on load; playback and Web Audio detents run only in answer to a hand.",
};

export const docs: PageDocs = {
  components: ["waveform-player"],
  exports: ["WaveformPlayer"],
  usage: `import { WaveformPlayer } from "@/components/waveform-player";

// Needs data-material="device" on <html>.
<WaveformPlayer />`,
  use: [
    "Auditioning voice memos, session recordings, or agent speech clips under Device.",
    "Pairing a direct-manipulation monochrome waveform scrubber with sculpted hardware transport keys and an LCD timecode readout.",
  ],
  skip: [
    "Minimal single-track audio cards without hardware transport keys—use AudioPlayer.",
    "Non-audio indeterminate progress—use TapeProgress or Progress.",
  ],
  keyboard: [
    [["ArrowLeft", "ArrowRight"], "Scrubs backward or forward by 1 second (hold Shift for 5 seconds)."],
    [["Home", "End"], "Jumps to the start or end of the active take."],
    [["Space"], "Plays or pauses while the waveform scrubber is focused."],
  ],
  a11y: [
    "The waveform is a native slider with aria-valuetext announcing current and total time.",
    "Play/Pause uses aria-pressed and every transport key has an explicit accessible name.",
    "Track switches, playback state, and scrub release announce politely in a live status region.",
  ],
};

const VOICE_NOTE: WaveformTake[] = [
  { id: "note-1", title: "deploy_handoff.wav", spec: "Voice memo · 48 kHz · Mono", lengthSec: 16, seed: 404, initialTime: 4.5 },
];

function SessionDeckDemo() {
  return <WaveformPlayer />;
}

function SingleVoiceNoteDemo() {
  return <WaveformPlayer takes={VOICE_NOTE} label="Voice handoff position" />;
}

export default function WaveformPlayerPage() {
  return (
    <Page meta={meta} docs={docs} tile={<SessionDeckDemo />}>
      <Stage
        title="Multi-take session deck"
        tier="instant"
        size="lg"
        code="SessionDeckDemo"
        caption="Drag the red playhead directly across the waveform or use the sculpted transport keycaps to play, switch takes, and step speed."
      >
        <SessionDeckDemo />
      </Stage>

      <Stage
        title="Single voice handoff"
        tier="instant"
        size="lg"
        code="SingleVoiceNoteDemo"
        caption="Pass a single take to drop the take index and turn Previous and Next into instant rewind and end keys."
      >
        <SingleVoiceNoteDemo />
      </Stage>

      <TryIt
        of="WaveformPlayer"
        component={WaveformPlayer}
        props={{ label: "Audio position" }}
        controls={["label"]}
      />
    </Page>
  );
}
