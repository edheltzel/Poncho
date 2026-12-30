import { compile, run } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import * as components from "../patterns/react/document";
import { assertUniqueBlockIds } from "../patterns/document";

const source = `# Billing retry

We retry failed charges **four** times over seven days.

<Callout tone="warn" title="Ship after QA">
Retries don't start until QA signs off.
</Callout>

<Figure caption="Retry flow" id="mdx-flow">
Queue, charge, notify.
</Figure>

<Table caption="Risks" columns={["Risk", "Impact"]} rows={[["Double charge", { chip: { tone: "stop", label: "High" } }], ["Card expired", "Medium"]]} />

Rollout is <StatusChip tone="info" label="In review" /> until QA signs off.

<Code file="src/retry.ts" lang="ts" highlight={[2]} code={"const a = 1;\\nconst b = a < 2;\\n"} />

<Diff patch={"@@ -1 +1 @@\\n-old\\n+new\\n"} />

<Tabs label="Install">
  <Tab label="Next.js" id="mdx-next">Use the React components.</Tab>
  <Tab label="Astro" id="mdx-astro">Use the Astro files.</Tab>
</Tabs>

<Steps label="Rollout">
  <Step title="Queue" status="done">Charges wait in the queue.</Step>
  <Step title="Notify" status="current">Email the customer.</Step>
</Steps>

<FileTree label="Files" entries={[{ name: "src", children: [{ name: "retry.ts" }] }]} />

<Chart kind="bar" title="Recovered by attempt" summary="The first retry recovers the most." x="attempt" series={[{ key: "n", label: "Recovered" }]} data={[{ attempt: "First", n: 412 }, { attempt: "Second", n: 188 }]} />

<Timeline label="Launch">
  <Event date="2026-12-01" title="EU live" status="done" />
</Timeline>

<Stats label="Results">
  <Stat label="Recovered" value="68%" tone="ok" trend="up" />
</Stats>
`;

export async function mdxSmoke(): Promise<boolean> {
  const results: [string, boolean, string?][] = [];
  try {
    const code = String(await compile(source, { outputFormat: "function-body" }));
    const { default: Content } = await run(code, { ...runtime, baseUrl: import.meta.url });
    const html = renderToStaticMarkup(<components.Doc id="mdx"><Content components={{ ...components }} /></components.Doc>);
    const kinds = [...html.matchAll(/data-block="([a-z]+)"/g)].map((m) => m[1]).join(",");
    const expected = "callout,figure,table,code,diff,tabs,tab,tab,steps,step,step,tree,chart,table,timeline,event,stats";
    results.push(["MDX compiles and renders every component on the server", kinds === expected, kinds]);
    let unique = true;
    try { assertUniqueBlockIds(html); } catch { unique = false; }
    results.push(["MDX output has unique block ids", unique]);
    results.push(["MDX prose and props render", html.includes("<h1>Billing retry</h1>") && html.includes("<strong>four</strong>") && html.includes("a &lt; 2") && html.includes("Double charge")]);
    results.push(["MDX output has no script", !/<script/i.test(html)]);
    results.push(["MDX status chips render in a table cell and in prose", /<td><span class="doc-chip" data-tone="stop"/.test(html) && /<p>Rollout is <span class="doc-chip" data-tone="info"/.test(html) && /class="doc-stat" data-tone="ok"/.test(html)]);
  } catch (e) {
    results.push(["MDX compiles and renders", false, (e as Error).message]);
  }
  for (const [label, ok, note] of results) console.log(`mdx ${ok ? "ok  " : "FAIL"} ${label}${note ? ` (${note})` : ""}`);
  return results.every(([, ok]) => ok);
}
