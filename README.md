# KM's Archive

Written (Eloquentia) and visual (Lucentia) pieces by Khaerul on love, life and memory.

## Edit
- Content lives at the top of `script.js` (`portfolioData`). Page shell is `index.src.html`, styling is `style.css`.
- Never edit `index.html`, `script_min.js`, `style_min.css`, `sw.js`, `piece/` or `404.html` by hand: they are generated.

## Build
```bash
npm install
npm run build                                   # no domain needed
SITE_URL=https://kmarchive.vercel.app npm run build  # also writes canonical URLs, sitemap.xml, feed.xml
```
Commit everything it generates, including `fonts/` and `piece/`, then publish the repo root (e.g. GitHub Pages).

## Notes
- `?nolite` in the URL forces full effects; `lite` mode switches on automatically for slow devices.
- Every piece also has a plain page at `piece/<id>/` for search engines and no-JS visitors.
