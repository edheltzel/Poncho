# Poncho document layer, short version

**What:** ten document pieces in Poncho, for every Poncho site and for Muse.

| Piece | Use |
| --- | --- |
| Callout | note, tip, warning, stop |
| Figure | numbered caption |
| Table | columns and rows, scrolls on phones |
| Code | file name, highlighted lines |
| Diff | added and removed lines |
| Tabs | work without JS, nicer with `tabs.js` |
| Steps | numbered, with status |
| File tree | nested folders and notes |
| Stats | big numbers |
| Doc | prose wrapper |

```mermaid
flowchart LR
  T[document.ts] --> R[React SSR]
  T --> A[Astro]
  C[document.css] --> R
  C --> A
  R --> M[Muse MDX]
```

- Every block has a stable `data-block-id` for review comments.
- Proof: screenshots in light and dark, axe with zero problems, React and Astro give the same HTML.
- Version `0.2.1`. Nothing is pushed until Ed says so.
