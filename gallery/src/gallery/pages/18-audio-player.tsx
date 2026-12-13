import { useState } from "react";
import { AudioPlayer } from "@/components/audio-player";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";
import { useSelfRun } from "../self-run";

export const meta: PageMeta = {
  id: "audio-player",
  title: "Audio player",
  lede: "Play and scrub a clip on one paper.",
  order: 1.0003,
  group: "Tools",
  verbs: ["press", "drag"],
  worlds: ["flat"],
  summary:
    "A compact audio player on one white Depth paper: an ink Play/Pause circle, the track title, tabular elapsed and total time, and a scrubbable bar waveform in ink over grey bubbles. Pass any audio URL or drive it from your own player. It belongs to Depth.",
  tiers: ["instant", "responsive"],
  mechanism:
    "Nothing moves on load. Pressing Play swaps the icon on Depth's responsive spring and advances the ink across the waveform bars; dragging or clicking anywhere on the bars scrubs 1:1 with pointer capture, and pressing the Play circle shrinks it to 0.96. Under reduced motion every change lands at once.",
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
    "Pairing a quiet waveform with a clean title and tabular time, without chrome or playback clutter.",
  ],
  skip: [
    "Another world's page. AudioPlayer belongs to Depth's white paper on the grey ground, and needs data-material=\"flat\" on <html>.",
    "Long-form podcast apps that need queues, chapter lists, speed controls or volume mixers.",
    "Live microphone metering. Use VU meter.",
  ],
  keyboard: [
    [["Tab"], "Moves from the Play/Pause circle to the waveform scrubber."],
    [["Space", "Enter"], "Toggles play and pause from either the button or the waveform."],
    [["←", "→"], "Seeks 5 seconds back or forward along the waveform (hold Shift for 1 second)."],
    [["Home", "End"], "Jumps to the start or end of the clip."],
  ],
  a11y: [
    "The Play/Pause button is a 44px circle with aria-pressed and a full name (\"Play Kyoto rain, take 3\").",
    "The waveform is one native slider (role=\"slider\") announcing elapsed and total time (\"0:14 of 0:42\"), never 36 separate tab stops.",
    "Play and pause changes are announced once in a polite status.",
    "Under reduced motion icons and bars update immediately with no scaling.",
  ],
};

const VOICE_PEAKS = [
  0.18, 0.28, 0.52, 0.68, 0.44, 0.22, 0.62, 0.86, 0.74, 0.42, 0.3, 0.76,
  0.94, 0.82, 0.48, 0.24, 0.58, 0.78, 0.88, 0.66, 0.34, 0.2, 0.46, 0.72,
  0.84, 0.56, 0.36, 0.68, 0.9, 0.62, 0.4, 0.52, 0.34, 0.26, 0.2, 0.16,
];

function TrackDemo() {
  return <AudioPlayer title="Kyoto rain, take 3" subtitle="Field recording" length={42} defaultTime={14} synth />;
}

/** Self-running tile: silently advances the playhead across the waveform until a hand arrives. */
const RUN_TIMES = [14, 19, 25, 31, 9] as const;

function TrackTile() {
  const [time, setTime] = useState<number>(RUN_TIMES[0]);
  const [playing, setPlaying] = useState(false);
  const run = useSelfRun(
    (n) => {
      if (!playing) setTime(RUN_TIMES[(n + 1) % RUN_TIMES.length]!);
    },
    { every: 1700, first: 900 },
  );
  return (
    <div ref={run.ref} className="grid w-full justify-items-center">
      <AudioPlayer
        title="Kyoto rain, take 3"
        subtitle="Field recording"
        length={42}
        playing={playing}
        onPlayingChange={setPlaying}
        currentTime={time}
        onTimeChange={setTime}
        synth
      />
    </div>
  );
}

function VoiceNoteDemo() {
  return <AudioPlayer title="Design review note" subtitle="Voice memo · 18 Nov" length={68} defaultTime={26} peaks={VOICE_PEAKS} synth />;
}

export default function AudioPlayerPage() {
  return (
    <Page meta={meta} docs={docs} tile={<TrackTile />}>
      <Stage
        title="Play and scrub"
        tier="responsive"
        code="TrackDemo"
        caption="Press the ink circle to play a quiet studio motif, or drag across the waveform bars to scrub. Space toggles playback and arrow keys seek five seconds at a time."
      >
        <TrackDemo />
      </Stage>

      <Stage
        title="Voice note"
        tier="responsive"
        code="VoiceNoteDemo"
        caption="Pass your own normalized peaks array for speech pauses or field recordings, keeping the same one-paper footprint."
      >
        <VoiceNoteDemo />
      </Stage>

      <TryIt
        of="AudioPlayer"
        component={AudioPlayer}
        props={{ title: "Kyoto rain, take 3", subtitle: "Field recording", length: 42, defaultTime: 14, synth: true }}
        controls={["title", "subtitle", "length"]}
      />
    </Page>
  );
}
