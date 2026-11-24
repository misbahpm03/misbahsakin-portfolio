Case-study art for 'voice-early-warnings'.

The three files here are generated abstract artwork, not product screenshots:

  cover.svg    hero art at the top of the case study
  01.svg       abstract scope / system map
  02.svg       abstract outcome study

They are produced by `npm run art` from the title, tagline, metrics and palette
in src/room/content.ts and src/room/room.css. Re-running that command overwrites
these three files; leave them alone if you replace them.

To use real imagery instead: add your own file (WebP or JPG, ~1600px wide) in
this folder and change the cover/gallery paths for 'voice-early-warnings' in
src/room/content.ts. Keep NDA material blurred or redrawn before it ships.
