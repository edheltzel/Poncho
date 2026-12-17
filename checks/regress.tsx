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
  return [report("regress", results), statusRegressions(), chartRegressions()].every(Boolean);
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

type Html = string;

function svgOf(html: Html): Html {
  return html.match(/<svg[^>]*role="img"[\s\S]*?<\/svg>/)?.[0] ?? "";
}

function texts(svg: Html, cls: string): string[] {
  return [...svg.matchAll(new RegExp(`<text[^>]*class="${cls}"[^>]*>([^<]*)<\\/text>`, "g"))].map((m) => m[1]);
}

function numbersIn(html: Html): number[] {
  return [...html.matchAll(/\s(?:x|y|x1|x2|y1|y2|width|height)="([^"]*)"/g)].map((m) => Number(m[1]));
}

function chartRegressions(): boolean {
  const results: Result[] = [];
  const r = react as Record<string, unknown>;
  const Chart = r.Chart as ((p: Record<string, unknown>) => unknown) | undefined;
  const Timeline = r.Timeline as ((p: Record<string, unknown>) => unknown) | undefined;
  const Event = r.Event as ((p: Record<string, unknown>) => unknown) | undefined;
  const render = (el: () => unknown) => { try { return renderToStaticMarkup(el() as never); } catch (e) { return `ERROR ${(e as Error).message}`; } };
  const chart = (p: Record<string, unknown>) => (Chart ? render(() => Chart(p)) : "ERROR Chart missing");
  const spend = { kind: "bar", id: "c-spend", title: "Spend by project", summary: "DoSkills spent the most.", x: "project", series: [{ key: "usd", label: "Spend" }], prefix: "$", decimals: 2, data: [{ project: "DoSkills", usd: 161.83 }, { project: "Muse", usd: 13.89 }, { project: "GAP", usd: 3.37 }] };

  const bar = chart(spend);
  const bsvg = svgOf(bar);
  const labelled = /aria-labelledby="c-spend-title c-spend-desc"/.test(bsvg) && /<title id="c-spend-title">Spend by project<\/title>/.test(bsvg) && /<desc id="c-spend-desc">DoSkills spent the most.<\/desc>/.test(bsvg);
  results.push(["C1 a bar chart is one labelled image with a title and a written summary", /data-block="chart"/.test(bar) && labelled, bar.slice(0, 160)]);
  const values = texts(bsvg, "doc-chart__value");
  results.push(["C1a every bar prints its value", JSON.stringify(values) === JSON.stringify(["$161.83", "$13.89", "$3.37"]), values.join(", ")]);
  const fallback = bar.match(/<details class="doc-chart__data"><summary>Show the data as a table<\/summary>([\s\S]*?)<\/details>/)?.[1] ?? "";
  results.push(["C1b the data is also a real table behind Show the data as a table", /<table/.test(fallback) && ["DoSkills", "$161.83", "Muse", "$13.89", "GAP", "$3.37"].every((t) => fallback.includes(t)) && /<th scope="col"[^>]*>Spend<\/th>/.test(fallback), fallback.slice(0, 120) || "no details"]);

  const zero = chart({ ...spend, id: "c-zero", data: [{ project: "A", usd: 0 }, { project: "B", usd: 0 }] });
  const zn = numbersIn(svgOf(zero));
  results.push(["C2 an all-zero chart draws without NaN or Infinity and prints 0", !zero.startsWith("ERROR") && zn.length > 0 && zn.every(Number.isFinite) && texts(svgOf(zero), "doc-chart__value").every((v) => v === "$0.00"), zero.slice(0, 120)]);

  const neg = chart({ ...spend, id: "c-neg", data: [{ project: "Up", usd: 40 }, { project: "Down", usd: -25 }] });
  const nsvg = svgOf(neg);
  const zeroX = Number(nsvg.match(/<line class="doc-chart__zero" x1="([^"]+)"/)?.[1]);
  const bars = [...nsvg.matchAll(/<path class="doc-chart__bar"[^>]*d="M([\d.]+) [\d.]+H([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const negOk = bars.length === 2 && Math.abs(bars[0][0] - zeroX) < 0.01 && bars[0][1] > zeroX && Math.abs(bars[1][1] - zeroX) < 0.01 && bars[1][0] < zeroX;
  results.push(["C3 a negative bar grows left from the zero line and prints a minus sign", negOk && texts(nsvg, "doc-chart__value").includes("-$25.00"), `zero ${zeroX}, bars ${JSON.stringify(bars)}`]);

  const lneg = chart({ kind: "line", id: "c-lneg", title: "Balance", summary: "Dips below zero on Tuesday.", x: "day", series: [{ key: "v", label: "Balance" }], data: [{ day: "Mon", v: 5 }, { day: "Tue", v: -3 }, { day: "Wed", v: 2 }] });
  const lsvg = svgOf(lneg);
  const lzero = Number(lsvg.match(/<line class="doc-chart__zero"[^>]*y1="([^"]+)"/)?.[1]);
  const pts = [...lsvg.matchAll(/<path class="doc-chart__marker"[^>]*data-y="([^"]+)"/g)].map((m) => Number(m[1]));
  results.push(["C3a a negative point sits below the zero line of a line chart", pts.length === 3 && pts[1] > lzero && pts[0] < lzero, `zero ${lzero}, points ${pts.join(",")}`]);

  const one = chart({ kind: "line", id: "c-one", title: "One day", summary: "A single reading.", x: "day", series: [{ key: "v", label: "Reading" }], data: [{ day: "Mon", v: 7 }] });
  const osvg = svgOf(one);
  results.push(["C4 a single point draws one marker and its value, with no NaN", !one.startsWith("ERROR") && (osvg.match(/doc-chart__marker/g) ?? []).length === 1 && numbersIn(osvg).every(Number.isFinite) && !/NaN|Infinity/.test(osvg) && texts(osvg, "doc-chart__value").some((v) => v.includes("7")), one.slice(0, 160)]);

  const longName = "A very long project name that would never fit beside the bars";
  const long = chart({ ...spend, id: "c-long", data: [{ project: longName, usd: 9 }] });
  const cats = texts(svgOf(long), "doc-chart__label");
  results.push(["C5 a long label is shortened on the chart and kept whole in the data table", cats.length === 1 && cats[0].endsWith("\u2026") && cats[0].length < longName.length && long.includes(`<th scope="row">${longName}</th>`), cats.join(" | ")]);

  const multi = chart({ kind: "line", id: "c-multi", title: "Board flow", summary: "Done climbs while added falls.", x: "day", series: [{ key: "done", label: "Done" }, { key: "added", label: "Added" }], data: [{ day: "Mon", done: 1, added: 4 }, { day: "Tue", done: 3, added: 2 }] });
  const lines = [...svgOf(multi).matchAll(/<path class="doc-chart__line" data-series="(\d)" data-style="([a-z]+)"/g)].map((m) => m[2]);
  const shapes = new Set([...svgOf(multi).matchAll(/<path class="doc-chart__marker" data-series="(\d)" data-shape="([a-z]+)"/g)].map((m) => `${m[1]}:${m[2]}`));
  const key = multi.match(/<ul class="doc-chart__key">([\s\S]*?)<\/ul>/)?.[1] ?? "";
  results.push(["C6 series differ by line style and marker shape, and the key says so in words", lines.length === 2 && lines[0] !== lines[1] && shapes.size === 2 && /Done \(solid line, round markers\)/.test(key) && /Added \(dashed line, square markers\)/.test(key), `${lines.join(",")} ${[...shapes].join(",")} ${key.replace(/<[^>]+>/g, " ").trim().slice(0, 120)}`]);

  const bad = [
    chart({ ...spend, id: "b1", data: [] }),
    chart({ ...spend, id: "b2", data: [{ project: "A", usd: "lots" }] }),
    chart({ ...spend, id: "b3", summary: " " }),
    chart({ kind: "line", id: "b4", title: "t", summary: "s", x: "d", data: [{ d: "a", a: 1, b: 1, c: 1, e: 1, f: 1 }], series: ["a", "b", "c", "e", "f"].map((k) => ({ key: k, label: k })) }),
  ];
  const named = [/at least one row/i, /usd.*number|number.*usd/i, /summary/i, /at most 4 series/i];
  results.push(["C7 bad chart input is refused with a message that names the problem", bad.every((h, i) => h.startsWith("ERROR") && named[i].test(h)), bad.map((h) => h.slice(0, 70)).join(" | ")]);

  const tl = Timeline && Event ? render(() => Timeline({ label: "Revival", id: "t-rev", children: <>{Event({ date: "2026-12-15", title: "Poncho PR #1 merged", status: "done" }) as never}{Event({ date: "Next week", title: "Charts", status: "current" }) as never}</> })) : "ERROR Timeline missing";
  const tlOk = /<ol class="doc-timeline" id="t-rev" data-block-id="t-rev" data-block="timeline" aria-label="Revival">/.test(tl) && /<time class="doc-event__date" datetime="2026-12-15">2026-12-15<\/time>/i.test(tl) && /<span class="doc-event__date">Next week<\/span>/.test(tl) && /doc-event__status">Done</.test(tl) && /doc-event__status">Now</.test(tl);
  results.push(["C8 a Timeline is an ordered list of dated events with the status printed", tlOk, tl.slice(0, 200)]);

  const blankText = ["\u200B", "\u0085 "].flatMap((blank) => [chart({ ...spend, id: "b-title", title: blank }), chart({ ...spend, id: "b-sum", summary: blank })]);
  results.push(["C9 a title or summary made only of invisible characters is refused", blankText.every((h) => /^ERROR .*(title|summary)/i.test(h)), blankText.map((h) => h.slice(0, 50)).join(" | ")]);

  const dates = ["2026-02-30", "2026-13-01", "2026-04-31", "2025-02-29", "2026-00"].map((date) => (Event ? render(() => Event({ date, title: "Odd date" })) : "ERROR"));
  const realDates = ["2024-02-29", "2026-12-31", "2026-07"].map((date) => (Event ? render(() => Event({ date, title: "Real date" })) : "ERROR"));
  results.push(["C10 only real calendar dates become time datetime; others stay plain text", dates.every((h) => !/<time/.test(h) && /<span class="doc-event__date">/.test(h)) && realDates.every((h) => /<time class="doc-event__date" datetime=/i.test(h)), dates.map((h) => (h.match(/<(time|span) class="doc-event__date"[^>]*>[^<]*/) ?? [""])[0]).join(" | ")]);

  const tiny = chart({ kind: "line", id: "c-tiny", title: "Tiny", summary: "Very small readings.", x: "d", series: [{ key: "a", label: "A" }], data: [{ d: "1", a: 1e-7 }, { d: "2", a: -2.5e-7 }, { d: "3", a: 1234567.891 }] });
  const tinyValues = texts(svgOf(tiny), "doc-chart__value");
  const tinyTable = tiny.match(/<details[\s\S]*<\/details>/)?.[0] ?? "";
  results.push(["C11 values keep their significant digits and sign unless decimals are set", JSON.stringify(tinyValues) === JSON.stringify(["1e-7", "-2.5e-7", "1,234,567.891"]) && ["1e-7", "-2.5e-7", "1,234,567.891"].every((v) => tinyTable.includes(`>${v}<`)), tinyValues.join(", ")]);

  const extreme = [
    chart({ ...spend, id: "x1", decimals: undefined, data: [{ project: "A", usd: 1e-101 }] }),
    chart({ kind: "line", id: "x2", title: "Huge", summary: "Two huge values.", x: "d", series: [{ key: "a", label: "A" }], data: [{ d: "1", a: -1e308 }, { d: "2", a: 1e308 }] }),
    chart({ ...spend, id: "x3", decimals: 101 }),
  ];
  const edges = [chart({ ...spend, id: "e1", decimals: undefined, data: [{ project: "A", usd: 1e15 }, { project: "B", usd: -1e15 }] }), chart({ ...spend, id: "e2", decimals: undefined, data: [{ project: "A", usd: 1e-15 }] })];
  const edgeOk = edges.every((h) => !h.startsWith("ERROR") && !/NaN|Infinity/.test(svgOf(h)) && numbersIn(svgOf(h)).every(Number.isFinite));
  results.push(["C12 values outside the supported range and bad decimals are refused by name; the range edges draw", extreme.every((h, i) => h.startsWith("ERROR") && !/RangeError|precision/i.test(h) && (i < 2 ? /supported range/i : /decimals/i).test(h)) && edgeOk, extreme.map((h) => h.slice(0, 70)).join(" | ") + ` edges ${edgeOk}`]);

  const big = chart({ ...spend, id: "c-big", decimals: undefined, data: [{ project: "A", usd: 1234567890123 }, { project: "B", usd: 1234567890124 }] });
  const bigValues = texts(svgOf(big), "doc-chart__value");
  const bigTable = big.match(/<details[\s\S]*<\/details>/)?.[0] ?? "";
  results.push(["C13 distinct values stay distinct on the chart and in the table without decimals", JSON.stringify(bigValues) === JSON.stringify(["$1,234,567,890,123", "$1,234,567,890,124"]) && bigTable.includes(">$1,234,567,890,123<") && bigTable.includes(">$1,234,567,890,124<"), bigValues.join(", ")]);

  const tech = "A" + "\u{1F469}\u200D\u{1F4BB}".repeat(7);
  const nfd = "Cafe\u0301 Montre\u0301al \u00B7 Cafe\u0301 Montre\u0301al \u00B7 Cafe\u0301";
  const nfc = nfd.normalize("NFC");
  const longTech = "\u{1F469}\u200D\u{1F4BB}".repeat(40);
  const graphemeLabels = [tech, nfd, nfc, longTech].map((q) => texts(svgOf(chart({ ...spend, id: `g-${q.length}`, data: [{ project: q, usd: 5 }] })), "doc-chart__label")[0] ?? "");
  const segs = (s: string) => [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s)].map((g) => g.segment);
  const cut = graphemeLabels[3].replace(/\u2026$/, "");
  const whole = segs(cut).every((g) => g === "\u{1F469}\u200D\u{1F4BB}");
  results.push(["C14 labels are measured and shortened by whole graphemes", graphemeLabels[0] === tech && graphemeLabels[1] === nfd && graphemeLabels[2] === nfc && graphemeLabels[3].endsWith("\u2026") && whole && cut.length > 0, graphemeLabels.map((l) => JSON.stringify(l).slice(0, 40)).join(" | ")]);

  const joined = "\u{1F469}\u200D\u{1F4BB}";
  const reserve = doc.textWidth("A" + joined.repeat(18), 12.5);
  const oneJoined = doc.textWidth(joined, 12.5);
  results.push(["C15 a joined emoji reserves at least 16 units at 12.5 px, in margins and truncation alike", oneJoined >= 16 && reserve >= 18 * 16 + 7 && doc.textWidth(joined.repeat(2), 12.5) === 2 * oneJoined, `one ${oneJoined}, eighteen ${reserve}`]);


  const noSegmenter = Bun.spawnSync(["bun", "-e", `delete (Intl as { Segmenter?: unknown }).Segmenter; const d = await import(${JSON.stringify(join(import.meta.dir, "..", "patterns", "document.ts"))}); const m = d.chartModel({ kind: "bar", title: "T", summary: "S", x: "q", series: [{ key: "a", label: "A" }], data: [{ q: "Caf\\u00e9 ${"\\u{1F469}\\u200D\\u{1F4BB}"} " + "m".repeat(60), a: 1 }] }); console.log(JSON.stringify([d.graphemes("ab").length, m.labels[0].text.endsWith("\\u2026")]));`]);
  const segOut = noSegmenter.stdout.toString().trim();
  results.push(["C16 charts still render when Intl.Segmenter is missing", noSegmenter.exitCode === 0 && segOut === "[2,true]", segOut || noSegmenter.stderr.toString().split("\n").find((l) => /error/i.test(l))?.slice(0, 120)]);

  return report("regress", results);
}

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

  for (const theme of ["light", "dark"]) {
    const cs = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const ps = await cs.newPage();
    await ps.goto(base + path);
    const fills = await ps.evaluate((t) => {
      document.documentElement.dataset.theme = t;
      const fig = document.getElementById("r-chart-bars4")!;
      const swatch = [...fig.querySelectorAll<SVGPathElement>(".doc-chart__swatch .doc-chart__bar")].map((p) => getComputedStyle(p).fill);
      const plot = [0, 1, 2, 3].map((j) => getComputedStyle(fig.querySelector(`svg[role=img] .doc-chart__bar[data-series="${j}"]`)!).fill);
      return { swatch, plot };
    }, theme);
    const same = fills.swatch.length === 4 && fills.swatch.every((f, j) => f === fills.plot[j]) && new Set(fills.plot).size === 4;
    results.push([`R13 each bar key swatch paints like its series (${theme})`, same, JSON.stringify(fills).slice(0, 300)]);
    await cs.close();
  }

  const cw = await browser.newContext({ viewport: { width: 320, height: 800 } });
  const pw = await cw.newPage();
  await pw.goto(base + path);
  const longText = await pw.evaluate(() => {
    const view = innerWidth;
    const right = (sel: string) => Math.round(Math.max(...[...document.querySelectorAll<HTMLElement>(sel)].map((e) => e.getBoundingClientRect().right)));
    return { page: document.documentElement.scrollWidth, view, caption: right("#r-chart-longtitle figcaption"), key: right("#r-chart-longkey .doc-chart__key li"), event: right("#r-timeline-long .doc-event__head") };
  });
  results.push(["R14 a long chart title, key label or event title wraps inside a 320 px page", longText.page <= longText.view && [longText.caption, longText.key, longText.event].every((r) => r <= longText.view), JSON.stringify(longText)]);
  await cw.close();

  const textBoxes = async (ids: string[]) => {
    const cb = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const pb = await cb.newPage();
    await pb.goto(base + path);
    const out = await pb.evaluate((list) => list.map((id) => {
      const svg = document.querySelector<SVGSVGElement>(`#${id} svg[role=img]`)!;
      const vb = svg.viewBox.baseVal;
      const boxes = [...svg.querySelectorAll<SVGTextElement>("text")].map((t) => { const b = t.getBBox(); return { cls: t.getAttribute("class"), text: t.textContent ?? "", x: b.x, y: b.y, w: b.width, h: b.height }; });
      const outside = boxes.filter((b) => b.x < -0.5 || b.x + b.w > vb.width + 0.5 || b.y < -0.5 || b.y + b.h > vb.height + 0.5).map((b) => `${b.text}@${Math.round(b.x)}..${Math.round(b.x + b.w)}`);
      const overlaps: string[] = [];
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5) overlaps.push(`${a.text}|${b.text}`); }));
      return { id, width: vb.width, rendered: Math.round(svg.getBoundingClientRect().width), outside, overlaps, values: boxes.filter((b) => b.cls === "doc-chart__value").map((b) => b.text) };
    }), ids);
    await cb.close();
    return out;
  };
  const margins = await textBoxes(["r-chart-wlabel", "r-chart-million", "r-chart-bars", "r-chart-bars4", "r-chart-one", "r-chart-four", "r-chart-longtitle"]);
  const crowded = await textBoxes(["r-chart-dates"]);
  results.push(["R16 twelve date labels and their values do not overprint", crowded.every((c) => c.overlaps.length === 0 && c.outside.length === 0 && c.values.length === 12 && (c.width <= 640 || c.rendered >= c.width - 1)), JSON.stringify(crowded.map((c) => ({ id: c.id, width: c.width, rendered: c.rendered, overlaps: c.overlaps.slice(0, 4) })))]);
  const same = await textBoxes(["r-chart-coincident", "r-chart-four", "r-chart-longkey"]);
  const named = same[0].values.slice().sort().join(",") === ["East 5", "North 5", "South 5", "West 5"].join(",");
  results.push(["R17 equal values in several series print one readable, named label each", same.every((c) => c.overlaps.length === 0 && c.outside.length === 0) && named, JSON.stringify(same.map((c) => ({ id: c.id, values: c.values, overlaps: c.overlaps })))]);
  const thinned = await textBoxes(["r-chart-days50", "r-chart-days47"]);
  results.push(["R18 thinned labels and values keep the last point clear of the one before", thinned.every((c) => c.overlaps.length === 0 && c.outside.length === 0 && c.values.length > 1), JSON.stringify(thinned.map((c) => ({ id: c.id, width: c.width, values: c.values.length, overlaps: c.overlaps.slice(0, 3) })))]);
  const prefixed = await textBoxes(["r-chart-samename"]);
  const names = prefixed[0].values.map((v) => v.replace(/ [-\d.,]+$/, ""));
  const tells = ["East", "West", "South", "North"].every((n, j) => names[j]?.endsWith(n));
  results.push(["R19 end labels that share a long prefix still name their series", prefixed.every((c) => c.overlaps.length === 0 && c.outside.length === 0) && new Set(names).size === 4 && tells, JSON.stringify(prefixed[0].values)]);
  const wideGlyphs = await textBoxes(["r-chart-mmm", "r-chart-cjk", "r-chart-tech", "r-chart-tech18"]);
  results.push(["R20 labels of wide letters and wide glyphs stay inside the chart", wideGlyphs.every((c) => c.outside.length === 0 && c.overlaps.length === 0), JSON.stringify(wideGlyphs.map((c) => ({ id: c.id, outside: c.outside })))]);
  const wideTicks = await textBoxes(["r-chart-trillions"]);
  results.push(["R21 wide bar tick labels do not overprint each other", wideTicks.every((c) => c.overlaps.length === 0 && c.outside.length === 0), JSON.stringify(wideTicks.map((c) => ({ id: c.id, overlaps: c.overlaps.slice(0, 3) })))]);
  const tiers = await textBoxes(["r-chart-tiers"]);
  const tierNames = tiers[0].values.map((v) => v.replace(/ [-\d.,]+$/, "").replace(/\s+/g, " "));
  results.push(["R22 end labels stay distinct as the reader sees them, after spaces collapse", tiers.every((c) => c.overlaps.length === 0 && c.outside.length === 0) && tierNames.length === 2 && new Set(tierNames).size === 2, JSON.stringify(tiers[0].values)]);
  const axisEnds = await (async () => {
    const ca = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const pa = await ca.newPage();
    await pa.goto(base + path);
    const ticks = await pa.evaluate(() => [...document.querySelectorAll("#r-chart-trillions-mixed svg[role=img] .doc-chart__tick")].map((t) => t.textContent));
    await ca.close();
    return ticks;
  })();
  const tickBoxes = await textBoxes(["r-chart-trillions-mixed"]);
  results.push(["R23 a thinned bar axis still labels its minimum, zero and maximum", ["-400,000,000,000,000", "0", "400,000,000,000,000"].every((t) => axisEnds.includes(t)) && tickBoxes.every((c) => c.overlaps.length === 0 && c.outside.length === 0), JSON.stringify(axisEnds)]);
  const literal = await textBoxes(["r-chart-literal"]);
  const literalNames = literal[0].values.map((v) => v.replace(/\s+/g, " ").trim());
  results.push(["R24 numbered end labels never collide with a series already named like a number", literal.every((c) => c.overlaps.length === 0 && c.outside.length === 0) && literalNames.length === 3 && new Set(literalNames).size === 3, JSON.stringify(literalNames)]);
  results.push(["R15 chart labels and ticks stay inside the chart and do not overprint, however wide they are", margins.every((c) => c.outside.length === 0 && c.overlaps.length === 0), JSON.stringify(margins.filter((c) => c.outside.length || c.overlaps.length).map((c) => ({ id: c.id, outside: c.outside, overlaps: c.overlaps }))).slice(0, 300)]);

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
