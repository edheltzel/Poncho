import type { ReactElement } from "react";
import { Callout, Chart, Code, Event, Timeline, Diff, Doc, Figure, FileTree, Stat, Stats, StatusChip, Step, Steps, Tab, Table, Tabs } from "../patterns/react/document";
import * as fx from "./fixture";

function FlowArt() {
  return (
    <svg viewBox="0 0 360 64" role="img" aria-label={fx.figure.nodes.join(" to ")} width="360" height="64">
      {fx.figure.nodes.map((n, i) => (
        <g key={n}>
          <rect x={4 + i * 124} y="12" width="104" height="40" fill="var(--panel)" stroke="var(--ink)" />
          <text x={56 + i * 124} y="37" textAnchor="middle" fill="var(--ink)" fontSize="13">{n}</text>
        </g>
      ))}
    </svg>
  );
}

export const samples: Record<string, ReactElement> = {
  ...Object.fromEntries(fx.callouts.map((c) => [`callout-${c.tone}`, <Callout tone={c.tone} title={c.title}><p>{c.body}</p></Callout>])),
  figure: <Figure caption={fx.figure.caption}><FlowArt /></Figure>,
  table: <Table {...fx.table} />,
  chips: <p>{fx.chips.map((c) => <StatusChip key={c.tone} {...c} />)}</p>,
  "table-status": <Table {...fx.statusTable} />,
  code: <Code {...fx.code} />,
  diff: <Diff {...fx.diff} />,
  tabs: (
    <Tabs label={fx.tabs.label} id={fx.tabs.id}>
      {fx.tabs.items.map((t) => <Tab key={t.id} id={t.id} label={t.label}><p>{t.body}</p>{t.code ? <Code {...t.code} /> : null}</Tab>)}
    </Tabs>
  ),
  steps: <Steps label={fx.steps.label}>{fx.steps.items.map((s) => <Step key={s.title} title={s.title} status={s.status}><p>{s.body}</p></Step>)}</Steps>,
  tree: <FileTree {...fx.tree} />,
  stats: <Stats label={fx.stats.label}>{fx.stats.items.map((s) => <Stat key={s.label} {...s} />)}</Stats>,
  "chart-bar": <Chart {...fx.barChart} />,
  "chart-line": <Chart {...fx.lineChart} />,
  timeline: <Timeline label={fx.timeline.label}>{fx.timeline.items.map((e) => <Event key={e.title} date={e.date} title={e.title} status={e.status}>{e.body ? <p>{e.body}</p> : null}</Event>)}</Timeline>,
  "stats-status": <Stats label={fx.statusStats.label}>{fx.statusStats.items.map((s) => <Stat key={s.label} {...s} />)}</Stats>,
  doc: (
    <Doc id="doc-sample">
      <h3>{fx.prose.heading}</h3>
      <p>{fx.prose.lead}</p>
      <ul>{fx.prose.items.map((i) => <li key={i}>{i}</li>)}</ul>
    </Doc>
  ),
};

export const regressionSamples: Record<string, ReactElement> = {
  "r-callouts": <>{fx.regress.callouts.map((c) => <Callout key={c.id} id={c.id} tone={c.tone}><p>{c.body}</p></Callout>)}</>,
  "r-figures": <Doc>{fx.regress.figures.map((f) => <Figure key={f.caption} caption={f.caption} number={f.number}><p>{f.caption}</p></Figure>)}</Doc>,
  "r-stats": <Stats label={fx.regress.stat.label}><Stat label={fx.regress.stat.label} value={fx.regress.stat.value} /></Stats>,
  "r-diff": <Diff {...fx.regress.diff} />,
  "r-stat-tones": <Stats label="Tones" id="r-stat-tones">{fx.regressStatus.stats.map((s) => <Stat key={s.label} {...s} />)}</Stats>,
  "r-chip-long": (
    <Doc id="r-chip-long">
      <p>Rollout is <StatusChip {...fx.regressStatus.longChip} /> today.</p>
      <Table id="r-chip-long-table" caption="Long chip" columns={["Region", "Status"]} rows={[["LATAM", { chip: fx.regressStatus.longChip }]]} rowHeaders />
    </Doc>
  ),
  "r-tabs": (
    <Tabs label={fx.regress.tabs.label} id={fx.regress.tabs.id}>
      {fx.regress.tabs.items.map((t) => <Tab key={t.id} id={t.id} label={t.label}><p id={t.target}>{t.body}</p></Tab>)}
    </Tabs>
  ),
};

for (const [name, props] of Object.entries(fx.regressCharts)) regressionSamples[name] = <Chart {...props} />;
regressionSamples["r-timeline-long"] = <Timeline label={fx.regressTimeline.label} id={fx.regressTimeline.id}><Event date={fx.regressTimeline.date} title={fx.regressTimeline.title} status="current" /></Timeline>;

export const collisionSamples: Record<string, ReactElement> = {
  "r-collide": <>{fx.regress.collide.map((c) => <Callout key={c.code} tone={c.tone}><Code code={c.code} /></Callout>)}</>,
};

const order: [string, string[]][] = [
  ["Callout", ["callout-note", "callout-tip", "callout-warn", "callout-stop"]],
  ["Figure", ["figure"]],
  ["Table", ["table", "table-status"]],
  ["Status chip", ["chips"]],
  ["Code", ["code"]],
  ["Diff", ["diff"]],
  ["Tabs", ["tabs"]],
  ["Steps", ["steps"]],
  ["File tree", ["tree"]],
  ["Stats", ["stats", "stats-status"]],
  ["Chart", ["chart-bar", "chart-line"]],
  ["Timeline", ["timeline"]],
  ["Prose", ["doc"]],
];

export function Showcase() {
  return (
    <div className="doc doc-showcase">
      {order.map(([name, keys]) => (
        <div key={name} className="demo" data-sample={name}>
          <p className="eyebrow">{name}</p>
          {keys.map((k) => <div key={k}>{samples[k]}</div>)}
        </div>
      ))}
    </div>
  );
}
