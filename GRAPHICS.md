# Header graphics

Every project has four header graphics. They share one recipe and one look, and each is drawn from that project's Skin. The generator is [`graphics/make.mjs`](graphics/make.mjs); it reads `skins/<project>.json`.

| Graphic | Where it shows | Size | How it is made |
| --- | --- | --- | --- |
| Hero art | Top of the landing page | Up to 1240px wide, SVG | Drawn by hand in code, per project (section 1) |
| Open Graph card | Link previews | 1200 x 630 PNG, under 300 KB | `graphics/make.mjs` (section 2) |
| Social preview | GitHub repo card | 1280 x 640 PNG | `graphics/make.mjs` (section 2) |
| README banner | First lines of `README.md` | Text in a code block | `graphics/make.mjs`, figlet "ANSI Shadow" (section 3) |

## 1. Hero art

The one original drawing a project has. Rules:

1. **Pick the product's own objects.** Mail Clerk draws letters, trays and a scanner. GAP draws a printing press and sheets. Never reuse another project's objects.
2. **Show the product working.** The drawing is a small machine that does what the product does, in one loop a visitor can follow in about six seconds.
3. **Draw in SVG with tokens.** Fills are `var(--panel)`, `var(--surface)` and ink mixes; strokes are `var(--ink)` at 1.2px with round joins; the moving part, lamp or marker is `var(--accent)`. Because it uses tokens, dark mode comes for free.
4. **Isometric by default.** Use `patterns/react/iso.tsx`: `project([x, y, z])` maps a 3D point to the page at 30 degrees, `Block` draws a box with top, front and side faces in the tones `paper`, `ink`, `ghost` or `hatch`, `FrontText`, `TopText` and `SideText` put mono labels on faces, and `viewBoxFor` sizes the SVG. In Astro, port the same projection (it is two lines) and write the polygons in the component.
5. **Label it.** Short mono uppercase labels on the parts, so the drawing explains itself without the copy.
6. **Motion** follows `DESIGN.md` section 7: one `requestAnimationFrame` loop writing transforms, linear belts, eased pushes, pause off screen, a static readable frame under reduced motion, a pause and play button, sound off until asked.
7. **One `aria-label`** on the SVG that says what it shows. Everything inside is decorative.
8. **Export a still.** Save one frame of the art as `graphics/<project>-art.svg` with literal colours from the skin (no CSS variables) so the cards below can use it.

## 2. Open Graph card and social preview

Both come from one layout, so every project's link preview looks like a sibling:

- Paper background with the dot field fading in from the right.
- Ink rule at the top; mono uppercase eyebrow under it.
- Project name in the display style: weight 700, tracking -0.058em, sized to fit 56 percent of the width.
- Tagline in muted text, up to three lines.
- Art on the right: the project's still from section 1, or a stack of isometric blocks with an accent cap when there is none yet.
- Ink rule at the bottom, an accent square, and the site address in mono.

Make them:

```bash
node graphics/make.mjs skins/<project>.json <outDir>
node graphics/make.mjs skins/<project>.json <outDir> --mode dark
node graphics/make.mjs skins/<project>.json <outDir> --art graphics/<project>-art.svg
```

Output: `og.svg`, `og.png`, `social-preview.svg`, `social-preview.png`, `banner.txt`. PNGs need `rsvg-convert` (`brew install librsvg`) and the skin's two fonts installed on the machine; without the fonts the PNG falls back to Helvetica and Menlo.

Place them:

- `og.png` goes in the site's `public/`. The page head needs exactly one each of `og:image` (absolute https URL), `og:image:width` 1200, `og:image:height` 630, `og:image:alt`, `twitter:image`, `twitter:image:alt`, and `twitter:card` set to `summary_large_image`.
- `social-preview.png` and its `.svg` go in `.github/`; upload the PNG in the repository's settings.

### Skin file

```json
{
  "name": "Project",
  "eyebrow": "What it is, in six words",
  "tagline": "One sentence on what it does.",
  "url": "project.example.com",
  "mode": "light",
  "fonts": { "sans": "Inter Tight", "mono": "JetBrains Mono" },
  "figlet": "ANSI Shadow",
  "art": "graphics/project-art.svg",
  "light": { "page": "", "ink": "", "muted": "", "line": "", "surface": "", "panel": "", "accent": "" },
  "dark": { "page": "", "ink": "", "muted": "", "line": "", "surface": "", "panel": "", "accent": "" }
}
```

`art` is optional. Colour values are the same ones in the project's `tokens.css`.

## 3. README banner

The project name in the figlet font "ANSI Shadow", upper case, in a plain code block as the first thing in `README.md`, followed by the `# Title` and one sentence. The font file ships in `graphics/fonts`. `make.mjs` writes it to `banner.txt` when `figlet` is installed (`brew install figlet`).

## 4. Checks

- `og.png` is exactly 1200 x 630 and under 300 KB; `social-preview.png` is 1280 x 640.
- The name fits without touching the art; the tagline is three lines or fewer.
- Light and dark cards both read clearly. Ship the one that matches the site's default theme.
- The hero art has a static frame under reduced motion and no sound before a button press.
