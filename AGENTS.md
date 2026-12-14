# Poncho agent notes

- Public reference: https://poncho.edheltzel.codes. Source: https://github.com/edheltzel/Poncho, branch `master`; raw files use https://poncho.edheltzel.codes/.
- Agent entry point: `llms.txt`, then `PROMPT.md`, `DESIGN.md`, `GRAPHICS.md` and `patterns/README.md`. Follow the source map for framework files and skin examples. Never require a maintainer's local checkout path.
- Poncho is the reference copy of the shared design system. Projects hold adopted copies under `design/`. Copying `patterns/` there produces `design/patterns/`; CSS and optional Tailwind imports must match that path.
- Adoption defaults to report only and keeping the target's skin. Report-only runs must not write files, install dependencies or generate graphics. Fetch the reference, record its archive SHA-256 for migrations, and report unavailable URLs or checks rather than guessing.
- `DESIGN.md` sections 1 to 8 are shared word for word. Section 9 is a template; a filled-in skin goes in `skins/<project>.md` and `skins/<project>.json`.
- `patterns/patterns.css` is never changed for one project. A pattern change here is copied outward to every adopter listed in `patterns/README.md`.
- `patterns/react` and `patterns/astro` must stay equal: a piece added to one is added to the other.
- Document components use `doc-` classes in `patterns/document.css`, props and `blockId` from `patterns/document.ts`, and render on the server. No React or framework code in the browser; `patterns/tabs.js` is the only browser script and pages work without it. Every block root has `id` = `data-block-id` and `data-block`; `assertUniqueBlockIds` guards duplicates.
- `checks/` is a dev-only harness (Bun) and is never staged. Run `cd checks && bun install && bun run check` after a pattern change: typecheck, React and Astro parity, the generated showcase between `doc:start` and `doc:end` in `index.html` (`bun run showcase` rewrites it), unique ids, prompt parity, screenshots in `checks/out/shots` and axe in both themes.
- Bump `patterns/VERSION` with every shared change that adopters copy.
- `graphics/make.mjs` has no dependencies. Keep it that way. It shells out to `rsvg-convert` and `figlet` when present.
- Hero art is never shared between projects. Only the drawing kit (`patterns/react/iso.tsx`) and the recipe in `GRAPHICS.md` are.
- After a change, open `index.html` and check it in light and dark. Keep the fenced text in `PROMPT.md` byte-for-byte equal to the decoded `#prompt-text` content in `index.html`, including its trailing newline. Check links in `README.md`, `PROMPT.md`, `llms.txt` and `index.html`; the discovery map must resolve to actual source files. Keep the safe report-only boundary and runnable copy/import paths in both prompt copies.
- The reference page needs no build step or package manager. `graphics/out/` is ignored.
- `wrangler deploy --dry-run` stages only public files through `stage-site.sh` (rsync and zip) into `.wrangler/site`; `wrangler deploy` publishes to https://poncho.edheltzel.codes only when explicitly authorized. Every source file linked from `llms.txt` must be included in that staging allowlist.
- Poncho's orange-red hooded poncho mark lives in `graphics/poncho-logo.svg`; keep its geometry equal to the inline header mark in `index.html` and the simplified `graphics/favicon.svg`. The `--edge` gray rain arrives once, never loops, and is static under reduced motion. The inline logo follows page tokens; standalone SVGs follow browser light/dark mode.
