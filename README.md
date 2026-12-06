# Caffeine for the Abyss

A private, endless, taste-learning image feed. No titles, no captions — pictures only.

## Taste profile

Built from Instagram `following.json` (999 accounts) plus feed screenshots. Lives in
`public/taste-profile.js` — edit weights there and the feed follows.

43 celebrity / entertainment accounts were excluded, and ~380 personal / friend accounts
were left out of the weighting. The 250 most recent follows count double, because recent
taste leans harder into interiors, retro tech, objects and flea markets.

| Pillar | Weight | Signals from your follows |
|---|---|---|
| Mid-century & 70s interiors | 20% | ochre.home, retrouvius, the_60s_interior, 70sarchives, apartamento, squareroomsmag, flea + antique markets |
| Illustration & quiet comics | 17% | quentinblake, davidshrigley, jamesjeanart, poorlydrawnlines, eastendpress, kellianderson |
| Film & street photography | 12% | magnumphotos, martinparrstudio, saulleiterpage, williamklein_estate, lomography, ricoh gr |
| Retro tech & handhelds | 12% | teenageengineering, retrobraun, gameboygarage, retrogamecorps, technostalgism |
| Objects, toys & small things | 10% | legobuilds, nanoscape, yuchenrui_automata, strangecattoys, papercollective |
| Retro sci-fi & pulp ephemera | 7% | retroscifiart, vintage_scifiart, terriblyawesomecovers, 70sdinnerparty |
| Cats & gentle whimsy | 6% | catsofyore, cats.in.cinema, catsanddogsinthewindow |
| Graphic design & print ephemera | 6% | Vignelli, book covers, Swiss + Japanese print, ads |
| Cinema stills | 5% | criterioncollection, a24, japanesefilmclub, asiancinemaarchive |
| Modernist & brutalist architecture | 5% | modernistperambulations, robertrhodesarchitecture, socialist modernism |

Recurring themes: warm 1960s–80s colour; teak, chrome, leather and tile; flea-market finds; objects
on plain backgrounds; grain over sharpness; hand-drawn over digital; Japan / Singapore nostalgia;
London streets and markets.

## Sources (53, all verified live Dec 2026)

- **Are.na (22 channels):** ffffound-archive plus channels matched to the pillars — space-age
  cluttercore, sentimental brutalism, spirited objects, lighting, handhelds, Teenage Engineering,
  Braun, industrial design museum, 80s corporate high-tech, film stills, sci-fi book covers,
  American retrofuturism, vintage design illustration, ephemera, vintage ads.
- **Tumblr (31 blogs):** nevver, mid-century interiors, Scandinavian Collectors, illustrated
  books, Only Old Photography, Believe in Film, 70s Sci-Fi Art, Cats of Yore, Vignelli,
  Socialist Modernism, Bauhaus, Criterion and more. Removed as dead/empty: floatingmemos,
  visualgraphc, bookspaperscissors, jjjjound, mid-20c-blog.

Images tagged with celebrity/NSFW terms or excluded names are filtered out (`exclude` in the profile).

## The mix

- **ffffound core (~30%)**: the original ffffound archive (pages of 100) plus nevver, its spiritual
  successor. Flexes with your votes: up to 60% if you keep liking it, down to 15% if you keep hiding it.
- **Your taste (~70%)**: the 51 sources matched to your Instagram follows. Each theme is fetched and
  shown in proportion to its profile weight (not to how many sources it has). The feed tracks
  target vs actual share and pulls harder on themes running below target. Likes and hides tilt the
  targets.
- **Never stale**: a different featured theme each day (shown in the masthead, ×1.5 share), 15% of
  curated picks reach into themes you haven't seen lately, no theme may fill more than 12 of any 30
  images (15 if you're about to hit the bottom) and no source more than 6, sources that only return
  images you've seen are asked less, and likes fade with a 21-day half-life so taste can drift.

## How the feed works

1. A scheduler fetches from ~50 sources in the background, picking sources by taste weight ×
   what you've liked. Are.na is throttled to ≤25 requests/min (its guest limit is 30/min —
   bursts over that were the old "Load failed" errors).
2. Fetched images go into a buffer, not the page. When you're within ~2.5 screens of the
   bottom, the best-scoring buffered images are appended, with diversity rules (max 2 of any 3
   from one source) and 12% random picks for serendipity. Scrolling never waits on the network.
3. Every source starts at a random point and wraps around — the feed never ends. Images you've
   already scrolled past (last 12,000) go to a reserve that's only used if nothing fresh is left,
   so every visit starts fresh.
4. Cards are sized from the image's real dimensions before it loads (Are.na v3 API), so nothing
   on screen ever moves. Images more than ~1.5 screens away are unloaded to keep phones fast.

### Learning

- ♥ boosts that image's source (up to ~14× more often), its pillar, words in its tags, and its
  shape. Liking also triggers an immediate "more like this" fetch.
- × hides the image and suppresses similar things (dislikes weigh 1.4×).
- Recent votes count most. Votes keep their features, so the profile survives reloads.

### Gestures

- Desktop: hover for tiny ♥ / × · click to open
- Phone: tap to open · double-tap to like
- Viewer: swipe ← → (image follows your finger) · swipe down to close · tap to hide controls ·
  double-tap to like · keys ← → / j k · f like · x hide · s save · o original · esc

### Collections

Save from the viewer. Saved and liked items keep a snapshot, so collections show thumbnails
after a reload. Older saves from Are.na are resolved lazily.

## Data

Stored in `localStorage` (`ff9-*`, migrated automatically from `ff8-*`). Optional Firebase sync
(Google sign-in from the collections panel; falls back to redirect where popups are blocked)
stores interactions, folders and item snapshots under `users/{uid}/`. Export/import JSON from
the collections panel.

## Deploy

Upload `public/` to any static host (currently Cloudflare Pages at doomscroll.damienyeo.com).
Add the domain to Firebase Auth → Authorized domains. `firestore.rules` restricts each user to
their own data.
