import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [skinPath, outDir = "out"] = process.argv.slice(2);
if (!skinPath) {
  console.error("usage: node graphics/make.mjs skins/<project>.json [outDir] [--mode light|dark] [--art file.svg]");
  process.exit(2);
}
const flag = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
const mode = flag("--mode") ?? skin.mode ?? "light";
const c = skin[mode];
const artFile = flag("--art") ?? skin.art;
const sans = `'${skin.fonts.sans}', 'Helvetica Neue', Arial, sans-serif`;
const mono = `'${skin.fonts.mono}', ui-monospace, Menlo, monospace`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const COS = Math.cos(Math.PI / 6);
const iso = ([x, y, z = 0]) => [(x - y) * COS, (x + y) * 0.5 - z];
const poly = (pts, fill) => `<polygon points="${pts.map((p) => iso(p).map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="${fill}" stroke="${c.ink}" stroke-width="2" stroke-linejoin="round"/>`;
const block = (x, y, z, w, d, h, top) =>
  poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], c.line) +
  poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], c.surface) +
  poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top);
const defaultArt = () =>
  block(0, 0, 0, 220, 220, 18, c.panel) +
  block(30, 30, 18, 160, 160, 44, c.panel) +
  block(60, 60, 62, 100, 100, 44, c.panel) +
  block(85, 85, 106, 50, 50, 30, c.accent);

function wrap(text, max) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? line + " " + word : word;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function card(W, H) {
  const pad = 72;
  const textW = W * 0.56;
  const size = Math.min(148, Math.floor(textW / (skin.name.length * 0.52)));
  const nameY = 150 + size;
  const tagline = wrap(skin.tagline, 40);
  const art = artFile ? fs.readFileSync(artFile, "utf8").replace(/<\?xml[^>]*>|<\/?svg[^>]*>/g, "") : defaultArt();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1.1" fill="${c.ink}" fill-opacity="0.16"/></pattern>
    <radialGradient id="fade" cx="78%" cy="45%" r="55%"><stop offset="0.3" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="field"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
  </defs>
  <rect width="${W}" height="${H}" fill="${c.page}"/>
  <rect width="${W}" height="${H}" fill="url(#dots)" mask="url(#field)"/>
  <rect x="${pad}" y="${pad}" width="${W - pad * 2}" height="1.5" fill="${c.ink}"/>
  <text x="${pad}" y="${pad + 44}" fill="${c.muted}" font-family="${mono}" font-size="21" font-weight="500" letter-spacing="3">${esc(skin.eyebrow.toUpperCase())}</text>
  <text x="${pad - 4}" y="${nameY}" fill="${c.ink}" font-family="${sans}" font-size="${size}" font-weight="700" letter-spacing="${(-0.058 * size).toFixed(1)}">${esc(skin.name)}</text>
  ${tagline.map((line, i) => `<text x="${pad}" y="${nameY + 62 + i * 42}" fill="${c.muted}" font-family="${sans}" font-size="31">${esc(line)}</text>`).join("\n  ")}
  <g transform="translate(${W - pad - 210} ${H / 2 - 40})">${art}</g>
  <rect x="${pad}" y="${H - pad - 34}" width="${W - pad * 2}" height="1.5" fill="${c.ink}"/>
  <rect x="${pad}" y="${H - pad - 12}" width="14" height="14" fill="${c.accent}"/>
  <text x="${pad + 26}" y="${H - pad}" fill="${c.ink}" font-family="${mono}" font-size="19" letter-spacing="1">${esc(skin.url)}</text>
</svg>
`;
}

function has(bin) {
  try {
    execFileSync("which", [bin], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

fs.mkdirSync(outDir, { recursive: true });
const made = [];
for (const [name, W, H] of [["og", 1200, 630], ["social-preview", 1280, 640]]) {
  const svg = path.join(outDir, name + ".svg");
  fs.writeFileSync(svg, card(W, H));
  made.push(svg);
  if (has("rsvg-convert")) {
    const png = path.join(outDir, name + ".png");
    execFileSync("rsvg-convert", ["-w", String(W), "-h", String(H), "-o", png, svg]);
    made.push(png);
  }
}
if (has("figlet")) {
  const fontDir = path.join(path.dirname(new URL(import.meta.url).pathname), "fonts");
  const banner = execFileSync("figlet", ["-d", fontDir, "-f", skin.figlet ?? "ANSI Shadow", "-w", "200", skin.name.toUpperCase()], { encoding: "utf8" });
  const file = path.join(outDir, "banner.txt");
  fs.writeFileSync(file, banner.replace(/[ \t]+$/gm, "").replace(/\n+$/, "\n"));
  made.push(file);
}
console.log(made.join("\n"));
