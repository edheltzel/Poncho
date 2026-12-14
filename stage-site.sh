set -eu

site=.wrangler/site
mkdir -p "$site"
rsync -rt --delete --delete-excluded --prune-empty-dirs \
  --include='/index.html' --include='/llms.txt' --include='/README.md' \
  --include='/AGENTS.md' --include='/DESIGN.md' --include='/GRAPHICS.md' \
  --include='/PROMPT.md' --include='/AUDIT.md' \
  --include='/patterns/' --include='/patterns/*.css' --include='/patterns/*.ts' --include='/patterns/*.js' \
  --include='/patterns/VERSION' --include='/patterns/README.md' \
  --include='/patterns/react/' --include='/patterns/react/*.tsx' \
  --include='/patterns/astro/' --include='/patterns/astro/*.astro' \
  --include='/skins/' --include='/skins/*.json' --include='/skins/*.md' \
  --include='/graphics/' --include='/graphics/*.svg' \
  --include='/graphics/make.mjs' --include='/graphics/fonts/' --include='/graphics/fonts/*.flf' \
  --include='/graphics/examples/' --include='/graphics/examples/*.png' --exclude='*' ./ "$site/"
(cd "$site" && zip -q -r ../poncho.zip .)
mv .wrangler/poncho.zip "$site/poncho.zip"
