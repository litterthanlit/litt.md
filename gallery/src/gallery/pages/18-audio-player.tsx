import { useState } from "react";
import { AudioPlayer } from "@/components/audio-player";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "audio-player",
  title: "Audio player",
  lede: "Play and scrub one clip.",
  ledeByWorld: { device: "Play and scrub one clip on a deck where the waveform is the scrubber." },
  order: 1.0003,
  group: "Tools",
  verbs: ["press", "drag"],
  worlds: ["flat", "device"],
  summary:
    "A compact audio player on one line of white Depth paper: a flat Play/Pause glyph, the track title with its quiet subtitle, and the time left. The card is the bar: a faint blue fill sweeps across it as it plays with a blue line along its bottom edge. Pass any audio URL or drive it from your own player. Device draws the same player as a frameless deck where the waveform is the scrubber, with a Play key and a timecode.",
  summaryByWorld: {
    device: "An audio player as a frameless deck: the waveform is the scrubber and swells where the sound is, passed bars turn ink, and the Play key stays down with its light while the clip plays. A timecode reads beside it. Pass any audio URL or drive it from your own player.",
  },
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Pressing Play swaps the glyph on Depth's responsive spring and the card's own fill and bottom line advance with the clock; dragging or clicking anywhere on the card scrubs 1:1 with pointer capture, and pressing the glyph shrinks it to 0.96. Under reduced motion every change lands at once.",
};

export const docs: PageDocs = {
  components: ["audio-player"],
  exports: ["AudioPlayer"],
  usage: `import { AudioPlayer } from "@/components/audio-player";

<AudioPlayer
  title="Kyoto rain, take 3"
  subtitle="Field recording · Tape"
  src="/audio/kyoto-rain.mp3"
  length={42}
/>`,
  use: [
    "Studio logs, music sketches, voice notes or short podcast clips on a personal site where play and scrub are the whole job.",
    "A clean title with tabular time left, where the card itself shows progress and nothing else is added.",
  ],
  skip: [
    "Another world's page. AudioPlayer has its own body for Depth and Device, and needs data-material=\"flat\" or \"device\" on <html>.",
    "Long-form podcast apps that need queues, chapter lists, speed controls or volume mixers.",
    "Live microphone metering. Use VU meter.",
  ],
  keyboard: [
    [["Tab"], "Moves from the Play/Pause button to the scrubber, which is the whole card."],
    [["Space", "Enter"], "Toggles play and pause from either the button or the scrubber."],
    [["←", "→"], "Seeks 5 seconds back or forward (hold Shift for 1 second)."],
    [["Home", "End"], "Jumps to the start or end of the clip."],
  ],
  a11y: [
    "The Play/Pause button is a 44px target with aria-pressed and a full name (\"Play Kyoto rain, take 3\").",
    "The card is one slider (role=\"slider\") named for the track and announcing elapsed and total time (\"0:14 of 0:42\"); the time left is read as \"minus 0:28\".",
    "Play and pause changes are announced once in a polite status.",
    "Progress follows the clock with no easing, and under reduced motion the glyph updates immediately with no scaling.",
  ],
};

function TrackDemo() {
  return <AudioPlayer title="Kyoto rain, take 3" subtitle="Field recording" length={42} defaultTime={14} />;
}

/** Self-running tile: silently advances the playhead across the card until a hand arrives. */
const RUN_TIMES = [14, 19, 25, 31, 9] as const;

function TrackTile() {
  const [time, setTime] = useState<number>(RUN_TIMES[0]);
  const run = useSelfRun((n) => setTime(RUN_TIMES[(n + 1) % RUN_TIMES.length]!), { every: 1700, first: 900 });
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <AudioPlayer key={time} title="Kyoto rain, take 3" subtitle="Field recording" length={42} defaultTime={time} />
    </div>
  );
}

function TakeDemo() {
  return <AudioPlayer title="take_1191.wav" subtitle="48 kHz · 24 bit · Mono" length={24} defaultTime={6} />;
}

function VoiceNoteDemo() {
  return <AudioPlayer title="Design review note" subtitle="Voice memo · 18 Nov" length={68} defaultTime={26} />;
}

export default function AudioPlayerPage() {
  return (
    <Page meta={meta} docs={docs} tile={<TrackTile />}>
      <Stage
        title="Play and scrub"
        tier="responsive"
        code="TrackDemo"
        caption="Press play for a quiet studio motif, or drag anywhere across the card to scrub. Space toggles playback and arrow keys seek five seconds at a time."
        byWorld={{
          device: {
            demo: <TakeDemo />,
            title: "Scrub the waveform",
            code: "TakeDemo",
            caption: "Press Play: the key stays down with its light and the wave swells where the sound is. Drag anywhere along the waveform to move.",
          },
        }}
      >
        <TrackDemo />
      </Stage>

      <Stage
        title="Voice note"
        tier="responsive"
        code="VoiceNoteDemo"
        caption="A longer clip keeps the same one-line footprint; the subtitle gives way before the title or the time does."
      >
        <VoiceNoteDemo />
      </Stage>

      <TryIt
        lead={false}
        of="AudioPlayer"
        component={AudioPlayer}
        props={{ title: "Kyoto rain, take 3", subtitle: "Field recording", length: 42, defaultTime: 14 }}
        controls={["title", "subtitle", "length"]}
      />
    </Page>
  );
}
