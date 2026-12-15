---
title: Poncho document layer (Muse revival phase 1)
date: 2026-12-14
status: approved, building on branch mito/poncho-document-parts
human version: docs/plans/2026-12-14-poncho-document-layer.human.md
sources: Muse docs/plans/2026-12-14-muse-revival-scope.md (sections 6, 12), 2026-12-14-muse-roughdraft-addendum.md (section 4)
---

# Poncho document layer

## Goal

Poncho gains shared document components that any Poncho site can use and that Muse renders from MDX on the server. React is used for server rendering only. No React in the browser.

## Components

| Component | Props (types in `patterns/document.ts`) | Root markup | Without JS |
| --- | --- | --- | --- |
| `Doc` | `id?` | `article.doc`, prose styles, figure counter | n/a |
| `Callout` | `tone?: note, tip, warn, stop`, `title?`, `id?` | `div.doc-callout[role=note][data-tone]`, visible tone word | static |
| `Figure` | `caption`, `number?`, `id?` | `figure.doc-figure`, "Figure N" from a CSS counter or the literal number | static |
| `Table` | `columns`, `rows`, `caption?`, `rowHeaders?`, `align?`, `id?` | focusable scroll region around `table.table` | static |
| `Code` | `code`, `lang?`, `file?`, `highlight?`, `id?` | `figure.doc-code`, one element per line, `mark` for highlighted lines | static |
| `Diff` | `patch`, `file?`, `id?` | `figure.doc-diff`, `ins` and `del` per line | static |
| `Tabs` > `Tab` | `label`, `id?` | `poncho-tabs.doc-tabs` holding labelled `section.doc-tab` panels | panels stack with labels; `patterns/tabs.js` upgrades to an ARIA tablist |
| `Steps` > `Step` | Steps `label`; Step `title`, `status?`, `id?` | `ol.doc-steps`, status as text | static |
| `FileTree` | `entries`, `label`, `id?` | nested lists | static |
| `Stats` > `Stat` | Stats `label`; Stat `label`, `value`, `delta?` | `div.doc-stats[role=group]` with a `dl` | static |

Question and checklist stay in Muse: they write review state, and the scope keeps Muse-only review controls out of Poncho.

## Block ids

Every block root carries `id`, `data-block-id` (same value) and `data-block` (the kind). The value is the `id` prop, or `blockId(kind, seed)`: FNV-1a 32-bit of kind and stable text props, base 36. React and Astro share the function, so they emit equal ids. Muse passes explicit ids from its compiler. Muse should anchor review comments to `data-block-id`.

## Import

Copy `patterns/` to `design/patterns/`. Load `tokens.css`, `patterns.css`, `document.css` (or `tailwind.css`). React: `patterns/react/document.tsx`. Astro: `patterns/astro/<Name>.astro`. Optional `patterns/tabs.js` as a deferred classic script (`<script defer>`), copied into `public/design/patterns/` for Next.js and Astro.

## Versioning

`patterns/VERSION` = `0.2.2`. Local tag `v0.2.2` after Mito's review. Push, tag push and deploy only on Ed's go.

## Proof

`checks/` (dev only, Bun): typecheck, React vs Astro HTML parity, generated showcase in `index.html`, duplicate-id scan, Playwright screenshots in light and dark at 375 and 1280 px with tabs on and off, axe with zero violations in both themes.

## todo.txt

```
Poncho document layer for Muse phase 1 +raincoat id:poncho-doc note:docs/plans/2026-12-14-poncho-document-layer.md
```
