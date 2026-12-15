# <img src="graphics/poncho-logo.svg" width="48" height="48" alt=""> Poncho

Poncho is a design system for project websites. Reuse the page layout and components. Give each site its own colors, fonts, words, and illustrations. We call that combination a **skin**.

**See it in action:** [poncho.edheltzel.codes](https://poncho.edheltzel.codes). Or open [index.html](index.html) locally. Switch between light and dark. No install or build needed.

**Source:** [edheltzel/Poncho](https://github.com/edheltzel/Poncho), branch `master`.

## Use it in a project

**With a coding assistant:** Open your project and paste the [setup prompt](PROMPT.md). It defaults to keeping your skin and reporting only, without edits. Choose `report and migrate` to apply changes. Agents start with the [machine-readable source map](llms.txt), then [DESIGN.md](DESIGN.md), [GRAPHICS.md](GRAPHICS.md) and the [setup guide](patterns/README.md). Raw source files use `https://poncho.edheltzel.codes/`.

**Fetch a separate reference copy:**

```bash
curl -fsSLO https://poncho.edheltzel.codes/poncho.zip
shasum -a 256 poncho.zip
unzip -q poncho.zip -d poncho-reference
```

Run this in a scratch directory, not over an existing project. Record the archive hash so later updates can be compared. From the parent of `poncho-reference`, a minimal static-site adoption is:

```bash
mkdir -p example-site/design
cp -R poncho-reference/patterns example-site/design/patterns
cp poncho-reference/DESIGN.md example-site/DESIGN.md
```

In `example-site/index.html`, load `design/patterns/tokens.css` before `design/patterns/patterns.css`, then `design/patterns/document.css` for docs pages. Use the classes shown in the [live patterns](https://poncho.edheltzel.codes/#patterns); no framework is required. For Tailwind v4, the copied entry is `design/patterns/tailwind.css`. In the copied `DESIGN.md`, keep sections 1 to 8 unchanged and fill in section 9.

**By hand:**

1. Copy [patterns/](patterns/) into your project as `design/patterns`. Follow the [setup guide](patterns/README.md) for plain CSS, Next.js, or Astro.
2. Copy [DESIGN.md](DESIGN.md) and fill in section 9 for your site. See [Mail Clerk’s skin](skins/mail-clerk.md) for an example.
3. Set your colors and fonts in your copy of [tokens.css](patterns/tokens.css). Leave [patterns.css](patterns/patterns.css) unchanged so you can pick up shared layout updates.

## Make header graphics

Here’s how the same Mail Clerk link preview looks in light and dark:

<img src="graphics/examples/mail-clerk-og.png" width="49%" alt="Mail Clerk on a light background"> <img src="graphics/examples/mail-clerk-dark-og.png" width="49%" alt="Mail Clerk on a dark background">

To make your own, copy [mail-clerk.json](skins/mail-clerk.json), change the project details, and use your file in place of the example below.

```bash
node graphics/make.mjs skins/mail-clerk.json graphics/out/mail-clerk
```

Use Node 22 or newer. Add `rsvg-convert` for PNGs and `figlet` for the text banner. The [graphics guide](GRAPHICS.md) covers custom illustrations and export options.

## Changing the system

Make shared changes here first, then copy them to the [projects using Poncho](patterns/README.md). Keep project-specific choices in each site’s skin.
