#!/usr/bin/env node
/**
 * Generates the case-study art in public/work/<slug>/:
 *   cover.svg   16:9 cover used at the top of a case study
 *   01.svg      abstract system map
 *   02.svg      abstract outcome study
 *
 * These are deliberately graphic compositions, not mock screenshots: no product
 * UI, no invented dashboard. Titles, taglines and metrics come straight from
 * CASE_STUDIES in src/room/content.ts; colours are read from the .room-root
 * palette in src/room/room.css. Output is deterministic — same inputs, same
 * files — and every SVG is self-contained (no external fonts or images).
 *
 *   npm run art
 *
 * Replace a generated file with real imagery by pointing the cover/gallery
 * paths in content.ts at the new files. Re-running this script only overwrites
 * the three .svg files it owns.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'src/room/room.css'), 'utf8');
const source = readFileSync(join(root, 'src/room/content.ts'), 'utf8');

/* ---- palette: the actual tokens on .room-root, not a second hand palette ---- */
const rootBlock = css.match(/\.room-root\s*\{([\s\S]*?)\}/);
if (!rootBlock) throw new Error('make-case-art: no .room-root palette in room.css');
const token = (name) => {
  const match = rootBlock[1].match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})`));
  if (!match) throw new Error(`make-case-art: missing --${name} in room.css`);
  return match[1];
};
const C = {
  void: token('void'),
  chalk: token('chalk'),
  amber: token('amber'),
  paper: token('paper'),
  ink: token('ink'),
  inkSoft: token('ink-soft'),
  rust: token('rust'),
};

/* ---- read the case studies without importing TypeScript at build time ---- */
const listStart = source.indexOf('export const CASE_STUDIES');
if (listStart < 0) throw new Error('make-case-art: no CASE_STUDIES in content.ts');
const entries = [...source.slice(listStart).matchAll(/\n  \{\n([\s\S]*?)\n  \},/g)].map(
  (match) => match[1],
);
if (entries.length !== 14) {
  throw new Error(`make-case-art: expected 14 case studies, found ${entries.length}`);
}
const field = (block, key) => block.match(new RegExp(`\\b${key}:\\s*'([^']*)'`))?.[1];
const accentFor = [C.amber, C.rust, C.chalk, C.amber, C.rust];
// PMOps has no numeric outcomes in content.ts. These two lines restate its
// stated outcome and scope instead of inventing a number.
const statedFacts = {
  pmops: [
    { value: 'DAILY', label: 'in use for team product work' },
    { value: '1', label: 'workspace for scope and decisions' },
  ],
};
const studies = entries.map((block, index) => {
  const slug = field(block, 'slug');
  const title = field(block, 'title');
  const tagline = field(block, 'tagline');
  const metricsBlock = block.match(/metrics:\s*\[([\s\S]*?)\]/)?.[1] ?? '';
  const metrics = [
    ...metricsBlock.matchAll(/value:\s*'([^']*)'\s*,\s*label:\s*'([^']*)'/g),
  ].map((match) => ({ value: match[1], label: match[2] }));
  const stackBlock = block.match(/\bstack:\s*\[([\s\S]*?)\]/)?.[1] ?? '';
  const stack = [...stackBlock.matchAll(/'([^']+)'/g)].map((match) => match[1]).slice(0, 3);
  if (!slug || !title || !tagline) {
    throw new Error(`make-case-art: case study ${index + 1} is missing slug, title or tagline`);
  }
  const facts = metrics.length >= 2 ? metrics : statedFacts[slug];
  if (!facts || facts.length < 2) {
    throw new Error(`make-case-art: ${slug} needs at least two metrics to put on the art`);
  }
  return { slug, title, tagline, metrics: facts, stack, index };
});

/* ---- small deterministic helpers ---- */
const f = (n) => Number(n.toFixed(1));
const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
const hash = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};
const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const wrap = (text, max) => {
  const lines = [];
  let current = '';
  for (const word of String(text).replace(/\s+/g, ' ').trim().split(' ')) {
    if (!current) current = word;
    else if (`${current} ${word}`.length <= max) current += ` ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
};
const text = (x, y, value, options = {}) => {
  const {
    size = 24,
    fill = C.chalk,
    weight = 400,
    spacing = 0,
    opacity = 1,
    anchor = 'start',
  } = options;
  return `<text x="${f(x)}" y="${f(y)}" fill="${fill}" font-family="Helvetica, Arial, sans-serif" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" opacity="${opacity}" text-anchor="${anchor}">${esc(value)}</text>`;
};
const rule = (x1, y1, x2, y2, colour, opacity = 0.2, width = 1, dash = '') =>
  `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${colour}" stroke-opacity="${opacity}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;

function svgDoc(title, description, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" role="img" aria-labelledby="art-title art-desc">
<title id="art-title">${esc(title)}</title>
<desc id="art-desc">${esc(description)}</desc>
${body}
</svg>
`;
}

function defs(light) {
  const background = light ? C.paper : C.void;
  const deep = light ? '#e9e4da' : C.ink;
  const gridInk = light ? C.ink : C.chalk;
  return `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${background}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="${C.amber}" stop-opacity="${light ? '0.18' : '0.13'}"/><stop offset="1" stop-color="${C.amber}" stop-opacity="0"/></radialGradient>
<pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke="${gridInk}" stroke-opacity="${light ? '0.07' : '0.06'}" stroke-width="1"/></pattern>
</defs>
<rect width="1600" height="900" fill="url(#bg)"/>
<rect width="1600" height="900" fill="url(#grid)"/>
<ellipse cx="1210" cy="380" rx="700" ry="520" fill="url(#glow)"/>`;
}

/* ---- five geometric motifs, chosen by a stable hash of the slug ---- */
function rings(cx, cy, accent, rnd, scale = 1) {
  const base = (72 + rnd() * 24) * scale;
  let out = '';
  for (let i = 0; i < 5; i += 1) {
    const dash = i % 2 ? ` stroke-dasharray="${f(8 + i * 4)} ${f(12 + i * 3)}"` : '';
    out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(base + i * 46 * scale)}" fill="none" stroke="${accent}" stroke-opacity="${f(0.55 - i * 0.07)}" stroke-width="${i === 0 ? 3 : 1.5}"${dash}/>`;
  }
  for (let i = 0; i < 12; i += 1) {
    const angle = (i * Math.PI) / 6;
    out += rule(
      cx + Math.cos(angle) * (base + 8 * scale),
      cy + Math.sin(angle) * (base + 8 * scale),
      cx + Math.cos(angle) * (base + 26 * scale),
      cy + Math.sin(angle) * (base + 26 * scale),
      accent,
      0.4,
      2,
    );
  }
  return `${out}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(11 * scale)}" fill="${accent}"/>`;
}

function bars(x, y, width, height, accent, rnd) {
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    const barWidth = width * (0.32 + rnd() * 0.62);
    const barHeight = height / 10;
    const yy = y + i * (height / 6);
    out += `<rect x="${f(x)}" y="${f(yy)}" width="${f(barWidth)}" height="${f(barHeight)}" rx="${f(barHeight / 2)}" fill="${accent}" fill-opacity="${f(0.16 + rnd() * 0.4)}"/>`;
    out += rule(x + barWidth + 10, yy + barHeight / 2, x + barWidth + 34, yy + barHeight / 2, accent, 0.5, 1.5);
  }
  return out;
}

function network(x, y, width, height, accent, rnd) {
  const nodes = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      nodes.push([x + (col * width) / 3, y + (row * height) / 2]);
    }
  }
  let out = '';
  nodes.forEach(([nx, ny], i) => {
    if (i % 4 !== 3) out += rule(nx, ny, nodes[i + 1][0], nodes[i + 1][1], accent, 0.3, 1.5);
    if (i < 8) out += rule(nx, ny, nodes[i + 4][0], nodes[i + 4][1], accent, 0.24, 1.5);
    if (i % 5 === 0 && i + 5 < nodes.length) {
      out += rule(nx, ny, nodes[i + 5][0], nodes[i + 5][1], accent, 0.16, 1, '6 8');
    }
  });
  nodes.forEach(([nx, ny], i) => {
    out += `<circle cx="${f(nx)}" cy="${f(ny)}" r="${i % 4 === 0 ? 9 : 5}" fill="${i % 4 === 0 ? accent : C.void}" stroke="${accent}" stroke-opacity="0.8" stroke-width="2"/>`;
  });
  return out;
}

function rays(cx, cy, accent, rnd, scale = 1) {
  let out = `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(112 * scale)}" fill="${accent}" fill-opacity="0.09" stroke="${accent}" stroke-opacity="0.55" stroke-width="2"/>`;
  for (let i = 0; i < 14; i += 1) {
    const angle = (i * Math.PI) / 7 + rnd() * 0.07;
    const near = 124 * scale;
    const far = (190 + rnd() * 70) * scale;
    out += rule(
      cx + Math.cos(angle) * near,
      cy + Math.sin(angle) * near,
      cx + Math.cos(angle) * far,
      cy + Math.sin(angle) * far,
      accent,
      0.38,
      2,
    );
  }
  return out;
}

function layers(x, y, width, height, accent) {
  let out = '';
  for (let i = 0; i < 5; i += 1) {
    const offset = i * 20;
    const yy = y + i * (height / 6);
    const h = height / 9;
    out += `<path d="M${f(x + offset)} ${f(yy)} H${f(x + width)} L${f(x + width - 46)} ${f(yy + h)} H${f(x + offset - 46)} Z" fill="${accent}" fill-opacity="${f(0.1 + i * 0.06)}" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.5"/>`;
  }
  return out;
}

function motif(kind, box, accent, rnd, scale = 1) {
  const [x, y, width, height] = box;
  switch (kind) {
    case 0:
      return rings(x + width / 2, y + height / 2, accent, rnd, scale);
    case 1:
      return bars(x, y, width, height, accent, rnd);
    case 2:
      return network(x, y, width, height, accent, rnd);
    case 3:
      return rays(x + width / 2, y + height / 2, accent, rnd, scale);
    default:
      return layers(x, y, width, height, accent);
  }
}

/* ---- the three compositions ---- */
function cover(study) {
  const { title, tagline, metrics, index } = study;
  const accent = accentFor[index % accentFor.length];
  const rnd = rng(hash(`${study.slug}:cover`));
  const kind = hash(study.slug) % 5;
  const titleSize = wrap(title, 30).length > 2 ? 54 : 64;
  let out = defs(false);
  out += motif(kind, [1000, 180, 500, 420], accent, rnd, 1.05);
  out += rule(96, 142, 1504, 142, C.chalk, 0.16);
  out += text(96, 106, `CASE STUDY  /  ${String(index + 1).padStart(2, '0')}`, {
    size: 18,
    fill: accent,
    spacing: 2.5,
  });
  out += text(1504, 106, 'MISBAH SAKIN  ·  PRODUCT MANAGER', {
    size: 16,
    fill: C.chalk,
    opacity: 0.55,
    spacing: 1.5,
    anchor: 'end',
  });
  wrap(title, 30).forEach((part, i) => {
    out += text(96, 280 + i * (titleSize + 12), part, {
      size: titleSize,
      fill: C.chalk,
      weight: 800,
      spacing: -1,
    });
  });
  const tagTop = 280 + wrap(title, 30).length * (titleSize + 12) + 14;
  wrap(tagline, 56).slice(0, 2).forEach((part, i) => {
    out += text(98, tagTop + i * 34, part, { size: 25, fill: C.chalk, opacity: 0.72 });
  });
  out += rule(96, 716, 1504, 716, C.chalk, 0.16);
  metrics.slice(0, 3).forEach((metric, i) => {
    const x = 96 + i * 470;
    out += text(x, 788, metric.value, { size: 48, fill: accent, weight: 800 });
    out += text(x, 822, metric.label.toUpperCase(), {
      size: 17,
      fill: C.chalk,
      opacity: 0.66,
      spacing: 1.2,
    });
    if (i < Math.min(metrics.length, 3) - 1) {
      out += rule(x + 410, 750, x + 410, 826, C.chalk, 0.14);
    }
  });
  out += text(1504, 860, String(index + 1).padStart(2, '0'), {
    size: 72,
    fill: C.chalk,
    opacity: 0.07,
    weight: 800,
    anchor: 'end',
  });
  return svgDoc(
    `${title} — cover art`,
    'Abstract geometric case-study artwork. Not a product screenshot.',
    out,
  );
}

function systemMap(study) {
  const { title, tagline, metrics, index } = study;
  const accent = accentFor[(index + 2) % accentFor.length];
  const rnd = rng(hash(`${study.slug}:01`));
  const kind = (hash(study.slug) + 1) % 5;
  let out = defs(false);
  out += motif(kind, [470, 300, 860, 350], accent, rnd, 1);
  out += text(96, 102, 'FIG. 01  /  SYSTEM MAP', { size: 18, fill: accent, spacing: 2.5 });
  out += text(96, 178, title, { size: 44, fill: C.chalk, weight: 800 });
  wrap(tagline, 92).slice(0, 2).forEach((part, i) => {
    out += text(98, 218 + i * 30, part, { size: 20, fill: C.chalk, opacity: 0.7 });
  });
  out += rule(96, 272, 1504, 272, C.chalk, 0.16);
  study.stack.forEach((chip, i) => {
    const x = 96 + i * 470;
    out += rule(x, 690, x + 28, 690, accent, 0.9, 3);
    out += text(x + 42, 697, chip.toUpperCase(), {
      size: 17,
      fill: C.chalk,
      opacity: 0.74,
      spacing: 1.2,
    });
  });
  out += rule(96, 748, 1504, 748, C.chalk, 0.16);
  out += text(96, 812, metrics[0].value, { size: 52, fill: accent, weight: 800 });
  out += text(96 + Math.max(180, metrics[0].value.length * 32), 812, metrics[0].label, {
    size: 22,
    fill: C.chalk,
    opacity: 0.7,
  });
  out += text(1504, 812, 'ABSTRACT ARTWORK  ·  NOT A SCREENSHOT', {
    size: 15,
    fill: C.chalk,
    opacity: 0.45,
    spacing: 1.2,
    anchor: 'end',
  });
  return svgDoc(
    `${title} — system map`,
    'Abstract diagram of the case-study scope. Not a product screenshot.',
    out,
  );
}

function outcome(study) {
  const { title, metrics, index } = study;
  const accent = index % 2 ? C.rust : C.amber;
  const rnd = rng(hash(`${study.slug}:02`));
  const kind = (hash(study.slug) + 2) % 5;
  let out = defs(true);
  out += motif(kind, [960, 280, 500, 360], accent, rnd, 0.95);
  out += text(96, 102, 'FIG. 02  /  OUTCOME', { size: 18, fill: C.rust, spacing: 2.5 });
  out += text(96, 178, title, { size: 44, fill: C.ink, weight: 800 });
  out += rule(96, 222, 1504, 222, C.ink, 0.16);
  out += text(96, 470, metrics[0].value, { size: 118, fill: C.rust, weight: 800, spacing: -2 });
  out += text(100, 520, metrics[0].label.toUpperCase(), {
    size: 20,
    fill: C.inkSoft,
    spacing: 1.6,
  });
  out += rule(96, 566, 760, 566, C.ink, 0.18);
  out += text(96, 638, metrics[1].value, { size: 66, fill: C.ink, weight: 800 });
  out += text(100, 678, metrics[1].label.toUpperCase(), {
    size: 18,
    fill: C.inkSoft,
    spacing: 1.4,
  });
  out += rule(96, 748, 1504, 748, C.ink, 0.16);
  out += text(96, 810, 'MISBAH SAKIN  ·  SELECTED WORK', {
    size: 16,
    fill: C.inkSoft,
    spacing: 1.5,
  });
  out += text(1504, 810, 'ABSTRACT ARTWORK  ·  NOT A SCREENSHOT', {
    size: 15,
    fill: C.inkSoft,
    opacity: 0.8,
    spacing: 1.2,
    anchor: 'end',
  });
  return svgDoc(
    `${title} — outcome study`,
    'Abstract metric composition for the case study. Not a product screenshot.',
    out,
  );
}

/* ---- write ---- */
for (const study of studies) {
  const dir = join(root, 'public', 'work', study.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'cover.svg'), cover(study), 'utf8');
  writeFileSync(join(dir, '01.svg'), systemMap(study), 'utf8');
  writeFileSync(join(dir, '02.svg'), outcome(study), 'utf8');
}
console.log(`Generated ${studies.length * 3} SVGs for ${studies.length} case studies.`);
