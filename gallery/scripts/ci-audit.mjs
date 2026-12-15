// Read-only, on demand. Run from the repository root with an authenticated gh CLI.
// Uses at most one jobs request per run (the Gallery matrix fits on a single page).
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import assert from "node:assert/strict";

const exec = promisify(execFile);
const api = async (path) => JSON.parse((await exec("gh", ["api", "repos/{owner}/{repo}/actions/" + path], { maxBuffer: 8 << 20 })).stdout);
const seconds = (a, b) => Math.max(0, (Date.parse(b) - Date.parse(a)) / 1000);
const duration = (s) => seconds(s.started_at, s.completed_at);
const percentile = (values, p) => values.toSorted((a, b) => a - b)[Math.ceil(values.length * p) - 1];

function metrics(run, jobs) {
  // Job timestamps can exclude time waiting on upstream jobs and runner capacity.
  // Report the workflow's initial wait separately from per-job queue times.
  const active = jobs.filter(j => j.started_at && j.completed_at && j.conclusion !== "skipped");
  const timings = active.map(j => {
    const work = j.steps.filter(s => s.started_at && s.completed_at && s.conclusion !== "skipped" &&
      (s.name === j.name || /^(Verify|Build|Runtime regressions|Homepage|Matter UI|Registry lock|Repository invariants|Select checks)/.test(s.name)));
    const total = duration(j);
    const execution = work.reduce((sum, step) => sum + duration(step), 0);
    return { name: j.name, wait: seconds(j.created_at, j.started_at), setup: total - execution, execution, total };
  });
  return {
    elapsed: seconds(run.created_at, run.updated_at),
    first: seconds(run.created_at, active.map(j => j.started_at).sort()[0]),
    minutes: timings.reduce((sum, t) => sum + Math.ceil(t.total / 60), 0),
    timings,
  };
}

// Include queue time when ranking jobs. The slowest job to start can also be
// the last to finish, even if its own checks are short. When `active` is given,
// ignore retired or renamed job names from older runs in the sample window.
function slowest(timings, active) {
  const groups = new Map();
  for (const job of timings) {
    if (active && !active.has(job.name)) continue;
    if (!groups.has(job.name)) groups.set(job.name, []);
    groups.get(job.name).push(job);
  }
  const median = jobs => percentile(jobs.map(j => j.wait + j.total), 0.5);
  return [...groups.values()].sort((a, b) => median(b) - median(a)).slice(0, 3);
}

function report(title, rows, fields) {
  if (!rows.length) return;
  const stats = fields.map(key => {
    const values = rows.map(r => r[key]);
    return key + " " + [0.5, 0.95].map(p => percentile(values, p)).join("/");
  });
  console.log(title + " (n=" + rows.length + ")  " + stats.join("  "));
}

if (process.argv[2] === "--self-test") {
  const at = (s) => new Date(s * 1000).toISOString();
  const result = metrics({ created_at: at(0), updated_at: at(70) }, [{
    name: "test", created_at: at(2), started_at: at(5), completed_at: at(66),
    steps: [{ name: "test", started_at: at(10), completed_at: at(64) }],
  }]);
  assert.deepEqual(result, { elapsed: 70, first: 5, minutes: 2, timings: [{ name: "test", wait: 3, setup: 7, execution: 54, total: 61 }] });
  const samples = [
    { name: "retired", wait: 0, total: 999 },
    { name: "normally fast", wait: 0, total: 5 }, { name: "normally fast", wait: 0, total: 100 },
    { name: "queued", wait: 30, total: 2 }, { name: "slow", wait: 0, total: 21 },
    { name: "quick", wait: 0, total: 1 },
  ];
  const active = new Set(["normally fast", "queued", "slow", "quick"]);
  assert.deepEqual(slowest(samples, active).map(group => group[0].name), ["queued", "slow", "normally fast"]);
  assert.equal(percentile([3, 5, 1, 4, 2], 0.95), 5);
} else {
  const count = Number(process.argv[2] ?? 150);
  assert.ok(Number.isInteger(count) && count > 0 && count <= 150, "Choose 1–150 runs");
  const runs = [];
  for (let page = 1; runs.length < count; page++) {
    const { workflow_runs } = await api("workflows/gallery.yml/runs?status=completed&per_page=100&page=" + page);
    runs.push(...workflow_runs.slice(0, count - runs.length));
    if (workflow_runs.length < 100) break;
  }
  const groups = new Map();
  console.log("p50/p95 in seconds, except minutes (rounded runner-minutes, not billing). Setup includes overhead.");
  console.log("Completed runs by result", Object.fromEntries([...new Set(runs.map(r => r.conclusion))].map(c => [c, runs.filter(r => r.conclusion === c).length])));
  // Compare complete green runs only. Reruns mix separate attempts and idle time.
  const pending = runs.filter(r => r.conclusion === "success" && r.run_attempt === 1);
  async function worker() {
    while (pending.length) {
      const run = pending.pop();
      const { jobs, total_count } = await api("runs/" + run.id + "/jobs?per_page=100");
      assert.equal(jobs.length, total_count, "Incomplete job list");
      const { timings, ...row } = metrics(run, jobs);
      const ran = name => jobs.some(j => j.steps?.some(step => step.name === name && step.conclusion === "success"));
      const mode = timings.length > 3 ? "full" : ran("Homepage and selected pages") ? "targeted" :
        ran("Repository invariants") ? "docs" : "small";
      const generation = ran("Check for documentation-only changes") ? "current" : "legacy";
      const group = [run.event, mode, generation].join(" ");
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push({ ...row, createdAt: Date.parse(run.created_at), timings });
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  for (const [group, rows] of groups) {
    report(group, rows, ["elapsed", "first", "minutes"]);
    const jobs = rows.flatMap(r => r.timings);
    const fields = ["wait", "setup", "execution", "total"];
    report("  jobs", jobs, fields);
    if (group.split(" ")[1] === "full") {
      const latest = rows.reduce((a, b) => (a.createdAt >= b.createdAt ? a : b));
      const active = new Set(latest.timings.map(t => t.name));
      for (const samples of slowest(jobs, active)) report("    " + samples[0].name, samples, fields);
    }
    // Only warn on comparable samples. A busy runner must never mask a real failure.
    const budget = { full: 420, targeted: 180, docs: 20 }[group.split(" ")[1]];
    if (budget && rows.length >= 5 && percentile(rows.map(r => r.elapsed), 0.5) > budget) {
      console.warn("  Median exceeds the " + budget + "s target");
    }
  }
}
