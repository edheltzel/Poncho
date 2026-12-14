# Reusable prompt: align a project with Poncho

Paste the block below into a new session inside your project. Set Skin and Scope, or leave the safe defaults: keep the project's skin and report only. Start at https://poncho.edheltzel.codes/llms.txt for the source map.

```text
Analyze this project's website and bring it in line with the Poncho design system.

Inputs
- Reference: https://poncho.edheltzel.codes
- Source: https://github.com/edheltzel/Poncho (branch: master). Read https://poncho.edheltzel.codes/llms.txt first; raw files are at https://poncho.edheltzel.codes/.
- Target: this repository's website (find it: src/app, site/, src/pages)
- Skin: keep this project's colours, fonts and hero art (or: adopt the reference skin)
- Scope: report only (or: report and migrate)

Do this, in order
1. Read the target's own agent rules first (AGENTS.md and any closer ones). They win on local detail.
2. Inventory the target site from the code, not from memory: framework and version, token names and values (light and dark), fonts, container width and gutters, section rhythm, header, hero, section head, grids, buttons, footer, motion and reduced-motion handling, theme switch and its storage key. Also list its header graphics: hero art, og.png, GitHub social preview, README banner, and how each is made today.
3. If another tab or agent is changing the site right now, ask it what is final and what is still moving, and do not edit the files it holds.
4. Fetch DESIGN.md, GRAPHICS.md and patterns/README.md from the reference source before comparing. Record each difference as: same, skin (allowed to differ), or drift (should match and does not). If the reference is unavailable, report the failed URL; do not invent its rules.
5. If Scope is "report only", stop after the comparison. Return the drift table and proposed changes without writing files, installing dependencies or generating graphics.
6. For "report and migrate", download https://poncho.edheltzel.codes/poncho.zip into a fresh scratch directory. Record the archive SHA-256 and extract there, never over the target. Copy DESIGN.md into the target, keeping sections 1 to 8 word for word; fill in section 9 and save the project's skin as skins/<project>.md and skins/<project>.json.
7. Copy patterns/ into the target as design/patterns. Import tokens.css, then patterns.css, then document.css for docs pages, from that actual location; the optional Tailwind v4 entry is design/patterns/tailwind.css. Use react/patterns.tsx, react/document.tsx and next/font for Next.js, astro/*.astro for Astro, or plain HTML classes. Document blocks render on the server; patterns/tabs.js is the only optional browser script. Preserve the target's framework. Set skin values only in tokens.css; never edit patterns.css per project. Rebuild in skeleton order: header, hero, numbered sections, closing line, footer.
8. Following GRAPHICS.md, draw the project's own hero art. Copy graphics/make.mjs and graphics/fonts/ into the target as design/graphics/make.mjs and design/graphics/fonts/, then run node design/graphics/make.mjs skins/<project>.json design/graphics/out/<project>. Use Node 22 or newer; PNGs need rsvg-convert and the text banner needs figlet. Wire og.png (1200x630) and social-preview.png (1280x640). Report missing tools and skipped exports. Never copy another project's hero art, copy or wordmark.
9. Prove the migration in the running target: screenshots at 375, 768 and 1280 wide, light and dark, plus reduced motion. Check overflow and overlaps. Run the target's available typecheck, lint and tests; report failures and unavailable checks. Produce and open one visual page (design/index.html or the harness's native view) showing tokens, type, patterns, skeleton, motion, graphics and before/after drift.

Rules
- Research current docs for the target's framework version before writing code.
- Plain words, no em dashes, no code comments.
- Do not commit, push or deploy unless I ask.
- Report: what matches, what you changed, what is still drift and why, and the path of the visual page.
```
