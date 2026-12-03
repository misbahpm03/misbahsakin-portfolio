import * as React from 'react';
import { Link } from 'react-router-dom';
import { TOOL_NOTES, type Block, type Section } from './content';
import { LOGOS } from './logos';

/**
 * A tool chip. Brands with a mark get it; skills and the brands that asked to
 * be removed from simple-icons stay text-only, which is why the row is a mix.
 */
function Chip({ label, plain = false }: { label: string; plain?: boolean }) {
  // The marks are aria-hidden, so they say nothing to a crawler while roughly
  // doubling the size of every pre-rendered page. Text-only on that path.
  const logo = plain ? undefined : LOGOS[label];
  const note = plain ? undefined : TOOL_NOTES[label];
  return (
    <span className={`room-chip${logo ? ' has-logo' : ''}`} title={note}>
      {logo && (
        <svg className="room-chip-logo" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={logo.path} fill={`#${logo.hex}`} />
        </svg>
      )}
      {label}
      {note && <span className="chip-note" aria-hidden="true">{note}</span>}
    </span>
  );
}

/** Makes the section's own URL easy to share, without leaving the room. */
function CopyLink({ slug, tabIndex }: { slug: string; tabIndex?: number }) {
  const [done, setDone] = React.useState(false);
  const copy = async () => {
    const url = `${window.location.origin}/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    setDone(true);
    window.setTimeout(() => setDone(false), 1800);
  };
  return (
    <button className="room-copy" type="button" onClick={copy} tabIndex={tabIndex}>
      {done ? 'Link copied' : 'Copy link to this section'}
    </button>
  );
}

/**
 * Renders one content block. Shared by the drawer, the no-WebGL fallback and
 * the build-time pre-render.
 *
 * `plain` swaps react-router <Link> for a bare <a>. The pre-render has no
 * router, and giving it a MemoryRouter just to satisfy Link produced a
 * useLayoutEffect-on-the-server warning for markup that is never hydrated.
 * A full page load is the right behaviour there anyway.
 */
export function Blocks({
  blocks,
  plain = false,
  onBrief,
  tabIndex,
}: {
  blocks: Block[];
  plain?: boolean;
  /** absent in the pre-render and the no-JS fallback, where a link is right */
  onBrief?: () => void;
  /** -1 while the drawer is closed, so its links leave the tab order too */
  tabIndex?: number;
}) {
  const stats = blocks.filter((b): b is Extract<Block, { kind: 'stat' }> => b.kind === 'stat');
  const rest = blocks.filter((b) => b.kind !== 'stat');

  return (
    <>
      {rest.map((b, i) => {
        if (b.kind === 'lede') return <p className="room-lede" key={i}>{b.text}</p>;

        if (b.kind === 'tags')
          return (
            <div className="room-entry" key={i}>
              <h3>{b.title}</h3>
              <div className="room-chips">
                {b.tags.map((t) => (
                  <Chip label={t} plain={plain} key={t} />
                ))}
              </div>
            </div>
          );

        if (b.kind === 'brief') {
          // With no handler (pre-render, no-WebGL page) fall back to the route,
          // so the form is still reachable without JavaScript.
          if (!onBrief)
            return (
              <a className="room-reach" href="/message" key={i} tabIndex={tabIndex}>
                {b.value}
                <small>{b.label}</small>
              </a>
            );
          return (
            <button className="room-reach" onClick={onBrief} key={i} tabIndex={tabIndex}>
              {b.value}
              <small>{b.label}</small>
            </button>
          );
        }

        if (b.kind === 'link') {
          const internal = b.href.startsWith('/');
          const inner = (
            <>
              {b.value}
              <small>{b.label}</small>
            </>
          );
          return internal && !plain ? (
            <Link className="room-reach" to={b.href} key={i} tabIndex={tabIndex}>{inner}</Link>
          ) : (
            <a
              className="room-reach"
              href={b.href}
              key={i}
              tabIndex={tabIndex}
              target={b.href.startsWith('http') ? '_blank' : undefined}
              rel={b.href.startsWith('http') ? 'noopener noreferrer' : undefined}
            >
              {inner}
            </a>
          );
        }

        return (
          <div className="room-entry" key={i}>
            <h3>{b.title}</h3>
            {b.when && <p className="room-when">{b.when}</p>}
            {b.body && <p>{b.body}</p>}
            {b.bullets && (
              <ul>
                {b.bullets.map((x, j) => (
                  <li key={j}>{x}</li>
                ))}
              </ul>
            )}
            {b.tags && (
              <div className="room-chips">
                {b.tags.map((t) => (
                  <Chip label={t} plain={plain} key={t} />
                ))}
              </div>
            )}
            {b.more &&
              (plain ? (
                <a className="room-more" href={b.more.href} tabIndex={tabIndex}>
                  {b.more.label} →
                </a>
              ) : (
                <Link className="room-more" to={b.more.href} tabIndex={tabIndex}>
                  {b.more.label} →
                </Link>
              ))}
          </div>
        );
      })}

      {stats.length > 0 && (
        <div className="room-stats">
          {stats.map((s, i) => (
            <div className="room-stat" key={i}>
              <b>{s.value}</b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

type Step = { label: string; go: () => void };

export function Panel({
  section,
  open,
  onClose,
  onBrief,
  prev,
  next,
}: {
  section: Section | null;
  open: boolean;
  onClose: () => void;
  onBrief?: () => void;
  /** neighbouring sections, so a reader can carry on without closing */
  prev?: Step;
  next?: Step;
}) {
  const sheet = React.useRef<HTMLElement>(null);
  const closeBtn = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    sheet.current?.scrollTo(0, 0);
    // preventScroll matters: focusing an element inside a panel that is still
    // translated off-screen makes the browser scroll it into view, which jolts
    // mid-slide.
    closeBtn.current?.focus({ preventScroll: true });
  }, [open, section?.id]);

  // Escape closes, and focus stays inside the drawer while it is open.
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !sheet.current) return;
      const focusable = sheet.current.querySelectorAll<HTMLElement>(
        'a[href], button, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // The title element is only in the DOM once a section has been opened.
  return (
    <aside
      ref={sheet}
      className={`room-sheet${open ? ' is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={section ? 'room-sheet-title' : undefined}
      aria-label={section ? undefined : 'Section details'}
      aria-hidden={!open}
    >
      <button
        ref={closeBtn}
        className="room-close"
        onClick={onClose}
        aria-label="Close"
        tabIndex={open ? 0 : -1}
      >
        ✕
      </button>
      {section && (
        <div className="room-sheet-in">
          <p className="room-eyebrow">{section.object}</p>
          <h2 id="room-sheet-title">{section.title}</h2>
          <Blocks blocks={section.blocks} onBrief={onBrief} tabIndex={open ? 0 : -1} />
          <CopyLink slug={section.slug} tabIndex={open ? 0 : -1} />
          {(prev || next) && (
            <nav className="room-steps" aria-label="More sections">
              {prev && (
                <button type="button" onClick={prev.go} tabIndex={open ? 0 : -1}>
                  <small>Previous</small>← {prev.label}
                </button>
              )}
              {next && (
                <button type="button" className="is-next" onClick={next.go} tabIndex={open ? 0 : -1}>
                  <small>Next</small>
                  {next.label} →
                </button>
              )}
            </nav>
          )}
        </div>
      )}
    </aside>
  );
}
