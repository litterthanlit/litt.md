/**
 * A frozen tab answers nothing, and evaluate() has no time limit, so one tab can hold a check until GitHub stops the job
 * without saying where. watchTabs(browser) ends the run instead, and names the page, the script it was running (the
 * debugger can stop a busy tab, but only if it was on beforehand) and what each browser process was using. A tab that is
 * merely slow is noted once, sooner than the checks' own 30s limits give up on it, so their failure comes with a reason.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";

const LIMIT = 120_000;
const SLOW = 20_000;
/** A slow machine has many slow tabs, and three are enough to read. */
const NOTES = 3;

async function running(cdp, urls) {
  const paused = new Promise((done) => cdp.once("Debugger.paused", done));
  cdp.send("Debugger.pause").catch(() => {});
  const at = await Promise.race([paused, new Promise((done) => setTimeout(done, 4_000))]);
  if (!at) return "no script";
  cdp.send("Debugger.resume").catch(() => {});
  return at.callFrames.slice(0, 12).map((f) => `${f.functionName || "(anonymous)"} ${urls.get(f.location.scriptId) || "?"}:${f.location.lineNumber + 1}:${f.location.columnNumber + 1}`).join(" < ");
}

/** What a slow tab is waiting for: its errors, the files it asked for and never got, whether it still draws, and what opened. */
async function waiting(pg, { errors, asked }) {
  const seen = pg.evaluate(() => ({
    drawn: document.visibilityState,
    loaded: document.readyState,
    fonts: document.fonts.status,
    buttons: [...document.querySelectorAll("main [data-variants], main [data-try-toggle], main [data-props]")].map((b) => `${b.textContent.trim()} ${b.ariaExpanded}`),
    tryIt: document.querySelector("#try-it")?.checkVisibility() ?? "not there",
    placeholders: document.querySelectorAll("main [aria-hidden].min-h-80").length,
  }));
  const frame = pg.evaluate(() => new Promise((done) => requestAnimationFrame(() => done("draws frames"))));
  const soon = (work, late) => Promise.race([work.catch((e) => e.message.split("\n")[0]), new Promise((done) => setTimeout(() => done(late), 3_000))]);
  return [
    `page: ${JSON.stringify(await soon(seen, "answers nothing"))}, ${await soon(frame, "draws no frames")}`,
    `still loading: ${[...asked].join(", ") || "nothing"}`,
    `errors: ${errors.join(" | ") || "none"}`,
  ];
}

export function watchTabs(browser, limit = LIMIT) {
  const open = new Map();
  let notes = 0;
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const ctx = await newContext(options);
    const newPage = ctx.newPage.bind(ctx);
    ctx.newPage = async () => {
      const pg = await newPage();
      const urls = new Map();
      const cdp = await ctx.newCDPSession(pg);
      cdp.on("Debugger.scriptParsed", (s) => urls.set(s.scriptId, s.url.split("/").pop()));
      await cdp.send("Debugger.enable");
      const tab = { since: Date.now(), cdp, urls, errors: [], asked: new Set() };
      const name = (request) => request.url().split("/").pop();
      pg.on("pageerror", (e) => tab.errors.push(e.message.split("\n")[0]));
      pg.on("request", (request) => tab.asked.add(name(request)));
      for (const over of ["requestfinished", "requestfailed"]) pg.on(over, (request) => tab.asked.delete(name(request)));
      /* A check that reads many pages in one tab starts its two minutes again on each. */
      pg.on("framenavigated", (frame) => { if (frame === pg.mainFrame()) tab.since = Date.now(); });
      open.set(pg, tab);
      pg.once("close", () => open.delete(pg));
      return pg;
    };
    return ctx;
  };
  const look = async () => {
    for (const [pg, tab] of open) {
      if (tab.noted || notes >= NOTES || Date.now() - tab.since < Math.min(SLOW, limit / 2)) continue;
      tab.noted = true;
      notes++;
      const took = Math.round((Date.now() - tab.since) / 1000);
      for (const line of await waiting(pg, tab)) console.log(`  slow tab ${pg.url()} (${took}s) ${line}`);
      console.log(`  slow tab ${pg.url()} (${took}s) script: ${await running(tab.cdp, tab.urls)}`);
    }
    const stuck = [...open].filter(([, tab]) => Date.now() - tab.since > limit);
    if (!stuck.length) return;
    for (const [pg, { cdp, urls }] of stuck) {
      console.log(`✗ ${pg.url().split("#").pop()}: this tab has been open ${limit / 1000}s and will not finish. It was running:`);
      for (let i = 0; i < 4; i++) console.log(`    ${await running(cdp, urls)}`);
    }
    try {
      const busy = execSync("ps -eo pcpu,etimes,stat,wchan:20,args --sort=-pcpu").toString().split("\n").slice(0, 14);
      console.log(busy.map((l) => l.replace(/\/\S*\/|--(?!type=)\S+ ?/g, "").slice(0, 110)).join("\n"));
      /* A tab that runs no script is locked inside the browser: which thread waits on what, in the tabs as old as this one. */
      const pids = execSync("pgrep -f -- --type=renderer").toString().trim().split("\n").filter((pid) => fs.existsSync(`/proc/${pid}/task`) && Number(execSync(`ps -o etimes= -p ${pid} || echo 0`)) > (limit / 1000) * 0.8);
      const read = (file) => { try { return fs.readFileSync(file, "utf8").trim(); } catch { return "?"; } };
      for (const pid of pids.slice(0, 3)) {
        const threads = fs.readdirSync(`/proc/${pid}/task`).map((id) => `${read(`/proc/${pid}/task/${id}/comm`)} ${read(`/proc/${pid}/task/${id}/wchan`)}`);
        console.log(`threads of tab process ${pid}: ${threads.join(", ")}`);
      }
    } catch {
      /* no ps here: the page and its script are enough to start from */
    }
    process.exit(1);
  };
  /* One look at a time: asking a stuck tab takes longer than the wait between looks. */
  const next = () => setTimeout(() => look().then(next), 5_000).unref();
  next();
  return browser;
}
