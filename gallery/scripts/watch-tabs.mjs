/**
 * A frozen tab answers nothing, and evaluate() has no time limit, so one tab can hold a check until GitHub stops the job
 * without saying where. watchTabs(browser) ends the run instead, and names the page, the script it was running (the
 * debugger can stop a busy tab, but only if it was on beforehand) and what each browser process was using.
 */
import { execSync } from "node:child_process";

const LIMIT = 120_000;

async function running(cdp, urls) {
  const paused = new Promise((done) => cdp.once("Debugger.paused", done));
  cdp.send("Debugger.pause").catch(() => {});
  const at = await Promise.race([paused, new Promise((done) => setTimeout(done, 4_000))]);
  if (!at) return "no script";
  cdp.send("Debugger.resume").catch(() => {});
  return at.callFrames.slice(0, 12).map((f) => `${f.functionName || "(anonymous)"} ${urls.get(f.location.scriptId) || "?"}:${f.location.lineNumber + 1}:${f.location.columnNumber + 1}`).join(" < ");
}

export function watchTabs(browser, limit = LIMIT) {
  const open = new Map();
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
      open.set(pg, { since: Date.now(), cdp, urls });
      pg.once("close", () => open.delete(pg));
      return pg;
    };
    return ctx;
  };
  const timer = setInterval(async () => {
    const stuck = [...open].filter(([, tab]) => Date.now() - tab.since > limit);
    if (!stuck.length) return;
    clearInterval(timer);
    for (const [pg, { cdp, urls }] of stuck) {
      console.log(`✗ ${pg.url().split("#").pop()}: this tab has been open ${limit / 1000}s and will not finish. It was running:`);
      for (let i = 0; i < 4; i++) console.log(`    ${await running(cdp, urls)}`);
    }
    try {
      const busy = execSync("ps -eo pcpu,etimes,stat,wchan:20,args --sort=-pcpu").toString().split("\n").slice(0, 14);
      console.log(busy.map((l) => l.replace(/\/\S*\/|--(?!type=)\S+ ?/g, "").slice(0, 110)).join("\n"));
    } catch {
      /* no ps here: the page and its script are enough to start from */
    }
    process.exit(1);
  }, 5_000);
  timer.unref();
  return browser;
}
