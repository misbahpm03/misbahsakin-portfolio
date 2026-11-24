/**
 * Entry point for the build-time pre-render (see scripts/prerender.mjs).
 *
 * Every URL gets its own readable body in #seo-static. The CV pages render the
 * same FlatFallback the app uses, work/<slug> pages render the actual case
 * study, and /message renders contact details plus brief instructions. All of
 * it reads content.ts, so there is still exactly one source of the words.
 */
import { CaseStudyBody } from './CaseStudy';
import { Blocks } from './Panel';
import { FlatFallback } from './RoomPortfolio';
import { CASE_STUDIES, PROFILE, SECTIONS, SECTION_ORDER, SITE_URL } from './content';

/**
 * `plain` keeps react-router out of the server render entirely.
 * `slug` lets the pre-render pick the right body for each URL.
 */
export function SeoDocument({ slug = '' }: { slug?: string } = {}) {
  if (slug.startsWith('work/')) {
    const cs = CASE_STUDIES.find((c) => c.slug === slug.slice('work/'.length));
    if (cs) return <CaseStudyBody cs={cs} />;
  }
  if (slug === 'message') return <MessageBody />;
  return <FlatFallback plain />;
}

/** /message: router-free contact details and what to put in a brief. */
function MessageBody() {
  const contact = SECTIONS.phone;
  return (
    <div className="room-root">
      <div className="room-fallback">
        <div className="room-fallback-in">
          <header className="room-fallback-head">
            <h1>Start a conversation</h1>
            <p>
              {PROFILE.role} · {PROFILE.place}
            </p>
          </header>
          <section id={contact.slug}>
            <p className="room-eyebrow">Message</p>
            <h2>{contact.title}</h2>
            <Blocks blocks={contact.blocks} plain />
          </section>
          <section className="room-entry">
            <h3>What to include in a brief</h3>
            <ul>
              <li>Your name, so I know who I am replying to.</li>
              <li>An email address I can reply to.</li>
              <li>A sentence or two about the role, project or problem.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Per-URL <title> and description, read by the pre-render script. */
export const PAGES = [
  {
    slug: '',
    title: `${PROFILE.name} — ${PROFILE.role}`,
    description:
      'Product manager working on SaaS and fintech platforms in Dhaka. A room you can walk around: every object opens a part of the work.',
  },
  {
    slug: 'cv',
    title: `CV — ${PROFILE.name}`,
    description:
      'The full CV of Md Misbahul Islam, product manager for B2B SaaS and fintech in Dhaka, on one page.',
  },
  {
    slug: 'message',
    title: `Message — ${PROFILE.name}`,
    description:
      'Contact Md Misbahul Islam about product roles and delivery ownership — email, phone, LinkedIn and what to include in a brief.',
  },
  ...SECTION_ORDER.map((id) => ({
    slug: SECTIONS[id].slug,
    title: `${SECTIONS[id].title} — ${PROFILE.name}`,
    description: SECTIONS[id].blurb,
  })),
  ...CASE_STUDIES.map((c) => ({
    slug: `work/${c.slug}`,
    title: `${c.title} — case study — ${PROFILE.name}`,
    description: `${c.tagline} A product case study by ${PROFILE.name}.`,
  })),
];

export { PROFILE, SITE_URL };
