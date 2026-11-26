// Build: node build.mjs            (works without a domain)
//        SITE_URL=https://your-domain.com node build.mjs   (adds canonical, sitemap, feed, absolute og:image)
import fs from 'fs';
import crypto from 'crypto';
import esbuild from 'esbuild';

const SITE = (process.env.SITE_URL || '').replace(/\/+$/, '');
const read = f => fs.readFileSync(f, 'utf8');
const write = (f, s) => { fs.mkdirSync(f.split('/').slice(0, -1).join('/') || '.', { recursive: true }); fs.writeFileSync(f, s); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = o => JSON.stringify(o).replace(/</g, '\\u003c');

// ---- data (read straight from script.js so there is one source of truth)
const src = read('script.js');
const data = new Function(src.slice(0, src.indexOf('\nconst ICONS')) + '\n;return portfolioData;')();
const items = [...data.eloquentia.map(i => ({ ...i, kind: 'writing' })), ...data.lucentia.map(i => ({ ...i, kind: 'visual' }))];
const slug = i => i.id.toLowerCase();
const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const short = (h, n = 155) => { const t = plain(h); if (t.length <= n) return t; return t.slice(0, n).replace(/\s+\S*$/, '') + '…'; };
const iso = d => { const t = Date.parse('1 ' + d + ' UTC'); return isNaN(t) ? null : new Date(t); };

// ---- minify
const js = esbuild.transformSync(src, { minify: true, target: 'es2020', charset: 'utf8', legalComments: 'none' }).code;
const css = esbuild.transformSync(read('style.css'), { loader: 'css', minify: true, charset: 'utf8', target: ['chrome87', 'safari14', 'firefox84'] }).code;
write('script_min.js', js);
write('style_min.css', css);
const V = crypto.createHash('sha1').update(js).update(css).digest('hex').slice(0, 8);

// ---- index.html
const urlTags = SITE
  ? [`<link rel="canonical" href="${SITE}/">`, `<link rel="alternate" type="application/rss+xml" title="KM's Archive" href="feed.xml">`, `<meta property="og:url" content="${SITE}/">`, `<meta property="og:image" content="${SITE}/og-image.png">`, `<meta name="twitter:image" content="${SITE}/og-image.png">`].join('\n    ')
  : [`<meta property="og:image" content="og-image.png">`, `<meta name="twitter:image" content="og-image.png">`].join('\n    ');
const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: "KM's Archive", description: "Written and visual pieces by Khaerul on love, life and memory.", inLanguage: 'en', author: { '@type': 'Person', name: 'Khaerul' } };
if (SITE) site.url = SITE + '/';
const li = i => `<li><a href="piece/${slug(i)}/">${esc(i.title)}</a> &mdash; ${esc(i.date)}</li>`;
const noscript = `<h2>Eloquentia</h2><ul>${data.eloquentia.map(li).join('')}</ul><h2>Lucentia</h2><ul>${data.lucentia.map(li).join('')}</ul>`;
write('index.html', read('index.src.html').replace('{{URL_TAGS}}', urlTags).replace('{{JSONLD}}', jsonLd(site)).replace('{{NOSCRIPT_LIST}}', noscript).replace(/\{\{V\}\}/g, V));

// ---- per-piece pages
const pageCss = `:root{--bg:#080807;--bg2:#0f0e0c;--fg:#f4f1ea;--dim:rgba(244,241,234,.76);--muted:rgba(244,241,234,.5);--acc:#cbb68e;--line:rgba(244,241,234,.12)}
@media (prefers-color-scheme:light){:root{--bg:#f5f1e8;--bg2:#eee9dd;--fg:#151412;--dim:rgba(21,20,18,.78);--muted:rgba(21,20,18,.52);--acc:#7b5b2f;--line:rgba(21,20,18,.14)}}
@font-face{font-family:'Cormorant Garamond';font-weight:300;font-style:normal;font-display:swap;src:url(../../fonts/cormorant-garamond-latin-300-normal.woff2) format('woff2')}
@font-face{font-family:'Cormorant Garamond';font-weight:400;font-style:normal;font-display:swap;src:url(../../fonts/cormorant-garamond-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'Cormorant Garamond';font-weight:300;font-style:italic;font-display:swap;src:url(../../fonts/cormorant-garamond-latin-300-italic.woff2) format('woff2')}
@font-face{font-family:'DM Mono';font-weight:400;font-style:normal;font-display:swap;src:url(../../fonts/dm-mono-latin-400-normal.woff2) format('woff2')}
*{box-sizing:border-box}html{color-scheme:dark light}
body{margin:0;background:var(--bg);color:var(--fg);font-family:'Cormorant Garamond',Georgia,'Times New Roman',serif;font-weight:400;line-height:1.88;-webkit-font-smoothing:antialiased}
a{color:inherit}
.wrap{max-width:44rem;margin:0 auto;padding:max(2.25rem,env(safe-area-inset-top)) 1.5rem max(4.5rem,env(safe-area-inset-bottom))}
.top{display:flex;justify-content:space-between;align-items:baseline;font-family:'DM Mono',ui-monospace,monospace;font-size:.7rem;letter-spacing:.18em;text-transform:uppercase;padding-bottom:1.25rem;border-bottom:1px solid var(--line)}
.top a{text-decoration:none;color:var(--acc)}
.kicker{margin:3.75rem 0 .8rem;font-family:'DM Mono',ui-monospace,monospace;font-size:.68rem;letter-spacing:.22em;text-transform:uppercase;color:var(--acc)}
h1{margin:0 0 1rem;font-weight:300;font-style:italic;font-size:clamp(2.35rem,7vw,3.85rem);line-height:1.08;text-wrap:balance}
.meta{font-family:'DM Mono',ui-monospace,monospace;font-size:.7rem;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:2.75rem;padding-bottom:1.25rem;border-bottom:1px solid var(--line)}
article p{font-size:1.32rem;color:var(--dim);margin:0 0 1.48em;text-wrap:pretty;hyphens:auto}
article p:first-child::first-letter{color:var(--acc);font-style:italic;font-size:3.6em;float:left;line-height:.82;padding:.08em .12em 0 0}
article figure{margin:0 0 1.75rem;padding:.5rem;background:var(--bg2);border:1px solid var(--line)}
article img{display:block;width:100%;height:auto;background:#0b0a09}
.cta{display:inline-block;margin:2rem 0 3rem;padding:.92rem 1.75rem;border:1px solid var(--acc);color:var(--acc);text-decoration:none;font-family:'DM Mono',ui-monospace,monospace;font-size:.7rem;letter-spacing:.18em;text-transform:uppercase;transition:background .25s,color .25s}
.cta:hover,.cta:focus-visible{background:var(--acc);color:var(--bg)}
.pn{display:flex;justify-content:space-between;gap:1.5rem;border-top:1px solid var(--line);padding-top:1.75rem;font-size:1.15rem;font-style:italic}
.pn a{text-decoration:none;max-width:48%}.pn a:hover{color:var(--acc)}.pn small{display:block;font-style:normal;font-family:'DM Mono',ui-monospace,monospace;font-size:.64rem;letter-spacing:.16em;text-transform:uppercase;color:var(--acc);margin-bottom:.25rem}
.pn .next{text-align:right;margin-left:auto}
@media print{.top,.cta,.pn{display:none}body{background:#fff;color:#000}article p{color:#000}}`;

const day = new Date().toISOString().slice(0, 10);
const pageUrl = i => `${SITE}/piece/${slug(i)}/`;
for (const [idx, i] of items.entries()) {
  const group = items.filter(x => x.kind === i.kind);
  const gi = group.indexOf(i);
  const prev = group[gi - 1], next = group[gi + 1];
  const desc = short(i.description);
  const words = plain(i.description).split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.round(words / 200));
  const body = i.kind === 'writing'
    ? i.description.split(/<br\s*\/?>\s*<br\s*\/?>/gi).map(p => p.replace(/<br\s*\/?>/gi, ' ').trim()).filter(Boolean).map(p => `<p>${p}</p>`).join('\n')
    : (i.images || []).map((s, k) => `<figure><img src="${/^https?:/.test(s) ? esc(s) : '../../' + esc(s)}" alt="${esc((i.alt || i.title) + ' — Plate ' + (k + 1))}" loading="lazy" decoding="async" onerror="this.parentElement.remove()"></figure>`).join('\n') + `\n<p>${i.description}</p>`;
  const d = iso(i.date);
  const ld = { '@context': 'https://schema.org', '@type': i.kind === 'writing' ? 'Article' : 'CreativeWork', headline: i.title, name: i.title, description: desc, inLanguage: 'en', author: { '@type': 'Person', name: 'Khaerul' }, isPartOf: { '@type': 'WebSite', name: "KM's Archive" } };
  if (d) ld.datePublished = d.toISOString().slice(0, 7);
  if (SITE) ld.mainEntityOfPage = pageUrl(i);
  const firstImg = i.kind === 'visual' && i.images && i.images[0] && !/^https?:/.test(i.images[0]) ? i.images[0] : null;
  const ogImg = SITE ? `${SITE}/${firstImg || 'og-image.png'}` : `../../${firstImg || 'og-image.png'}`;
  const nav = (p, cls, label) => p ? `<a class="${cls}" href="../${slug(p)}/" rel="${cls}"><small>${label}</small>${esc(p.title)}</a>` : '';
  const metaExtra = i.kind === 'writing' ? ` · ${mins} min read` : ` · ${String((i.images || []).length).padStart(2, '0')} plates`;
  write(`piece/${slug(i)}/index.html`, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark light">
<meta name="theme-color" content="#080807">
<title>${esc(i.title)} — KM's Archive</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="Khaerul">
${SITE ? `<link rel="canonical" href="${pageUrl(i)}">\n<meta property="og:url" content="${pageUrl(i)}">\n` : ''}<meta property="og:type" content="article">
<meta property="og:site_name" content="KM's Archive">
<meta property="og:title" content="${esc(i.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(i.title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" type="image/png" sizes="32x32" href="../../favicon-32.png">
<link rel="apple-touch-icon" href="../../apple-touch-icon.png">
<link rel="manifest" href="../../manifest.webmanifest">
<script type="application/ld+json">${jsonLd(ld)}</script>
<style>${pageCss}</style>
</head>
<body>
<div class="wrap">
<div class="top"><a href="../../">KM / Archive</a><span>${esc(i.kind === 'writing' ? 'Eloquentia' : 'Lucentia')}</span></div>
<p class="kicker">${esc(i.category || '')}${i.type ? ' · ' + esc(i.type) : ''}</p>
<h1>${esc(i.title)}</h1>
<div class="meta">${esc(i.date)} · ${esc(i.id)}${metaExtra}</div>
<article>
${body}
</article>
<a class="cta" href="../../#piece-${encodeURIComponent(i.id)}">Open in the archive</a>
<nav class="pn" aria-label="More pieces">${nav(prev, 'prev', '← Previous')}${nav(next, 'next', 'Next →')}</nav>
</div>
</body>
</html>
`);
}

// ---- 404
write('404.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark light"><meta name="robots" content="noindex">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<title>Not found — KM's Archive</title>
<style>:root{color-scheme:dark light;--bg:#080807;--fg:#f4f1ea;--acc:#cbb68e;--dim:rgba(244,241,234,.68)}
@media (prefers-color-scheme:light){:root{--bg:#f5f1e8;--fg:#151412;--acc:#7b5b2f;--dim:rgba(21,20,18,.68)}}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--fg);font-family:Georgia,'Times New Roman',serif;text-align:center;padding:2rem}
.k{font-family:ui-monospace,Menlo,monospace;font-size:.68rem;letter-spacing:.26em;text-transform:uppercase;color:var(--acc);margin-bottom:1rem}
h1{font-weight:300;font-style:italic;font-size:clamp(3.5rem,12vw,6.5rem);margin:0;line-height:1}
p{color:var(--dim);font-size:1.15rem;margin:1rem 0 2.25rem}
a{display:inline-block;padding:.9rem 1.75rem;border:1px solid var(--acc);color:var(--acc);text-decoration:none;font-family:ui-monospace,Menlo,monospace;font-size:.7rem;letter-spacing:.18em;text-transform:uppercase;transition:background .25s,color .25s}
a:hover{background:var(--acc);color:var(--bg)}</style></head>
<body><main><div class="k">KM / ARCHIVE</div><h1>404</h1><p>This fragment was never archived.</p><a href="/">Return to the archive</a></main></body></html>
`);

// ---- manifest
write('manifest.webmanifest', JSON.stringify({ id: './', name: "KM's Archive", short_name: 'KM Archive', description: 'Written and visual pieces by Khaerul on love, life and memory.', start_url: './', scope: './', display: 'standalone', background_color: '#080807', theme_color: '#080807', icons: [
  { src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 2));

// ---- robots / sitemap / feed
if (SITE) {
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE}/</loc><lastmod>${day}</lastmod></url>\n${items.map(i => `  <url><loc>${pageUrl(i)}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  const rssItems = [...items].sort((a, b) => (iso(b.date) || 0) - (iso(a.date) || 0)).map(i => `    <item><title>${esc(i.title)}</title><link>${pageUrl(i)}</link><guid isPermaLink="true">${pageUrl(i)}</guid>${iso(i.date) ? `<pubDate>${iso(i.date).toUTCString()}</pubDate>` : ''}<category>${esc(i.category || '')}</category><description>${esc(short(i.description, 300))}</description></item>`).join('\n');
  write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n    <title>KM's Archive</title><link>${SITE}/</link><description>Written and visual pieces by Khaerul on love, life and memory.</description><language>en</language>\n${rssItems}\n</channel></rss>\n`);
} else {
  write('robots.txt', `User-agent: *\nAllow: /\n`);
  for (const f of ['sitemap.xml', 'feed.xml']) if (fs.existsSync(f)) fs.unlinkSync(f);
}

// ---- service worker
const pre = ['./', 'index.html', `style_min.css?v=${V}`, `script_min.js?v=${V}`, 'manifest.webmanifest', 'favicon-32.png', 'icon-192.png', ...fs.readdirSync('fonts').map(f => 'fonts/' + f)];
write('sw.js', `/* generated by build.mjs - do not edit */
const CACHE = 'km-archive-${V}', RUNTIME = 'km-runtime-v1', MAX_RUNTIME = 90;
const PRECACHE = ${JSON.stringify(pre)};
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(PRECACHE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== RUNTIME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function trim() {
  const c = await caches.open(RUNTIME), ks = await c.keys();
  for (let i = 0; i < ks.length - MAX_RUNTIME; i++) await c.delete(ks[i]);
}
async function put(req, res) {
  if (!res || !res.ok || res.type !== 'basic') return;
  const c = await caches.open(RUNTIME);
  await c.put(req, res.clone());
  trim();
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || /\\.(mp3|m4a|ogg|wav)$/i.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => { put(req, res.clone()); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html') || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => { put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
`);
console.log(`built v=${V}  js ${read('script.js').length}->${js.length}  css ${read('style.css').length}->${css.length}  pieces=${items.length}  site=${SITE || '(none)'}`);
