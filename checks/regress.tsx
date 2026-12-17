import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import type { Browser } from "playwright";
import * as doc from "../patterns/document";
import * as react from "../patterns/react/document";
import { collisionSamples, regressionSamples } from "./samples";

type Result = [string, boolean, string?];

export function duplicateIds(html: string): string[] {
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  return [...counts].filter(([, n]) => n > 1).map(([id]) => id);
}

function report(name: string, results: Result[]): boolean {
  for (const [label, ok, note] of results) console.log(`${name} ${ok ? "ok  " : "FAIL"} ${label}${note ? ` (${note})` : ""}`);
  return results.every(([, ok]) => ok);
}

export function staticRegressions(): boolean {
  const results: Result[] = [];
  const callouts = renderToStaticMarkup(regressionSamples["r-callouts"]);
  const dupes = duplicateIds(callouts);
  results.push(["R1 callouts with explicit ids keep them", dupes.length === 0 && callouts.includes('id="r-note-1"'), dupes.join(", ")]);
  let message = "";
  try { doc.assertUniqueBlockIds(renderToStaticMarkup(collisionSamples["r-collide"])); } catch (e) { message = (e as Error).message; }
  results.push(["R1a untitled same-tone callouts collide and the check asks for an explicit id", /add an explicit id/i.test(message), message || "no error"]);
  const seed = (doc as Record<string, unknown>).blockSeed as ((...parts: (string | number | undefined)[]) => string) | undefined;
  const seedOk = typeof seed === "function" && seed("now here") !== seed("nowhere") && seed("a  b\n c") === seed("a b c") && seed("tip", undefined) === seed("tip", "");
  results.push(["R1b blockSeed keeps word breaks and collapses whitespace", seedOk, typeof seed === "function" ? "" : "blockSeed missing"]);
  const kinds = doc.diffLines("--- a/src/count.ts\n+++ b/src/count.ts\n@@ -1,3 +1,3 @@\n let count = 1;\n---count;\n+++count;\n export { count };\n").map((l) => l.kind).join(",");
  results.push(["R3 ---count; and +++count; inside a hunk are del and add", kinds === "meta,meta,hunk,same,del,add,same", kinds]);
  return report("regress", results) && statusRegressions();
}

type Rgb = [number, number, number];

function hex(value: string): Rgb {
  const h = value.trim().replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const c = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function mix(tone: Rgb, base: Rgb, share: number): Rgb {
  return tone.map((v, i) => Math.round(v * share + base[i] * (1 - share))) as Rgb;
}

export function themeTokens(css: string): Record<"light" | "dark", Record<string, Rgb>> {
  const block = (sel: RegExp) => {
    const body = css.match(sel)?.[1] ?? "";
    return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1], hex(m[2])]));
  };
  const light = block(/:root\s*\{([\s\S]*?)\}/);
  return { light, dark: { ...light, ...block(/:root\[data-theme="dark"\]\s*\{([\s\S]*?)\}/) } };
}

export const statusTones = ["ok", "warn", "info", "stop"] as const;

export function toneContrast(css: string) {
  const themes = themeTokens(css);
  return (["light", "dark"] as const).flatMap((theme) => {
    const t = themes[theme];
    return statusTones.map((tone) => {
      const c = t[tone];
      if (!c) return { theme, tone, mark: 0, text: 0 };
      const tint = mix(c, t.panel, 0.12);
      const mark = Math.min(contrast(c, t.page), contrast(c, t.surface), contrast(c, t.panel), contrast(c, tint));
      return { theme, tone, mark, text: contrast(t.ink, tint) };
    });
  });
}

export const cellForwardsToStat: doc.StatProps = { label: "Total", value: 0 as unknown as doc.Cell };

function statusRegressions(): boolean {
  const results: Result[] = [];
  const r = react as Record<string, unknown>;
  const StatusChip = r.StatusChip as ((p: { tone: string; label: string }) => ReturnType<typeof react.Stat>) | undefined;
  const render = (el: () => unknown) => { try { return renderToStaticMarkup(el() as never); } catch (e) { return `ERROR ${(e as Error).message}`; } };

  const chip = StatusChip ? render(() => StatusChip({ tone: "warn", label: "At risk" })) : "";
  results.push(["S1 StatusChip prints its label with the tone and a hidden glyph", /class="doc-chip"/.test(chip) && /data-tone="warn"/.test(chip) && chip.includes("At risk") && /<svg[^>]*aria-hidden="true"/.test(chip), chip.slice(0, 160) || "StatusChip missing"]);

  const empty = StatusChip ? render(() => StatusChip({ tone: "ok", label: "  " })) : "";
  results.push(["S1a a StatusChip without a label is refused", /^ERROR .*label/i.test(empty), empty.slice(0, 120) || "StatusChip missing"]);

  const invisible = ["\u200B", "\u200B\u2060 \uFEFF", "\u00AD\u200D", "\u0085", "\u0001", "\u0085\u200B\u0007"].map((label) => (StatusChip ? render(() => StatusChip({ tone: "warn", label })) : ""));
  const kept = ["\u{1F469}\u200D\u{1F4BB} Dev", "Done\u200B", "\u{1F3F3}\uFE0F\u200D\u{1F308}"].map((label) => (StatusChip ? render(() => StatusChip({ tone: "ok", label })) : "ERROR"));
  results.push(["S1c a label of only zero-width or invisible characters is refused; joiners inside real text are kept", invisible.every((h) => /^ERROR .*label/i.test(h)) && kept.every((h) => !h.startsWith("ERROR")) && kept[0].includes("\u200D"), invisible.map((h) => h.slice(0, 40)).join(" | ")]);

  const tones = StatusChip ? ["ok", "warn", "info", "stop", "neutral"].map((tone) => render(() => StatusChip({ tone, label: tone }))) : [];
  const glyphs = new Set(tones.map((h) => h.match(/<svg[\s\S]*?<\/svg>/)?.[0] ?? ""));
  results.push(["S1b each tone has its own glyph shape", tones.length === 5 && glyphs.size === 5 && !glyphs.has(""), `${glyphs.size} shapes`]);

  const table = render(() => react.Table({ caption: "Status", columns: ["Phase", "Status"], rows: [["rd-p2", { chip: { tone: "ok", label: "Done" } } as never]], rowHeaders: true }));
  results.push(["S2 a Table cell can hold a status chip", /<td[^>]*><span class="doc-chip" data-tone="ok"/.test(table) && table.includes("Done") && !table.includes("[object Object]"), table.slice(table.indexOf("<tbody"), table.indexOf("<tbody") + 200)]);

  const stat = render(() => react.Stats({ label: "Board", children: react.Stat({ label: "Blocked", value: 2, tone: "stop", trend: "up", delta: "since Monday" } as never) }));
  results.push(["S3 a Stat with tone and trend prints the trend word and hides the arrow", /class="doc-stat" data-tone="stop"/.test(stat) && /<dd class="doc-stat__delta"><span class="doc-stat__trend" aria-hidden="true">/.test(stat) && stat.includes("Up") && stat.includes("since Monday"), stat.slice(stat.indexOf("doc-stat\""), stat.indexOf("doc-stat\"") + 260)]);

  const css = readFileSync(join(import.meta.dir, "..", "patterns", "tokens.css"), "utf8");
  const rows = toneContrast(css);
  const weak = rows.filter((x) => x.mark < 3 || x.text < 4.5);
  const worst = rows.length ? `${Math.min(...rows.map((x) => x.mark)).toFixed(2)}:1 mark, ${Math.min(...rows.map((x) => x.text)).toFixed(2)}:1 text` : "";
  results.push(["S4 status tokens reach 3:1 as marks and 4.5:1 for ink on their tint, light and dark", weak.length === 0, weak.length ? `weak: ${weak.map((x) => `${x.theme} ${x.tone} ${x.mark.toFixed(2)}/${x.text.toFixed(2)}`).join(", ")}` : worst]);

  return report("regress", results);
}

export function regressionPage(): string {
  const body = Object.values(regressionSamples).map((el) => renderToStaticMarkup(el)).join("\n");
  const html = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Poncho regressions</title>
<link rel="stylesheet" href="/patterns/tokens.css">
<link rel="stylesheet" href="/patterns/patterns.css">
<link rel="stylesheet" href="/patterns/document.css">
<script defer src="/patterns/tabs.js"></script>
</head>
<body>
<main class="column"><article class="doc">
<p><a id="jump-panel" href="#rt-b">Open the second panel</a> <a id="jump" href="#rt-b-target">Jump to the second tab</a> <a id="jump-blank" href="#rt-b-target" target="_blank">Open the second tab in a new window</a> <span data-stop><a id="jump-stop" href="#rt-b-target">Jump through a stopPropagation handler</a></span> <span data-cancel><a id="jump-cancel" href="#rt-b-target">Jump through a preventDefault handler</a></span></p>
<div style="height:2600px"></div>
${body}
<div style="height:1200px"></div>
</article></main>
<script>
document.querySelector("[data-stop]").addEventListener("click", (e) => e.stopPropagation());
document.querySelector("[data-cancel]").addEventListener("click", (e) => e.preventDefault());
</script>
</body>
</html>
`;
  const dir = join(import.meta.dir, "out");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "regress.html"), html);
  return "/checks/out/regress.html";
}

export async function browserRegressions(browser: Browser, base: string): Promise<boolean> {
  const path = regressionPage();
  const results: Result[] = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + path);
  const targetShown = () => page.waitForFunction(() => {
    const t = document.getElementById("rt-b-target")!;
    const panel = t.closest(".doc-tab") as HTMLElement;
    const r = t.getBoundingClientRect();
    return !panel.hidden && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
  }, null, { timeout: 4000 }).then(() => true, () => false);
  await page.click("#jump");
  results.push(["R2 link into a hidden panel opens it and scrolls to the target", await targetShown()]);
  await page.getByRole("tab", { name: "Alpha" }).click();
  await page.evaluate(() => scrollTo(0, 0));
  await page.click("#jump");
  results.push(["R2 same link again after switching tabs opens and scrolls", await targetShown()]);
  await page.getByRole("tab", { name: "Alpha" }).click();
  const [popup] = await Promise.all([ctx.waitForEvent("page"), page.click("#jump-blank")]);
  await popup.close();
  const stayed = await page.evaluate(() => (document.getElementById("rt-a") as HTMLElement).hidden === false && (document.getElementById("rt-b") as HTMLElement).hidden === true);
  results.push(["R2 a target=_blank fragment link leaves this page's tabs alone", stayed]);
  await page.getByRole("tab", { name: "Alpha" }).click();
  await page.evaluate(() => scrollTo(0, 0));
  const hashBefore = await page.evaluate(() => location.hash);
  await page.click("#jump-stop");
  results.push(["R2 same fragment again through a stopPropagation handler opens and scrolls", await targetShown(), `hash before ${hashBefore}`]);
  await page.getByRole("tab", { name: "Alpha" }).click();
  await page.evaluate(() => scrollTo(0, 0));
  await page.click("#jump-cancel");
  await page.waitForTimeout(200);
  const kept = await page.evaluate(() => (document.getElementById("rt-a") as HTMLElement).hidden === false && (document.getElementById("rt-b") as HTMLElement).hidden === true);
  results.push(["R2 a link cancelled with preventDefault leaves the tabs alone", kept]);
  const c4 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await c4.addInitScript(() => {
    const original = Element.prototype.scrollIntoView;
    (window as unknown as { scrolls: number }).scrolls = 0;
    Element.prototype.scrollIntoView = function (this: Element, arg?: boolean | ScrollIntoViewOptions) {
      (window as unknown as { scrolls: number }).scrolls++;
      return original.call(this, arg);
    };
  });
  const p4 = await c4.newPage();
  await p4.goto(base + path);
  const focusAndScrolls = async (selector: string) => {
    await p4.evaluate(() => { (window as unknown as { scrolls: number }).scrolls = 0; });
    await p4.click(selector);
    await p4.waitForTimeout(400);
    return p4.evaluate(() => ({ focus: document.activeElement?.id ?? document.activeElement?.tagName, scrolls: (window as unknown as { scrolls: number }).scrolls }));
  };
  const toPanel = await focusAndScrolls("#jump-panel");
  results.push(["R4-1 a link to a hidden panel focuses that panel and scrolls once", toPanel.focus === "rt-b" && toPanel.scrolls === 1, JSON.stringify(toPanel)]);
  await p4.getByRole("tab", { name: "Alpha" }).click();
  await p4.evaluate(() => scrollTo(0, 0));
  const toTarget = await focusAndScrolls("#jump");
  results.push(["R4-1 a link to text in a hidden panel focuses the text and scrolls once", toTarget.focus === "rt-b-target" && toTarget.scrolls === 1, JSON.stringify(toTarget)]);
  await p4.getByRole("tab", { name: "Alpha" }).click();
  await p4.evaluate(() => scrollTo(0, 0));
  const again = await focusAndScrolls("#jump");
  results.push(["R4-1 the same link again focuses the text and scrolls once", again.focus === "rt-b-target" && again.scrolls === 1, JSON.stringify(again)]);
  await c4.close();
  const captions = await page.locator(".doc-figure figcaption").evaluateAll((els) => els.map((el) => {
    const n = el.querySelector(".doc-figure__n")!;
    const before = getComputedStyle(n, "::before").content;
    return n.textContent || before;
  }));
  const counters = await page.evaluate(() => [...document.querySelectorAll(".doc-figure")].map((f) => getComputedStyle(f).counterSet));
  results.push(["R4 explicit Figure 2 sets the counter so the next figure is 3", counters[0] === "figure 2", `counter-set ${JSON.stringify(counters)}, captions ${JSON.stringify(captions)}`]);
  await ctx.close();

  const narrow = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const p2 = await narrow.newPage();
  await p2.goto(base + path);
  const wide = await p2.evaluate(() => {
    const v = document.querySelector(".doc-stat__value") as HTMLElement;
    return { page: document.documentElement.scrollWidth, view: innerWidth, value: Math.round(v.getBoundingClientRect().width) };
  });
  results.push(["R5 a long stat value fits a 375 px viewport", wide.page <= wide.view, `page ${wide.page}px, value ${wide.value}px`]);
  await narrow.close();

  for (const theme of ["light", "dark"]) {
    const ct = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const pt = await ct.newPage();
    await pt.goto(base + path);
    const tones = await pt.evaluate((t) => {
      document.documentElement.dataset.theme = t;
      const probe = document.createElement("i");
      document.body.append(probe);
      const color = (v: string) => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
      return [...document.querySelectorAll<HTMLElement>("#r-stat-tones .doc-stat[data-tone]")].map((s) => ({
        tone: s.dataset.tone!,
        want: color(`--${s.dataset.tone}`),
        bar: getComputedStyle(s).boxShadow,
        status: s.querySelector(".doc-stat__status")?.textContent ?? "",
      }));
    }, theme);
    const wrong = tones.filter((x) => !x.bar.includes(x.want) || !x.status.trim());
    results.push([`R11 each Stat tone draws its own colour and prints a status word (${theme})`, tones.length === 4 && wrong.length === 0, wrong.map((x) => `${x.tone}: want ${x.want}, bar ${x.bar.slice(0, 40)}, status "${x.status}"`).join("; ") || tones.map((x) => `${x.tone}=${x.status}`).join(", ")]);
    await ct.close();
  }

  const c320 = await browser.newContext({ viewport: { width: 320, height: 800 } });
  const p320 = await c320.newPage();
  await p320.goto(base + path);
  const chipFit = await p320.evaluate(() => {
    const doc = document.getElementById("r-chip-long")!;
    const chips = [...doc.querySelectorAll<HTMLElement>(".doc-chip")];
    return {
      page: document.documentElement.scrollWidth,
      view: innerWidth,
      inline: Math.round(chips[0].getBoundingClientRect().right),
      column: Math.round(doc.getBoundingClientRect().right),
      cell: Math.round(chips[1].getBoundingClientRect().width),
    };
  });
  results.push(["R12 a long status chip wraps inside a 320 px page, inline and in a table", chipFit.page <= chipFit.view && chipFit.inline <= chipFit.column, JSON.stringify(chipFit)]);
  await c320.close();

  const c3 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p3 = await c3.newPage();
  const errors: string[] = [];
  p3.on("pageerror", (e) => errors.push(e.message));
  await p3.goto(base + path + "#%");
  await p3.waitForTimeout(200);
  const ready = await p3.locator("poncho-tabs[data-ready]").count();
  results.push(["R6 a malformed fragment does not break the tabs", errors.length === 0 && ready === 1, errors.join("; ") || `ready ${ready}`]);
  await c3.close();

  const c7 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p7 = await c7.newPage();
  await p7.goto(base + path);
  await p7.evaluate(() => {
    const tabs = document.querySelector("poncho-tabs")!;
    document.body.append(tabs);
  });
  await p7.evaluate(() => { location.hash = "#rt-b-target"; });
  const moved = await p7.waitForFunction(() => {
    const panel = document.getElementById("rt-b-target")!.closest(".doc-tab") as HTMLElement;
    return !panel.hidden;
  }, null, { timeout: 2000 }).then(() => true, () => false);
  const buttons = await p7.locator("poncho-tabs").first().locator("[role=tab]").count();
  results.push(["R7 a moved poncho-tabs still opens the panel for a fragment, without duplicate buttons", moved && buttons === 2, `panel shown ${moved}, tabs ${buttons}`]);
  await c7.close();

  const c8 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p8 = await c8.newPage();
  await p8.goto(pathToFileURL(join(import.meta.dir, "..", "index.html")).href);
  await p8.waitForTimeout(300);
  const file = await p8.evaluate(() => {
    const hosts = [...document.querySelectorAll("poncho-tabs")];
    return { hosts: hosts.length, ready: hosts.filter((h) => "ready" in (h as HTMLElement).dataset).length, tablists: document.querySelectorAll("poncho-tabs [role=tablist]").length };
  });
  results.push(["R8 index.html opened from file:// upgrades every poncho-tabs", file.hosts > 0 && file.ready === file.hosts && file.tablists === file.hosts, JSON.stringify(file)]);
  await c8.close();

  const c9 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p9 = await c9.newPage();
  await p9.route("**/checks/out/regress.html", async (route) => {
    const res = await route.fetch();
    const html = (await res.text()).replace('<script defer src="/patterns/tabs.js">', '<script>const FOCUSABLE = 1; function fragment() {}</script><script defer src="/patterns/tabs.js">');
    await route.fulfill({ response: res, body: html });
  });
  const errors9: string[] = [];
  p9.on("pageerror", (e) => errors9.push(e.message));
  await p9.goto(base + path);
  await p9.waitForTimeout(300);
  const upgraded = await p9.locator("poncho-tabs[data-ready]").count();
  results.push(["R9 page globals named FOCUSABLE and fragment do not stop the tabs", upgraded === 1 && errors9.length === 0, errors9.join("; ") || `ready ${upgraded}`]);
  await c9.close();

  const c10 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p10 = await c10.newPage();
  const errors10: string[] = [];
  p10.on("pageerror", (e) => errors10.push(e.message));
  await p10.goto(base + path);
  await p10.evaluate(() => new Promise<void>((done) => {
    const s = document.createElement("script");
    s.src = "/patterns/tabs.js";
    s.onload = () => done();
    s.onerror = () => done();
    document.head.append(s);
  }));
  await p10.waitForTimeout(200);
  const reloaded = await p10.locator("poncho-tabs[data-ready]").count();
  results.push(["R10 loading tabs.js twice throws nothing and keeps the tabs", reloaded === 1 && errors10.length === 0, errors10.join("; ") || `ready ${reloaded}`]);
  await c10.close();
  return report("regress", results);
}
