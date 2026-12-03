import * as React from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Panel, Blocks } from './Panel';
import { Brief } from './Brief';
import { BY_SLUG, NAV_LABEL, PROFILE, SECTIONS, SECTION_ORDER, type SectionId } from './content';
import './room.css';

const Room = React.lazy(() => import('./Room').then((m) => ({ default: m.Room })));

export type Theme = 'night' | 'day';
const THEME_KEY = 'room-theme';

/**
 * Day or night. First visits open in day; an explicit choice is remembered.
 * index.html applies the same rule before first paint so nobody sees a flash
 * of the wrong background.
 */
export function useTheme() {
  const [theme, setTheme] = React.useState<Theme>(() => {
    if (typeof window === 'undefined') return 'night';
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'day' || saved === 'night') return saved;
    } catch {
      /* storage blocked: fall through to the default */
    }
    return 'day';
  });
  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'day' ? '#E9E4DA' : '#080D10');
  }, [theme]);
  const toggle = React.useCallback(() => {
    setTheme((t) => {
      const next = t === 'day' ? 'night' : 'day';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* the choice just will not survive a reload */
      }
      return next;
    });
  }, []);
  return [theme, toggle] as const;
}

/**
 * The name stays fixed so the pressed state is what tells you the mode:
 * "Dark mode, not pressed" in day, "Dark mode, pressed" at night.
 */
function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const day = theme === 'day';
  return (
    <button
      type="button"
      className="room-act room-theme"
      onClick={onToggle}
      aria-label="Dark mode"
      aria-pressed={!day}
      title="Toggle dark mode"
    >
      {day ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </svg>
      )}
    </button>
  );
}

/**
 * The three things a recruiter came for, always one click away: the CV as a
 * page, the résumé, and a way to get in touch. Plus the light switch.
 */
export function HeaderActions({
  theme,
  onToggle,
  onContact,
  inRoom,
}: {
  theme: Theme;
  onToggle: () => void;
  onContact: () => void;
  inRoom: boolean;
}) {
  return (
    <div className="room-actions">
      {inRoom ? (
        <Link className="room-act" to="/cv">
          Quick read
        </Link>
      ) : (
        <Link className="room-act" to="/">
          ← The room
        </Link>
      )}
      <a className="room-act" href={PROFILE.resume} target="_blank" rel="noopener noreferrer">
        Résumé
      </a>
      <button type="button" className="room-act room-act-primary" onClick={onContact}>
        Contact
      </button>
      <ThemeToggle theme={theme} onToggle={onToggle} />
    </div>
  );
}

function Identity() {
  return (
    <div className="room-id">
      <h1>{PROFILE.name}</h1>
      <p>
        {PROFILE.role} · B2B SaaS &amp; Fintech · Dhaka
      </p>
      <span className="room-status">
        <i aria-hidden="true" /> Open to product roles
      </span>
    </div>
  );
}

function usePrefersReducedMotion() {
  // Read the preference synchronously: starting at false and flipping in an
  // effect let one frame of motion through before the setting was honoured.
  const [reduced, setReduced] = React.useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduced(mq.matches);
    apply();
    // Safari < 14 only has the deprecated addListener/removeListener pair.
    if (mq.addEventListener) {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
    mq.addListener(apply);
    return () => mq.removeListener(apply);
  }, []);
  return reduced;
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    const supported = !!(window.WebGLRenderingContext && gl);
    // Browsers cap live WebGL contexts (~16) and the room immediately creates
    // another one. Drop the probe's context so the real canvas never hits the
    // limit (or has the oldest context, ours, silently stolen from it).
    (gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
    return supported;
  } catch {
    return false;
  }
}

/**
 * Every section as plain readable prose. One source, three uses: the no-WebGL
 * fallback, what gets pre-rendered into the HTML for crawlers and link
 * previews, and what fills the screen while the 3D chunk downloads — so a slow
 * connection gets the CV to read instead of the word "loading".
 */
export function SeoBody({ plain = false, onBrief }: { plain?: boolean; onBrief?: () => void }) {
  return (
    <div className="room-fallback-in">
      <header className="room-fallback-head">
        <h1>{PROFILE.name}</h1>
        <p>
          {PROFILE.role} · {PROFILE.place}
        </p>
      </header>
      {SECTION_ORDER.map((id) => (
        <section key={id} id={SECTIONS[id].slug}>
          <p className="room-eyebrow">{NAV_LABEL[id]}</p>
          <h2>{SECTIONS[id].title}</h2>
          <Blocks blocks={SECTIONS[id].blocks} plain={plain} onBrief={onBrief} />
        </section>
      ))}
    </div>
  );
}

/**
 * What you see while the 3D chunk downloads. Deliberately the room's own
 * background and header rather than the flat CV: showing a whole different
 * page for a moment and then replacing it is what read as a glitch on reload.
 */
function RoomLoading() {
  return (
    <div className="room-boot" aria-live="polite">
      <span className="room-boot-lamp" />
      <span className="room-boot-text">Lighting the room</span>
    </div>
  );
}

/**
 * Same content, no canvas: readable on anything, and what crawlers get.
 *
 * The optional brief props let the app open the dialog over the flat page too
 * (notably for /message on a device without WebGL). The pre-render passes only
 * `plain`, so its HTML stays exactly the readable CV with no hidden form.
 */
export function FlatFallback({
  plain = false,
  briefOpen = false,
  onBrief,
  onCloseBrief,
}: {
  plain?: boolean;
  briefOpen?: boolean;
  onBrief?: () => void;
  onCloseBrief?: () => void;
}) {
  return (
    <div className="room-root">
      <div className="room-fallback">
        <SeoBody plain={plain} onBrief={onBrief} />
      </div>
      {onCloseBrief && <Brief open={briefOpen} onClose={onCloseBrief} />}
    </div>
  );
}

/**
 * /cv — the whole CV as one scrolling page, for anyone who wants the
 * thirty-second read rather than the walk. Same content source as the room.
 */
export function QuickRead() {
  const [theme, toggleTheme] = useTheme();
  const [briefOpen, setBriefOpen] = React.useState(false);
  React.useEffect(() => {
    document.title = `CV — ${PROFILE.name}`;
  }, []);
  return (
    <div className="room-root" data-theme={theme}>
      <div className="room-fallback room-cv">
        <div className="room-cv-bar">
          <HeaderActions
            theme={theme}
            onToggle={toggleTheme}
            onContact={() => setBriefOpen(true)}
            inRoom={false}
          />
        </div>
        <SeoBody onBrief={() => setBriefOpen(true)} />
      </div>
      <Brief open={briefOpen} onClose={() => setBriefOpen(false)} />
    </div>
  );
}

const VISITED_KEY = 'room-visited';
const TOUR_KEY = 'room-tour';

function readVisited(): SectionId[] {
  try {
    const raw = localStorage.getItem(VISITED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => id in SECTIONS) : [];
  } catch {
    return [];
  }
}

export default function RoomPortfolio() {
  // The URL is the source of truth for which section is open. Keeping it in
  // component state as well would mean two things to hold in sync, and the
  // browser Back button would drift out of step with the drawer.
  const { section: slug } = useParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const active: SectionId | null = (slug && BY_SLUG[slug]) || null;

  const [touched, setTouched] = React.useState(false);
  // /message is a real URL that opens the dialog, so the form stays linkable.
  const [briefOpen, setBriefOpen] = React.useState(pathname === '/message');
  const reducedMotion = usePrefersReducedMotion();
  const [theme, toggleTheme] = useTheme();
  // The drawer keeps showing the last section while it slides away, instead
  // of emptying the moment the URL changes.
  const lastActive = React.useRef<SectionId | null>(null);
  if (active) lastActive.current = active;
  const [webgl, setWebgl] = React.useState<boolean | null>(null);
  const lastTrigger = React.useRef<HTMLElement | null>(null);
  const root = React.useRef<HTMLDivElement>(null);

  // Visited sections light up a small trail in the header. It is a nudge to
  // explore, not a score: nothing is hidden and there is no reward beyond it.
  const [visited, setVisited] = React.useState<SectionId[]>(() =>
    typeof window === 'undefined' ? [] : readVisited(),
  );
  React.useEffect(() => {
    try {
      localStorage.setItem(VISITED_KEY, JSON.stringify(visited));
    } catch {
      /* a blocked store just means the trail resets next time */
    }
  }, [visited]);

  // A one-time guided tour, started shortly after a first visit to the room.
  const [tourStep, setTourStep] = React.useState<number | null>(null);
  // Which object the tour is looking at. Deliberately separate from `active`:
  // a tour stop highlights and pans, but never opens a drawer or changes URL.
  const [tourFocus, setTourFocus] = React.useState<SectionId | null>(null);
  const tourTimer = React.useRef<number | null>(null);
  const stopTour = React.useCallback(() => {
    if (tourTimer.current !== null) {
      window.clearTimeout(tourTimer.current);
      tourTimer.current = null;
    }
    setTourStep(null);
    setTourFocus(null);
    try {
      localStorage.setItem(TOUR_KEY, 'seen');
    } catch {
      /* no store: the tour simply may run again */
    }
  }, []);

  React.useEffect(() => {
    if (webgl !== true || active || briefOpen || pathname !== '/') return;
    let seen = false;
    try {
      seen = localStorage.getItem(TOUR_KEY) === 'seen';
    } catch {
      seen = false;
    }
    if (seen) return;
    const timer = window.setTimeout(() => setTourStep(0), 800);
    return () => window.clearTimeout(timer);
  }, [webgl, active, briefOpen, pathname]);

  React.useEffect(() => {
    if (tourStep === null) return;
    if (tourStep >= SECTION_ORDER.length) {
      stopTour();
      return;
    }
    const id = SECTION_ORDER[tourStep];
    setVisited((current) => (current.includes(id) ? current : [...current, id]));
    setTourFocus(id);
    tourTimer.current = window.setTimeout(
      () => setTourStep((step) => (step === null ? null : step + 1)),
      2000,
    );
    return () => {
      if (tourTimer.current !== null) window.clearTimeout(tourTimer.current);
    };
  }, [tourStep, stopTour]);

  React.useEffect(() => setWebgl(hasWebGL()), []);

  // /nonsense should land in the room, not on a blank URL that means nothing.
  React.useEffect(() => {
    if (slug && !BY_SLUG[slug]) navigate('/', { replace: true });
  }, [slug, navigate]);

  // The URL still wins: leaving /message (including via browser Back) closes
  // the dialog, so a closed form is never left with a URL that names it.
  React.useEffect(() => {
    setBriefOpen(pathname === '/message');
  }, [pathname]);

  const closeBrief = React.useCallback(() => {
    setBriefOpen(false);
    // Arriving straight at /message leaves nowhere to go back to, so put the
    // visitor in the contact drawer rather than on a URL still naming a form
    // that is no longer open.
    if (pathname === '/message') navigate('/contact', { replace: true });
  }, [pathname, navigate]);

  // Each section is its own page as far as a browser tab or a shared link is
  // concerned, so the title has to follow.
  React.useEffect(() => {
    document.title = active
      ? `${SECTIONS[active].title} — ${PROFILE.name}`
      : `${PROFILE.name} — ${PROFILE.role}`;
  }, [active]);

  // `active` decides what the drawer holds and where the camera flies; `shown`
  // drives the slide. Splitting them lets the panel's DOM — up to 40 chips for
  // Skills — be built in one frame and animated from the next, instead of the
  // insert stalling the first frame of the transition.
  const [shown, setShown] = React.useState(false);

  // One modal at a time. When the brief opens (from the header, the drawer or
  // /message itself) the drawer is hidden even if its slide-out is mid-frame,
  // so two aria-modal dialogs are never exposed together.
  const panelOpen = shown && !briefOpen;

  const open = React.useCallback(
    (id: SectionId) => {
      stopTour(); // any deliberate choice ends the guided tour
      setTouched(true);
      setVisited((current) => (current.includes(id) ? current : [...current, id]));
      navigate('/' + SECTIONS[id].slug);
    },
    [navigate, stopTour],
  );

  React.useEffect(() => {
    if (!active) {
      setShown(false);
      return;
    }
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const close = React.useCallback(() => {
    stopTour();
    navigate('/');
    // Never leave focus inside the closed drawer: it is aria-hidden, and a
    // stranded focus swallows the arrow keys that walk the room.
    (lastTrigger.current ?? root.current)?.focus();
    lastTrigger.current = null;
  }, [navigate, stopTour]);

  // Arrow keys walk the room; Escape leaves whatever you are looking at.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      // The brief is a modal: arrows belong to its fields, never to the camera.
      if (briefOpen) return;
      // Only text entry needs left/right; the open drawer does not, so arrows
      // keep walking the room while you read it.
      const target = e.target as HTMLElement;
      if (target?.closest('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      const at = active ? SECTION_ORDER.indexOf(active) : -1;
      const step = e.key === 'ArrowRight' ? 1 : -1;
      const next = (at + step + SECTION_ORDER.length) % SECTION_ORDER.length;
      open(SECTION_ORDER[next]);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, open, briefOpen]);

  // null = still probing, so hold the room's background rather than swapping
  // in a different-looking page for a frame. false = no WebGL, show the CV.
  if (webgl === null) return <div className="room-root"><RoomLoading /></div>;
  if (!webgl)
    return (
      <FlatFallback
        onBrief={() => setBriefOpen(true)}
        briefOpen={briefOpen}
        onCloseBrief={closeBrief}
      />
    );

  const shownId = lastActive.current;
  const at = shownId ? SECTION_ORDER.indexOf(shownId) : -1;
  const prevId = at >= 0 ? SECTION_ORDER[(at - 1 + SECTION_ORDER.length) % SECTION_ORDER.length] : null;
  const nextId = at >= 0 ? SECTION_ORDER[(at + 1) % SECTION_ORDER.length] : null;

  return (
    <div className="room-root" ref={root} tabIndex={-1} data-theme={theme}>
      <div className="room-canvas">
        <React.Suspense fallback={<RoomLoading />}>
          <Room
            active={active}
            tourFocus={tourFocus}
            onOpen={open}
            onDismiss={close}
            reducedMotion={reducedMotion}
            theme={theme}
          />
        </React.Suspense>
      </div>

      <header className={`room-header${active ? ' is-focused' : ''}`}>
        <Identity />
        <HeaderActions
          theme={theme}
          onToggle={toggleTheme}
          onContact={() => {
            stopTour();
            setBriefOpen(true);
          }}
          inRoom
        />
      </header>

      <div className="room-progress" aria-live="polite">
        <span className="room-progress-label">
          {visited.length === SECTION_ORDER.length
            ? 'You’ve seen the whole room'
            : `${visited.length} / ${SECTION_ORDER.length} explored`}
        </span>
        <span className="room-progress-dots" aria-hidden="true">
          {SECTION_ORDER.map((id) => (
            <i key={id} className={visited.includes(id) ? 'is-on' : undefined} />
          ))}
        </span>
        {visited.length === SECTION_ORDER.length && (
          <button className="room-progress-go" onClick={() => open('phone')}>
            Say hello →
          </button>
        )}
      </div>

      {tourStep !== null && (
        <div className="room-tour" role="status">
          <span>
            Now looking at: {tourFocus ? SECTIONS[tourFocus].title : 'the room'} ·{' '}
            {Math.min(tourStep + 1, SECTION_ORDER.length)} / {SECTION_ORDER.length}
          </span>
          <button onClick={stopTour}>Skip tour</button>
        </div>
      )}

      <p className={`room-cue${touched ? ' is-hidden' : ''}`}>
        Drag to look around · click any object · ← → to walk through
      </p>

      {active && (
        <button className="room-reset" onClick={close}>
          Step back
        </button>
      )}

      <nav className="room-nav" aria-label="Sections">
        {SECTION_ORDER.map((id) => (
          <button
            key={id}
            className={active === id ? 'is-active' : undefined}
            aria-current={active === id ? 'page' : undefined}
            onClick={(e) => {
              lastTrigger.current = e.currentTarget;
              open(id);
            }}
          >
            {NAV_LABEL[id]}
          </button>
        ))}
      </nav>

      <div
        className={`room-scrim${panelOpen ? ' is-open' : ''}`}
        onClick={close}
        aria-hidden="true"
      />
      <Panel
        section={shownId ? SECTIONS[shownId] : null}
        open={panelOpen}
        onClose={close}
        // Going through /message closes the drawer (active becomes null) and
        // makes the brief the only modal. Back returns to the section you were
        // reading, with the sync effect closing the form.
        onBrief={() => navigate('/message')}
        prev={prevId ? { label: NAV_LABEL[prevId], go: () => open(prevId) } : undefined}
        next={nextId ? { label: NAV_LABEL[nextId], go: () => open(nextId) } : undefined}
      />
      <Brief open={briefOpen} onClose={closeBrief} />
    </div>
  );
}
