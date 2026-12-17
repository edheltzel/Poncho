import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, normalize, resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium, type Browser } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { assertUniqueBlockIds } from "../patterns/document";
import { collisionSamples, regressionSamples, samples, Showcase } from "./samples";
import { browserRegressions, staticRegressions } from "./regress";
import { mdxSmoke } from "./mdx";

const root = resolve(import.meta.dir, "..");
const out = join(import.meta.dir, "out");
const indexPath = join(root, "index.html");
const START = "<!-- doc:start -->";
const END = "<!-- doc:end -->";

function sortAttrs(html: string): string {
  return html.replace(/<([a-zA-Z][\w-]*)((?:\s+[^\s=>\/]+(?:="[^"]*")?)*)\s*\/?>/g, (_, tag: string, attrs: string) => {
    const list = attrs.match(/[^\s=>\/]+(?:="[^"]*")?/g) ?? [];
    return `<${tag}${list.sort().map((a) => " " + a).join("")}>`;
  });
}

function normalizeHtml(html: string): string {
  return html
    .split(/(<pre[\s\S]*?<\/pre>)/)
    .map((part) => (part.startsWith("<pre") ? part : part.replace(/>\s+</g, "><").replace(/\s+/g, " ").trim()))
    .join("")
    .replace(/&#x27;/g, "&#39;")
    .replace(/\sdateTime="/g, ' datetime="')
    .replace(/<\/(rect|path|circle|line)>/g, "")
    .replace(/<([a-zA-Z][^>]*?)\s*\/>/g, "<$1>")
    .split(/(?=<)/)
    .map(sortAttrs)
    .join("");
}

function parity(): boolean {
  const astro = readFileSync(join(out, "astro", "index.html"), "utf8");
  let ok = true;
  const found = new Map([...astro.matchAll(/<x-fx data-name="([\w-]+)">([\s\S]*?)<\/x-fx>/g)].map((m) => [m[1], m[2]]));
  const all = { ...samples, ...regressionSamples };
  try {
    assertUniqueBlockIds(Object.values(all).map((el) => renderToStaticMarkup(el)).join(""));
  } catch (e) {
    console.log(`parity: FAIL ${(e as Error).message}`);
    ok = false;
  }
  for (const [name, el] of Object.entries({ ...all, ...collisionSamples })) {
    const a = found.get(name);
    const r = normalizeHtml(renderToStaticMarkup(el));
    if (a === undefined) { console.log(`parity ${name}: missing in Astro output`); ok = false; continue; }
    const n = normalizeHtml(a);
    if (n === r) { console.log(`parity ${name}: equal`); continue; }
    ok = false;
    let i = 0;
    while (i < n.length && n[i] === r[i]) i++;
    console.log(`parity ${name}: differs at ${i}\n  react: ${r.slice(Math.max(0, i - 80), i + 120)}\n  astro: ${n.slice(Math.max(0, i - 80), i + 120)}`);
  }
  for (const name of found.keys()) if (!(name in all) && !(name in collisionSamples)) { console.log(`parity ${name}: missing in React samples`); ok = false; }
  return ok;
}

function showcaseHtml(): string {
  return renderToStaticMarkup(<Showcase />);
}

function showcase(write: boolean): boolean {
  const page = readFileSync(indexPath, "utf8");
  const s = page.indexOf(START);
  const e = page.indexOf(END);
  if (s < 0 || e < s) { console.log("showcase: markers missing in index.html"); return false; }
  const next = page.slice(0, s + START.length) + "\n" + showcaseHtml() + "\n" + page.slice(e);
  if (write) { writeFileSync(indexPath, next); console.log("showcase: written"); return true; }
  const ok = next === page;
  console.log(ok ? "showcase: current" : "showcase: stale, run bun run showcase");
  return ok;
}

function uniqueIds(): boolean {
  const page = readFileSync(indexPath, "utf8");
  const counts = new Map<string, number>();
  for (const m of page.matchAll(/\sid="([^"]+)"/g)) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  const dupes = [...counts].filter(([, n]) => n > 1);
  const blocks = [...page.matchAll(/<[^>]*data-block-id="([^"]+)"[^>]*>/g)];
  const mismatched = blocks.filter((m) => !m[0].includes(` id="${m[1]}"`));
  console.log(`ids: ${counts.size} ids, ${blocks.length} blocks, ${dupes.length} duplicates, ${mismatched.length} block roots without matching id`);
  for (const [id, n] of dupes) console.log(`  duplicate ${id} x${n}`);
  for (const m of mismatched) console.log(`  mismatch ${m[1]}`);
  return dupes.length === 0 && mismatched.length === 0;
}

function decode(s: string): string {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

function promptParity(): boolean {
  const md = readFileSync(join(root, "PROMPT.md"), "utf8");
  const fence = md.match(/\n```[^\n]*\n([\s\S]*?)```/);
  const pre = readFileSync(indexPath, "utf8").match(/<pre class="prompt" id="prompt-text">([\s\S]*?)<\/pre>/);
  const ok = !!fence && !!pre && fence[1] === decode(pre[1]);
  console.log(ok ? "prompt: PROMPT.md equals #prompt-text" : "prompt: PROMPT.md and #prompt-text differ");
  return ok;
}

function serve() {
  return Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch(req) {
      const path = normalize(decodeURIComponent(new URL(req.url).pathname)).replace(/^\/+/, "");
      const file = Bun.file(join(root, path || "index.html"));
      return file.exists().then((ok) => (ok ? new Response(file) : new Response("not found", { status: 404 })));
    },
  });
}

async function openPage(browser: Browser, base: string, theme: string, width: number, tabsJs = true) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (!tabsJs) await context.route(/tabs\.js$/, (r) => r.abort());
  await context.addInitScript((t) => localStorage.setItem("poncho-theme", t), theme);
  const page = await context.newPage();
  await page.goto(`${base}/index.html`, { waitUntil: "load" });
  return { context, page };
}

async function shots(browser: Browser, base: string): Promise<boolean> {
  const dir = join(out, "shots");
  mkdirSync(dir, { recursive: true });
  const names: string[] = [];
  let ok = true;
  for (const theme of ["light", "dark"]) {
    for (const width of [375, 1280]) {
      const { context, page } = await openPage(browser, base, theme, width);
      for (const el of await page.locator(".doc-showcase [data-sample]").all()) {
        const name = (await el.getAttribute("data-sample"))!.toLowerCase().replace(/\s+/g, "-");
        const file = `${theme}-${width}-${name}.png`;
        await el.screenshot({ path: join(dir, file), animations: "disabled" });
        names.push(file);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (overflow) { console.log(`shots: FAIL page overflows horizontally at ${theme} ${width}`); ok = false; }
      await page.addStyleTag({ content: ".site-header { position: static; }" });
      await page.locator('section[aria-labelledby="documents"]').screenshot({ path: join(dir, `${theme}-${width}-section.png`), animations: "disabled" });
      await context.close();
    }
  }
  for (const theme of ["light", "dark"]) {
    const { context, page } = await openPage(browser, base, theme, 1280, false);
    await page.locator('.doc-showcase [data-sample="Tabs"]').screenshot({ path: join(dir, `${theme}-1280-tabs-nojs.png`), animations: "disabled" });
    await context.close();
  }
  console.log(`shots: ${names.length + 6} images in ${dir}`);
  return ok;
}

async function axe(browser: Browser, base: string): Promise<boolean> {
  let ok = true;
  for (const theme of ["light", "dark"]) {
    for (const js of [true, false]) {
      const { context, page } = await openPage(browser, base, theme, 1280, js);
      const full = await new AxeBuilder({ page }).analyze();
      const docs = full.violations.filter((v) => v.nodes.some((n) => n.target.join(" ").includes("doc")));
      console.log(`axe ${theme} ${js ? "tabs.js on" : "tabs.js off"}: ${full.violations.length} violations on the page, ${docs.length} in document components, ${full.passes.length} rules passed`);
      for (const v of full.violations) console.log(`  ${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`);
      if (full.violations.length) ok = false;
      await context.close();
    }
  }
  return ok;
}

async function tabsBehavior(browser: Browser, base: string): Promise<boolean> {
  const { context, page } = await openPage(browser, base, "light", 1280);
  const visible = () => page.$$eval(".doc-showcase poncho-tabs .doc-tab", (els) => els.map((e) => !(e as HTMLElement).hidden));
  const checks: [string, boolean][] = [];
  checks.push(["upgraded", await page.locator(".doc-showcase poncho-tabs[data-ready]").count() === 1]);
  checks.push(["first panel only", JSON.stringify(await visible()) === "[true,false,false]"]);
  await page.getByRole("tab", { name: "Astro" }).click();
  checks.push(["click opens Astro", JSON.stringify(await visible()) === "[false,true,false]"]);
  await page.keyboard.press("ArrowRight");
  checks.push(["ArrowRight opens HTML", JSON.stringify(await visible()) === "[false,false,true]"]);
  checks.push(["focus follows", await page.evaluate(() => document.activeElement?.textContent) === "HTML"]);
  await page.keyboard.press("Home");
  checks.push(["Home opens first", JSON.stringify(await visible()) === "[true,false,false]"]);
  await page.goto(`${base}/index.html#install-astro`);
  checks.push(["hash opens Astro", JSON.stringify(await visible()) === "[false,true,false]"]);
  await context.close();
  const ok = checks.every(([, v]) => v);
  console.log(`tabs: ${checks.map(([n, v]) => `${v ? "ok" : "FAIL"} ${n}`).join(", ")}`);
  return ok;
}

async function browserChecks(which: "shots" | "axe" | "both"): Promise<boolean> {
  const server = serve();
  const browser = await chromium.launch();
  const base = `http://127.0.0.1:${server.port}`;
  try {
    const a = which !== "axe" ? await shots(browser, base) : true;
    const b = which !== "shots" ? await axe(browser, base) : true;
    const c = which === "both" ? await tabsBehavior(browser, base) : true;
    const d = which === "both" ? await browserRegressions(browser, base) : true;
    return a && b && c && d;
  } finally {
    await browser.close();
    server.stop(true);
  }
}

const cmd = process.argv[2] ?? "all";
let ok = true;
if (cmd === "parity") ok = parity();
else if (cmd === "showcase") ok = showcase(true);
else if (cmd === "verify") ok = [showcase(false), uniqueIds(), promptParity()].every(Boolean);
else if (cmd === "shots") ok = await browserChecks("shots");
else if (cmd === "axe") ok = await browserChecks("axe");
else if (cmd === "regress") ok = [staticRegressions(), await (async () => { const server = serve(); const browser = await chromium.launch(); try { return await browserRegressions(browser, `http://127.0.0.1:${server.port}`); } finally { await browser.close(); server.stop(true); } })()].every(Boolean);
else if (cmd === "mdx") ok = await mdxSmoke();
else if (cmd === "all") ok = [parity(), staticRegressions(), await mdxSmoke(), showcase(false), uniqueIds(), promptParity(), await browserChecks("both")].every(Boolean);
console.log(ok ? "PASS" : "FAIL");
process.exit(ok ? 0 : 1);
