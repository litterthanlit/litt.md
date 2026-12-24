import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpIcon, CheckCircleIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, CodeIcon, DownloadIcon, FolderIcon, LockIcon, PauseIcon, PlayIcon, UndoIcon } from "@/components/icons";
import { useMotionDial } from "@/motion";
import { useViewerOpen } from "../viewer";
import { useSelfRun } from "../self-run";
import alpine from "./alpine.svg?raw";
import folder from "./folder.svg";

const workers = [
  ["Trace", "Found the failed request", "Found the failed request"],
  ["Code", "Checking retry logic", "Found five retries"],
  ["Tests", "Replaying timeouts", "Confirmed the delay"],
];

function SymbolMark({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="study-symbol">
      {index === 0 && <>
        {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="20" cy="12" rx="5.6" ry="11" fill="var(--data-blue)" transform={`rotate(${i * 45} 20 20)`} />)}
        <circle cx="20" cy="20" r="5" fill="var(--surface-1)" />
      </>}
      {index === 1 && [16, 8, 0].map((y, i) => <path key={y} d="M2 12 20 3 38 12 20 21Z" transform={`translate(0 ${y})`} fill="var(--data-violet)" opacity={1 - i * .2} />)}
      {index === 2 && [4, 12, 20, 28].map((x, i) => <rect key={x} x={x} y={12 - i * 3} width="6" height="25" rx="3" transform="rotate(18 20 20)" fill="var(--data-amber)" />)}
    </svg>
  );
}

function Panel({ children, type }: { children: ReactNode; type: string }) {
  return <div data-part="paper" className={`matter-paper study-panel ${type}`}>{children}</div>;
}

export function Permission() {
  const [allowed, decide] = useState<boolean | null>(null);
  const [details, show] = useState(false);
  return (
    <Panel type="permission">
      <div className="permission-art" aria-hidden="true">
        <svg viewBox="0 0 64 64">
          <rect width="64" height="64" rx="20" fill="var(--fg)" />
          {Array.from({ length: 12 }, (_, i) => <rect key={i} x="30" y="12" width="4" height="14" rx="2" fill="var(--surface-1)" transform={`rotate(${i * 30} 32 32)`} />)}
        </svg>
        <span>•••</span><img src={folder} alt="" />
      </div>
      <h3 aria-live="polite">{allowed === null ? "Allow folder access?" : allowed ? "Access granted" : "Access denied"}</h3>
      <p>{allowed === null ? "Trace needs to read the Checkout folder to investigate failed payments." : allowed ? "The agent can read Checkout until this run ends." : "The agent will continue without the test files."}</p>
      {allowed === null ? <>
        <button className="scope" aria-expanded={details} onClick={() => show(!details)}><LockIcon />Read only · This run<ChevronDownIcon /></button>
        {details && <p>Only files inside Checkout are visible. The agent can’t edit them or read other folders.</p>}
        <div className="study-actions"><button onClick={() => decide(false)}>Deny</button><button className="blue" onClick={() => decide(true)}>Allow once</button></div>
      </> : <div className="study-actions"><button onClick={() => decide(null)}>Change decision</button></div>}
    </Panel>
  );
}

const scenes = [
  { title: "Alpine dusk", svg: alpine },
  { title: "Blue hour", svg: alpine.replace('class="dusk"', 'class="blue"') },
  { title: "First light", svg: alpine.replace('class="dusk"', 'class="morning"') },
];

async function download(format: string, image: string, title: string) {
  const link = document.createElement("a");
  link.download = title.replace(" ", "-") + "." + format.toLowerCase();
  link.href = image;
  if (format !== "SVG") {
    const source = new Image();
    source.src = image;
    await source.decode();
    const canvas = document.createElement("canvas");
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    canvas.getContext("2d")!.drawImage(source, 0, 0);
    link.href = canvas.toDataURL(format === "PNG" ? "image/png" : "image/jpeg", .95);
  }
  link.click();
}

export function ImageExport() {
  const [format, choose] = useState("PNG");
  const [failed, fail] = useState(false);
  const [index, setIndex] = useState(0);
  const scene = scenes[index];
  const image = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(scene.svg);
  return (
    <Panel type="export">
      <img src={image} alt="Sun over a mountain lake framed by pine trees" width="1600" height="900" />
      <div className="study-line">
        <div aria-live="polite"><h3>{scene.title}</h3><small>1600 × 900 px</small></div>
        <div className="scene-nav">
          <button aria-label="Previous lighting" onClick={() => setIndex((index + scenes.length - 1) % scenes.length)}><ChevronLeftIcon /></button>
          <button aria-label="Next lighting" onClick={() => setIndex((index + 1) % scenes.length)}><ChevronRightIcon /></button>
        </div>
      </div>
      <div role="group" aria-label="Image format" className="formats">
        {["PNG", "JPG", "SVG"].map(f => <button key={f} aria-pressed={format === f} onClick={() => choose(f)}>{f}</button>)}
      </div>
      <div className="study-actions"><button className="blue" onClick={() => { fail(false); download(format, image, scene.title).catch(() => fail(true)); }}><DownloadIcon />Export {format}</button></div>
      {failed && <p role="alert">Couldn’t export the image. Try SVG.</p>}
    </Panel>
  );
}

export function Parallel() {
  const [progress, update] = useState(68);
  const [paused, pause] = useState(false);
  const done = progress === 100;
  const [manual, start] = useState(false);
  const advance = () => update(n => Math.min(n + 1, 100));
  const run = useSelfRun(advance, { every: 2000, first: 3000 });
  useEffect(() => {
    if (!manual || paused || done) return;
    const id = setInterval(advance, 600);
    return () => clearInterval(id);
  }, [manual, paused, done]);
  const code = Math.min(100, 62 + Math.round((progress - 68) * 1.5));
  const totals = [100, code, progress * 3 - 100 - code];
  return (
    <Panel type="parallel">
      <div ref={run.ref}>
        <div className="study-line"><h3>Investigate checkout</h3><strong>{progress}%</strong></div>
        <small aria-live="polite">{done ? "Run complete" : paused ? "Paused" : "3 agents working"}</small>
        <div className="ticks" role="progressbar" aria-label="Investigation" aria-valuenow={progress}>
          {Array.from({ length: 50 }, (_, i) => <i key={i} data-active={i < Math.round(progress / 2)} />)}
        </div>
        {workers.map(([name, task, result], i) => (
          <div className="worker" key={name}>
            <SymbolMark index={i} /><div><strong>{name}</strong><small>{totals[i] === 100 ? result : task}</small></div>
            {totals[i] === 100 ? <span className="text-success-mark"><CheckCircleIcon size={20}/><span className="sr-only">Done</span></span> : <small>{totals[i]}%</small>}
          </div>
        ))}
        <div className="study-actions">
          <button className="ink" onClick={() => {start(true); if (done) update(68); pause(!done && !paused);}}>
            {done || paused ? <PlayIcon /> : <PauseIcon />}{done ? "Run again" : paused ? "Resume" : "Pause"}
          </button>
          {!done && <button onClick={() => update(100)}>Finish run</button>}
        </div>
      </div>
    </Panel>
  );
}

export function ContextMeter() {
  const [compact, change] = useState(false);
  const used = compact ? 40 : 104;
  return (
    <Panel type="context">
      <div className="study-line"><h3>Context</h3><small>{used}k / 128k</small></div>
      <div className="gauge">
        <svg viewBox="0 0 220 145" aria-hidden="true">
          {Array.from({ length: 51 }, (_, i) => (
            <path key={i} transform={`rotate(${-108 + i * 4.32} 110 109)`} d="M110 10v17" strokeLinecap="round" strokeWidth="4.3"
              style={{ "--tick-delay": (compact ? 50-i : i) * 10 + "ms" } as CSSProperties}
              stroke={i >= used * 51 / 128 ? "var(--flat-study-track)" : i >= 36 ? "var(--data-amber)" : "var(--study-blue)"} />
          ))}
        </svg>
        <div aria-live="polite"><strong>{Math.round(used / 128 * 100)}%</strong><small>{128-used}k tokens free</small></div>
      </div>
      <div className="study-actions"><button onClick={() => change(!compact)}>{compact ? "Undo compaction" : "Compact context"}</button></div>
    </Panel>
  );
}

export function Thinking() {
  const [step, setStep] = useState(0);
  const { reduced } = useMotionDial();
  const running = step > 0 && step < 4;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setStep(step + 1), 1800);
    return () => clearTimeout(timer);
  }, [step, running]);
  return (
    <Panel type="thinking">
      <div className="study-line"><h3>Thinking</h3><small>{step === 4 ? "Done" : step ? step + " of 3" : "Ready"}</small></div>
      <svg viewBox="-60 -60 120 120" className="flower" data-running={running} aria-hidden="true">
        {Array.from({length: 12}, (_, i) => <g key={i} transform={`rotate(${i*30})`}>
          <rect x="-5.5" y="-48" width="11" height="32" rx="5.5" style={{animationDelay: -i*.12+"s", fill:`color-mix(in oklab, var(--data-violet) ${i*8}%, var(--study-blue))`}} />
        </g>)}
      </svg>
      <small aria-live="polite">{["Investigate the timeout","Reading checkout logs","Tracing the retry loop","Checking the timeout","Found a retry loop"][step]}</small>
      <div className="study-actions"><button onClick={() => setStep(running ? 0 : reduced ? 4 : 1)}>{running ? "Stop analysis" : step ? "Run again" : "Start analysis"}</button></div>
    </Panel>
  );
}

export function Handoff() {
  const [sent, send] = useState(false);
  return (
    <Panel type="handoff">
      <div className="study-line"><h3>Agent handoff</h3><small aria-live="polite">{sent ? "Received" : "Ready"}</small></div>
      <div className="connection">
        <div><SymbolMark index={0}/>Trace</div>
        <div className="route"><span data-sent={sent}><FolderIcon size={20}/></span></div>
        <div><SymbolMark index={1}/>Code</div>
      </div>
      <small>{sent ? "Code has all 3 files" : "3 files · Checkout investigation"}</small>
      <div className="study-actions"><button className="blue" onClick={() => send(!sent)}>{sent ? "Return to Trace" : "Hand off to Code"}</button></div>
    </Panel>
  );
}

const checkpoints = ["Initial state", "Added a failing test", "Traced the timeout", "Isolated retry logic", "Limited retries", "Updated error copy", "Ran the test suite"];
export function Rewind() {
  const [current, restore] = useState(6);
  const [selected, choose] = useState(4);
  const [previous, remember] = useState<number>();
  const distance = current - selected;
  const undo = distance === 0 && previous !== undefined;
  function apply() {
    if (undo) { restore(previous); choose(previous); remember(undefined); }
    else { remember(current); restore(selected); }
  }
  return (
    <Panel type="rewind">
      <div className="study-line"><h3>Checkpoint rewind</h3><small>12:{21+selected*3}</small></div>
      <div className="study-line"><strong>{checkpoints[selected]}</strong><small>{selected+1} / 7</small></div>
      <div className="ticks rail">
        {Array.from({ length: 49 }, (_, i) => <i key={i} style={{height: i%8 ? 10+10*Math.abs(Math.cos(i*.8)) : 32}} data-active={i <= selected*8}/>)}
        <input aria-label="Checkpoint" type="range" min={0} max={6} value={selected} aria-valuetext={checkpoints[selected]} onChange={e => choose(e.target.valueAsNumber)}/>
      </div>
      <div className="study-actions">
        <small aria-live="polite">{undo ? "Restored" : distance ? Math.abs(distance)+" step"+(Math.abs(distance) === 1 ? "" : "s")+(distance > 0 ? " back" : " ahead") : "Current state"}</small>
        <button className="ink" disabled={!distance && !undo} onClick={apply}>{undo ? "Undo" : "Restore"}</button>
      </div>
    </Panel>
  );
}

export function Review() {
  const [applied, decide] = useState<boolean | null>(null);
  return (
    <Panel type="review">
      {/* status-ok: diff count */}
      <div className="study-line"><CodeIcon/><strong>checkout.ts</strong><small><span className="text-success">+1</span>　<span className="text-danger">−1</span></small></div>
      <h3>Limit payment retries</h3>
      <p>Retry a failed request twice to keep checkout responsive.</p>
      <div className="diff">
        {/* status-ok: diff code */}
        {applied !== true && <code className="text-danger">−　const maxRetries = 5</code>}
        {/* status-ok: diff code */}
        {applied !== false && <code className="text-success">+　const maxRetries = 2</code>}
      </div>
      <small role="status"><CheckCircleIcon className="text-success-mark"/>{applied === null ? "12 tests passed" : applied ? "Edit applied to preview" : "Edit skipped"}</small>
      <div className="study-actions">
        {applied === null && <button onClick={() => decide(false)}>Skip</button>}
        <button className="ink" onClick={() => decide(applied === null ? true : null)}>{applied === null ? "Apply edit" : applied ? "Undo edit" : "Review again"}</button>
      </div>
    </Panel>
  );
}

export function Composer() {
  const [prompt, write] = useState("Find out why checkout times out and suggest a fix.");
  const [model, pick] = useState("Sonnet 5.6");
  const [policy, select] = useState("Ask first");
  const [state, set] = useState<"Draft" | "Working" | "Preview">("Draft");
  useEffect(() => {
    if (state !== "Working") return;
    const id = setTimeout(() => set("Preview"), 1500);
    return () => clearTimeout(id);
  }, [state]);
  const draft = state === "Draft";
  return (
    <Panel type="composer">
      <div className="study-line"><SymbolMark index={0}/><h3>Ask an agent</h3><small role="status">{state}</small></div>
      <textarea aria-label="Prompt" value={state === "Preview" ? "Sample plan · Check the timeout, limit retries and rerun tests." : prompt}
        onChange={e => write(e.target.value)} readOnly={!draft}
        onKeyDown={e => { if (draft && prompt.trim() && e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); set("Working"); } }} />
      <div className="study-actions">
        <select aria-label="Model" value={model} disabled={!draft} onChange={e => pick(e.target.value)}>
          <option>Sonnet 5.6</option><option>Opus 5.6</option><option>GPT-6.3 Astra</option>
        </select>
        <select aria-label="Autonomy" value={policy} disabled={!draft} onChange={e => select(e.target.value)}>
          <option>Ask first</option><option>Plan only</option><option>Auto edit</option>
        </select>
        <button className="blue" disabled={!prompt.trim()} aria-label={draft ? "Send demo prompt" : "Edit prompt"} onClick={() => set(draft ? "Working" : "Draft")}>
          {draft ? <ArrowUpIcon size={20}/> : <UndoIcon size={20}/>}
        </button>
      </div>
    </Panel>
  );
}

const pitches = ["Rest", "C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5"];
const hz = [0, 262, 294, 330, 392, 440, 523, 587, 659];

function ping(audio: AudioContext, pitch: number) {
  if (!pitch) return;
  const time = audio.currentTime;
  const wave = audio.createOscillator();
  const level = audio.createGain();
  wave.frequency.value = hz[pitch];
  level.gain.setValueAtTime(0, time);
  level.gain.linearRampToValueAtTime(.12, time + .012);
  level.gain.exponentialRampToValueAtTime(.0001, time + .46);
  wave.connect(level).connect(audio.destination);
  wave.start(time);
  wave.stop(time + .48);
}

export function Sequencer() {
  const [notes, setNotes] = useState([3, 5, 4, 7, 6, 3, 5, 2]);
  const [beat, setBeat] = useState(-1);
  const [error, setError] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const pattern = useRef(notes);
  const playing = beat >= 0;
  const viewerOpen = useViewerOpen();

  // A second copy can mount in the viewer. Silence the underlying loop.
  useEffect(() => { setBeat(-1); }, [viewerOpen]);

  useEffect(() => {
    pattern.current = notes;
  }, [notes]);
  useEffect(() => {
    if (!playing) return;
    let step = 0;
    function tick() {
      if (audio.current) ping(audio.current, pattern.current[step]);
      setBeat(step);
      step = (step + 1) % pattern.current.length;
    }
    tick();
    const timer = setInterval(tick, 300);
    const stop = () => setBeat(-1);
    document.addEventListener("visibilitychange", stop);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [playing]);
  useEffect(() => () => { void audio.current?.close(); }, []);

  async function toggle() {
    if (playing) return setBeat(-1);
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      setError(false);
      setBeat(0);
    } catch { setError(true); }
  }

  return (
    <Panel type="sequence">
      <div className="study-line"><h3>Melody</h3><small>100 BPM</small></div>
      <div className="notes">
        {notes.map((pitch, i) => (
          <label key={i} data-playing={beat === i}>
            <span style={{ height: 6 + pitch * 11 + "%" }} />
            <input type="range" min={0} max={8} value={pitch} aria-label={`Step ${i+1}`} aria-valuetext={pitches[pitch]}
              onChange={event => {
                const value = Number(event.target.value);
                setNotes(notes.map((n, j) => i === j ? value : n));
              }} />
          </label>
        ))}
      </div>
      <div className="study-actions">
        <button className="ink" onClick={toggle}>{playing ? <PauseIcon /> : <PlayIcon />}{playing ? "Stop" : "Play loop"}</button>
        <button onClick={() => setNotes(notes.map(() => Math.floor(Math.random() * 9)))}>Shuffle</button>
      </div>
      {error && <p role="alert">Audio playback is unavailable in this browser.</p>}
    </Panel>
  );
}
