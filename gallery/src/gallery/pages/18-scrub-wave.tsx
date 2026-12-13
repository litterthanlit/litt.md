import { useEffect, useState } from "react";
import { ScrubWave } from "@/components/scrub-wave";
import { useMotionDial } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "scrub-wave",
  title: "Scrub wave",
  lede: "A waveform you drag or tap to move through a sound.",
  order: 0.512,
  group: "Tools",
  verbs: ["drag", "press"],
  worlds: ["flat"],
  summary:
    "A waveform drawn from a seed, the part already played in the ink and the rest in the grey bubble, with a play button and the time as one figure, 0:12 / 0:48. Tap anywhere on it to seek; drag to scrub, and the playhead is under your finger the whole way. Play runs a tiny built-in tone sequence so the playhead moves with something you can hear. It belongs to Flat.",
  tiers: ["instant", "responsive"],
  mechanism:
    "The playhead is one value, and the played bars are the same bars clipped to it, so a drag moves it one to one with no render per frame. Play adds the clock to it and a soft Web Audio tone per beat, louder where the waveform is taller; nothing sounds before a press. Scrubbing while playing seeks: the clock waits under the hand, ticks the tones it passes, and carries on from where you let go. Escape while dragging puts the playhead back. Reduced motion keeps scrubbing and playback and animates nothing else.",
};

export const docs: PageDocs = {
  components: ["scrub-wave"],
  exports: ["ScrubWave"],
  usage: `import { ScrubWave } from "@/components/scrub-wave";

<ScrubWave label="Voice note" seed={7} length={48} defaultTime={12} />`,
  use: [
    "A short sound, voice note or clip under Flat where moving through it with a finger is the point.",
    "A demo of audio that has no file: the tones and the shape come from a seed.",
  ],
  skip: [
    "Another world's page. ScrubWave is drawn in Flat's paper; it needs data-material=\"flat\" on <html>.",
    "Real audio from a file. Use AudioPlayer, which plays a src and keeps its own clock.",
    "Long recordings that need zoom, markers or regions.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the Play button, then the waveform."],
    [["Arrow Right", "Arrow Up"], "Seeks forward five seconds (one with Shift)."],
    [["Arrow Left", "Arrow Down"], "Seeks back five seconds (one with Shift)."],
    [["Home", "End"], "Seeks to the start or the end."],
    [["Space", "Enter"], "Plays or pauses."],
    [["Escape"], "While dragging, puts the playhead back where the press found it."],
  ],
  a11y: [
    "The waveform is role=\"slider\" with a spoken time (\"0:12 of 0:48\"); the bars are hidden from assistive tech.",
    "Play is a real button with aria-pressed and a name that says what it will do, and each change is announced once.",
    "Nothing sounds on load or on arrival: audio starts only from a press on Play, Space or Enter. Pass sound={false} to keep the playhead silent.",
    "Reduced motion keeps playback and scrubbing, which are the user's own motion; only the button's icon swap stops.",
  ],
};

function VoiceNoteDemo() {
  return <ScrubWave label="Voice note" seed={7} length={48} defaultTime={12} />;
}

function SilentDemo() {
  return <ScrubWave label="Field recording" seed={31} length={92} bars={48} defaultTime={0} sound={false} />;
}

function ReplayWave() {
  const { reduced } = useMotionDial();
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (reduced) return;
    const a = window.setTimeout(() => setGo(true), 200);
    return () => window.clearTimeout(a);
  }, [reduced]);
  return <ScrubWave key={String(go)} label="Voice note" seed={7} length={48} defaultTime={reduced ? 12 : 0} defaultPlaying={go} sound={false} />;
}

export const study: PageStudy = {
  object: <ScrubWave label="Voice note" seed={7} length={48} defaultTime={12} />,
  parts: [
    { name: "The play button", selector: "[data-part=pill]" },
    { name: "The time", selector: "[data-part=figure]" },
    { name: "What has played", selector: "[data-part=played]" },
    { name: "What has not", selector: "[data-part=rest]" },
  ],
  states: {
    empty: <ScrubWave label="Voice note" seed={7} length={48} defaultTime={0} />,
    default: <ScrubWave label="Voice note" seed={7} length={48} defaultTime={12} />,
  },
  replay: {
    label: "Replay playing",
    caption: "Watch the playhead run along the waveform from the start, silently.",
    run: () => <ReplayWave />,
  },
};

export default function ScrubWavePage() {
  return (
    <Page meta={meta} docs={docs} study={study} tile={<ScrubWave label="Voice note" seed={7} length={48} defaultTime={12} />}>
      <Stage title="Voice note" tier="responsive" code="VoiceNoteDemo" caption="Press Play for the tones, then drag the waveform: the playhead is under your finger and the sound follows. Tap to seek.">
        <VoiceNoteDemo />
      </Stage>
      <Stage title="Silent, longer" tier="responsive" code="SilentDemo" caption="Another seed, another shape. With sound off the playhead still runs, so it is safe anywhere.">
        <SilentDemo />
      </Stage>
      <TryIt
        of="ScrubWave"
        component={ScrubWave}
        props={{ label: "Voice note", seed: 7, length: 48, bars: 56, defaultTime: 12, sound: true }}
        controls={[
          { name: "seed", type: "number", min: 1, max: 99, step: 1 },
          { name: "bars", type: "number", min: 24, max: 80, step: 8 },
          { name: "sound", type: "boolean" },
        ]}
      />
    </Page>
  );
}
