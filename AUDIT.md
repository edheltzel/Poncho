# Raincoat design audit

**Keep the shared visual language. Make Mail Clerk's landing page one example, not a requirement for adoption.** The current rules treat a different reading order as a defect even when the visitor has a different job.

## Decisions to revisit

| Assumption | Evidence | Recommended boundary |
| --- | --- | --- |
| One product proves the right page order for every site. | [Design §5](DESIGN.md#5-page-skeleton) mandates “How it works” with four cells and a trust grid. [The five-site comparison](index.html#drift) shows four sites using a narrower column and different section mixes. Raincoat itself opens with the layers. | Keep the type scale, spacing, rules and section components. Make the order and number of cells a recipe. A CLI can lead with an install command and a working example. |
| A visual difference is either a skin or a mistake. | [Migration step 4](PROMPT.md) has no category for an intentional difference in workflow, navigation or reading order. | Add “intentional variation” with a reason. Test a second site without changing its information order before making a rule mandatory. |
| Report only means no writes. | [Prompt](PROMPT.md) gates step 6 only. Steps 5, 7 and 9 still direct the agent to write docs, generate assets and create a page. Its reference path also assumes Ed's machine. | Stop after the comparison for report-only runs. Take the reference path as input. Check that a report leaves the target unchanged. |
| A skin is a single source of truth. | The original Raincoat skin specified gold. The [Poncho skin](skins/poncho.json) now matches the shared orange-red accent. [Shared tokens](patterns/tokens.css#L12) default to Mail Clerk orange. Before the logo work, the reference page loaded those defaults without a skin override. | Check the rendered page and exported assets against the same palette in both themes. |
| Shared names guarantee the same capabilities. | [React Cells](patterns/react/patterns.tsx#L55) accepts a glyph for each item. [Astro Cells](patterns/astro/Cells.astro#L2) has no corresponding input or slot. [Adopters](patterns/README.md#adopters) hold manually copied files. | Use the same example content in both renderers and check output before copying. Record which reference revision each site uses. |

## Browser checks

Chrome on the local reference page with external font requests blocked. These are observations about Raincoat, not tests of the other sites.

| Test | Result | Recommendation |
| --- | --- | --- |
| Compare widths 375, 768, 1023, 1024 and 1280 px. | No page overflow. All eight header links disappear below 1024 px with no replacement. [Header CSS](patterns/patterns.css#L33) | Keep a compact section menu below the breakpoint. Check that keyboard users can reach the same destinations. |
| Enter keyboard mode and focus the sample input. | It matches focus-visible but the computed outline is none. The border changes, but the promised ring is gone. [Input CSS](patterns/patterns.css#L107) | Preserve the global outline and verify keyboard focus on each control. |
| Request dark mode and make localStorage access throw. | Chrome reports a dark preference but the page renders light. [React](patterns/react/patterns.tsx#L6) and [Astro](patterns/astro/ThemeScript.astro#L4) also put the fallback inside the failing try block. | Start with the system preference. Override it only with a valid saved theme. |

**Priority:** close the report-only write gap before the next migration. Then address navigation, focus and theme fallback in the reference before copying it outward. No shared design rules or adopter files were changed by this audit.
