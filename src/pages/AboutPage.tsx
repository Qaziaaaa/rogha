import {Link} from 'react-router-dom';
import {ArrowRight, Instagram, Mail, Phone} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {DoveMark, RoghaLogoCircle} from '../components/DoveMark';
import {SeoHead} from '../components/SeoHead';
import {DEFAULT_SITE_SETTINGS} from '../types/rogha';

export function AboutPage() {
  const {settings, featuredUpcoming} = useRogha();
  const paragraphs = settings.aboutParagraphs
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const teamMembers = (
    settings.teamMembers && settings.teamMembers.length > 0
      ? settings.teamMembers
      : DEFAULT_SITE_SETTINGS.teamMembers
  ).slice(0, 2);

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-14 lg:px-8">
      <SeoHead
        title="About Rogha (روغه) | Peshawar Community Club"
        description="Learn about Rogha (روغه), Peshawar's independent club bringing curious minds together over chai debates, readings, and heritage walks."
        canonicalPath="/about"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: 'About Rogha (روغه)',
          url: `${window.location.origin}/about`,
          description:
            'An independent community club of intellectuals in Peshawar hosting open dialogue, debates, and heritage walks.',
        }}
      />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="clay-surface p-8 sm:p-11">
            <p className="text-xs font-semibold text-[#B86128]">About Rogha</p>
            <h1 className="mt-2 font-serif text-3xl sm:text-[40px] font-bold leading-[1.15] text-[#3D2112]">
              Discover. Learn. Connect.
            </h1>

            <div className="mt-7 space-y-5 text-[16px] leading-[1.82] text-[#5C3723]">
              {paragraphs.map((text, idx) => (
                <p key={idx} className={idx === 0 ? 'drop-cap' : ''}>
                  {text}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="clay-surface p-6">
              <p className="font-serif text-sm font-bold text-[#B86128]">01</p>
              <h2 className="mt-2 font-serif text-lg font-bold text-[#3D2112]">The room</h2>
              <p className="mt-2 text-xs leading-relaxed text-[#5C3723]">
                Cafés, courtyards, and historic quarters across Peshawar.
              </p>
            </div>
            <div className="clay-surface p-6">
              <p className="font-serif text-sm font-bold text-[#B86128]">02</p>
              <h2 className="mt-2 font-serif text-lg font-bold text-[#3D2112]">The dialogue</h2>
              <p className="mt-2 text-xs leading-relaxed text-[#5C3723]">
                Open debate where every seat questions and listens.
              </p>
            </div>
            <div className="clay-surface p-6">
              <p className="font-serif text-sm font-bold text-[#B86128]">03</p>
              <h2 className="mt-2 font-serif text-lg font-bold text-[#3D2112]">The name</h2>
              <p className="mt-2 text-xs leading-relaxed text-[#5C3723]">
                <span className="font-pashto text-sm text-[#3D2112]" dir="rtl">
                  روغه
                </span>{' '}
                speaks of reconciliation and meeting minds.
              </p>
            </div>
          </div>
        </div>

        <aside className="space-y-8 lg:col-span-5">
          <div className="clay-surface-copper p-8 text-[#FFF8EE]">
            <div className="flex items-center justify-between">
              <span className="font-pashto text-4xl font-semibold" dir="rtl">
                روغه
              </span>
              <DoveMark className="h-9 w-11 text-[#FFE6CE]" />
            </div>
            <p className="mt-7 font-serif text-2xl font-bold leading-snug">
              A community club of intellectuals in {settings.city || 'Peshawar'}.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#FFEAD6]">
              Hosted in small circles over chai, readings, and candid conversation.
            </p>
          </div>

          <div className="clay-surface p-8">
            <div className="flex items-center gap-4">
              <RoghaLogoCircle sizeClass="h-[68px] w-[68px]" />
              <div>
                <h2 className="font-serif text-xl font-bold text-[#3D2112]">
                  Reach the organizers
                </h2>
                <p className="mt-0.5 text-xs text-[#755E4D]">Inquiries &amp; collaborations</p>
              </div>
            </div>

            <div className="mt-6 space-y-3 text-sm text-[#3D2112]">
              {settings.instagramUrl ? (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="clay-inset flex items-center gap-3 px-4 py-3 transition-colors hover:text-[#B86128]"
                >
                  <Instagram className="h-4 w-4 text-[#B86128]" />
                  <span>@rogha_pk</span>
                </a>
              ) : null}
              {settings.contactEmail ? (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="clay-inset flex items-center gap-3 px-4 py-3 transition-colors hover:text-[#B86128]"
                >
                  <Mail className="h-4 w-4 text-[#B86128]" />
                  <span>{settings.contactEmail}</span>
                </a>
              ) : null}
              {settings.contactPhone ? (
                <a
                  href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                  className="clay-inset flex items-center gap-3 px-4 py-3 transition-colors hover:text-[#B86128]"
                >
                  <Phone className="h-4 w-4 text-[#B86128]" />
                  <span className="tabular-nums">{settings.contactPhone}</span>
                </a>
              ) : null}
            </div>

            <Link
              to={featuredUpcoming ? `/events/${featuredUpcoming.slug}` : '/events'}
              className="clay-btn-primary mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold"
            >
              <span>{featuredUpcoming ? 'View next gathering' : 'Browse gatherings'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>

      <section className="mt-14 border-t border-[#DFD0B8] pt-10">
        <p className="text-xs font-semibold text-[#B86128]">The team</p>
        <h2 className="mt-1.5 font-serif text-3xl font-bold leading-[1.18] text-[#3D2112] sm:text-[34px]">
          The people behind Rogha
        </h2>
        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {teamMembers.map((member, index) => (
            <article
              key={`${member.name}-${index}`}
              className="clay-surface flex flex-col gap-5 p-6 sm:flex-row sm:items-start"
            >
              {member.imageUrl ? (
                <img
                  src={member.imageUrl}
                  alt={member.name || 'Rogha team member'}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="h-24 w-24 shrink-0 rounded-[16px] border border-[#DFD0B8] object-cover"
                />
              ) : (
                <div className="clay-surface-copper flex h-24 w-24 shrink-0 items-center justify-center rounded-[16px] text-[#FFF8EE]">
                  <DoveMark className="h-10 w-12 text-[#FFE6CE]" />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="font-serif text-xl font-bold leading-snug text-[#3D2112]">
                  {member.name || 'Rogha Team'}
                </h3>
                {member.role ? (
                  <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#B86128]">
                    {member.role}
                  </p>
                ) : null}
                {member.bio ? (
                  <p className="mt-2.5 text-sm leading-[1.72] text-[#5C3723]">{member.bio}</p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
