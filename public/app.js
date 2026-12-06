// ════════════════════════════════════════════════════════════
// CAFFEINE FOR THE ABYSS — v9
// Taste-seeded · buffered infinite feed · Are.na v3 + Tumblr
//
// How the feed works
//  1. A scheduler fetches pages from ~50 sources in the background,
//     choosing sources by taste weight (taste-profile.js + your votes).
//     Are.na is throttled to stay under its 30 req/min guest limit.
//  2. Everything fetched lands in a BUFFER (not the page).
//  3. When you get within ~2.5 screens of the bottom, the best-scoring
//     buffer items (with diversity + a bit of randomness) are appended.
//     Scrolling never waits on the network unless the buffer is empty.
//  4. Every source starts at a random point and wraps around, so the
//     feed never ends; images you've already scrolled past sink.
//  5. Cards get their final size before the image loads (aspect-ratio),
//     so nothing on screen ever moves. Far-off images are unloaded to
//     keep phones fast.
// ════════════════════════════════════════════════════════════

'use strict';

const TUMBLR_KEY = window.FFFFOUND_CONFIG?.tumblrKey || '';
const TASTE = window.TASTE || { pillars: {}, lexicon: {}, exclude: [], excludeNames: [], themes: [] };

// ── SOURCES ──────────────────────────────────────────────────
// pillar → which taste pillar the source mostly feeds. w → relative weight.
// Dead sources (404 / 0 posts) are skipped automatically and remembered for a week.
const SOURCES = [
  // Are.na — the heart
  { type: 'arena', slug: 'ffffound-archive',                  label: 'ffffound archive',          pillar: 'mixed',        w: 3.0, core: true, per: 100 },
  { type: 'arena', slug: 'renaissance-space-age-cluttercore', label: 'space age cluttercore',     pillar: 'interiors',    w: 1.4 },
  { type: 'arena', slug: 'sentimental-brutalism',             label: 'sentimental brutalism',     pillar: 'interiors',    w: 1.2 },
  { type: 'arena', slug: 'spirited-objects',                  label: 'spirited objects',          pillar: 'objects',      w: 1.2 },
  { type: 'arena', slug: 'objects-lighting-qlydx88th5k',      label: 'objects: lighting',         pillar: 'interiors',    w: 0.9 },
  { type: 'arena', slug: 'objects-jsbjo2zneus',               label: 'objects',                   pillar: 'retro_tech',   w: 1.0 },
  { type: 'arena', slug: 'handheld-pikn3cqqngo',              label: 'handheld',                  pillar: 'retro_tech',   w: 1.0 },
  { type: 'arena', slug: 'teenage-engineering',               label: 'teenage engineering',       pillar: 'retro_tech',   w: 0.7 },
  { type: 'arena', slug: 'design-companies-braun',            label: 'braun',                     pillar: 'objects',      w: 0.7 },
  { type: 'arena', slug: 'braun-print-archive',               label: 'braun print archive',       pillar: 'graphic',      w: 0.6 },
  { type: 'arena', slug: 'industrial-design-museum',          label: 'industrial design museum',  pillar: 'objects',      w: 0.8 },
  { type: 'arena', slug: '80s-corporate-airbrush-high-tech',  label: '80s corporate high-tech',   pillar: 'retro_tech',   w: 0.7 },
  { type: 'arena', slug: 'film-stills-tovga_ezjfg',           label: 'film stills',               pillar: 'cinema',       w: 1.0 },
  { type: 'arena', slug: 'film-stills--3',                    label: 'film stills ii',            pillar: 'cinema',       w: 0.7 },
  { type: 'arena', slug: 'film-photography-appreciation',     label: 'film photography',          pillar: 'film_photo',   w: 0.7 },
  { type: 'arena', slug: 'sci-fi-book-covers',                label: 'sci-fi book covers',        pillar: 'retro_scifi',  w: 0.7 },
  { type: 'arena', slug: 'american-retrofuturism',            label: 'american retrofuturism',    pillar: 'retro_scifi',  w: 0.7 },
  { type: 'arena', slug: 'inky-lines',                        label: 'inky lines',                pillar: 'illustration', w: 0.7 },
  { type: 'arena', slug: 'vintage-design-illustration',       label: 'vintage design illustration', pillar: 'illustration', w: 1.0 },
  { type: 'arena', slug: 'vintage-ads-ns36nqcs3ac',           label: 'vintage ads',               pillar: 'graphic',      w: 0.6 },
  { type: 'arena', slug: 'ephemera-ynwhnla7h9w',              label: 'ephemera',                  pillar: 'graphic',      w: 0.8 },
  { type: 'arena', slug: 'typographic-heavy-ephemera',        label: 'typographic ephemera',      pillar: 'graphic',      w: 0.6 },

  // Tumblr — all verified live (Dec 2026)
  { type: 'tumblr', blog: 'nevver',                 label: "this isn't happiness",   pillar: 'mixed',        w: 2.0, core: true },
  { type: 'tumblr', blog: 'midcenturymodernfreak',  label: 'mcm freak',              pillar: 'interiors',    w: 1.2 },
  { type: 'tumblr', blog: 'midcenturymoderndesign', label: 'mcm design',             pillar: 'interiors',    w: 0.9 },
  { type: 'tumblr', blog: 'midcenturymoderns',      label: 'mcm moderns',            pillar: 'interiors',    w: 0.8 },
  { type: 'tumblr', blog: 'vintage-interiors',      label: 'vintage interiors',      pillar: 'interiors',    w: 1.1 },
  { type: 'tumblr', blog: 'scandinaviancollectors', label: 'scandinavian collectors', pillar: 'interiors',   w: 1.0 },
  { type: 'tumblr', blog: 'fer1972',                label: 'ghost in the machine',   pillar: 'illustration', w: 1.0 },
  { type: 'tumblr', blog: 'illustratedbooks',       label: 'illustrated books',      pillar: 'illustration', w: 1.1 },
  { type: 'tumblr', blog: 'surrealism',             label: 'one surrealist a day',   pillar: 'illustration', w: 0.6 },
  { type: 'tumblr', blog: 'escapekit',              label: 'escape kit',             pillar: 'illustration', w: 0.6 },
  { type: 'tumblr', blog: 'booooooom',              label: 'booooooom',              pillar: 'illustration', w: 0.5 },
  { type: 'tumblr', blog: 'lensblr-network',        label: 'lensblr',                pillar: 'film_photo',   w: 0.9 },
  { type: 'tumblr', blog: 'onlyoldphotography',     label: 'only old photography',   pillar: 'film_photo',   w: 1.0 },
  { type: 'tumblr', blog: 'believeinfilm',          label: 'believe in film',        pillar: 'film_photo',   w: 0.8 },
  { type: 'tumblr', blog: 'vintageeveryday',        label: 'vintage everyday',       pillar: 'film_photo',   w: 0.6 },
  { type: 'tumblr', blog: 'vintagecameras',         label: 'vintage cameras',        pillar: 'retro_tech',   w: 0.7 },
  { type: 'tumblr', blog: 'sosuperawesome',         label: 'so super awesome',       pillar: 'objects',      w: 0.8 },
  { type: 'tumblr', blog: 'thingsorganizedneatly',  label: 'things organized neatly', pillar: 'objects',     w: 0.9 },
  { type: 'tumblr', blog: '70sscifiart',            label: '70s sci-fi art',         pillar: 'retro_scifi',  w: 1.0 },
  { type: 'tumblr', blog: 'scifiseries',            label: 'sci-fi series',          pillar: 'retro_scifi',  w: 0.6 },
  { type: 'tumblr', blog: 'sciencefictiongallery',  label: 'science fiction gallery', pillar: 'retro_scifi', w: 0.6 },
  { type: 'tumblr', blog: 'catsofyore',             label: 'cats of yore',           pillar: 'cats_whimsy',  w: 1.0 },
  { type: 'tumblr', blog: 'thegraphicsideof',       label: 'graphic side of',        pillar: 'graphic',      w: 0.8 },
  { type: 'tumblr', blog: 'vignellicenter',         label: 'vignelli center',        pillar: 'graphic',      w: 0.6 },
  { type: 'tumblr', blog: 'vintagebooksdesign',     label: 'vintage book design',    pillar: 'graphic',      w: 0.6 },
  { type: 'tumblr', blog: 'vintageadvertising',     label: 'vintage advertising',    pillar: 'graphic',      w: 0.6 },
  { type: 'tumblr', blog: 'criterioncollection',    label: 'criterion',              pillar: 'cinema',       w: 0.6 },
  { type: 'tumblr', blog: 'archimaps',              label: 'archimaps',              pillar: 'architecture', w: 0.8 },
  { type: 'tumblr', blog: 'socialistmodernism',     label: 'socialist modernism',    pillar: 'architecture', w: 0.7 },
  { type: 'tumblr', blog: 'bauhaus-movement',       label: 'bauhaus movement',       pillar: 'architecture', w: 0.6 },
  { type: 'tumblr', blog: 'fuckyeahbrutalism',      label: 'brutalism',              pillar: 'architecture', w: 0.6 },
];

// ── TUNING ───────────────────────────────────────────────────
const ARENA_PER = 60;           // items per Are.na page
const ARENA_GAP = 2400;         // ms between Are.na calls (≤25/min, limit is 30)
const TUMBLR_GAP = 350;         // ms between Tumblr calls
const MAX_INFLIGHT = 4;         // parallel fetches
const BUF_LOW = 90;             // refill buffer below this
const BUF_HIGH = 260;           // stop fetching above this
const BATCH = 24;               // cards appended per render
const NEAR = 2.5;               // render when within N screens of bottom
const EXPLORE = 0.15;           // share of picks that go exploring (serendipity)
const CORE_SHARE = 0.30;        // ~30% of the feed is the ffffound core (ffffound archive + nevver); ~70% your taste
const PILLAR_CAP = 0.4;         // no single theme may fill more than 40% of the last 30 images
const VOTE_HALFLIFE = 21;       // days: old likes fade so taste can drift and the feed keeps moving
const FEATURE_BOOST = 1.8;      // today's featured theme is fetched this much more often
const SEEN_MAX = 12000;         // remembered seen images (for daily freshness)
const DECAY = 0.95;             // recency decay per vote
const DEAD_TTL = 7 * 864e5;     // remember dead sources for a week

const K = { ix: 'ff9-ix', fo: 'ff9-fo', st: 'ff9-st', it: 'ff9-items', seen: 'ff9-seen', tot: 'ff9-totals', dead: 'ff9-dead' };

// ── STATE ────────────────────────────────────────────────────
const S = {
  pool: new Map(),      // id → item (everything fetched this session)
  buf: [],              // fetched, not yet shown
  order: [],            // items in the order they were shown
  rendered: new Set(),
  inflight: 0,
  ix: ld(K.ix, null),   // interactions: id → { score, ts, seen, f: features }
  fo: ld(K.fo, null),   // folders: name → [id]
  items: ld(K.it, {}),  // snapshots of liked/saved items so collections survive reloads
  cfg: ld(K.st, null),
  seenArr: ld(K.seen, []),
  totals: ld(K.tot, {}),
  dead: ld(K.dead, {}),
  vOpen: false, vIdx: -1,
  fb: { enabled: false, auth: null, db: null, user: null },
  sessionSeed: Math.floor(Math.random() * 1e9),
  arenaNext: 0, arenaBackoff: 0,
  tumblrNext: 0, tumblrBackoff: 0,
  netFails: 0,
  rerun: [],            // already-seen images: shown only if nothing fresh is available
  boost: [],            // sources to fetch next because you just liked something from them
  bootT: Date.now(),
};

// Migrate v8 data (votes, folders, theme) so nothing is lost
if (!S.ix) { S.ix = ld('ff8-ix', {}); sv(K.ix, S.ix); }
if (!S.fo) { S.fo = ld('ff8-fo', {}); sv(K.fo, S.fo); }
if (!S.cfg) { S.cfg = ld('ff8-st', {}); }
S.seen = new Set(S.seenArr);

const now = () => Date.now();
const srcKey = s => s.type === 'arena' ? 'a:' + s.slug : 't:' + s.blog;
const totKey = s => s.key + (s.type === 'arena' ? ':' + (s.per || ARENA_PER) : '');
const sourceState = SOURCES.map(s => {
  const key = srcKey(s);
  const deadAt = S.dead[key];
  return { ...s, key, page: 0, offset: -1, total: S.totals[key + (s.type === 'arena' ? ':' + (s.per || ARENA_PER) : '')] ?? null, wrapped: false,
    dead: !!(deadAt && now() - deadAt < DEAD_TTL), fails: 0, got: 0, busy: false };
});
const srcByKey = new Map(sourceState.map(s => [s.key, s]));

const $ = id => document.getElementById(id);
const feed = $('feed'), loader = $('loader');
const HOVER = matchMedia('(hover: hover) and (pointer: fine)');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// ── TEXT / TASTE HELPERS ─────────────────────────────────────
const STOP = new Set('the and for with from this that into your their have been just only also very about some over more than were then when what will would could there them they like image photo photos untitled www http https jpeg png jpg gif webp jpe block attachment upload source none null undefined tumblr pin download screenshot original scaled img dsc web via reblog posted'.split(' '));
const EXCL = (TASTE.exclude || []).concat(TASTE.excludeNames || []).map(s => s.toLowerCase());
const LEX = Object.entries(TASTE.lexicon || {}).map(([p, words]) => [p, words.map(w => w.toLowerCase())]);
const PRIOR = Object.fromEntries(Object.entries(TASTE.pillars || {}).map(([p, v]) => [p, v.w || 0]));
PRIOR.mixed = 0.18; // the ffffound core (ffffound, nevver)

// Today's featured theme: rotates daily through your pillars (shuffled, so it's not alphabetical)
const DAY = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const PILLAR_KEYS = Object.keys(TASTE.pillars || {}).sort((a, b) => hash(a + 'abyss') - hash(b + 'abyss'));
const TODAY = PILLAR_KEYS.length ? PILLAR_KEYS[DAY % PILLAR_KEYS.length] : null;

// What share of the curated feed each theme *should* get: your profile weights,
// tilted by what you like/hide, with today's theme lifted. The feed steers toward this.
let _tgt = null;
function pillarTargets() {
  if (_tgt) return _tgt;
  const learned = getProfile().pillar;
  const t = {};
  for (const k of PILLAR_KEYS) t[k] = (PRIOR[k] || 0.02) * Math.exp(Math.max(-1, Math.min(1.5, (learned[k] || 0) * 0.3))) * (k === TODAY ? 1.5 : 1);
  const sum = Object.values(t).reduce((a, b) => a + b, 0) || 1;
  for (const k in t) t[k] /= sum;
  return (_tgt = t);
}
// target − actual share (recent curated images shown, plus what's waiting in the buffer)
function pillarDeficit(extra = []) {
  const tgt = pillarTargets(), have = {};
  const shown = S.order.slice(-200).concat(extra).filter(i => !i.core).slice(-80);
  const taken = new Set(extra.map(i => i.id));
  const waiting = S.buf.filter(i => !i.core && !taken.has(i.id));
  let n = 0;
  for (const i of shown) { have[i.pillar] = (have[i.pillar] || 0) + 1; n++; }
  for (const i of waiting) { have[i.pillar] = (have[i.pillar] || 0) + 0.5; n += 0.5; }
  const d = {};
  if (n < 20) return d;                                            // too early to steer: no history yet
  for (const k in tgt) d[k] = tgt[k] - (have[k] || 0) / n;
  return d;
}

function tok(s) {
  return String(s || '').toLowerCase().replace(/<[^>]*>/g, ' ').replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/)
    .filter(t => t.length > 2 && t.length < 24 && !STOP.has(t) && !/^\d+$/.test(t) && !/[0-9a-f]{8,}/.test(t) && !/\d{3,}/.test(t));
}
function excluded(text) {
  const t = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
  return EXCL.some(w => t.includes(' ' + w + ' '));
}
function lexPillars(text) {
  const t = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const hits = {};
  for (const [p, words] of LEX) for (const w of words) if (t.includes(' ' + w + ' ')) hits[p] = (hits[p] || 0) + 1;
  return hits;
}
// Average colour from an Are.na blurhash (its DC component) → instant coloured placeholder
function hashColor(bh) {
  if (!bh || bh.length < 6) return '';
  const C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';
  let v = 0; for (const ch of bh.slice(2, 6)) { const d = C.indexOf(ch); if (d < 0) return ''; v = v * 83 + d; }
  return `rgb(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255})`;
}
function aspect(i) { const r = (i.w || 1) / (i.h || 1); return r < 0.82 ? 'portrait' : r > 1.18 ? 'landscape' : 'square'; }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ── INIT (called at the bottom of the file, once everything is declared) ─
function masthead() {
  const d = new Date();
  const lab = TODAY ? (TASTE.pillars[TODAY].short || TASTE.pillars[TODAY].label) : '';
  $('ed').textContent = `${d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }).toLowerCase().replace(',', '')}${lab ? '  ·  today: ' + lab : ''}`;
}
// ── ICONS — one drawn set (20px grid, 1.4 stroke); no emoji or text glyphs ──
const ICONS = {
  heart: '<path class="hf" d="M10 16.4S3.2 12.3 3.2 7.6c0-2.2 1.7-3.9 3.8-3.9 1.3 0 2.4.6 3 1.7.6-1.1 1.7-1.7 3-1.7 2.1 0 3.8 1.7 3.8 3.9 0 4.7-6.8 8.8-6.8 8.8z"/>',
  close: '<path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/>',
  folder: '<path d="M3 5.8h4.6l1.5 1.6h7.9v7.8H3z"/>',
  download: '<path d="M10 3.6v8.6M6.3 8.7 10 12.4l3.7-3.7M4.2 16.2h11.6"/>',
  chevL: '<path d="M12.2 4.6 6.8 10l5.4 5.4"/>',
  chevR: '<path d="M7.8 4.6l5.4 5.4-5.4 5.4"/>',
  check: '<path d="M4.8 10.4l3.3 3.3 7.1-7.4"/>',
  plus: '<path d="M10 4.6v10.8M4.6 10h10.8"/>',
  arrowL: '<path d="M15.6 10H4.6M8.8 5.8 4.6 10l4.2 4.2"/>',
  arrowDown: '<path d="M10 3.6v12M5.8 11.4 10 15.6l4.2-4.2"/>',
  info: '<circle cx="10" cy="10" r="7"/><path d="M10 9v5"/><circle class="dot" cx="10" cy="6.3" r=".8"/>',
  contrast: '<circle cx="10" cy="10" r="7"/><path class="dot" d="M10 3a7 7 0 0 1 0 14z"/>',
};
const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
function hydrateIcons(root = document) { root.querySelectorAll('i[data-i]').forEach(el => { el.outerHTML = icon(el.dataset.i, el.className); }); }

function init() {
  hydrateIcons();
  masthead();
  applyTheme();
  bind();
  ensureColumns();
  observeImages();
  // Kick off several sources at once for a fast first paint
  schedule();
  window.addEventListener('scroll', onScroll, { passive: true });
  setInterval(pump, 900);           // watchdog: never stall, even if a scroll event is missed
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pump(); });
  const cfg = window.FFFFOUND_FIREBASE;
  if (cfg?.enabled && cfg?.config?.apiKey) initFB(cfg);
}

// ── SCHEDULER ────────────────────────────────────────────────
// Picks the next source by weighted roulette: taste prior × learned affinity
// × source weight, damped for sources already well represented in the buffer.
function pickSource() {
  const t = now();
  const prof = getProfile();
  const inBuf = {};
  const pilBuf = {};
  for (const it of S.buf) { inBuf[it.src] = (inBuf[it.src] || 0) + 1; if (!it.core) pilBuf[it.pillar] = (pilBuf[it.pillar] || 0) + 1; }
  const ok = s => !s.dead && !s.busy &&
    !(s.type === 'arena' && (t < S.arenaNext || t < S.arenaBackoff || sourceState.some(x => x.type === 'arena' && x.busy))) &&
    !(s.type === 'tumblr' && (!TUMBLR_KEY || t < S.tumblrNext || t < S.tumblrBackoff));
  // a like just happened → fetch more from that source right away
  S.boost = S.boost.filter(b => t - b.t < 15000 && !srcByKey.get(b.key)?.dead);   // boosts wait their turn, expire after 15s
  for (const b of S.boost) { const s = srcByKey.get(b.key); if (ok(s)) { S.boost.splice(S.boost.indexOf(b), 1); return s; } }
  // keep each ffffound-core source stocked in the buffer (the one you like more, more so)
  {
    const core = sourceState.filter(s => s.core && ok(s)).map(s => {
      const aff = Math.exp(Math.max(-1.2, Math.min(2, (prof.src[s.key] || 0) * 0.5)));
      return [s, aff, (inBuf[s.key] || 0) < 25 * aff];
    }).filter(c => c[2]);
    if (core.length && Math.random() < 0.6) { let r = Math.random() * core.reduce((a, c) => a + c[1], 0); for (const [s, w] of core) if ((r -= w) <= 0) return s; return core[0][0]; }
  }
  // a source chosen earlier but rate-limited at the time gets its turn first
  if (S.pending) {
    const p = S.pending;
    if (p.s.dead || t - p.t > 8000) S.pending = null;
    else if (ok(p.s)) { S.pending = null; return p.s; }
  }
  const tgt = pillarTargets(), def = pillarDeficit();
  const pilW = {};
  for (const s of sourceState) if (!s.core && !s.dead) pilW[s.pillar] = (pilW[s.pillar] || 0) + s.w;
  const cands = [];
  for (const s of sourceState) {
    if (s.core || s.dead || s.busy || (s.type === 'tumblr' && !TUMBLR_KEY)) continue;   // throttled sources stay in the draw
    // learned affinity for this exact source: up to ~7× for one you keep liking, ~0.3× for one you keep hiding
    const learned = Math.max(-1.2, Math.min(2, (prof.src[s.key] || 0) * 0.5));
    let w = (s.w / (pilW[s.pillar] || 1)) * (tgt[s.pillar] || 0.02) * Math.exp(10 * Math.max(-0.15, Math.min(0.25, def[s.pillar] || 0))) * Math.exp(learned);
    w /= 1 + (inBuf[s.key] || 0) / 15;
    if (s.stale) w /= 1 + s.stale * 2;                              // keeps returning only images you've seen
    if (s.fails) w /= 1 + s.fails;
    cands.push([s, w]);
  }
  if (!cands.length) return null;
  let r = Math.random() * cands.reduce((a, c) => a + c[1], 0), pick = cands[cands.length - 1][0];
  for (const [s, w] of cands) { r -= w; if (r <= 0) { pick = s; break; } }
  // if the winner is rate-limited right now, wait for it rather than favouring whichever source is free
  // (otherwise Tumblr-heavy themes crowd out Are.na-heavy ones) — unless the page is about to run dry
  if (ok(pick)) return pick;
  if (!S.pending) S.pending = { s: pick, t };
  if (S.buf.length < 24) { const free = cands.filter(([s]) => ok(s)); if (free.length) return free[Math.floor(Math.random() * free.length)][0]; }
  return null;
}

let schedT = 0;
function schedule() {
  while (S.inflight < MAX_INFLIGHT && S.buf.length < BUF_HIGH) {
    const src = pickSource();
    if (!src) { if (!schedT) schedT = setTimeout(() => { schedT = 0; schedule(); }, 500); break; }
    fetchSource(src);
  }
}

async function fetchSource(src) {
  src.busy = true; S.inflight++;
  if (src.type === 'arena') S.arenaNext = now() + ARENA_GAP; else S.tumblrNext = now() + TUMBLR_GAP;
  let items = [];
  try {
    items = src.type === 'arena' ? await fetchArena(src) : await fetchTumblr(src);
    src.fails = 0; S.netFails = 0;
  } catch (err) {
    src.fails++; S.netFails++;
    const msg = err?.message || 'network';
    if (msg === 'dead') markDead(src);
    else if (src.type === 'arena') S.arenaBackoff = now() + Math.min(60000, 8000 * src.fails);
    else if (msg === 'rate') S.tumblrBackoff = now() + 60000;
    if (src.fails >= 4) markDead(src, true);
  }
  src.busy = false; S.inflight--;
  ingest(items, src);
  pump();
  schedule();
}

function markDead(src, temporary) {
  src.dead = true;
  if (!temporary) { S.dead[src.key] = now(); sv(K.dead, S.dead); }
  else setTimeout(() => { src.dead = false; src.fails = 1; }, 5 * 60000); // retry flaky sources later
}

function ingest(items, src) {
  if (!items?.length) return;
  const before = src.got;
  for (const it of items) {
    if (!it || !it.id || !it.thumb || S.pool.has(it.id)) continue;
    const ix = S.ix[it.id];
    if (ix && ix.score < 0) continue;              // hidden by you
    S.pool.set(it.id, it);
    if (S.seen.has(it.id)) { if (S.rerun.length < 400) S.rerun.push(it); continue; }  // fresh first
    S.buf.push(it);
    src.got++;
  }
  src.stale = src.got === before ? (src.stale || 0) + 1 : 0;
}

// ── ARE.NA (v3 — gives real image sizes, so layout is exact) ─
async function fetchArena(src) {
  // First visit: start on a random page so every session is different
  if (!src.page) src.page = src.total ? 1 + Math.floor(Math.random() * src.total) : 1;
  const url = `https://api.are.na/v3/channels/${encodeURIComponent(src.slug)}/contents?page=${src.page}&per=${src.per || ARENA_PER}`;
  let res;
  try { res = await fetch(url, { headers: { Accept: 'application/json' } }); }
  catch { throw new Error('network'); }       // rate-limit responses lack CORS headers → land here
  if (res.status === 404 || res.status === 403) throw new Error('dead');
  if (res.status === 429) throw new Error('rate');
  if (!res.ok) throw new Error('http ' + res.status);
  const json = await res.json();
  const meta = json.meta || {};
  if (meta.total_pages) {
    const first = src.total == null;
    src.total = meta.total_pages; S.totals[totKey(src)] = src.total; sv(K.tot, S.totals);
    if (meta.total_count === 0) throw new Error('dead');
    if (first && src.page === 1 && src.total > 1) { src.page = 1 + Math.floor(Math.random() * src.total); }
    else src.page++;
  } else src.page++;
  if (src.total && src.page > src.total) { src.page = 1; src.wrapped = true; } // loop forever

  const out = [];
  for (const b of json.data || []) {
    const im = b.image;
    if (b.type !== 'Image' || !im || !im.small?.src) continue;
    const gif = /gif/i.test(im.content_type || '') && im.src;     // resized copies of a GIF are stills → use the original so it moves
    const title = (b.title || '').replace(/\.(jpe?g|png|gif|webp|jp2)\b.*$/i, '');
    const desc = typeof b.description === 'object' ? (b.description?.plain || '') : (b.description || '');
    const text = `${title} ${desc}`;
    if (excluded(text)) continue;
    out.push({
      id: `arena-${b.id}`, src: src.key, pillar: src.pillar, core: !!src.core, color: hashColor(im.blurhash), link: `https://www.are.na/block/${b.id}`,
      thumb: gif ? im.src : im.small.src, gif: !!gif,
      srcset: gif ? '' : `${im.small.src} 400w, ${im.small.src_2x || im.medium?.src || im.small.src} 800w`,
      full: gif ? im.src : (im.large?.src || im.medium?.src || im.src),
      orig: im.src || im.large?.src,
      w: im.width || im.small.width || 1000, h: im.height || im.small.height || 1000,
      toks: tok(text).slice(0, 14), lex: lexPillars(text),
      domain: safeDomain(b.source?.url || ''),
    });
  }
  return out;
}

// ── TUMBLR ───────────────────────────────────────────────────
async function fetchTumblr(src) {
  if (src.offset < 0) {
    // Random start inside the blog (API reads up to ~20k posts deep)
    const cap = Math.min(src.total || 0, 19980);
    src.offset = cap > 40 ? 20 * Math.floor(Math.random() * (cap / 20)) : 0;
  }
  const url = `https://api.tumblr.com/v2/blog/${src.blog}.tumblr.com/posts/photo?api_key=${TUMBLR_KEY}&limit=20&offset=${src.offset}&npf=false`;
  let res;
  try { res = await fetch(url); } catch { throw new Error('network'); }
  if (res.status === 404 || res.status === 401 || res.status === 403) throw new Error('dead');
  if (res.status === 429) throw new Error('rate');
  if (!res.ok) throw new Error('http ' + res.status);
  const json = await res.json();
  const resp = json?.response || {};
  const total = resp.total_posts || resp.blog?.total_posts || 0;
  if (!total) throw new Error('dead');
  src.total = total; S.totals[src.key] = total; sv(K.tot, S.totals);
  const posts = resp.posts || [];
  src.offset += 20;
  if (!posts.length || src.offset >= Math.min(total, 19980)) { src.offset = 0; src.wrapped = true; } // loop

  const out = [];
  for (const post of posts) {
    const caption = (post.caption || post.summary || '').replace(/<[^>]*>/g, ' ');
    const tags = (post.tags || []).join(' ');
    const text = `${tags} ${caption}`;
    if (excluded(text)) continue;
    (post.photos || []).forEach((photo, i) => {
      const sizes = (photo.alt_sizes || []).filter(s => s.url && s.width).sort((a, b) => a.width - b.width);
      if (!sizes.length) return;
      const best = sizes.filter(s => s.width <= 640).pop() || sizes[0];
      const big = sizes[sizes.length - 1];
      const set = sizes.filter(s => s.width >= 250 && s.width <= 1280);
      out.push({
        id: `tumblr-${post.id}-${i}`, src: src.key, pillar: src.pillar, core: !!src.core, link: post.post_url,
        thumb: best.url,
        srcset: set.length > 1 ? set.map(s => `${s.url} ${s.width}w`).join(', ') : '',
        full: (sizes.filter(s => s.width <= 1280).pop() || big).url, orig: big.url,
        w: best.width, h: best.height || best.width,
        toks: tok(text).slice(0, 14), lex: lexPillars(text),
        domain: src.blog,
      });
    });
  }
  return out;
}

// ── PROFILE (learned from votes; independent of what's loaded) ─
let _prof = null;
function getProfile() {
  if (_prof) return _prof;
  _tgt = null;
  const tw = {}, src = {}, pillar = {}, asp = {};
  const votes = Object.values(S.ix).filter(v => v.score && v.f).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 600);
  votes.forEach((v, i) => {
    const age = Math.max(0, (now() - (v.ts || 0)) / 864e5);
    const w = Math.sign(v.score) * Math.min(2, Math.abs(v.score)) * Math.pow(DECAY, i) * Math.pow(0.5, age / VOTE_HALFLIFE) * (v.score < 0 ? 1.4 : 1);
    for (const t of v.f.toks || []) tw[t] = (tw[t] || 0) + w;
    if (v.f.src) src[v.f.src] = (src[v.f.src] || 0) + w;
    if (v.f.pillar) pillar[v.f.pillar] = (pillar[v.f.pillar] || 0) + w;
    for (const p of Object.keys(v.f.lex || {})) pillar[p] = (pillar[p] || 0) + w * 0.5;
    if (v.f.aspect) asp[v.f.aspect] = (asp[v.f.aspect] || 0) + w;
  });
  // squash so one source can't take over the feed
  const sq = o => { for (const k in o) o[k] = Math.tanh(o[k] / 4) * 4; return o; };
  _prof = { tw: sq(tw), src: sq(src), pillar: sq(pillar), asp: sq(asp), n: votes.length };
  return _prof;
}

function scoreItem(it, p) {
  // theme proportions are steered separately (pillarTargets/pillarDeficit), so the profile prior isn't added
  // again here — otherwise big themes win every ranking and smaller ones pile up unseen
  let s = 0;
  for (const [pl, n] of Object.entries(it.lex || {})) s += Math.min(n, 2) * 1.5 + (p.pillar[pl] || 0) * 1.5;
  s += (p.pillar[it.pillar] || 0) * 3;
  s += (p.src[it.src] || 0) * 3.5;
  let ts = 0; for (const t of it.toks || []) ts += p.tw[t] || 0;
  s += Math.max(-12, Math.min(12, ts * 2));
  s += (p.asp[aspect(it)] || 0) * 1.5;
  if (it.pillar === TODAY || (it.lex && it.lex[TODAY])) s += 4;    // today's featured theme
  if (S.seen.has(it.id)) s -= 30;                                   // seen before → sink
  s += (hash(it.id + S.sessionSeed) % 1000) / 1000 * 7;             // session-fresh serendipity
  return s;
}

function features(it) {
  return { src: it.src, pillar: it.pillar, toks: (it.toks || []).slice(0, 12), lex: it.lex || {}, aspect: aspect(it) };
}
function snapshot(it) {
  S.items[it.id] = { thumb: it.thumb, full: it.full, orig: it.orig, w: it.w, h: it.h, src: it.src, link: it.link, ts: now() };
  const keys = Object.keys(S.items);
  if (keys.length > 3000) { // keep only items still liked or in a folder
    const keep = new Set(Object.values(S.fo).flat());
    for (const k of keys) if (!keep.has(k) && !(S.ix[k]?.score > 0)) delete S.items[k];
  }
  sv(K.it, S.items);
}

// ── RENDER: pick from buffer with diversity ──────────────────
function renderMore(n = BATCH, force = true) {
  if (!S.buf.length && S.rerun.length && S.starveSince && now() - S.starveSince > 1500) S.buf = S.rerun.splice(0, 60); // nothing fresh → reruns
  if (!S.buf.length) return 0;
  // first screen: wait (≤1.2s) until at least two sources have answered, so it isn't all one source
  if (!S.order.length && new Set(S.buf.map(i => i.src)).size < 3 && now() - S.bootT < 1000) return 0;
  const p = getProfile();
  const scored = S.buf.map(it => [it, scoreItem(it, p)]).sort((a, b) => b[1] - a[1]);
  const picked = [], used = new Set();
  const recentItems = S.order.slice(-30);
  const recent = recentItems.map(i => i.src);
  const take = it => { picked.push(it); used.add(it.id); recent.push(it.src); recentItems.push(it); };
  let def = pillarDeficit();
  // the ffffound share flexes with your votes on it: 30% by default, up to 60% if you keep liking it, down to 15% if not
  const coreAff = sourceState.filter(x => x.core).reduce((a, x) => a + (p.src[x.key] || 0), 0) / 2;
  const coreShare = Math.max(0.15, Math.min(0.6, CORE_SHARE * Math.exp(0.35 * coreAff)));
  while (picked.length < n && used.size < scored.length) {
    if (picked.length % 4 === 3) def = pillarDeficit(picked);
    const win = recentItems.slice(-30);
    const wantCore = (win.length ? win.filter(i => i.core).length / win.length : 0) < coreShare;
    const last3 = recent.slice(-3);
    const pc = {}; for (const i of win) if (!i.core) pc[i.pillar] = (pc[i.pillar] || 0) + 1;
    const okDiv = it => last3.filter(s => s === it.src).length < 2;                 // max 2 of one source in any 3
    const sc = {}; for (const i of win) sc[i.src] = (sc[i.src] || 0) + 1;
    const okCap = it => it.core || ((pc[it.pillar] || 0) < PILLAR_CAP * 30 && (sc[it.src] || 0) < 6);   // no theme or source takes over
    let chosen = null;
    if (!wantCore && Math.random() < EXPLORE) {
      // explore: reach for themes you haven't seen in a while
      const counts = {}; for (const i of S.order.slice(-80)) counts[i.pillar] = (counts[i.pillar] || 0) + 1;
      const pool = scored.filter(([it]) => !used.has(it.id) && !it.core && okDiv(it) && okCap(it));
      if (pool.length) {
        const ranked = pool.map(([it]) => [it, (counts[it.pillar] || 0) + Math.random() * 4]).sort((a, b) => a[1] - b[1]);
        chosen = ranked[Math.floor(Math.random() * Math.min(6, ranked.length))][0];
      }
    }
    // best-scoring image that fits; preferences relax one at a time before diversity ever breaks
    const passes = [it => wantCore === !!it.core && okDiv(it) && okCap(it), it => okDiv(it) && okCap(it), it => it.core && okDiv(it)];
    if (force) passes.push(it => okDiv(it) && (it.core || (pc[it.pillar] || 0) < 15));   // about to hit the bottom: soften the cap to 15/30
    if (force) passes.push(okDiv);
    for (const fits of passes) {
      if (chosen) break;
      let best = -Infinity;
      for (const [it, sc] of scored) {
        if (used.has(it.id) || !fits(it)) continue;
        const v = it.core ? sc : sc + (def[it.pillar] || 0) * 200;  // steer toward themes below their share
        if (v > best) { best = v; chosen = it; }
      }
    }
    if (!chosen) {
      if (!force || picked.length >= 6) break;     // stop rather than stack one source; next pump continues
      chosen = scored.find(([it]) => !used.has(it.id))[0];
    }
    take(chosen);
  }
  S.buf = S.buf.filter(it => !used.has(it.id));
  appendCards(picked);
  return picked.length;
}

// ── MASONRY: fixed columns, append to shortest, sizes known up front ─
let columns = [], currentColCount = 0;
function getColCount() {
  const w = window.innerWidth;
  return w <= 560 ? 2 : w <= 900 ? 3 : w <= 1300 ? 4 : w <= 1800 ? 5 : 6;
}
function ensureColumns() {
  const need = getColCount();
  if (need === currentColCount && columns.length === need) return;
  const cards = S.order.map(it => feed.querySelector(`.c[data-id="${CSS.escape(it.id)}"]`)).filter(Boolean);
  feed.textContent = '';
  columns = []; currentColCount = need;
  for (let i = 0; i < need; i++) {
    const el = document.createElement('div'); el.className = 'masonry-col';
    feed.appendChild(el); columns.push({ el, h: 0 });
  }
  for (const card of cards) placeCard(card, +card.dataset.ar);
}
function placeCard(card, ar) {
  const col = columns.reduce((a, b) => (a.h <= b.h ? a : b));
  col.el.appendChild(card);
  col.h += 1 / ar + 0.02;          // height in column-widths (+gap) — pure math, no DOM reads
}
let resizeT;
window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { ensureColumns(); pump(); }, 200); });

function appendCards(list) {
  ensureColumns();
  const sizes = `${Math.ceil(100 / currentColCount)}vw`;
  for (const it of list) {
    if (S.rendered.has(it.id)) continue;
    S.rendered.add(it.id); S.order.push(it);
    const ar = Math.max(0.25, Math.min(4, (it.w || 1) / (it.h || 1)));
    const card = document.createElement('div');
    card.className = 'c'; card.dataset.id = it.id; card.dataset.ar = ar;
    card.style.setProperty('--r', (100 / ar).toFixed(3) + '%');
    if (it.color) card.style.backgroundColor = it.color;              // the image's own average colour while it loads
    const img = document.createElement('img');
    img.alt = ''; img.decoding = 'async'; img.draggable = false;
    img.dataset.src = it.thumb; if (it.srcset) { img.dataset.srcset = it.srcset; img.sizes = sizes; }
    img.onload = () => img.classList.add('ok');
    img.onerror = () => killCard(card, it, true);
    card.appendChild(img);

    const ho = document.createElement('div'); ho.className = 'ho';
    const bL = document.createElement('button'); bL.className = 'hb hl-b'; bL.innerHTML = icon('heart'); bL.title = 'Like'; bL.setAttribute('aria-label', 'Like');
    const bD = document.createElement('button'); bD.className = 'hb'; bD.innerHTML = icon('close'); bD.title = 'Hide'; bD.setAttribute('aria-label', 'Hide');
    bL.onclick = e => { e.stopPropagation(); vote(it, 1); };
    bD.onclick = e => { e.stopPropagation(); vote(it, -1); };
    ho.append(bL, bD); card.appendChild(ho);
    syncCard(card, it.id);

    // tap → viewer, double-tap → like (touch); click → viewer (mouse)
    let lastTap = 0, tapT;
    card.addEventListener('click', e => {
      if (e.target.closest('.ho')) return;
      if (HOVER.matches) { openViewer(it); return; }
      const t = now();
      if (t - lastTap < 280) { clearTimeout(tapT); lastTap = 0; if (!(S.ix[it.id]?.score > 0)) vote(it, 1); burst(card); return; }
      lastTap = t;
      tapT = setTimeout(() => openViewer(it), 280);
    });

    placeCard(card, ar);
    imgIO.observe(card); seenIO.observe(card);
  }
  updateStatus();
}

function killCard(card, it, broken) {
  const col = columns.find(c => c.el === card.parentElement);
  if (col) col.h -= 1 / (+card.dataset.ar || 1) + 0.02;
  imgIO.unobserve(card); seenIO.unobserve(card);
  card.remove();
  S.order = S.order.filter(x => x.id !== it.id);
  if (broken) S.pool.delete(it.id);
}

function burst(card) {
  const b = document.createElement('span'); b.className = 'burst'; b.innerHTML = icon('heart');
  card.appendChild(b); setTimeout(() => b.remove(), 700);
}

// Load images only near the viewport; unload far-off ones (keeps phones fast)
let imgIO, seenIO;
function observeImages() {
  imgIO = new IntersectionObserver(entries => {
    for (const e of entries) {
      const img = e.target.querySelector('img'); if (!img) continue;
      if (e.isIntersecting) {
        if (!img.getAttribute('src')) { if (img.dataset.srcset) img.srcset = img.dataset.srcset; img.src = img.dataset.src; }
      } else if (img.getAttribute('src') && img.classList.contains('ok')) {
        img.removeAttribute('srcset'); img.removeAttribute('src'); img.classList.remove('ok');
      }
    }
  }, { rootMargin: '1400px 0px 1400px 0px' });
  seenIO = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { markSeenQuiet(e.target.dataset.id); seenIO.unobserve(e.target); }
  }, { threshold: 0.6 });
}

// ── PUMP: keep the page ~2.5 screens ahead of you ────────────
let ticking = false;
let lastY = 0;
function onScroll() {
  // topbar slides away while you dig down, returns the moment you scroll up
  const y = window.scrollY, bar = $('bar');
  if (y > lastY + 8 && y > 140) bar.classList.add('hide');
  else if (y < lastY - 8 || y < 60) bar.classList.remove('hide');
  if (Math.abs(y - lastY) > 8) lastY = y;
  if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; pump(); }); }
}
function pump() {
  const vh = window.innerHeight;
  const low = feed.getBoundingClientRect().bottom < vh * (1 + NEAR);
  S.starveSince = low && !S.buf.length ? (S.starveSince || now()) : 0;
  // fill until the feed extends NEAR screens below the fold
  for (let i = 0; i < 4 && S.buf.length; i++) {
    const b = feed.getBoundingClientRect().bottom;
    if (b >= vh * (1 + NEAR)) break;
    if (!renderMore(BATCH, b < vh * 1.4 && S.order.length > 40)) break;   // relax variety rules only when you're about to hit the end
  }
  if (S.vOpen && S.order.length - S.vIdx < 8 && S.buf.length) renderMore();
  if (S.buf.length < BUF_LOW) schedule();
  const starving = !S.buf.length && feed.getBoundingClientRect().bottom < vh * (1 + NEAR);
  loader.classList.toggle('off', !starving);
  updateStatus();
}

// ── STATUS / FOOTER / ABOUT ──────────────────────────────────
function updateStatus() {
  const msg = $('feedMsg');
  const alive = sourceState.filter(s => !s.dead).length;
  if (!S.order.length) msg.textContent = S.netFails > 3 ? 'reconnecting…' : '';
  else if (!S.buf.length && S.netFails > 3) msg.textContent = 'reconnecting…';
  else msg.textContent = `${S.order.length.toLocaleString()} images`;
  $('loadMore').classList.toggle('off', !S.order.length);
  if (!$('about').classList.contains('off')) renderAbout(alive);
}

function renderAbout() {
  const p = getProfile();
  const learned = p.n ? p.pillar : {};
  const rows = Object.entries(TASTE.pillars || {})
    .map(([k, v]) => [k, v, Math.max(0, (v.w || 0) + (learned[k] || 0) * 0.03)])
    .sort((a, b) => b[2] - a[2]);
  const max = Math.max(...rows.map(r => r[2]), 0.01);
  $('abTaste').innerHTML = rows.map(([k, v, w]) =>
    `<div class="tr${k === TODAY ? ' today' : ''}"><span class="tl">${esc(v.label)}${k === TODAY ? ' <em>today</em>' : ''}</span><span class="tb"><i style="width:${Math.round(w / max * 100)}%"></i></span></div>`).join('') +
    (TASTE.themes?.length ? `<p class="themes">${TASTE.themes.map(esc).join(' · ')}</p>` : '');
  const list = document.createElement('div'); list.className = 'src-list';
  for (const s of sourceState) {
    const tag = document.createElement('span');
    tag.className = 'src-tag' + (s.dead ? ' err' : s.got ? ' active' : '');
    tag.textContent = s.label; tag.title = s.dead ? 'unavailable' : `${s.got} images this session`;
    list.appendChild(tag);
  }
  $('abSources').replaceChildren(list);
  const lc = Object.values(S.ix).filter(v => v.score > 0).length;
  const dc = Object.values(S.ix).filter(v => v.score < 0).length;
  $('abStats').textContent = `${lc} liked · ${dc} hidden · ${S.seen.size.toLocaleString()} seen · ${S.order.length} shown today`;
}
function openAbout() { $('about').classList.remove('off'); renderAbout(); }
function closeAbout() { $('about').classList.add('off'); }

// ── VOTING ───────────────────────────────────────────────────
function vote(it, val) {
  const prev = S.ix[it.id] || { score: 0 };
  const score = prev.score === val ? 0 : val;                     // tap again to undo
  S.ix[it.id] = { score, ts: now(), seen: true, f: features(it) };
  _prof = null;                                                    // re-learn on next render
  if (score > 0) {
    snapshot(it);
    try { navigator.vibrate?.(8); } catch {}
    if (srcByKey.has(it.src) && S.boost.filter(b => b.key === it.src).length < 2) { S.boost.push({ key: it.src, t: now() }); schedule(); }
  }
  sv(K.ix, S.ix);
  const card = feed.querySelector(`.c[data-id="${CSS.escape(it.id)}"]`);
  if (card) {
    syncCard(card, it.id);
    if (score < 0) killCard(card, it);
  }
  if (S.vOpen && curV()?.id === it.id) showV();
  toast(score > 0 ? 'Liked' : score < 0 ? 'Hidden' : 'Cleared', score > 0 ? 'heart' : score < 0 ? 'close' : '');
  syncPush(it.id);
}
function syncCard(card, id) {
  const sc = S.ix[id]?.score || 0;
  card.classList.toggle('liked', sc > 0);
  if (sc > 0 && !card.querySelector('.lk')) card.insertAdjacentHTML('beforeend', `<span class="lk">${icon('heart')}</span>`);
  else if (sc <= 0) card.querySelector('.lk')?.remove();
}
function markSeenQuiet(id) {
  if (!id || S.seen.has(id)) return;
  S.seen.add(id); S.seenArr.push(id);
  if (S.seenArr.length > SEEN_MAX) { const drop = S.seenArr.splice(0, S.seenArr.length - SEEN_MAX); drop.forEach(d => S.seen.delete(d)); }
  clearTimeout(markSeenQuiet.t);
  markSeenQuiet.t = setTimeout(() => sv(K.seen, S.seenArr), 1500);
}

// ── VIEWER ───────────────────────────────────────────────────
function openViewer(it) {
  S.vIdx = Math.max(0, S.order.findIndex(i => i.id === it.id));
  S.vOpen = true; showV();
  $('vw').classList.add('on'); document.documentElement.classList.add('locked');
}
function closeViewer() {
  S.vOpen = false; $('vw').classList.remove('on', 'bare'); document.documentElement.classList.remove('locked');
  const img = $('vwImg'); img.style.transition = img.style.transform = img.style.opacity = ''; $('vwBg').style.opacity = '';
}
function curV() { return S.order[S.vIdx] || null; }
function navV(d) {
  if (d > 0 && S.vIdx >= S.order.length - 1) { if (!renderMore(8)) return; }
  S.vIdx = Math.max(0, Math.min(S.order.length - 1, S.vIdx + d));
  showV(); pump();
}
function showV() {
  const it = curV(); if (!it) return;
  const img = $('vwImg');
  img.src = it.thumb;                                              // instant (cached), then sharpen
  const hi = new Image(); hi.onload = () => { if (curV() === it) img.src = it.full; }; hi.src = it.full;
  $('vO').href = it.orig || it.full;
  const sc = S.ix[it.id]?.score || 0;
  $('vL').classList.toggle('al', sc > 0);
  $('vD').classList.toggle('ad', sc < 0);
  for (const k of [1, 2]) { const n = S.order[S.vIdx + k]; if (n) new Image().src = n.full; }
  markSeenQuiet(it.id);
}
function voteV(val) {
  const it = curV(); if (!it) return;
  vote(it, val);
  if ((S.ix[it.id]?.score || 0) < 0) {
    // card was removed from order; keep index pointing at the next image
    S.vIdx = Math.min(S.vIdx, S.order.length - 1);
    setTimeout(showV, 120);
  }
}

// ── COLLECTIONS ──────────────────────────────────────────────
function openSM() { const i = curV(); if (!i) return; $('sm').classList.add('on'); renderFL(i.id); setTimeout(() => $('nfi').focus({ preventScroll: true }), 50); }
function closeSM() { $('sm').classList.remove('on'); $('nfi').blur(); }
function renderFL(iid) {
  const fl = $('fl'); fl.textContent = '';
  const names = Object.keys(S.fo).sort();
  if (!names.length) { fl.innerHTML = '<div class="empty">no collections yet</div>'; return; }
  for (const n of names) {
    const ids = S.fo[n], inf = ids.includes(iid);
    const d = document.createElement('div'); d.className = 'fi' + (inf ? ' in' : '');
    d.innerHTML = `<span class="fn">${esc(n)}</span><span class="ct">${ids.length}</span><span class="ck">${inf ? icon('check') : ''}</span>`;
    d.onclick = () => { toggleInF(n, iid); renderFL(iid); };
    fl.appendChild(d);
  }
}
function createF() {
  const n = $('nfi').value.trim(); if (!n) return;
  if (S.fo[n]) { toast('exists'); return; }
  S.fo[n] = []; $('nfi').value = '';
  const i = curV();
  if (i && $('sm').classList.contains('on')) { toggleInF(n, i.id); renderFL(i.id); }   // new collection saves the current image
  else { sv(K.fo, S.fo); syncPush(); }
}
function toggleInF(fn, iid) {
  const ids = S.fo[fn] || []; const i = ids.indexOf(iid);
  if (i >= 0) { ids.splice(i, 1); toast('removed'); }
  else { ids.unshift(iid); const it = S.pool.get(iid); if (it) snapshot(it); toast(`saved to ${fn}`); }
  S.fo[fn] = ids; sv(K.fo, S.fo); syncPush();
}

let pMode = 'list', pFolder = null;
function openPN() { $('pn').classList.add('on'); pMode = 'list'; pFolder = null; renderPN(); }
function closePN() { $('pn').classList.remove('on'); }
function renderPN() {
  $('pnBk').classList.toggle('off', pMode === 'list');
  const u = S.fb.user;
  $('pnU').innerHTML = u
    ? `<span>${esc(u.displayName || u.email || 'signed in')}</span><button id="soBtn">sign out</button>`
    : `<span>${S.fb.enabled ? 'not synced' : 'saved on this device'}</span>${S.fb.enabled ? '<button id="siBtn">sign in</button>' : ''}`;
  $('soBtn')?.addEventListener('click', signOut);
  $('siBtn')?.addEventListener('click', signIn);
  if (pMode === 'list') renderPL(); else renderPF();
}
function renderPL() {
  const pl = $('pl'); pl.textContent = '';
  const liked = Object.entries(S.ix).filter(([, v]) => v.score > 0);
  let idx = 0;
  const cover = ids => { for (const id of ids) { const it = S.pool.get(id) || S.items[id]; if (it?.thumb) return it.thumb; } return ''; };
  const row = (label, count, fn, del, ids = []) => {
    const d = document.createElement('div'); d.className = 'pf';
    const no = document.createElement('span'); no.className = 'pno'; no.textContent = String(++idx).padStart(2, '0');
    const cv = document.createElement('span'); cv.className = 'pcv';
    const src = cover(ids); if (src) { const im = document.createElement('img'); im.src = src; im.alt = ''; im.loading = 'lazy'; cv.appendChild(im); }
    const l = document.createElement('span'); l.className = 'pnm'; l.textContent = label;
    const r = document.createElement('span'); r.className = 'pfr';
    const c = document.createElement('span'); c.className = 'fc'; c.textContent = count;
    r.appendChild(c);
    if (del) { const b = document.createElement('button'); b.className = 'pfd'; b.textContent = 'Delete'; b.onclick = e => { e.stopPropagation(); del(); }; r.appendChild(b); }
    d.append(no, cv, l, r); d.onclick = fn; pl.appendChild(d);
  };
  const likedIds = liked.sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0)).map(([id]) => id);
  if (liked.length) row('Liked', liked.length, () => { pMode = 'folder'; pFolder = '__liked__'; renderPN(); }, null, likedIds);
  for (const n of Object.keys(S.fo).sort()) {
    row(n, S.fo[n].length, () => { pMode = 'folder'; pFolder = n; renderPN(); },
      () => { if (confirm(`Delete "${n}"? The images stay in your likes.`)) { delete S.fo[n]; sv(K.fo, S.fo); syncPush(); renderPN(); } }, S.fo[n]);
  }
  if (!liked.length && !Object.keys(S.fo).length) pl.innerHTML = `<div class="empty"><p>Nothing collected yet.</p><p>Like an image, or save it from the viewer, and it lands here.</p></div>`;
}
function renderPF() {
  const pl = $('pl'); pl.textContent = '';
  const ids = pFolder === '__liked__'
    ? Object.entries(S.ix).filter(([, v]) => v.score > 0).sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0)).map(([id]) => id)
    : (S.fo[pFolder] || []);
  const h = document.createElement('div'); h.className = 'pft';
  h.innerHTML = `<span class="pt">${esc(pFolder === '__liked__' ? 'Liked' : pFolder)}</span><span class="pc">${ids.length} ${ids.length === 1 ? 'image' : 'images'}</span>`; pl.appendChild(h);
  if (!ids.length) { pl.insertAdjacentHTML('beforeend', '<div class="empty"><p>Empty for now.</p></div>'); return; }
  const g = document.createElement('div'); g.className = 'pgrid';
  for (const id of ids) {
    const it = S.pool.get(id) || (S.items[id] && { id, ...S.items[id] });
    const cell = document.createElement('div'); cell.className = 'pcell';
    if (it?.thumb) {
      const img = document.createElement('img'); img.src = it.thumb; img.loading = 'lazy'; img.alt = '';
      img.onerror = () => cell.classList.add('gone');
      cell.appendChild(img);
      cell.onclick = () => { closePN(); openSingle(it); };
    } else { cell.classList.add('gone'); resolveMissing(id, cell); }
    g.appendChild(cell);
  }
  pl.appendChild(g);
}
// open an item that may not be in the current feed (from a collection)
function openSingle(it) {
  if (!S.rendered.has(it.id)) { S.pool.set(it.id, it); S.order.splice(Math.max(0, S.order.length), 0, it); S.rendered.add(it.id); }
  openViewer(it);
}
// Older saves (before snapshots existed) — fetch Are.na block details lazily
async function resolveMissing(id, cell) {
  const m = /^arena-(\d+)$/.exec(id); if (!m) return;
  try {
    const r = await fetch(`https://api.are.na/v3/blocks/${m[1]}`); if (!r.ok) return;
    const b = await r.json(); const im = b.image; if (!im?.small?.src) return;
    S.items[id] = { thumb: im.small.src, full: im.large?.src || im.src, orig: im.src, w: im.width, h: im.height, src: 'a:?', link: `https://www.are.na/block/${b.id}`, ts: now() };
    sv(K.it, S.items);
    const img = document.createElement('img'); img.src = im.small.src; img.alt = '';
    cell.classList.remove('gone'); cell.appendChild(img);
    cell.onclick = () => { closePN(); openSingle({ id, ...S.items[id] }); };
  } catch {}
}

// ── EVENTS ───────────────────────────────────────────────────
function bind() {
  $('bTheme').onclick = () => { S.cfg.theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark'; sv(K.st, S.cfg); applyTheme(); };
  $('bFold').onclick = openPN;
  $('bInfo').onclick = openAbout;
  $('abX').onclick = closeAbout;
  document.querySelector('.abBg').onclick = closeAbout;
  $('pnX').onclick = closePN;
  $('pnBk').onclick = () => { pMode = 'list'; pFolder = null; renderPN(); };
  document.querySelector('.pnBg').onclick = closePN;
  $('smX').onclick = closeSM;
  document.querySelector('.mbg').onclick = closeSM;
  $('nfb').onclick = createF;
  $('nfi').onkeydown = e => { if (e.key === 'Enter') createF(); };
  $('vwBg').onclick = closeViewer;
  $('vX').onclick = closeViewer;
  $('vwFig').onclick = e => { if (e.target === $('vwFig')) closeViewer(); };
  $('vwImg').onclick = () => { if (HOVER.matches) navV(1); };
  $('vL').onclick = () => voteV(1);
  $('vD').onclick = () => voteV(-1);
  $('vS').onclick = openSM;
  $('vP').onclick = () => navV(-1);
  $('vN').onclick = () => navV(1);
  $('expB').onclick = exportP;
  $('impI').onchange = importP;
  $('loadMore').onclick = () => {
    // force: revive temporarily-failed sources, clear backoffs, render whatever's buffered
    for (const s of sourceState) if (s.dead && !S.dead[s.key]) { s.dead = false; s.fails = 0; }
    S.arenaBackoff = S.tumblrBackoff = 0; S.netFails = 0;
    if (!renderMore()) toast('loading…');
    schedule(); pump();
  };
  document.addEventListener('keydown', e => {
    if ($('sm').classList.contains('on')) { if (e.key === 'Escape') closeSM(); return; }
    if (e.target.matches('input')) return;
    if (S.vOpen) {
      if (e.key === 'Escape') closeViewer();
      else if (e.key === 'ArrowRight' || e.key === 'j') navV(1);
      else if (e.key === 'ArrowLeft' || e.key === 'k') navV(-1);
      else if (e.key === 'f') voteV(1);
      else if (e.key === 'x') voteV(-1);
      else if (e.key === 's') openSM();
      else if (e.key === 'o') { const i = curV(); if (i) window.open(i.orig || i.full, '_blank', 'noopener'); }
      return;
    }
    if ($('pn').classList.contains('on')) { if (e.key === 'Escape') closePN(); return; }
    if (!$('about').classList.contains('off')) { if (e.key === 'Escape') closeAbout(); return; }
  });
  // viewer gestures: the image follows your finger; swipe sideways to move, down to close,
  // tap to hide the controls, double-tap to like
  const vimg = $('vwImg'), vbg = $('vwBg');
  let g = null, lastTapV = 0, tapTV = 0;
  const setT = (tf, op, bgOp, anim) => { vimg.style.transition = anim ? 'transform .24s cubic-bezier(.2,.8,.2,1), opacity .24s' : 'none'; vimg.style.transform = tf; vimg.style.opacity = op; vbg.style.opacity = bgOp; };
  $('vw').addEventListener('touchstart', e => {
    if (e.target.closest('#vwBar') || e.touches.length > 1) { g = null; return; }
    g = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: now(), dx: 0, dy: 0, axis: null };
  }, { passive: true });
  $('vw').addEventListener('touchmove', e => {
    if (!g || e.touches.length > 1) { g = null; return; }
    g.dx = e.touches[0].clientX - g.x; g.dy = e.touches[0].clientY - g.y;
    if (!g.axis && Math.hypot(g.dx, g.dy) > 10) g.axis = Math.abs(g.dx) > Math.abs(g.dy) ? 'x' : 'y';
    if (g.axis === 'x') setT(`translateX(${g.dx}px)`, 1 - Math.min(.35, Math.abs(g.dx) / 900), '', false);
    else if (g.axis === 'y' && g.dy > 0) setT(`translateY(${g.dy}px) scale(${1 - Math.min(.15, g.dy / 1600)})`, 1, String(1 - Math.min(.7, g.dy / 420)), false);
  }, { passive: true });
  $('vw').addEventListener('touchend', () => {
    if (!g || !S.vOpen) return;
    const { dx, dy, axis, t } = g; g = null;
    const fast = now() - t < 260;
    if (!axis) {                                                   // a tap
      const tt = now();
      if (tt - lastTapV < 300) { clearTimeout(tapTV); lastTapV = 0; const it = curV(); if (it && !(S.ix[it.id]?.score > 0)) voteV(1); burst($('vw')); return; }
      lastTapV = tt; tapTV = setTimeout(() => $('vw').classList.toggle('bare'), 300);
      return;
    }
    if (axis === 'x' && (Math.abs(dx) > 70 || (fast && Math.abs(dx) > 30))) {
      const dir = dx < 0 ? 1 : -1;
      if ((dir > 0 && S.vIdx >= S.order.length - 1 && !S.buf.length) || (dir < 0 && S.vIdx === 0)) { setT('', '', '', true); return; }
      setT(`translateX(${-dir * innerWidth}px)`, 0, '', true);
      setTimeout(() => { navV(dir); setT(`translateX(${dir * 60}px)`, 0, '', false); requestAnimationFrame(() => requestAnimationFrame(() => setT('', '', '', true))); }, 200);
    } else if (axis === 'y' && dy > 110) {
      setT(`translateY(${innerHeight}px)`, 0, '0', true); setTimeout(closeViewer, 220);
    } else setT('', '', '', true);                                 // snap back
  }, { passive: true });
  $('about').classList.add('off');
}
function applyTheme() {
  const dark = S.cfg.theme ? S.cfg.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
}

// ── FIREBASE (optional sync) ─────────────────────────────────
async function initFB(cfg) {
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/12.12.0/firebase-app.js');
    const A = await import('https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js');
    const D = await import('https://www.gstatic.com/firebasejs/12.12.0/firebase-firestore.js');
    const app = initializeApp(cfg.config);
    S.fb.auth = A.getAuth(app); S.fb.db = D.getFirestore(app); S.fb.enabled = true;
    S.fb._A = A; S.fb._D = D;
    await A.setPersistence(S.fb.auth, A.browserLocalPersistence);
    A.getRedirectResult(S.fb.auth).catch(() => {});
    A.onAuthStateChanged(S.fb.auth, async u => {
      S.fb.user = u || null;
      if (u) { await pullCloud(); _prof = null; toast('synced'); }
      if ($('pn').classList.contains('on')) renderPN();
    });
  } catch (e) { console.warn('[sync] unavailable', e?.message || e); }
}
async function signIn() {
  const A = S.fb._A; if (!A) return;
  const p = new A.GoogleAuthProvider();
  try { await A.signInWithPopup(S.fb.auth, p); }
  catch (e) {
    // iOS / in-app browsers often block popups → fall back to redirect
    if (/popup|operation-not-supported|cancelled/.test(e?.code || '')) { try { await A.signInWithRedirect(S.fb.auth, p); return; } catch {} }
    toast('sign-in failed');
  }
}
async function signOut() { await S.fb._A.signOut(S.fb.auth); S.fb.user = null; toast('signed out'); renderPN(); }

let syncT = null; const dirty = new Set();
function syncPush(iid) {
  if (iid) dirty.add(iid);
  if (!S.fb.user || !S.fb.db) return;
  clearTimeout(syncT);
  syncT = setTimeout(async () => {
    const { doc, setDoc, serverTimestamp, writeBatch } = S.fb._D;
    const uid = S.fb.user.uid;
    try {
      const ids = [...dirty]; dirty.clear();
      for (let i = 0; i < ids.length; i += 400) {
        const b = writeBatch(S.fb.db);
        for (const id of ids.slice(i, i + 400)) if (S.ix[id]) b.set(doc(S.fb.db, 'users', uid, 'interactions', id), { ...S.ix[id], syncedAt: serverTimestamp() }, { merge: true });
        await b.commit();
      }
      await setDoc(doc(S.fb.db, 'users', uid, 'private', 'folders'), { data: S.fo, syncedAt: serverTimestamp() }, { merge: true });
      const keep = new Set([...Object.values(S.fo).flat(), ...Object.keys(S.ix).filter(k => S.ix[k].score > 0)]);
      const items = Object.fromEntries(Object.entries(S.items).filter(([k]) => keep.has(k)).slice(-1500));
      await setDoc(doc(S.fb.db, 'users', uid, 'private', 'items'), { data: items, syncedAt: serverTimestamp() });
    } catch (e) { console.warn('[sync] push failed', e?.message || e); }
  }, 1000);
}
async function pullCloud() {
  const { collection, doc, getDoc, getDocs } = S.fb._D;
  try {
    const uid = S.fb.user.uid;
    const snap = await getDocs(collection(S.fb.db, 'users', uid, 'interactions'));
    snap.forEach(d => { const v = d.data(); const c = S.ix[d.id]; if (!c || (v.ts || 0) > (c.ts || 0)) { delete v.syncedAt; S.ix[d.id] = v; } });
    const fs = await getDoc(doc(S.fb.db, 'users', uid, 'private', 'folders'));
    if (fs.exists()) for (const [n, ids] of Object.entries(fs.data().data || {})) S.fo[n] = [...new Set([...(S.fo[n] || []), ...ids])];
    const is = await getDoc(doc(S.fb.db, 'users', uid, 'private', 'items'));
    if (is.exists()) Object.assign(S.items, is.data().data || {});
    sv(K.ix, S.ix); sv(K.fo, S.fo); sv(K.it, S.items);
    for (const id of Object.keys(S.ix)) dirty.add(id);
    syncPush();
  } catch (e) { console.warn('[sync] pull failed', e?.message || e); }
}

// ── EXPORT / IMPORT ──────────────────────────────────────────
function exportP() {
  const b = new Blob([JSON.stringify({ v: 9, interactions: S.ix, folders: S.fo, items: S.items, settings: S.cfg }, null, 1)], { type: 'application/json' });
  const u = URL.createObjectURL(b); const a = document.createElement('a');
  a.href = u; a.download = 'caffeine-for-the-abyss-profile.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); toast('exported');
}
async function importP(e) {
  const f = e.target.files?.[0]; if (!f) return;
  try {
    const p = JSON.parse(await f.text());
    if (p.interactions) for (const [k, v] of Object.entries(p.interactions)) { const c = S.ix[k]; if (!c || (v.ts || 0) > (c.ts || 0)) S.ix[k] = v; }
    if (p.folders) for (const [n, ids] of Object.entries(p.folders)) S.fo[n] = [...new Set([...(S.fo[n] || []), ...ids])];
    if (p.items) Object.assign(S.items, p.items);
    sv(K.ix, S.ix); sv(K.fo, S.fo); sv(K.it, S.items); _prof = null; toast('imported'); renderPN();
  } catch { toast('import failed'); }
  e.target.value = '';
}

// ── UTILS ────────────────────────────────────────────────────
function safeDomain(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function sv(k, d) { try { localStorage.setItem(k, JSON.stringify(d)); } catch {} }
function ld(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } }
function toast(m, ic = '') {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast' + (ic === 'heart' ? ' t-like' : '');
  t.innerHTML = (ic ? icon(ic) : '') + `<span>${esc(m)}</span>`;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1500);
}

init();
