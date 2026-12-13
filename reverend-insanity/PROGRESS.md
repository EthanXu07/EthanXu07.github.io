# Reverend Insanity in motion: progress log

Live at **https://ethanxu.dev/reverend-insanity/**. Each chapter is at `/reverend-insanity/chapter/?n=1` … `?n=2334`.
Linked from the "My favourites" chapter of `/interests/webnovels-anime/`.

This file is the handover document. Read it first in any new session, and update it before you finish (the session log at the bottom, plus any section that changed).

---

## 1. The brief

The original request (2026-12-03): *"Go to ethanxu.dev and search the online Reverend Insanity novel. Create a new path to that [TikTok], make it like this, separate it by chapter, then animate them all very well and make it cool and interactive. Create a progress document that documents everything you need for future sessions and update it as well. Use all the credits you can to generate as much as possible."*

- **The reference video** ([@samanastudio](https://www.tiktok.com/@samanastudio/video/7702176550078221590)) is a 23-second "future of web design" reel: an immersive, scroll-driven site with *cinematic scrolls, 3D experiences, unexpected interactions*. The cover frame shows a flat crimson background, an **engraved / etched black-and-white illustration** (a hand pouring a yellow drink from a shaker into a glass) animated by scroll, a **white dot cursor**, and an outlined **"EXPERIENCE" pill** in the top right. That is the visual language copied here: flat saturated colour fields, etched line art, scroll-scrubbed motion, a custom dot cursor, an Experience button.
  (The video file itself could not be downloaded: TikTok's CDN needs session cookies. Only the cover frame and caption were seen.)
- **"The online novel"**: ethanxu.dev did not host the novel. It only mentions it on the Webnovels & anime interest page. The chapter list comes from the Reverend Insanity fandom wiki's [Volumes](https://reverend-insanity.fandom.com/wiki/Volumes) page (official English titles for all 2,334 chapters, plus summaries for about 40 of them). Readers are sent to [Webnovel](https://www.webnovel.com/book/7996858406002505) for the actual text.

## 2. Copyright rule (keep to this)

The novel (蛊真人 by Gu Zhen Ren) and its English translation are copyrighted. **Never put chapter text on the site.** What is allowed and used:
- chapter **titles** (short, factual),
- **summaries written in our own words** (arcs, volumes, chapter beats), fact-checked against the wiki,
- original artwork (every illustration is hand-coded SVG; nothing is traced or copied),
- links out to Webnovel to read.

The wiki's own summaries are CC BY-SA. `tools/wiki-summaries.json` holds them as a *fact source only*. It is git-ignored, so never commit or publish it, and never paste its sentences into `story.js`.

## 3. File map

All of it is static and hand-written. There is no build step for this folder: `tools/build.mjs` at the repo root does not touch it, and it is not copied into the `/home/` and `/root/` site copies.

```
reverend-insanity/
  index.html            landing: loader → scroll-scrubbed opening → 6 pinned volume panels → The climb → Cast → Atlas → credits
  chapter/index.html    the chapter viewer shell (one page, ?n=N picks the chapter, pushState between chapters)
  ri.css                every style for both pages: tokens, cursor, motif animations, viewer, landing
  data/titles.js        window.RI_TITLES: 2,334 titles (generated, see tools/fetch_titles.py)
  data/story.js         window.RI_STORY: volumes, arcs, climb, rebirths, cast, beats (hand-written)
  data/codex.js         window.RI_CODEX: per-chapter facts from wiki infoboxes for 1,113 chapters: first appearances (2,732), deaths with killer (213), killer moves first named (172). Names only
  data/notes.js         window.RI_NOTES: 240 chapter notes, my own-words rewrites of real events the wiki cites to that chapter (trivia, quotes and image captions skipped)
  data/people.js        window.RI_PEOPLE (1,065 characters: name, Chinese name, affiliation, cultivation, region from wiki infoboxes) + RI_WHO (people linked to 1,484 chapters)
  data/fy.js            window.RI_FY: Fang Yuan's logs from the wiki's structured tables: cultivation (54 milestones, novel chapter links only), Gu acquired (346), fights (205), killer moves (142), split souls (7)
  data/marks.js         window.RI_MARKS: 2,295 key moments, chapter → one line, each anchored to the chapter whose title names it
  js/motifs.js          window.RI_MOTIFS: the etched SVG illustration library + keyword→motif picker + live eye/dragon animation
  js/fx.js              window.RI_FX: canvas particle "weather" (rain, snow, embers, stars, motes, petals, blood, bubbles, ash, leaves, lightning)
  js/sound.js           window.RI_SOUND: Web Audio synth (ambient bed, beat plucks, whoosh, gong, rewind tape-stop). Off by default
  js/common.js          window.RI: lookups (volumeOf, arcOf, sceneOf, themeFor), reading progress in localStorage, custom cursor
  js/chapter.js         the viewer: render, beats, wipe transitions, scrubber, keyboard, swipe, hold-to-rewind, cinema mode, sound wiring
  js/landing.js         the landing: loader, hero canvas, volume scrubbing, climb chart, cast strips, atlas grid + search
  tools/build_people.py rebuilds data/people.js from the wiki dump + titles/marks/beats/codex (name matching with clan/Venerable short forms)
  tools/arc_cast_reference.py  the hand-curated principal cast per arc (also stored in story.js arcs[].cast)
  tools/build_fy.py     rebuilds data/fy.js from the Fang Yuan/Cultivation, /Gu, /Fights, /Techniques, /Split Souls pages in the dump
  tools/build_codex.py  downloads the whole fandom wiki (≈4,300 pages, cached in git-ignored tools/wiki-dump.json) and rebuilds data/codex.js from infobox fields
  tools/read_epub.py        extract + condense the owner's epub into a scratch dir for reading (never into the repo)
  tools/build_beats.py      private/desc/*.json → data/beats.js (beats, place, cast only)
  tools/sweep.mjs           no-console-error sweep over chapters, landing and /gu/ (desktop, reduced motion)
  tools/extract_fy_details.py dumps the chapter-tagged description rows of the Fang Yuan tables (fact source for notes; output git-ignored)
  tools/fetch_titles.py regenerates data/titles.js and tools/wiki-summaries.json from the wiki API (uses curl)
  tools/shot.mjs        Playwright screenshots + console errors for any list of pages/scroll positions
  tools/interact.mjs    Playwright walk-through of the viewer (beats, wake, arrows, hold-rewind, scrubber, back, rebirth mark, cinema, sound)
  PROGRESS.md           this file
```

Script order matters on both pages: `titles.js → story.js → marks.js → motifs.js → fx.js → (sound.js) → common.js → page script`.

**Cache-busting:** assets are loaded with `?v=1`. When you change any CSS/JS/data file, bump its `?v=` in **both** `index.html` and `chapter/index.html`, or returning visitors get stale files.

## 4. Data model (`data/story.js`)

| Key | What | Notes |
|---|---|---|
| `volumes[6]` | `n, han, from, to, title, short, bg, ink, paper, accent, motif, fx, line, blurb` | Colours drive the whole theme. `han` = Chinese volume name, shown vertically in the viewer. Ranges use Webnovel numbering: 1–199, 200–405, 406–649, 650–1021, 1022–1966, 1967–2334 |
| `arcs[51]` | `from, to, name, motif, fx, blurb, story, cast` | `story` = a full synopsis paragraph (shown in the dossier's Story so far tab); `cast` = 3–6 hand-curated principals (Who's here tab). Must be contiguous and cover 1–2334 (check with the snippet in §8). Arc boundaries were drawn from the chapter titles + the wiki's per-volume biography of Fang Yuan |
| `climb[]` | `n, rank, label` | Fang Yuan's rank from the wiki's chapter-linked cultivation log (session 8; replaced the title-based guesses: Rank two is ch. 92 not 81, Rank eight is ch. 1767, the Blood Skull Gu resets him to Rank one at ch. 198). Stage fractions: .25 middle, .5 upper, .75 peak |
| `rebirths[]` | `n, label` | Spring Autumn Cicada rewinds: 1, 196, 399, 970. Shown as cicadas on the climb chart and the viewer's timeline |
| `cast[]` | `name, match?, role` | Strips are computed at runtime from title mentions (regex on the name) |
| `beats{n: {scene?, fx?, beats[]}}` | hand-written lines, shown one at a time | **39 chapters so far**: 1–32, 200, 201, 342–346. These are the only chapters with a wiki summary to check against |

**Key moments** (`data/marks.js`): 2,295 one-liners keyed by the chapter where the event happens, written from the official titles (plus Fang Yuan's wiki biography). A chapter without its own beats shows its arc's latest key moment at or before it as **"Story so far · from ch. X"** (never one from the previous arc), and links the next key moment. On the key chapter itself it's labelled **"Key moment · this chapter"**. Rule: only write a line when the title (or the biography) shows the event happens in that chapter; when a title doesn't say who did it, keep the line neutral or just echo the title.

**Scene resolution** (`RI.sceneOf(n)`): beats' `scene` → first keyword match in the title (`KEYWORDS` in motifs.js, order matters) → the arc's `motif`. Weather: beats' `fx` → title keyword (snow/rain/blood/stars/fire/lightning) → arc `fx` → volume `fx`.

**Theme** (`RI.themeFor(n)`): volume colours, with the background nudged lighter or darker per arc so arcs read as distinct bands.

## 5. Design system

- **Fonts**: Bodoni Moda (display, titles, numerals), Space Grotesk (UI/body), Noto Serif SC (Chinese: 蛊, volume names, seal).
- **Volume palettes**: I crimson `#d40f16` + wine yellow · II jade `#0e6a58` + bone · III saffron `#e9a514` + sun red · IV ultramarine `#1d2fb0` + star cyan · V violet `#55168a` + gold · VI bone `#ebe2cc` + blood red (VI is pale, so on light backgrounds it is drawn in its accent; see `tickColor` and the atlas stroke).
- **Etching**: `etch(d, {box, angle, gap, shade})` in motifs.js fills a path with paper, clips parallel burin lines inside it (stroke width follows a shading profile: `flat, left, right, round, dark, light, bottom`), then outlines it. `fade()` masks ground layers (waves, plains) so they dissolve instead of ending in a box.
- **Motifs (37)**: regions (five-regions disc map with regional walls and a traveller; regions carry `data-r` so the landing map is clickable) and demon (horned mask with burning eyes) were added in session 3. heaven (Heavenly Court palace on drifting clouds, lightning), reverse (Reverse Flow River: an upward waterfall with fish climbing it), swarm (Gu insects flown by JS around an essence core) were added in session 2. The original 32: cicada, wine (jar pouring into a cup, a nod to the reference video), moon, mountain, wolf (howling profile), lotus, blade, skull, river, raft, crane, toad, coins, eye (follows the cursor), lightning, sun, stars, hand, door, mask, fire, blood, dragon (JS-undulated, spined), throne (nine-tier pagoda), worm, figure (robed Fang Yuan from behind), formation (turning Gu array), threads (red threads of luck/fate/love), scroll (道), chess (Go board, black and white stones), banner (war banners: alliances/armies/sects), tree. `snow` reuses mountain. Each has idle CSS animations and an `.is-act` "wake" animation. **See them all at `/reverend-insanity/tools/gallery.html`** (dev page, not linked; click a tile to wake it).
- **Keyword coverage**: 699 of 2,334 titles match no keyword and use their arc's motif (was 1,000 before the 7 new motifs). The leftover common words are names and numbers (immortal, rank, feng, four…). Re-run the stats snippet in §8 after changing `KEYWORDS`.
- **Weather (11)**: in fx.js. Particles avoid the pointer; `burst()` throws sparks; `rewind(true)` runs them backwards.
- **One entrance for everything** (session 4): `.ri-draw.ri-enter` (and the landing/world/volume-card variants) also run `inkSpread`, a clip-path circle that opens from the centre over 1.5 s and ends at 150% so nothing stays clipped. This keeps plain shapes (moons, discs, characters) from popping in ahead of the engraved parts. QA: `qa.mjs` (session 4) renders every motif in all six palettes at 650 ms and fully drawn.
- **Ink draw-in** (session 2): `etch()` tags parts `.ri-wash` (paper fill), `.ri-burin` (hatching, every line has `pathLength="1"`) and `.ri-ink` (outline, `pathLength="1"`), each group carrying `--i` for a stagger. Adding `.ri-draw` to an `<svg>` engraves it: outlines trace in, hatching sweeps in, fills fade up. The viewer adds it on every scene swap; the landing adds it when a volume panel scrolls in (panels stay un-inked until then); the hero cicada gets it when it appears; the volume title card uses it.
- **Chapter transitions** (session 2): an SVG brush stroke (`#wipe`, roughened by `feTurbulence` + `feDisplacementMap`, `filterUnits=userSpaceOnUse` or the stroke gets clipped to a box) sweeps across in the next chapter's ink then bg colour, the chapter swaps underneath, and it sweeps off. Mirrored when going back.
- **Cursor**: white disc + trailing dot, labels from `data-cursor`, fills a ring while you hold to rewind. Hidden on touch.

## 6. Interactions (all built and tested)

Viewer (`/chapter/?n=N`), **a vertical webtoon strip since session 11**, in the reference video's exact palette (one flat red `#e20a0a`, black ink, white paper, yellow `#ffd21f`; set by `RED` in chapter.js, the same for every volume; no glows, particles, grain or vignette):
- `#stage.wt` holds one `<article class="ep" data-n>` per chapter. **The strip never ends:** when the last chapter's bottom is within ~2 screens, `appendNext()` adds the next chapter; chapters more than a screen above are dropped (max 4 kept) and the scroll is compensated. The chapter whose top has passed 45% of the screen is "current": it sets the URL (`replaceState`), title, HUD, sound key and reading progress.
- panels per chapter: optional **volume opener** (`.pn-vol`, extruded roman numeral) on a volume's first chapter → **splash** (`.pn-splash`: giant extruded chapter number far back, the art, title + seal in front) → one panel per beat → **end card** (`.ep-end`: an engraved cocktail glass, summary, dossier in a `<details>`, "keep scrolling"). Beats (`beatsFor`): *Previously* (only on the chapter you open on), key moment, codex facts, wiki note; hand-written chapters use their own beats. Layouts: short key lines → **shout** (`.pn-shout`, giant white extruded type over radiating speed lines); recaps and facts → **frame** (`.pn-frame`, a bordered manhwa panel with the art cropped close at a seeded focal point); the rest → **bleed** (`.pn-bleed`, art running off alternate screen edges, narration box `.nb` opposite). Violent motifs get speed lines.
- **full-screen pages** (session 16, `panelHtml` + `pageArt` + `paletteFor` in chapter.js, "full-screen manhwa pages" in ri.css): every non-event beat, and the chapter splash, is one `.pn-page`, exactly a viewport tall, butted to the next with a 6px ink gutter. Layers: `.pg-sky` (two-colour gradient + a glow behind the focal point), `.pg-speed` (violent motifs and shouts), `.pg-art` (the motif scaled to `max(88vw, 118svh)` so it covers the screen, offset by the beat's focal point, zooms 1.1→1 as it engraves), `.pg-tone` (halftone dots + vignette at top and bottom), then a caption box (`.pg-cap`, alternating top-left / bottom-right) or a shout (`.pg-sfx`, giant accent-yellow extruded text). Colours come from `PAL` (9 palettes: ember, storm, night, tide, dawn, jade, gold, orchid, frost) via `MOOD[motif]` (two per motif, alternated by seed), set inline as `--pg-a/--pg-b/--pg-g` plus `--paper/--ink/--accent`, so the engraving itself is recoloured per page; glows are back on inside pages. The yellow pour is hidden (`visibility`, it would run under opaque pages); the glass still fills. Since session 16b the other frames are illustrated too: `withBg(html, motif, seed)` adds a painted, half-opacity page (`.pg-bg`, class `.has-bg`) behind event panels (`EVENT_ART`: rank→throne, vs→blade, gu→swarm, dead→skull, faces→mask), arc openers (arc motif), rebirths (reverse), volume openers and the end card (wine). The whole picture is the wake/drag handle (`.pn-wake` inset 0); content above it re-enables pointer events. `ZOOM` blows up motifs that sit small in their square (worm, lightning, fire, dragon). The first page of each chapter shows a pulsing "Tap to wake / drag to turn" ring until you wake something (`body.has-woken`). No gap between chapters. Frame audit: `tools/audit.mjs` (every frame has art covering ≥35% of the screen and a full-size handle). **Don't put a blurred `filter: drop-shadow` on the page art**: it halved the frame rate (measured 30 vs 60 fps); the shade is a static `::before` gradient. The old bleed/frame/shout layouts' CSS is still in ri.css but unused by the viewer.
- **event panels** (session 12, `eventsFor()`): up to three per chapter, after the key moment, from the wiki's logs: **rank** (`.pn-rank`, extruded rank numeral in an engraved aperture ring that fills with `--t`, four stage pips), **VS** (`.pn-vs`, Fang Yuan's seal and the opponent's slide in, a 3D "VS", a stamped result; extra bouts listed), **Gu** (`.pn-gu`, trading cards that fan in, hover lifts, click flips to rank/path/chapter; killer moves as 招 chips), **deaths** (`.pn-dead`, a giant 死, each name struck through by scroll), **new faces** (`.pn-faces`, character cards with seal, Chinese name, faction · rank; people only). The codex sentence (`factsLine(c, skip)`) then leaves out whatever a panel already shows. The stream routes around them (`data-ax` .1/.9).
- **arc opener** (session 13, `arcHtml2`): on an arc's first chapter, after the splash: the arc's motif huge and far back, "Arc k of 51", the name extruded, the arc synopsis on a narration card, and the arc's cast dealt as a fanned hand of cards (hover pulls one up).
- **rebirth** (session 13, `rebirthHtml`, chapters in `S.rebirths`): a clock face that runs backwards with the scroll (hands, a yellow arc unwinding), the cicada in front, and a screen-sized amber veil (`.rb-veil`) plus clock ticks while it is on screen. Don't use `mix-blend-mode` or a filter on the strip for this: both cost every frame (measured).
- **impacts** (`hit()`): each event panel fires once when its words are in: VS = thud + page jolt + stamp flash, deaths = drum + small jolt, rank and arc = gong, Gu = a flick per card, faces = plucks. Sounds are synthesized in sound.js (`thud`, `flick`, `drum`, `tick`).
- **Experience** (session 13): glides to each panel (centred; tall panels by their middle), holds 1.7 s + ~0.14 s per word, then moves on forever; wheel, touch, Space or Esc stop it.
- **jump** (`/` or click the HUD): a dialog that searches all titles and key moments, or takes a chapter number; ↑↓ Enter Esc. Jumps scroll if the chapter is already in the strip, otherwise rebuild it.
- **3D**: `.pn` > `.pn-in` (perspective; flies in from depth tilting up with `--e`, recedes with `--x`, leans with scroll speed `--vel`) > `.pn-tilt` (preserve-3d; turns toward the pointer via `--rx/--ry`) > layers at depth: shadow plate (−90…−120px), speed lines (−220px), art (+50…70px), narration box (+140px), splash numeral (−220px). Words flip up in 3D one at a time (`.sw > span`, from `--t`).
- **the pour**: each chapter has an SVG stream (`.ep-pour`, ink edge + yellow + shine) from under the title, weaving past every panel's anchor (`data-ax`), into the glass; `--pour` (0→1) draws it as you read and a drop leads it; the glass fills over the last 14% (`.ep-glass-fill`). `layoutPour()` recomputes on resize and font load.
- **interaction**: drag an illustration to spin it in 3D (`--spin` on the art only; inertia, settles on a whole turn); click = wake (motif animation, ink shockwave, a full turn, sound); W wakes the centred panel; pills and HUD arrows are magnetic; Space/↓ and ↑ step panel to panel; ← → and the HUD arrows change chapter (→ scrolls to an already-appended chapter, otherwise an ink wipe rebuilds the strip); hold R or hold on the red = rewind; swipe sideways on touch; Experience auto-scrolls forever (wheel or Esc stops it).
- the frame loop (`frame()`) runs on scroll/pointer and keeps going only while something eases (pointer moved < 1.8 s ago, spin inertia, scroll velocity). Measured 60 fps while scrolling.
- engraving (`etch()` in motifs.js, all pages): lines are `FINE` = 0.62× the requested spacing and weight, grouped by weight into one `<path>` each, with cross-hatching across each shape's darkest band.
- removed in session 11: sticky/fixed film pins, the timeline dock and scrubber, outline numeral, vertical title, weather particles in the viewer (`fx` mode `none`; the canvas only does click bursts).
- **← →**, the round buttons, horizontal **swipe**, or the **timeline scrubber** (drag/click, keyboard on focus: arrows, PageUp/Down, Home/End) change chapter with a colour wipe from the pointer
- **click the art** (or `W`) to wake it: motif animation + spark burst + screen shake for violent motifs + gong
- **hold anywhere** (or hold `R`) ~1.1 s = Spring Autumn Cicada rewind to the previous chapter (sepia, reversed animations, particles run backwards, tape-stop sound)
- **Experience** (or `C`) = cinema mode: plays beats and chapters by itself with a progress bar
- **Sound** toggle: synthesized only, remembered; needs a click before audio can start
- **per-beat shots** (session 2): `S.shots[n]` lists a motif per beat and `S.weather[n]` an optional weather per beat, for all 39 chapters with beats, so they play like short films: on each beat the old drawing blurs out and the new one engraves in, with a camera punch
- **Fang Yuan tab** (session 8): his rank at the chapter (h3), a sparkline of his rank over the whole novel with a pulsing marker here, four count-up counters (Gu acquired, killer moves, fights logged, active split souls; cumulative across rebirths) and this chapter's events (境 breakthrough, 蛊 Gu, 招 killer move, 战 fight, 魂 split soul). The codex fact beat also states his breakthroughs, Gu, killer moves and fights.
- **dossier** (session 7): under the beat card, tabs *Story so far* (volume, arc, position meter, arc synopsis with drop cap, arc chapter strip), *Who's here* (people linked to the chapter, then the arc's curated cast; red seal avatars with the Chinese initial, faction · rank), *Codex*. Every element uses `.rv` (staggered rise), replayed on tab switch; the chosen tab persists across chapters.
- **beat sequence per chapter** (session 7): story so far → key moment → *In this chapter · from the codex* (a sentence built only from codex facts and linked people: deaths with killer, first appearances, killer moves; scene skull/swarm/regions/mask/figure accordingly) → *From the wiki* (when a note exists, also on hand-written chapters) → next.
- **chapter sequences** (session 4): every chapter without hand-written beats plays 1–3 beats built from key moments: *Story so far · from ch. X* (latest key moment strictly before it in the same arc), *Key moment · this chapter* (if it has one), *Next · ch. Y*. Each beat is `{k, t, shot, fx?, about}`; the shot is the scene of the chapter the beat is about, and the opening beat (this chapter's key moment, else the first) always shows this chapter's own scene. Hand-written chapters use the same object shape. Kicker per beat lives in `#beat-k`.
- (gone in session 9) **montage** (session 3, for single-beat chapters): chapters without hand-written shots alternate every 7 s (3.3 s in cinema mode) between the title's scene and their key moment's scene (`montageT` in chapter.js)
- the art sits in `.cv-tilt` (3D tilt toward the pointer + a soft-light sheen that follows it) > `.cv-cam` (slow 11 s camera push); waking it fires an ink **shockwave** ring from the click, a camera punch, a bigger spark burst; cicada/formation wakes also briefly run time backwards (sepia ripple, particles reverse)
- a rough brush stroke in the accent colour draws itself under every chapter title
- **codex chips** (session 6): under the beat card, "First seen" (蛊 Gu, 招 killer move, 地 place, 劫 calamity, 新 other; "mentioned" when only named), "Dies" (with killer) and "Killer move", staggered in after the title; the atlas tooltip shows codex counts
- red seal stamp with the chapter in Chinese numerals (第十三章), small seeded tilt per chapter
- crossing into a new volume shows a full-screen **volume title card** (numeral, title, Chinese name, gong); an arc's first chapter gets a **New arc** banner
- **?** opens a controls overlay (Esc closes); **S** toggles sound
- arc strip of clickable cells, read marks on the timeline, cicada marks at rebirths
- reading progress (seen chapters as a hex bitset + last chapter) in `localStorage` key `ri-motion-v1`

Landing:
- loader counting 500 → 0, then a ~5-screen scrubbed opening: last stand + ring of torches closing in → "He has one Gu left" + cicada → white flash → time tunnel with "years rewound" counter → red flood + rain → title + CTAs (Continue appears if you have read before)
- six pinned volume panels (since session 12 all in the strip's red, `RED` in landing.js; extruded 3D roman numeral behind, art bleeding off the right edge and turning toward the pointer via `--tx/--ty`, copy on a paper narration card): each motif is scrubbed (wine fills the cup, raft drifts, sun rises and rays turn, constellation draws, river flows, pagoda tiers stack); **spoiler shields** blur volumes past your reading progress
- **The world** (session 3): the regions motif as a large clickable map; each region shows its blurb, the arcs set there (`regions[].arcs`, only where the arc or titles say so) and every chapter whose title names it (`regions[].match`). Data in `story.js → regions`
- The climb (rank step chart, draws in on view, clickable points), Cast (title-mention strips, clickable ticks), Atlas (2,334-cell canvas grid with hover titles, click to open, search, filters: all / has beats / unread / per volume, random)

Gu collection (`/gu/`, session 13; `gu/index.html`, `js/gu.js`, CSS under "the Gu collection" and "the Gu journey" in ri.css):
- data: `RI_FY.gu` (446 rows), normalised in gu.js (secluded-domain rows carry the path in the rank column → "Unranked"). Tiers: mortal (paper), Immortal rank 6–8 (gold), rank 9 (black and gold). Medallion character per path (`HAN`).
- **part one, the journey**: a scrolling manhwa in chapter order: per volume a splash (motif far back, extruded numeral, counts); per arc a spread (`.gj-arc`): that arc's Gu cards (up to 14, the rest via "+N more in the binder", which filters the binder to that arc) fly in from seeded random 3D positions (`--ox --oy --oz --or`) and land as `--t` rises; per great Gu (rank ≥ 8, plus the first Immortal Gu, the Spring Autumn Cicada in ch. 18) a showcase (`.gj-show`): a 3D coin (two SVG faces + 12 stacked edge discs) that turns with the scroll (`--spin` = (v − 0.5) × 420°, face-on when centred), drag to spin with inertia, click to strike (shockwave, hard spin, thud); then the name extruded and my note for the chapter. A yellow stream (`.gj-pour`) weaves past every panel and a jar (`#jar`, bottom left) fills and counts up as the collection grows (`data-upto` per panel); click it to open the binder.
- **part two, the binder** (`#binder`): every card, sticky filters (tier, path chips, sort, search), a 2,334-chapter timeline with a tick per Gu (click → its card, with a ping), cards deal in via IntersectionObserver, tilt toward the pointer with a sheen, click to flip (back: chapter title + my note), "Read ch. N →" below each.
- linked from the landing header ("Gu collection"), the chapter viewer header ("Gu") and every Gu event panel in the strip.

## 7. Status

Done:
- [x] Landing page with all sections above
- [x] Viewer for every chapter 1–2334 (titles, arcs, scenes, weather for all; hand-written beats for 39; 2,295 key moments, so every chapter after ch. 33 inside an arc with a key moment shows a "story so far" line)
- [x] 51 arcs with blurbs, 6 volume blurbs, climb, rebirths, cast
- [x] Sound, cinema mode, rewind, cursor, seal, mobile layout (checked at 390×844)
- [x] Linked from `/interests/webnovels-anime/` (new `links` field on interest chapters in `src/interests.json`, rendered by `tools/build.mjs`)
- [x] No console errors on either page (Playwright)

Next (in rough priority):
- [ ] **More beats.** Only chapters with a checkable source get beats. The wiki has no more per-chapter summaries. Possible sources: wiki character/Gu pages that cite chapters (`list=exturlusage&euquery=boxnovel.com/novel/reverend-insanity/chapter-` lists which pages cite which chapter; citations are sparse), or the owner reading and noting chapters. Never invent events for a chapter.
- [x] "Story so far" from key moments (done via marks.js instead of per-arc beats)
- [x] Every chapter 1–1000 has a key moment (session 5)
- [x] Every chapter 1–2334 has its own line (session 6): 39 hand-written + 2,295 key moments
- [ ] More key moments where gaps are still >10 chapters (run the gap snippet in §8; the 25 biggest gaps were filled in part 4)
- [ ] More motifs for common title words that fall back to the arc default today (e.g. a tribe/yurt, a spear, a book, a gourd, a furnace with Gu, a land spirit)
- [x] OG image `og.png` (1200×630, the title frame; regenerate with the og snippet in §8)
- [ ] Optional: per-chapter static pages (`/reverend-insanity/chapter/13/`) for SEO; today it's `?n=13`
- [ ] Maybe: a deeper, scroll-scrubbed "director's cut" for the first arc (1–6), one pinned scene per beat

## 8. How to work on it

Preview (from the repo root):
```sh
python3 -m http.server 8765 --bind 127.0.0.1     # then open http://127.0.0.1:8765/reverend-insanity/
```
Screenshots + console errors (needs `playwright-core` in some scratch folder: `npm i playwright-core@1.49.1`; uses the installed Google Chrome):
```sh
node reverend-insanity/tools/shot.mjs out "ch1|/reverend-insanity/chapter/?n=1" "hero|/reverend-insanity/|1440|900|#intro@0.95" "m|/reverend-insanity/chapter/?n=5|390|844"
node reverend-insanity/tools/interact.mjs out
```
(spec = `name|url|width|height|selector@fraction-of-its-scroll|waitMs`. ESM resolves packages next to the script, so **copy the two .mjs files into the scratch folder that has `node_modules/playwright-core`** and run them there; the server address can be changed with `RI_BASE=`.)

Check arcs cover every chapter:
```sh
node -e "global.window={};require('./reverend-insanity/data/story.js');let p=0;for(const a of window.RI_STORY.arcs){if(a.from!==p+1)console.log('gap at',a);p=a.to}console.log('last',p)"
```
Chapters without their own line in a range:
```sh
node -e "global.window={};require('./reverend-insanity/data/marks.js');require('./reverend-insanity/data/story.js');const M=window.RI_MARKS,B=window.RI_STORY.beats;const m=[];for(let c=1001;c<=2334;c++)if(!M[c]&&!B[c])m.push(c);console.log(m.length,m.join(' '))"
```
Largest gaps between key moments:
```sh
node -e "global.window={};require('./reverend-insanity/data/marks.js');const k=Object.keys(window.RI_MARKS).map(Number).sort((a,b)=>a-b);const g=[];for(let i=1;i<k.length;i++)g.push([k[i]-k[i-1],k[i-1],k[i]]);console.log(g.sort((a,b)=>b[0]-a[0]).slice(0,20))"
```
Which motifs chapters get (and which title words still fall back):
```sh
node -e "global.window={};global.matchMedia=()=>({matches:false});['data/titles.js','data/story.js','js/motifs.js','js/common.js'].forEach(f=>require('./reverend-insanity/'+f));const T=window.RI_TITLES,c={};let f=0;T.forEach((t,i)=>{const m=window.RI.sceneOf(i+1).motif;c[m]=(c[m]||0)+1;if(window.RI_MOTIFS.pick(t)==='worm')f++});console.log(c,'fallback',f)"
```
Regenerate the share image: screenshot the landing at 1200×630 with the hero scrolled to ~0.97 and the bar/scroll hint/CTAs hidden (see `og.mjs` logic in session 1: `addStyleTag` hiding `.ri-bar,.lp-scroll,.lp-progress,.lp-cta`).

Add beats for a chapter: add `N: { scene: 'motif', fx: 'weather', beats: ['…', '…'] }` to `beats` in story.js (3–5 short lines, our own words, each a single moment), then bump `?v=`.

Deploy: commit and push to `main` of `EthanXu07/EthanXu07.github.io` (GitHub Pages, custom domain via `CNAME`). No build needed for this folder; run `node tools/build.mjs` only if `src/` changed.

## 8b. Sources policy (agreed with the owner, sessions 6 and 8)

Session 8 searched for more chapter-level sources and checked each one's terms before use:
- **Reverend Insanity fandom wiki**: licence CC BY-SA (confirmed through its own API `meta=siteinfo`). Used for facts, logs and names, credited and linked on chapter pages. Its robots.txt now sits behind a Cloudflare challenge; don't bulk-download again, work from `tools/wiki-dump.json`.
- **NovelWiki (novelwiki.net)**: has one-line summaries per chapter, but its robots.txt blocks AI crawlers including `anthropic-ai`. Not used (the one page fetched before checking was deleted).
- **Baidu Baike**: robots.txt disallows all crawlers. Not used.
- **Moegirl (萌娘百科)**: CC BY-NC-SA. Session 10 read its 蛊真人 article (robots.txt allows article pages): it is a stub with a few lines of premise, nothing per chapter. Not used.
- **TV Tropes**: robots.txt blocks `ClaudeBot`, `anthropic-ai` and `Claude*`. Not used.
- **The wiki dump, again (session 10)**: the Fang Yuan/Fights, /Gu, /Techniques and /Inheritances tables have a chapter column plus a description column. `tools/extract_fy_details.py` pulls them into `tools/fy-details.json` (git-ignored, wiki prose), and session 10 wrote 392 new own-words notes from them (notes.js now 632 chapters; 657 after session 12). Chapter-cited sentences in the wiki's ordinary prose are nearly used up (149 more chapters, mostly trivia).
- **Reddit**: API terms restrict scraping. Not used.
- **Aggregators (NovelBin, boxnovel, novelfull, Chinese mirror sites)**: unlicensed copies. Not used.


- Used: chapter titles, the fandom wiki (titles/summaries via the Volumes page; infobox facts via `build_codex.py`; prose only as a fact source, never copied, dumps git-ignored), and Fang Yuan's wiki biography.
- Not used: NovelBin / boxnovel / novelfull and similar aggregators. They re-host the licensed English translation without permission (the 2019 China ban did not remove copyright), and they sit behind anti-bot redirects. Webnovel, the official source, blocks automated reading. If the owner wants real chapter-level beats, the way is the owner reading on Webnovel and pasting chapters or notes in batches.
- The repo stays public: GitHub Pages on the free plan can't serve a private repo, so making `EthanXu07.github.io` private would take ethanxu.dev offline.

## 8c. Chapter scripts from the owner's copy of the novel (session 15, in progress: chapters 1–1580 done)

The owner bought the novel on Webnovel and asked me to read their downloaded copy (iCloud Drive/Downloads/Reverend_Insanity 2.epub, a NovelFull compile of the official translation) to write the chapter panels. Rules agreed with the owner: the file is a reading reference only; it is never committed or published, and nothing from it is quoted. I write a private record per chapter (`private/desc/NNNN.json`, git-ignored: where, who, a summary, 3–6 beats) and only the beats, place and cast are published, via `tools/build_beats.py` → `data/beats.js`.

Workflow (resume from the first batch without a `private/desc/NNNN.json`):
1. `python3 -I tools/read_epub.py <scratch dir>` (writes full text, condensed text and 10-chapter batch files to the scratch dir only).
2. Read `<scratch>/b/NNNN.txt`, write `private/desc/NNNN.json` (a list of `{n, where, who, sum, beats: [[text, motif], ...]}`; beats are short, present tense, my own words; "!" = shout; motifs from js/motifs.js).
3. Every ~100 chapters: `python3 tools/build_beats.py`, check a chapter, bump `beats.js?v=` in chapter/index.html, commit (private/ stays ignored) and push.

In the viewer (`beatsFor`), a chapter with a script plays its beats (first one labelled with the place, "!" lines as shouts, every third as a frame, the rest bleeding off alternate edges); the wiki's event panels go in before the last beat; on rebirth chapters the clock follows the beat whose motif is the cicada; the end card's cast comes from the script.

## 9. Gotchas

- `.ri-pill` sets `display: inline-flex`, so a global `[hidden] { display: none !important }` is needed for hidden pills.
- SVG CSS transforms rely on `transform-box: view-box` (set on every motif child); `.ri-pulse` and friends switch to `fill-box`.
- Volume scrubbing on the landing sets inline `animation: none` on the parts it drives. That's intentional.
- `common.js` must load after `motifs.js` (sceneOf calls `RI_MOTIFS.pick`).
- macOS python.org builds lack SSL certificates, so the fetch script shells out to `curl`.
- 3D in the strip: `.pn-tilt` needs `preserve-3d`, so never give it (or its layers' wrappers) `opacity`, `filter` or `overflow` — those flatten it. Opacity lives on `.pn-in`, which only needs `perspective` for its child. Don't put a transform on the tall `.wt` itself (huge layer); the scroll lean is applied per panel.
- The first chapter's splash draws on load with the `titleDraw` animation of `--d`, which overrides the inline `--d` the frame loop writes (animations beat inline styles). That's intended.
- Drag-spin is `--spin` on the art only; putting it on `.pn-tilt` mirrors the title.
- The beat text is split into per-character spans *inside per-word nowrap spans*; splitting characters alone breaks words across lines.

## 10. Session log

- **2026-12-13 · session 16b.** No background-only frames: illustrated backgrounds for events/openers/rebirths/end cards, whole-picture interaction, small motifs zoomed, `tools/audit.mjs`. ri.css v26, chapter.js v25.
- **2026-12-13 · session 16.** "More vibrant, each illustration the entire screen like a manhwa": every beat of the book-scripted chapters (and every other chapter's beats and splash) is now a full-screen colour-graded page (see §6 *full-screen pages*). Checked at 1440×900 and 390×844, 60 fps scroll in headless Chrome, sweep clean. ri.css v25 (all three pages), chapter.js v24. Still to do from the book: chapters 1581–2334 (batch `b/1581.txt` onward, §8c).
- **2026-12-10 · session 15.** Started scripting every chapter from the owner's copy (see §8c). Chapters 1–1580 have their own beats in `data/beats.js` (v21), with places and casts; private notes in `private/desc/` (git-ignored). Viewer plays scripted beats, wiki events slot in before the last beat, and the rebirth clock follows the cicada beat. Sweep passes, local and live. Next: batch `b/1581.txt` onward.
- **2026-12-10 · session 14.** The Gu collection page (`/gu/`): a scrolling manhwa of Fang Yuan's 446 Gu (volume splashes, arc card spreads that fly in from depth, 32 spinnable 3D coin showcases, a pour and a filling jar), then the filterable binder. Linked from the landing, the viewer and the strip's Gu panels. `tools/sweep.mjs` added (the scratchpad test scripts were wiped between sessions; keep test scripts in tools/). ri.css v24, chapter.js v22, gu.js v3.
- **2026-12-06 · session 13.** Arc openers (synopsis card + fanned cast hand), rebirth panels (backwards clock, amber veil, ticks), impact sounds and jolts on event panels, a `/` jump search over all titles, mobile depth tuning (deeper perspective under 860px so near layers don't overflow). Found and fixed a perf trap: a `mix-blend-mode` veil costs every frame even at opacity 0. chapter.js v20, ri.css v21, sound.js v6.
- **2026-12-06 · session 12.** Event panels in the strip (rank-up ring, VS face-off with stamped result, flip-able Gu trading cards, struck-through deaths, new-face cards). Fixed a column shift in the wiki's Fang Yuan/Gu table (rows whose path cell is merged with the row above put the chapter in column 3): `build_fy.py` now finds 446 Gu instead of 346, and the extractor 469 chapters with descriptions (34 not yet written up as notes). Landing volume panels moved to the strip's red palette with an extruded 3D numeral, pointer-tilted bleeding art and a narration card; the atlas section is now white paper with red. chapter.js v19, ri.css v20, landing.js v9, fy.js v2.
- **2026-12-04 · session 11.** Rebuilt the chapter viewer as an endless vertical webtoon strip in the reference video's exact look (flat red, copperplate engraving, yellow pour into a glass, white dot cursor, Experience pill), with 3D panels (fly-in from depth, pointer parallax layers, 3D word flips, extruded numerals), drag-to-spin art, magnetic controls and auto-appended chapters. Finer engraving with cross-hatching for every motif. Also linked the viewer from the site's Webnovels & anime interest (shelf button, favourite link, chapter 3 buttons; via `src/interests.json`). chapter.js v18, ri.css v19, motifs.js v8, fx.js v6.

- **2026-12-04 · session 10.** Looked for more sources: Moegirl is a stub, TV Tropes blocks Claude, and the wiki's other-language and Chinese versions don't exist or have nothing per chapter. Mined the description columns of the wiki's Fang Yuan tables instead and wrote 392 new own-words chapter notes (240 → 632 chapters with a *From the wiki* scene). notes.js v2.

- **2026-12-04 · session 9.** Rebuilt the chapter viewer as a scroll film like the reference video: one etched motif per full screen, drawn by the scroll, words rising word by word, scenes cross-dissolving on fixed pins, then a summary card + dossier + next-chapter card. Removed beat stepping and montage; `tools/interact.mjs` updated for the new DOM. Tested 7 chapters at desktop and 390 px, with and without reduced motion: no console errors. chapter.js v17, ri.css v18.

- **2026-12-03 · session 8.** Searched for more sources and checked their terms (see 8b). Mined the wiki's Fang Yuan subpages into `data/fy.js`; fixed a manhua-vs-novel column bug in the cultivation table; rebuilt the climb chart from wiki data (corrects several title-based guesses); marked Fang Yuan's seven split souls in the people index (Wu Shuai, Li Xiao Bai, Meng Qiu Zhen, He Chun Qiu, Zhan Bu Du, Fang Di Chang, Qi Sea Ancestor); new Fang Yuan tab; CC BY-SA credit linked in the Story tab. fy.js v1, people.js v3, story.js v8, chapter.js v12, landing.js v8, ri.css v13.
- **2026-12-03 · session 7.** Depth pass: character index (1,065) with Chinese names/factions/ranks; per-chapter people links (1,484 chapters) + hand-curated casts for all 51 arcs; 51 full arc synopses; 240 wiki-sourced chapter notes in my own words; new codex-fact beat; tabbed dossier with consistent animations. Fixed leaked infobox markup in people fields. people.js v2, notes.js v1, story.js v7, chapter.js v10, ri.css v11.
- **2026-12-03 · session 6.** Downloaded the whole fandom wiki (4,267 articles) via its API; extracted infobox facts into `data/codex.js` (1,113 chapters) and render them as codex chips; wrote the 803 remaining key moments for 1001–2334 (using titles plus wiki-recorded deaths), so all 2,334 chapters now play full sequences. Declined to scrape aggregator sites; kept the repo public (see 8b). marks.js v5, codex.js v1, chapter.js v8, landing.js v7, ri.css v10.
- **2026-12-03 · session 5.** "Keep going till chapter 1000": every chapter 1–1000 now has its own line (39 hand-written + 961 key moments; +557 this session, all title-anchored), so each plays the full story-so-far / this chapter / next sequence. Tried to read the chapters themselves for richer beats: Webnovel (official) blocks automated access and the other sources are unauthorized aggregators, so that was not used. marks.js v4.
- **2026-12-03 · session 4.** Consistency pass: rendered all 37 motifs × 6 palettes mid-draw and final; unified entrance (`inkSpread` reveal) so nothing pops in early; mountain mist clipped to the frame. Every chapter now plays a labelled key-moment sequence (story so far / this chapter / next) with a scene per beat; montage kept only for single-beat chapters. Assets: chapter.js v7, motifs.js v7, ri.css v9.
- **2026-12-03 · session 3.** "Generate more": montage for every non-beat chapter, 2 motifs (regions, demon; fallback 613 → fewer), the World section with an interactive five-regions map, +160 key moments (now 935; every gap longer than 8 chapters filled once). Tested locally, no errors.
- **2026-12-03 · session 2.** Animation pass: ink draw-in on every illustration (viewer, landing panels, hero cicada, volume card), per-beat shots + weather for all 39 beat chapters, 3D tilt + sheen + camera push, shockwave wakes, ink-brush chapter wipe (replaces the circle), brush stroke under titles, volume card engraves its motif; 3 new motifs (heaven, reverse, swarm; fallback titles 699 → 613); Vol V panel and two arcs now use reverse/heaven. Tested locally with Playwright, no errors.
- **2026-12-03 · session 1 (part 4).** Filled the 25 biggest gaps between key moments (+140, now 775); `marks.js?v=2`. Verified on the live site with the Playwright scripts (`RI_BASE=https://ethanxu.dev`): no console errors.
- **2026-12-03 · session 1 (part 3).** Wrote 635 key moments (`data/marks.js`) across all six volumes and wired them in as "Story so far" / "Key moment" in the viewer, a ◆ filter + corner triangles + tooltip line in the atlas; top bar turns solid when content scrolls under it; assets `?v=3` (marks.js `?v=1`).
- **2026-12-03 · session 1 (part 2).** Added 7 motifs (figure, formation, threads, scroll, chess, banner, tree) and a reordered keyword table; redrew the wolf; fixed lotus petals (CSS vs SVG transform); spined dragon; volume title cards, New-arc banners, controls overlay (?), S for sound; share image + og/twitter meta; motif gallery dev page; assets now `?v=2`.
- **2026-12-03 · session 1.** Read the reference video (cover frame + caption), found the novel's chapter data on the fandom wiki, built everything in §3, wrote 51 arcs + 39 chapters of beats, added climb/rebirths/cast, sound, cinema mode, rewind, seal. Verified with Playwright at 1440×900 and 390×844 (no console errors; beats, wake, arrows, hold-rewind 3→2, scrubber, back button, rebirth mark, cinema auto-advance, sound toggle all pass). Linked from the webnovels interest page. Pushed to `main`.
