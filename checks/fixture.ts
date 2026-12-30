import type { CalloutProps, ChartProps, EventProps, TimelineProps, CodeProps, DiffProps, FileTreeProps, StatProps, StatusChipProps, StepProps, TableProps, TabProps } from "../patterns/document";

export const callouts: (CalloutProps & { body: string })[] = [
  { tone: "note", title: "Block ids", body: "Every block carries a stable data-block-id, so review comments can point at it." },
  { tone: "tip", title: "Pass an id", body: "Give blocks an explicit id when an anchor must survive edits to the text." },
  { tone: "warn", title: "Ship after QA", body: "Retries don't start until the billing QA pass is signed." },
  { tone: "stop", title: "Never retry a refund", body: "A refunded charge is final. Retrying it charges the customer twice." },
];

export const figure = { caption: "Retry flow from the queue to the customer.", nodes: ["Queue", "Charge", "Notify"] };

export const table: TableProps = {
  caption: "Retry risks",
  columns: ["Risk", "Impact", "Mitigation", "Cases"],
  rows: [
    ["Double charge", "High", "Idempotency key per attempt", 3],
    ["Card expired", "Medium", "Ask for a new card", 41],
    ["Bank holiday", "Low", "Seven day window & reminder", 0],
  ],
  rowHeaders: true,
  align: ["left", "left", "left", "right"],
};

export const chips: StatusChipProps[] = [
  { tone: "ok", label: "Done" },
  { tone: "warn", label: "At risk" },
  { tone: "info", label: "In review" },
  { tone: "stop", label: "Blocked" },
  { tone: "neutral", label: "Not started" },
];

export const statusTable: TableProps = {
  caption: "Retry rollout by region",
  columns: ["Region", "Owner", "Status", "Note"],
  rows: [
    ["EU", "Billing", { chip: { tone: "ok", label: "Done" } }, "Live since 2 Dec"],
    ["US", "Billing", { chip: { tone: "info", label: "In review" } }, "QA pass booked"],
    ["APAC", "Payments", { chip: { tone: "warn", label: "At risk" } }, "Bank holiday window"],
    ["LATAM", "Payments", { chip: { tone: "stop", label: "Blocked" } }, "Waiting on the card network"],
    ["Africa", "Growth", { chip: { tone: "neutral", label: "Not started" } }, "Next quarter"],
  ],
  rowHeaders: true,
};

export const code: CodeProps = {
  file: "src/retry.ts",
  lang: "ts",
  highlight: [3, 4],
  code: "export async function retry(charge: Charge) {\n  for (let attempt = 1; attempt <= 4; attempt++) {\n    const key = `${charge.id}:${attempt}`;\n    if (await pay(charge, key)) return true;\n  }\n  return false;\n}\n",
};

export const diff: DiffProps = {
  file: "src/retry.ts",
  patch: "--- a/src/retry.ts\n+++ b/src/retry.ts\n@@ -1,5 +1,5 @@\n export async function retry(charge: Charge) {\n-  for (let attempt = 1; attempt <= 3; attempt++) {\n+  for (let attempt = 1; attempt <= 4; attempt++) {\n     const key = `${charge.id}:${attempt}`;\n     if (await pay(charge, key)) return true;\n   }\n",
};

export const tabs: { label: string; id: string; items: (TabProps & { body: string; code?: CodeProps })[] } = {
  label: "Install",
  id: "install",
  items: [
    { id: "install-next", label: "Next.js", body: "Import the React components and render them on the server. Copy patterns/ to src/design/patterns so the @/* alias resolves.", code: { id: "install-next-code", lang: "tsx", code: 'import { Callout } from "@/design/patterns/react/document";\n' } },
    { id: "install-astro", label: "Astro", body: "Import each component from design/patterns/astro." },
    { id: "install-html", label: "HTML", body: "Copy the markup and load document.css after patterns.css." },
  ],
};

export const steps: { label: string; items: (StepProps & { body: string })[] } = {
  label: "Retry rollout",
  items: [
    { title: "Queue", status: "done", body: "Failed charges go to retry_queue." },
    { title: "Notify", status: "current", body: "Email the customer after the second failure." },
    { title: "Escalate", status: "todo", body: "Hand the account to support after the last attempt." },
  ],
};

export const tree: FileTreeProps = {
  label: "Adopted copy of Poncho",
  entries: [
    { name: "design", children: [
      { name: "patterns", children: [
        { name: "tokens.css", note: "the only file a project re-skins" },
        { name: "patterns.css" },
        { name: "document.css", note: "document components" },
        { name: "react", children: [{ name: "document.tsx" }] },
        { name: "astro", children: [{ name: "Callout.astro" }, { name: "Table.astro" }] },
      ] },
    ] },
    { name: "DESIGN.md", note: "section 9 is the skin" },
  ],
};

export const stats: { label: string; items: StatProps[] } = {
  label: "Retry results",
  items: [
    { label: "Recovered", value: "68%", delta: "+12 pts on last month" },
    { label: "Charges", value: 1284 },
    { label: "Median retry", value: "2.1 d", delta: "down from 3.4 d" },
  ],
};

export const statusStats: { label: string; items: StatProps[] } = {
  label: "Rollout health",
  items: [
    { label: "Regions live", value: 1, tone: "ok", trend: "up", delta: "EU this week" },
    { label: "At risk", value: 1, tone: "warn", trend: "flat" },
    { label: "Blocked", value: 1, tone: "stop", trend: "down", delta: "from 2" },
    { label: "In review", value: 1, tone: "info" },
  ],
};

export const regressStatus = {
  stats: [
    { label: "Uptime", value: "99.9%", tone: "ok" as const },
    { label: "Latency", value: "420 ms", tone: "warn" as const },
    { label: "Deploys", value: 3, tone: "info" as const },
    { label: "Errors", value: 12, tone: "stop" as const, status: "Paging on-call" },
  ],
  longChip: { tone: "warn" as const, label: "Waiting for approval from the card network" },
};

export const regress = {
  callouts: [
    { tone: "note" as const, id: "r-note-1", body: "First untitled note." },
    { tone: "note" as const, id: "r-note-2", body: "Second untitled note." },
  ],
  collide: [
    { tone: "tip" as const, code: "alpha" },
    { tone: "tip" as const, code: "beta" },
  ],
  figures: [{ caption: "Set by hand", number: 2 }, { caption: "Numbered by the counter" }],
  stat: { label: "Huge", value: "1,234,567,890,123,456,789" },
  diff: { file: "src/count.ts", patch: "--- a/src/count.ts\n+++ b/src/count.ts\n@@ -1,3 +1,3 @@\n let count = 1;\n---count;\n+++count;\n export { count };\n" },
  tabs: { label: "Regression tabs", id: "rt", items: [{ id: "rt-a", label: "Alpha", body: "First panel." }, { id: "rt-b", label: "Beta", body: "Second panel.", target: "rt-b-target" }] },
};

export const prose = {
  heading: "Billing retry",
  lead: "We retry failed charges four times over seven days. Each attempt reuses the charge id with the attempt number as an idempotency key.",
  items: ["Retries run from the queue worker.", "Customers get one email, after the second failure."],
};

export const barChart: ChartProps = {
  kind: "bar",
  title: "Failed charges recovered by attempt",
  summary: "Most recoveries come on the first retry: 412 charges. The second retry recovers 188, the third 61 and the fourth 9.",
  x: "attempt",
  xLabel: "Attempt",
  series: [{ key: "recovered", label: "Recovered" }],
  data: [{ attempt: "First retry", recovered: 412 }, { attempt: "Second retry", recovered: 188 }, { attempt: "Third retry", recovered: 61 }, { attempt: "Fourth retry", recovered: 9 }],
};

export const lineChart: ChartProps = {
  kind: "line",
  title: "Retries per day",
  summary: "Recovered charges climb from 40 to 96 over the week while failures fall from 70 to 31, crossing on Wednesday.",
  x: "day",
  xLabel: "Day",
  series: [{ key: "recovered", label: "Recovered" }, { key: "failed", label: "Still failing" }],
  data: [{ day: "Mon", recovered: 40, failed: 70 }, { day: "Tue", recovered: 52, failed: 61 }, { day: "Wed", recovered: 66, failed: 55 }, { day: "Thu", recovered: 81, failed: 42 }, { day: "Fri", recovered: 96, failed: 31 }],
};

export const timeline: TimelineProps & { items: (EventProps & { body?: string })[] } = {
  label: "Retry launch",
  items: [
    { date: "2026-11-02", title: "Queue ships", status: "done", body: "Failed charges land in retry_queue." },
    { date: "2026-12-01", title: "EU goes live", status: "current" },
    { date: "Q1 2027", title: "Every region", status: "todo", body: "After the card network signs off." },
  ],
};

export const regressTimeline = { label: "Long event", id: "r-timeline-long", date: "2026-12-16", title: "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW" };

export const regressCharts: Record<string, ChartProps> = {
  "r-chart-bars": {
    kind: "bar", id: "r-chart-bars", title: "Margin by quarter", summary: "Two quarters lose money; the third series is a plan.", x: "q", prefix: "$", decimals: 1,
    series: [{ key: "a", label: "Actual" }, { key: "b", label: "Forecast" }, { key: "c", label: "Plan" }],
    data: [{ q: "Q1", a: 12.5, b: 10, c: 8 }, { q: "Q2 with a label far too long to print", a: -4.25, b: 0, c: 2 }, { q: "Q3", a: -1200.5, b: -900, c: 0 }],
  },
  "r-chart-bars4": {
    kind: "bar", id: "r-chart-bars4", title: "Four bar series", summary: "Each series is one more than the last.", x: "q",
    series: [{ key: "a", label: "One" }, { key: "b", label: "Two" }, { key: "c", label: "Three" }, { key: "e", label: "Four" }],
    data: [{ q: "Q1", a: 1, b: 2, c: 3, e: 4 }],
  },
  "r-chart-longtitle": { kind: "bar", id: "r-chart-longtitle", title: "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", summary: "A chart with a very long title.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "Q1", a: 1 }] },
  "r-chart-longkey": { kind: "line", id: "r-chart-longkey", title: "Long key", summary: "A key with a very long series name.", x: "q", series: [{ key: "a", label: "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW" }, { key: "b", label: "B" }], data: [{ q: "Q1", a: 1, b: 2 }, { q: "Q2", a: 2, b: 1 }] },
  "r-chart-wlabel": { kind: "bar", id: "r-chart-wlabel", title: "Wide label", summary: "One bar with a very wide label.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", a: 3 }, { q: "Short", a: 5 }] },
  "r-chart-million": { kind: "line", id: "r-chart-million", title: "Million", summary: "Values up to one million.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "Q1", a: 250000 }, { q: "Q2", a: 1000000 }] },
  "r-chart-dates": { kind: "line", id: "r-chart-dates", title: "Daily", summary: "Twelve days at one million each.", x: "d", series: [{ key: "a", label: "East" }], data: Array.from({ length: 12 }, (_, i) => ({ d: `2026-01-${String(i + 1).padStart(2, "0")}`, a: 1000000 })) },
  "r-chart-coincident": { kind: "line", id: "r-chart-coincident", title: "Coincident", summary: "Four regions all at 5 in Q1.", x: "q", series: [{ key: "e", label: "East" }, { key: "w", label: "West" }, { key: "s", label: "South" }, { key: "n", label: "North" }], data: [{ q: "Q1", e: 5, w: 5, s: 5, n: 5 }] },
  "r-chart-days50": { kind: "line", id: "r-chart-days50", title: "Fifty days", summary: "Fifty days at one million each.", x: "d", series: [{ key: "a", label: "East" }], data: Array.from({ length: 50 }, (_, i) => ({ d: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), a: 1000000 })) },
  "r-chart-days47": { kind: "line", id: "r-chart-days47", title: "Forty-seven days", summary: "Forty-seven days at one million each.", x: "d", series: [{ key: "a", label: "East" }], data: Array.from({ length: 47 }, (_, i) => ({ d: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), a: 1000000 })) },
  "r-chart-samename": { kind: "line", id: "r-chart-samename", title: "Same prefix", summary: "Four regions with nearly equal Q1 values.", x: "q", series: [{ key: "e", label: "Quarterly subscription revenue East" }, { key: "w", label: "Quarterly subscription revenue West" }, { key: "s", label: "Quarterly subscription revenue South" }, { key: "n", label: "Quarterly subscription revenue North" }], data: [{ q: "Q1", e: 5, w: 4.99, s: 4.98, n: 4.97 }] },
  "r-chart-mmm": { kind: "bar", id: "r-chart-mmm", title: "Wide letters", summary: "One bar with fifty m letters as its label.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm", a: 5 }] },
  "r-chart-cjk": { kind: "bar", id: "r-chart-cjk", title: "Wide glyphs", summary: "One bar with thirty wide glyphs as its label.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "東東東東東東東東東東東東東東東東東東東東東東東東東東東東東東", a: 5 }] },
  "r-chart-trillions": { kind: "bar", id: "r-chart-trillions", title: "Trillions", summary: "One bar at 800 trillion.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "A", a: 8e14 }] },
  "r-chart-tiers": { kind: "line", id: "r-chart-tiers", title: "Tiers", summary: "Tier 1 and Tier 10 forecasts in Q1.", x: "q", series: [{ key: "a", label: "Quarterly subscription revenue Tier 1 Sales annual forecast" }, { key: "b", label: "Quarterly subscription revenue Tier 10 Sales annual forecast" }], data: [{ q: "Q1", a: 5, b: 4.99 }] },
  "r-chart-tech": { kind: "bar", id: "r-chart-tech", title: "Joined emoji", summary: "One bar labelled with seven joined emoji.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "A" + "\u{1F469}\u200D\u{1F4BB}".repeat(7), a: 5 }, { q: "Cafe\u0301 Montre\u0301al \u00B7 Cafe\u0301 Montre\u0301al \u00B7 Cafe\u0301", a: 3 }] },
  "r-chart-trillions-mixed": { kind: "bar", id: "r-chart-trillions-mixed", title: "Trillions both ways", summary: "East loses 400 trillion and West gains 400 trillion.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "East quarterly subscription revenue forecast", a: -4e14 }, { q: "West quarterly subscription revenue forecast", a: 4e14 }] },
  "r-chart-literal": { kind: "line", id: "r-chart-literal", title: "Literal names", summary: "Three series named almost alike, all at 5.", x: "q", series: [{ key: "a", label: "Sales  East" }, { key: "b", label: "Sales East" }, { key: "c", label: "Sales East (1)" }], data: [{ q: "Q1", a: 5, b: 5, c: 5 }] },
  "r-chart-tech18": { kind: "bar", id: "r-chart-tech18", title: "Eighteen joined emoji", summary: "One bar labelled with eighteen joined emoji.", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "A" + "\u{1F469}\u200D\u{1F4BB}".repeat(18), a: 5 }] },
  "r-chart-one": { kind: "line", id: "r-chart-one", title: "One reading", summary: "A single value of 7.", x: "d", series: [{ key: "v", label: "Reading" }], data: [{ d: "Mon", v: 7 }] },
  "r-chart-four": {
    kind: "line", id: "r-chart-four", title: "Four series", summary: "Four series cross around zero.", x: "d", suffix: "%",
    series: [{ key: "a", label: "A" }, { key: "b", label: "B" }, { key: "c", label: "C" }, { key: "e", label: "E" }],
    data: [{ d: "1", a: 0, b: -5, c: 3, e: 0.25 }, { d: "2", a: 2, b: 5, c: -3, e: 1.5 }],
  },
};
