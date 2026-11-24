# misbahsakin-portfolio

A portfolio you walk around instead of scroll.

The landing page is a dark 3D room. Nine objects each open one section of the CV
in a drawer, and clicking one flies the camera to it.

| Object | Section |
| --- | --- |
| Laptop | About |
| Whiteboard | Experience |
| Corkboard of sticky notes | Projects |
| Pegboard of tools | Skills |
| Shelf with the trophy | Awards & recognition |
| Bookcase, cap and framed degree | Education & certifications |
| Camera and film reel | Creative & film |
| Wall of pinned polaroids | Community & organising |
| Phone | Contact |

The whiteboard is not decoration: each swimlane is one role, labelled with the
company, and bar length tracks tenure against a time axis that grows with the
calendar — so the wall says something true before you click it. The Experience
entries in `content.ts` are the source of truth for exact dates. The sticky notes carry real project names and
numbers; the polaroids are captioned. The window shows the Dhaka skyline at night
and is deliberately not clickable: it places the room somewhere real without
adding another thing to click.

## Day and night

A sun/moon button in the header switches the room between night (one lamp,
dust in the beam, the city lit outside) and day (warm walls, sun through the
window, lamp off, dark-ink outlines instead of chalk). First visits open in
day; a choice is kept in `localStorage` from then on.
`index.html` applies the same rule before first paint, so a reload never
flashes the wrong background.

Only light-dependent colours live in the two palettes in `Room.tsx` (`NIGHT`,
`DAY`); objects read them through a context, so a switch repaints in place
without remounting anything.

## For recruiters

The header always carries **Quick read**, **Résumé** and **Contact**. Quick
read is `/cv`: every section on one scrolling page, rendered from the same
`content.ts` as the room and pre-rendered like the section URLs.

## Case studies

Each project has a page at `/work/<slug>` (problem, what I did, outcome,
metrics, video, case-study art), linked from the Projects drawer and
pre-rendered for search. All the data is in `CASE_STUDIES` at the bottom of
`content.ts`.

### Case-study art

Every `public/work/<slug>/` folder holds three generated SVGs: `cover.svg`,
`01.svg` (system map) and `02.svg` (outcome study). They are abstract, branded
compositions — geometry, the title and tagline, and two or three metrics —
drawn from `CASE_STUDIES` and the palette tokens in `src/room/room.css` by
`scripts/make-case-art.mjs`. They are deliberately **not** screenshots: no
invented product UI, no external fonts or images, and only a few kB each.

```bash
npm run art   # regenerate all 42 SVGs; safe to run whenever content changes
```

To publish real imagery instead, drop your files into the folder and point
`cover` and `gallery[].src` in `content.ts` at them (for example
`/work/<slug>/01.webp`), changing the `alt` text to describe what is actually
shown. The generator only rewrites the three `.svg` files it owns, so a
replacement WebP is never overwritten; if you replace the `.svg` files
themselves, do not re-run the script afterwards. Blur or redraw sensitive data
in NDA work first. Missing assets show as labelled slots in `npm run dev` and
are hidden on the live site.

`link` (a live product) and `video` (an embed URL — YouTube `/embed/ID`, Loom
`/embed/ID`, Vimeo `player.vimeo.com/video/ID`) stay unset unless there is a
verified URL to use.

## Light

The room is a night scene lit by one lamp, and now says so. The lampshade
throws a visible cone with dust drifting in it, the window lays a cool shaft
across the floorboards, and the desk carries a warm pool where the lamp lands.
All of it is additive geometry with depth-write off and deliberately low
opacity — bloom runs over the top, so anything bright enough to look right
without it blows out with it.

The shell closes the space: a ceiling (front face down, so it is culled from
above and never occludes the camera), floorboards, skirting on all three walls
and a rug that reads as an object. Without those the light had nothing to
fall on.

Dust count scales with GPU tier and is zero on touch devices; under
`prefers-reduced-motion` the motes are present but still.

## No 3D assets

Every object is assembled from three.js primitives — boxes, cylinders, planes —
each wrapped in a chalk-coloured [`<Edges>`](https://github.com/pmndrs/drei#edges)
outline. That outline is what carries the hand-drawn look into 3D, and it means the
repo ships **no GLTF/GLB models at all**: nothing to license, compress, or 404.

A bevel was tried and reverted — `RoundedBox` leaves no hard edges for `<Edges>`
to find, so the outline shatters into floating dashes across every bevel facet.
Every primitive's faces are pushed back with `polygonOffset`. Without it the
outline ties with its own face in the depth buffer and breaks into dashes —
worst on thin and distant boxes. Polish comes from light instead: a
shadow-casting lamp, contact shadows, and a bloom pass that lets the bulb, the two screens and the window actually glow.
Bloom is gated behind `useDetectGPU`; weak and touch devices render the plain
scene. Append `?fx=0` or `?fx=1` to force it either way.

Surface text is real 3D type via troika — note that it cannot read woff2, which
is why `public/fonts/` carries one `.ttf` alongside the woff2 the CSS uses.

three.js lazy-loads behind `React.lazy` (~291 kB gzip). Bloom is a second lazy
chunk (~17 kB gzip) that low-tier and touch devices never download.

## Running it

```bash
npm install
npm run dev      # vite dev server
npm run art      # regenerate the case-study SVGs
npm run build    # production build → build/
```

Note the build output directory is `build/`, not Vite's default `dist/`.

## URLs

Every section has its own address — `/projects`, `/creative`, `/education` — so
a link can point straight at one part of the work. The URL is the source of
truth for which drawer is open, so browser Back closes it. `/message` is the
brief form.

At build time `scripts/prerender.mjs` renders the readable version of the CV
into the HTML and emits one page per section, each with its own title,
description and canonical. Without it the site shipped `<div id="root"></div>`
and a crawler saw nothing.

That markup lands in `#seo-static`, **not** in `#root`. Inside `#root`, React
had to tear it down on every load and the teardown was visible as a flash of a
different page; outside it, an inline style hides it the moment scripting is
confirmed and `main.tsx` removes it on mount.

`/message` and the "Send a brief" action open a dialog over the room rather
than a separate page. `scripts/make-og.mjs` screenshots the room itself for
the share card, so it cannot drift away from what the room looks like.

## Verifying it

```bash
npm run typecheck
npm run build
npm run preview &
node scripts/room-verify.mjs /tmp/room
```

20 Playwright checks covering the parts that are easy to break from the 3D side:
camera flight, drawer contents for all nine sections, `Escape`, arrow-key
navigation, the mobile drawer, reduced motion, the no-WebGL fallback, and the
effects-disabled path. Writes screenshots to the path given.
`scripts/room-shot.mjs` takes the screenshots alone, without asserting.

```bash
node scripts/reach-verify.mjs   # crawlable HTML, share card, per-section URLs
node scripts/room-labels.mjs    # in-room label placement at three widths
```

## How it holds up

- **No WebGL** — renders the same content as a plain, readable page rather than a
  blank canvas.
- **Reduced motion** — camera jumps straight to each object instead of flying.
- **Keyboard** — `←` / `→` walk the nine sections, `Escape` steps back out.
- **Portrait** — phones get their own camera pose. The room is wide and short, so
  the landscape framing left a phone screen mostly empty; a bottom nav bar reaches
  every section regardless of what is on screen.

## Layout

```
src/
  room/
    RoomPortfolio.tsx  shell: state, keyboard, WebGL detection, flat fallback
    Room.tsx           the r3f canvas — geometry, lighting, camera rig
    Panel.tsx          the drawer, and the blocks shared with the fallback
    content.ts         every word on the site, kept apart from the geometry
    room.css           plain CSS (see below)
    Brief.tsx          the message form, a dialog over the room
```

`content.ts` holds all copy so text edits never mean touching geometry.

CSS is plain: `src/index.css` is a short reset and `room.css` holds the rest,
with day/night handled by `[data-theme]` token overrides.

## Tool logos

The pegboard in the room hangs twelve of them on pegs, and the chips in the
Skills drawer carry the rest. Both are generated into
`src/room/logos.ts` by `scripts/make-logos.mjs`. `simple-icons` is a
devDependency only — importing it at runtime would pull a 3,450-icon index in
for the seventeen marks actually used.

In the 3D scene each mark is painted to a small canvas with `Path2D` and used
as a texture — simple-icons ships one 24×24 path per brand, so there is no SVG
parsing, no loader and nothing to fetch. Brands that are black by definition
(Notion, Cursor, GitHub) are drawn in chalk instead, since the room is unlit
and a logo nobody can see is not a logo.

Adobe, Microsoft, Slack and OpenAI are missing on purpose: all four had their
marks removed from simple-icons at the trademark owner's request, so those
tools keep a text-only chip rather than having a logo sourced from somewhere
less scrupulous. Skills that are not products — Roadmapping, Sprint Planning —
are text-only too. The marks are trademarks of their owners and appear only to
identify the tools used.

## Type

Unbounded (display), Manrope (body, one variable file for every weight), DM
Mono (labels and dates) — all self-hosted from `public/fonts/`, latin subset. No request to Google Fonts; that one
blocked first paint on a third-party host.

## Stack

Vite · React 18 · React Three Fiber 8 · drei · postprocessing · three 0.169 ·
React Router · EmailJS

---

Originally scaffolded from a Figma Make export; the room replaced the generated
landing page, and the export's unused components and packages have since been
removed.
