import * as React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Brief } from './Brief';
import { CASE_STUDIES, PROFILE, type CaseStudy } from './content';
import { HeaderActions, useTheme } from './RoomPortfolio';

/**
 * Something not yet added. While developing it shows as a labelled slot
 * naming the file to drop in; on the live site it is simply not rendered,
 * so a visitor never sees an empty box.
 */
function Slot({ label, wide = false }: { label: string; wide?: boolean }) {
  if (!import.meta.env.DEV) return null;
  return <div className={`case-slot${wide ? ' is-wide' : ''}`}>{label}</div>;
}

/** An image that becomes a Slot if its file is not there yet. */
function Shot({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [missing, setMissing] = React.useState(false);
  React.useEffect(() => setMissing(false), [src]);
  if (missing) return <Slot label={`Add public${src}`} wide={className === 'case-cover'} />;
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className={className}>
      <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setMissing(true)} />
    </a>
  );
}

/**
 * An illustrative before/after comparison, drawn from the case study's own
 * metrics. It is deliberately labelled as an illustration: these are not
 * screenshots of a client product.
 */
function BeforeAfter({ comparison }: { comparison: NonNullable<CaseStudy['comparison']> }) {
  const [pos, setPos] = React.useState(50);
  return (
    <section className="case-compare" aria-label="Before and after comparison">
      <div className="case-compare-head">
        <h2>Before / after</h2>
        <small>Illustrative — drawn from the measured outcome</small>
      </div>
      <div className="case-compare-stage">
        <div className="case-compare-side is-after">
          {comparison.after.map((line) => <p key={line}>{line}</p>)}
        </div>
        <div className="case-compare-side is-before" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          {comparison.before.map((line) => <p key={line}>{line}</p>)}
        </div>
        <span className="case-compare-handle" style={{ left: `${pos}%` }} aria-hidden="true" />
        <input
          className="case-compare-range"
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Drag to compare the before and after states"
        />
      </div>
      <p className="case-compare-caption">{comparison.caption}</p>
    </section>
  );
}

export type CaseImageProps = { src: string; alt: string; className?: string };

/** Dependency-free image for the pre-render: no state, no effects, no router. */
function PlainImage({ src, alt, className }: CaseImageProps) {
  return (
    <span className={className}>
      <img src={src} alt={alt} loading="lazy" decoding="async" />
    </span>
  );
}

/**
 * The readable case study, with no router, no browser APIs and no effects, so
 * it can be rendered straight into the HTML at build time (see seo.tsx and
 * scripts/prerender.mjs) as well as inside the interactive page. Both paths
 * read the same `content.ts` object — there is only one copy of the words.
 *
 * `renderImage` lets the interactive page swap in the dev-aware `Shot`; the
 * pre-render uses the plain `<img>` version.
 */
export function CaseStudyBody({
  cs,
  renderImage = PlainImage,
  before,
  after,
}: {
  cs: CaseStudy;
  renderImage?: React.ComponentType<CaseImageProps>;
  /** router-dependent bits the interactive page adds, e.g. the breadcrumb */
  before?: React.ReactNode;
  after?: React.ReactNode;
}) {
  return (
    <article className="room-fallback-in case">
      {before}
      <h1 className="case-title">{cs.title}</h1>
      <p className="case-tagline">{cs.tagline}</p>
      <div className="case-meta">
        {cs.status && <span className="case-badge">{cs.status}</span>}
        {cs.client && <span>{cs.client}</span>}
        <span>{cs.role}</span>
        {cs.period && <span>{cs.period}</span>}
        {cs.link && (
          <a
            className="room-act room-act-primary"
            href={cs.link.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {cs.link.label} ↗
          </a>
        )}
      </div>

      {cs.cover && (
        <CaseImage renderImage={renderImage} src={cs.cover} alt={`${cs.title} — overview`} className="case-cover" />
      )}

      {cs.metrics.length > 0 && (
        <div className="room-stats">
          {cs.metrics.map((m) => (
            <div className="room-stat" key={m.label}>
              <b>{m.value}</b>
              <span>{m.label}</span>
            </div>
          ))}
        </div>
      )}

      <section className="room-entry">
        <h2>The problem</h2>
        <p>{cs.problem}</p>
      </section>
      <section className="room-entry">
        <h2>What I did</h2>
        <ul>
          {cs.approach.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>
      <section className="room-entry">
        <h2>Outcome</h2>
        <ul>
          {cs.outcome.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <div className="room-chips">
          {cs.stack.map((t) => (
            <span className="room-chip" key={t}>
              {t}
            </span>
          ))}
        </div>
      </section>

      {cs.comparison && <BeforeAfter comparison={cs.comparison} />}

      {cs.video && (
        <div className="case-video">
          <iframe
            src={cs.video}
            title={`${cs.title} — walkthrough video`}
            loading="lazy"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-presentation allow-fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      )}

      {cs.gallery.length > 0 && (
        <div className="case-gallery">
          {cs.gallery.map((g) => (
            <CaseImage key={g.src} renderImage={renderImage} src={g.src} alt={g.alt} />
          ))}
        </div>
      )}
      {after}
    </article>
  );
}

function CaseImage({
  renderImage: Render,
  ...props
}: CaseImageProps & { renderImage: React.ComponentType<CaseImageProps> }) {
  return <Render {...props} />;
}

export function CaseStudyPage() {
  const { slug } = useParams();
  const [theme, toggleTheme] = useTheme();
  const [briefOpen, setBriefOpen] = React.useState(false);
  const scroller = React.useRef<HTMLDivElement>(null);
  const at = CASE_STUDIES.findIndex((c) => c.slug === slug);
  const cs = CASE_STUDIES[at];

  React.useEffect(() => {
    if (!cs) return;
    document.title = `${cs.title} — case study — ${PROFILE.name}`;
    scroller.current?.scrollTo(0, 0);
  }, [cs]);

  if (!cs) return <Navigate to="/projects" replace />;
  const prev = CASE_STUDIES[(at - 1 + CASE_STUDIES.length) % CASE_STUDIES.length];
  const next = CASE_STUDIES[(at + 1) % CASE_STUDIES.length];

  return (
    <div className="room-root" data-theme={theme}>
      <div className="room-fallback room-cv" ref={scroller}>
        <div className="room-cv-bar">
          <HeaderActions
            theme={theme}
            onToggle={toggleTheme}
            onContact={() => setBriefOpen(true)}
            inRoom={false}
          />
        </div>

        <CaseStudyBody
          cs={cs}
          renderImage={Shot}
          before={
            <p className="room-eyebrow">
              <Link to="/projects">Projects</Link> / Case study
            </p>
          }
          after={
            <nav className="room-steps case-steps" aria-label="More case studies">
              <Link to={`/work/${prev.slug}`}>
                <small>Previous</small>← {prev.title}
              </Link>
              <Link to={`/work/${next.slug}`} className="is-next">
                <small>Next</small>
                {next.title} →
              </Link>
            </nav>
          }
        />
      </div>
      <Brief open={briefOpen} onClose={() => setBriefOpen(false)} />
    </div>
  );
}
