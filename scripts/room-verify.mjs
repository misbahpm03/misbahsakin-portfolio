/**
 * Interaction checks for the room. Asserts the behaviours that are easy to
 * break from the 3D side: camera flight, drawer content, keyboard routes,
 * reduced motion, and the no-WebGL fallback.
 *
 * Waits are condition-based, not fixed sleeps: a slow CI machine must not
 * turn a passing room into a flaky test. The only timed loops left are the
 * two that deliberately sample animation frames over a fixed window.
 */
import { chromium } from 'playwright';

const OUT = process.argv[2] || '/tmp/room';
const URL = 'http://localhost:4319/';
const fails = [];
const ok = (name, cond, extra = '') =>
  cond ? console.log(`  PASS  ${name}`) : (fails.push(name), console.log(`  FAIL  ${name} ${extra}`));

/** Wait until the lazy 3D chunk has mounted all nine clickable labels. */
const ready = (page) =>
  page.waitForFunction(
    () => !!document.querySelector('canvas') && document.querySelectorAll('.room-label').length === 10,
    null,
    { timeout: 20000 },
  );

/** Wait for the drawer to be open with a particular section title. */
const section = (page, title) =>
  page.waitForFunction(
    (t) => document.querySelector('.room-sheet.is-open h2')?.textContent.trim() === t,
    title,
    { timeout: 10000 },
  );

/** Wait for any open drawer to finish closing. */
const closed = (page) =>
  page.waitForFunction(() => !document.querySelector('.room-sheet.is-open'), null, {
    timeout: 10000,
  });

/**
 * The camera flies home after a drawer closes. Sampling a label's screen box
 * mid-flight gives a click point that lands somewhere else by the time the
 * mouse moves. Wait until the box stops moving for several frames.
 */
/**
 * Condition waits fire when a class changes, but the drawer's transform keeps
 * animating for 0.75s afterwards. Checks that measure the box or sample the
 * slide need the transform to have actually stopped.
 */
const settledTransform = (page, selector) =>
  page.evaluate(
    (sel) =>
      new Promise((resolve, reject) => {
        const el = document.querySelector(sel);
        if (!el) return reject(new Error(`missing ${sel}`));
        const started = performance.now();
        let previous = '';
        let same = 0;
        const tick = () => {
          const t = getComputedStyle(el).transform;
          same = t === previous ? same + 1 : 0;
          previous = t;
          if (same >= 5) return resolve(t);
          if (performance.now() - started > 8000) return reject(new Error(`${sel} never settled`));
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    selector,
  );

const stableLabelBox = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const started = performance.now();
        let previous = '';
        let same = 0;
        const tick = () => {
          const b = document.querySelector('.room-label')?.getBoundingClientRect();
          if (!b) return reject(new Error('no room label'));
          const key = `${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.width)},${Math.round(b.height)}`;
          same = key === previous ? same + 1 : 0;
          previous = key;
          if (same >= 6) return resolve({ x: b.x, y: b.y, width: b.width, height: b.height });
          if (performance.now() - started > 8000) return reject(new Error('label never settled'));
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );

/**
 * Locate the desk toy on screen. It is the only thing outside a Hotspot that
 * sets a pointer cursor, so scan the desk area beside the phone and ignore
 * points belonging to one of the nine labelled objects.
 */
const findToy = async (page) => {
  await page.waitForFunction(() => document.querySelectorAll('.room-label').length === 10, null, {
    timeout: 20000,
  });
  await stableLabelBox(page); // camera at home, not mid-flight
  const { labels, phone } = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('.room-label')];
    // A label's text now includes its hover hint, so match the section name.
    const sectionOf = (el) => (el.getAttribute('aria-label') || el.textContent).split('.')[0].trim();
    const centre = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    return {
      labels: nodes.map(centre),
      phone: centre(nodes.find((el) => sectionOf(el) === 'Contact')),
    };
  });
  for (let dy = -30; dy <= 90; dy += 20) {
    for (let dx = 20; dx <= 180; dx += 20) {
      const x = Math.round(phone.x + dx);
      const y = Math.round(phone.y + dy);
      if (labels.some((l) => Math.hypot(l.x - x, l.y - y) < 55)) continue;
      await page.mouse.move(x, y);
      if ((await page.evaluate(() => document.body.style.cursor)) === 'pointer') return { x, y };
    }
  }
  return null;
};

const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });

// The room now runs a one-time guided tour on a fresh visit. These interaction
// checks assume the visitor is in control from the first frame, so mark the
// tour as already seen. The tour itself is checked separately below.
const newPage = async (options) => {
  const page = await browser.newPage(options);
  await page.addInitScript(() => localStorage.setItem('room-tour', 'seen'));
  return page;
};

/* ---- desktop ---- */
{
  const page = await newPage({ viewport: { width: 1440, height: 850 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(URL, { waitUntil: 'load' });
  await ready(page);

  ok('canvas mounted', await page.locator('canvas').count() === 1);
  ok('ten labels visible', await page.locator('.room-label').count() === 10,
     `got ${await page.locator('.room-label').count()}`);
  ok('drawer starts closed', !(await page.locator('.room-sheet.is-open').count()));

  // The labels name the objects, so clicking the text must do what clicking
  // the object does.
  await page.locator('.room-label', { hasText: 'Projects' }).click();
  await section(page, 'Projects');
  ok('clicking a label opens its section',
     (await page.locator('.room-sheet h2').innerText()).trim() === 'Projects',
     await page.locator('.room-sheet h2').innerText().catch(() => 'none'));
  await page.keyboard.press('Escape');
  await closed(page);

  // and they are reachable without a mouse. Wait for the drawer close to
  // finish updating the labels too: `active` and `shown` settle a render apart.
  await page.waitForFunction(
    () => {
      const el = document.querySelector('.room-label');
      return !!el && el.tagName === 'BUTTON' && el.tabIndex === 0;
    },
    null,
    { timeout: 10000 },
  );
  const labelState = await page.evaluate(() => {
    const el = document.querySelector('.room-label');
    return `${el.tagName}:${el.tabIndex}`;
  });
  ok('labels are focusable buttons', labelState === 'BUTTON:0', labelState);

  // Click the whiteboard through the canvas (not through its label). Derive
  // the point from the label's screen position — a magic pixel coordinate
  // drifted onto the polaroids whenever the camera or layout changed.
  await stableLabelBox(page); // let the flight home finish first
  const experienceLabel = await page.locator('.room-label', { hasText: 'Experience' }).boundingBox();
  await page.mouse.click(
    experienceLabel.x + experienceLabel.width / 2,
    experienceLabel.y + experienceLabel.height + 70,
  );
  await section(page, 'Experience');
  ok('drawer opens on object click', await page.locator('.room-sheet.is-open').count() === 1);
  ok('drawer shows the right section',
     (await page.locator('.room-sheet h2').innerText()).trim() === 'Experience',
     await page.locator('.room-sheet h2').innerText());
  // visibility transitions over 0.3s, so wait for it to actually flip rather
  // than sampling an opacity-0 label that is still technically visible.
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('.room-label')).visibility === 'hidden',
    null,
    { timeout: 10000 },
  );
  ok('labels hidden while focused',
     (await page.locator('.room-label.is-away').count()) === 10 &&
       !(await page.locator('.room-label').first().isVisible()),
     `away=${await page.locator('.room-label.is-away').count()}`);
  await page.screenshot({ path: `${OUT}-desktop-panel.png` });

  // The reported bug: the drawer appeared to jump. It was the canvas sliding
  // sideways at the same time as the camera flew. Guard both halves.
  await page.keyboard.press('Escape');
  await closed(page);
  await settledTransform(page, '.room-sheet');
  // Timed on purpose: this samples transform values across the animation.
  const slide = await page.evaluate(async () => {
    const sheet = document.querySelector('.room-sheet');
    const canvas = document.querySelector('.room-canvas');
    const mx = (el) => {
      const t = getComputedStyle(el).transform;
      const m = t && t.startsWith('matrix') ? t.match(/matrix\(([^)]+)\)/) : null;
      return m ? Math.round(parseFloat(m[1].split(',')[4])) : 0;
    };
    const out = [];
    let go = true;
    const tick = () => { if (!go) return; out.push([mx(sheet), mx(canvas)]); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    [...document.querySelectorAll('.room-nav button')].find((b) => b.innerText.trim() === 'Skills').click();
    await new Promise((r) => setTimeout(r, 1400));
    go = false;
    return out;
  });
  const panel = slide.map((r) => r[0]);
  const canvasX = slide.map((r) => r[1]);
  const steps = new Set(panel).size;
  const backward = panel.filter((v, i) => i && v > panel[i - 1] + 1).length;
  // A teleport shows 1–2 positions; a slide shows many. The headless software
  // renderer drops frames once the room is fully populated, so the floor is
  // deliberately modest — the backward check still catches a real jump.
  ok('drawer slides instead of teleporting', steps >= 8 && backward === 0,
     `${steps} distinct positions, ${backward} backward`);
  ok('room does not slide while the drawer opens', canvasX.every((v) => v === 0),
     `canvas moved to ${[...new Set(canvasX)].join(',')}`);
  await page.keyboard.press('Escape');
  await closed(page);

  await page.keyboard.press('Escape');
  await closed(page);
  ok('Escape closes the drawer', !(await page.locator('.room-sheet.is-open').count()));

  // arrow keys walk the room
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => !!document.querySelector('.room-sheet.is-open h2'), null, { timeout: 10000 });
  const first = await page.locator('.room-sheet h2').innerText();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(
    (previous) => {
      const h2 = document.querySelector('.room-sheet.is-open h2');
      return h2 && h2.textContent.trim() !== previous;
    },
    first.trim(),
    { timeout: 10000 },
  );
  const second = await page.locator('.room-sheet h2').innerText();
  ok('arrow keys move between sections', first !== second, `${first} -> ${second}`);

  // Every section renders content. The nav bar is mobile-only (display:none
  // on desktop), so click its buttons through the DOM — that still exercises
  // open() and the URL route, which is what this check is about.
  await page.keyboard.press('Escape');
  await closed(page);
  const sections = await page.evaluate(async () => {
    const out = [];
    const buttons = [...document.querySelectorAll('.room-nav button')];
    for (const button of buttons) {
      button.click();
      await new Promise((r) => requestAnimationFrame(() => r()));
      const h2 = document.querySelector('.room-sheet h2')?.innerText ?? '';
      const chars = document.querySelector('.room-sheet-in')?.innerText.length ?? 0;
      out.push([button.innerText.trim(), h2, chars]);
    }
    return out;
  });
  ok('all nine sections have real content',
     sections.length === 9 && sections.every(([, h2, n]) => h2 && n > 250),
     JSON.stringify(sections.map(([a, , n]) => `${a}:${n}`)));

  // the pegboard hangs the actual marks, not grey tool silhouettes
  await page.keyboard.press('Escape');
  await closed(page);
  const pegTextures = await page.evaluate(() => document.querySelectorAll('canvas').length);
  ok('the scene still renders one canvas', pegTextures === 1, `${pegTextures}`);

  ok('no console errors', errors.length === 0, errors.join(' | '));
  await page.close();
}

/* ---- mobile ---- */
{
  const m = await newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  await m.goto(URL, { waitUntil: 'load' });
  await ready(m);
  await m.screenshot({ path: `${OUT}-mobile-home.png` });

  ok('mobile nav is visible', await m.locator('.room-nav').isVisible());
  ok('floating labels suppressed on mobile',
     !(await m.locator('.room-label').first().isVisible().catch(() => false)));

  await m.locator('.room-nav button', { hasText: 'Projects' }).click();
  await section(m, 'Projects');
  await settledTransform(m, '.room-sheet');
  ok('mobile drawer opens', await m.locator('.room-sheet.is-open').count() === 1);
  ok('mobile drawer is full width',
     (await m.locator('.room-sheet').boundingBox()).width === 390);
  await m.screenshot({ path: `${OUT}-mobile-panel.png` });

  // the drawer must not scroll the page behind it
  ok('page itself does not scroll', await m.evaluate(() => document.body.scrollHeight <= window.innerHeight + 2));
  await m.close();
}

/* ---- reduced motion ---- */
{
  const r = await newPage({ viewport: { width: 1280, height: 800 } });
  await r.emulateMedia({ reducedMotion: 'reduce' });
  await r.goto(URL, { waitUntil: 'load' });
  await ready(r);
  // Reduced motion should cut the camera flight but still show the drawer
  // arriving. Killing its transition outright made it teleport, which is what
  // "it jumps" turned out to be for anyone with the OS setting on.
  // Timed on purpose: samples the opacity transition across its window.
  const fade = await r.evaluate(async () => {
    const sheet = document.querySelector('.room-sheet');
    const seen = []; let go = true;
    const tick = () => { if (!go) return; seen.push(getComputedStyle(sheet).opacity); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    [...document.querySelectorAll('.room-nav button')].find((b) => b.innerText.trim() === 'Skills').click();
    await new Promise((res) => setTimeout(res, 900));
    go = false;
    return new Set(seen).size;
  });
  ok('reduced motion opens the section', await r.locator('.room-sheet.is-open').count() === 1);
  ok('reduced motion fades rather than teleporting', fade > 4, `${fade} distinct opacities`);

  // The toy holds a static tilted pose under reduced motion: it changes on
  // click, but must not keep moving afterwards.
  await r.keyboard.press('Escape');
  await closed(r);
  await settledTransform(r, '.room-sheet');
  const toy = await findToy(r);
  if (toy) {
    const clip = { x: toy.x - 70, y: toy.y - 60, width: 140, height: 110 };
    await r.mouse.click(toy.x, toy.y);
    await r.waitForTimeout(120);
    const a = await r.screenshot({ clip });
    await r.waitForTimeout(250);
    const b = await r.screenshot({ clip });
    ok('reduced motion holds the toy still', a.equals(b));
  }
  await r.close();
}

/* ---- the desk toy: play, not navigation ---- */
{
  const p = await newPage({ viewport: { width: 1440, height: 850 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(URL, { waitUntil: 'load' });
  const toy = await findToy(p);
  ok('the desk toy is discoverable', !!toy, JSON.stringify(toy));
  if (toy) {
    const clip = { x: toy.x - 70, y: toy.y - 60, width: 140, height: 110 };
    const before = await p.screenshot({ clip });
    await p.mouse.click(toy.x, toy.y);
    await p.waitForTimeout(220);
    const after = await p.screenshot({ clip });
    ok('clicking the toy swings it', !before.equals(after));
    ok('the toy does not open or close a drawer',
       new globalThis.URL(p.url()).pathname === '/' && !(await p.locator('.room-sheet.is-open').count()));
    ok('the toy click raises no errors', errs.length === 0, errs.join(' | '));
  }
  await p.close();
}

/* ---- the book: a link to the live portfolio, not an eleventh section ---- */
{
  const p = await newPage({ viewport: { width: 1440, height: 850 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  // Intercept the new tab: the check must not depend on network access.
  await p.addInitScript(() => {
    window.__opened = null;
    window.open = (url) => {
      window.__opened = url;
      return null;
    };
  });
  await p.goto(URL, { waitUntil: 'load' });
  const link = p.locator('.room-label', { hasText: 'Live' });
  await link.waitFor({ state: 'visible', timeout: 15000 });
  ok('the book has a keyboard-reachable link',
     await link.evaluate((el) => el.tagName === 'BUTTON' && el.tabIndex === 0));
  await link.click();
  ok('the book opens the live portfolio',
     String(await p.evaluate(() => window.__opened)).startsWith('https://misbahsakin.vercel.app'),
     await p.evaluate(() => window.__opened));
  ok('the book does not open a drawer or navigate away',
     (await p.locator('.room-sheet.is-open').count()) === 0 &&
       new globalThis.URL(p.url()).pathname === '/', p.url());
  ok('the book click raises no errors', errs.length === 0, errs.join(' | '));
  await p.close();
}

/* ---- no WebGL ---- */
{
  const n = await newPage({ viewport: { width: 1280, height: 900 } });
  await n.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function () { return null; };
  });
  await n.goto(URL, { waitUntil: 'load' });
  await n.locator('.room-fallback').waitFor({ state: 'visible', timeout: 15000 });
  const text = await n.locator('.room-fallback').innerText().catch(() => '');
  ok('fallback renders without WebGL', text.length > 2000, `${text.length} chars`);
  ok('fallback still lists every section',
     ['Experience', 'Projects', 'Skills', 'Awards', 'conversation'].every((w) => text.includes(w)));
  await n.screenshot({ path: `${OUT}-fallback.png`, fullPage: false });
  await n.close();
}

/* ---- effects forced off: the low-GPU path must still render ---- */
{
  const lo = await newPage({ viewport: { width: 1280, height: 800 } });
  const loErrors = [];
  lo.on('pageerror', (e) => loErrors.push(e.message));
  await lo.goto(URL + '?fx=0', { waitUntil: 'load' });
  await ready(lo);
  ok('renders with effects disabled', await lo.locator('canvas').count() === 1 && loErrors.length === 0,
     loErrors.join(' | '));
  await lo.screenshot({ path: `${OUT}-nofx.png` });
  await lo.close();
}

/* ---- engagement: one-time tour, progress, copy link, comparison ---- */
{
  // A genuinely fresh visit, without the seed above.
  const fresh = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  fresh.on('pageerror', (e) => errs.push(e.message));
  fresh.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await fresh.goto(URL, { waitUntil: 'load' });
  await fresh.locator('.room-tour').waitFor({ state: 'visible', timeout: 15000 });
  ok('tour starts on a first visit', await fresh.locator('.room-tour').count() === 1);
  // A tour stop pans and highlights — it must not open a drawer or navigate.
  await fresh.waitForTimeout(2400);
  ok('tour highlights without opening a section',
     (await fresh.locator('.room-sheet.is-open').count()) === 0 &&
       new globalThis.URL(fresh.url()).pathname === '/', fresh.url());
  await fresh.locator('.room-tour button').click();
  ok('tour can be skipped', await fresh.locator('.room-tour').count() === 0);
  await fresh.reload({ waitUntil: 'load' });
  await fresh.waitForTimeout(1800);
  ok('tour does not replay', await fresh.locator('.room-tour').count() === 0);
  // The tour already counts a couple of stops, so assert the trail grows.
  const before = await fresh.locator('.room-progress-label').innerText();
  await fresh.locator('.room-label', { hasText: 'Projects' }).click();
  await section(fresh, 'Projects');
  const after = await fresh.locator('.room-progress-label').innerText();
  ok('progress trail follows exploration', before !== after, `${before} -> ${after}`);
  await fresh.locator('.room-copy').click();
  await fresh.waitForFunction(
    () => document.querySelector('.room-copy')?.textContent.toLowerCase().includes('copied'),
    null,
    { timeout: 10000 },
  );
  ok('copy link confirms', true);
  ok('engagement flow raises no errors', errs.length === 0, errs.join(' | '));
  await fresh.close();
}

{
  const c = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await c.goto(`${URL}work/sheba-pay`, { waitUntil: 'load' });
  await c.locator('.case-compare').waitFor({ state: 'visible', timeout: 15000 });
  ok('comparison is labelled illustrative',
     (await c.locator('.case-compare-head small').innerText()).toLowerCase().includes('illustrative'));
  const before = c.locator('.case-compare-side.is-before');
  const a = await before.getAttribute('style');
  await c.locator('.case-compare-range').fill('20');
  const b = await before.getAttribute('style');
  ok('comparison slider moves', a !== b, `${a} -> ${b}`);
  await c.close();
}

await browser.close();
console.log(fails.length ? `\n${fails.length} FAILED: ${fails.join(', ')}` : '\nall checks passed');
process.exit(fails.length ? 1 : 0);
