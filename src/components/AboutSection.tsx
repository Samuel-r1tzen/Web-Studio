import { StudioProfile } from '../types/studio';
import { isSafeHref, SocialIcon } from './SocialIcon';

const LOGO_SRC = '/assets/aistudio/samuel-studios-profile-picture_a9a85e8f.png';

interface AboutSectionProps {
  profile: StudioProfile;
  onStartProject?: () => void;
}

/**
 * Integrated About section adapted from the attached About Samuel Studios page.
 * Focuses exclusively on designing and building websites for businesses that need one,
 * with all internal process steps removed.
 */
export function AboutSection({ profile, onStartProject }: AboutSectionProps) {
  const instagram = profile.socials.find((s) =>
    s.platform.toLowerCase().includes('instagram')
  );
  const facebook = profile.socials.find((s) =>
    s.platform.toLowerCase().includes('facebook')
  );

  const pillars = [
    {
      title: 'Design',
      body: 'Sharp layouts, strong typography, and a visual identity shaped to fit your business and speak clearly to your customers.',
    },
    {
      title: 'Build',
      body: 'Fast, responsive websites that look right and work reliably across phones, tablets, and desktop screens.',
    },
    {
      title: 'Launch',
      body: 'Your finished website delivered ready for customers, set up smoothly and built to represent your business from day one.',
    },
  ];

  return (
    <section
      id="about"
      className="relative bg-[#05060a] border-t border-[#262a32] about-section-glow overflow-hidden scroll-mt-16"
    >
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-20 sm:py-24">
        <p className="font-jetbrains text-sm text-[#a8adb6] mb-5">
          <span className="text-[#5b8def] mr-1.5">//</span>
          about {(profile.wordmark || 'Samuel Studios').toLowerCase()}
        </p>

        <h2 className="font-archivo-wide text-[clamp(2rem,5.2vw,3.85rem)] leading-[1.06] tracking-[-0.015em] text-[#f4f5f7] [text-wrap:balance]">
          Designed with intent.
          <br />
          <span className="text-[#a8adb6]">Built to perform.</span>
        </h2>

        {profile.bio.trim() && (
          <p className="mt-7 max-w-[700px] text-lg sm:text-xl text-[#a8adb6] leading-relaxed whitespace-pre-line">
            {profile.bio}
          </p>
        )}

        {/* Three Service Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-14">
          {pillars.map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-2xl bg-[#0c0e12] border border-[#262a32] p-7"
            >
              <h3 className="font-archivo-intro text-xl font-extrabold text-[#f4f5f7] tracking-[-0.01em]">
                {pillar.title}
              </h3>
              <p className="mt-2.5 text-sm sm:text-base text-[#a8adb6] leading-relaxed">
                {pillar.body}
              </p>
            </div>
          ))}
        </div>

        {/* Personal Note from Samuel Robert */}
        <div className="mt-6 rounded-2xl bg-[#0c0e12] border border-[#262a32] p-8 sm:p-11 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-8 sm:gap-11 items-center">
          <div className="relative w-40 h-40 sm:w-44 sm:h-44 mx-auto flex items-center justify-center rounded-full bg-[#1b4aa8]">
            <span
              className="pointer-events-none absolute -inset-3.5 rounded-full border-2 border-dashed border-[#262a32]"
              aria-hidden="true"
            />
            <img
              src={LOGO_SRC}
              alt="Samuel Studios emblem"
              className="w-[144px] h-[144px] sm:w-[160px] sm:h-[160px] rounded-full object-cover border border-[#0a2559]"
            />
          </div>

          <div>
            <h3 className="font-archivo-wide text-2xl sm:text-[2.1rem] leading-[1.1] text-[#f4f5f7] tracking-[-0.015em]">
              Hi, I’m {profile.fullName}.
            </h3>
            <p className="mt-4 text-base text-[#a8adb6] leading-relaxed max-w-[60ch]">
              I create websites for businesses that need a clear, professional
              presence online. You work directly with me—no handoffs, no
              middlemen, and no guesswork.
            </p>
            <p className="mt-3.5 text-base text-[#a8adb6] leading-relaxed max-w-[60ch]">
              If your business needs a website that feels finished, loads quickly,
              and represents your brand well on every device, I’m ready to build
              it.
            </p>
            <p className="mt-6 font-jetbrains text-xs sm:text-sm text-[#f4f5f7]">
              <span className="text-[#5b8def] mr-1.5">//</span>
              {profile.fullName}, web designer &amp; developer
            </p>
            {(profile.location.trim() || profile.foundedYear.trim()) && (
              <p className="mt-1.5 font-jetbrains text-xs text-[#6a707b]">
                {[
                  profile.location.trim(),
                  profile.foundedYear.trim()
                    ? `Founded ${profile.foundedYear.trim()}`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
        </div>

        {/* Cobalt Blue CTA Banner */}
        <div className="mt-14 rounded-3xl bg-[#1b4aa8] p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-7">
          <h3 className="font-archivo-wide text-2xl sm:text-[2.25rem] leading-[1.1] tracking-[-0.015em] text-[#f4f5f7] max-w-[520px] [text-wrap:balance]">
            Does your business need a website? Let’s build it.
          </h3>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartProject}
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-full bg-[#f4f5f7] hover:bg-white text-[#0a2559] font-archivo-intro font-bold text-sm transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
            >
              Start a project
            </button>
            {instagram && isSafeHref(instagram.url) && (
              <a
                href={instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border-2 border-white/70 hover:border-white text-[#f4f5f7] font-archivo-intro font-bold text-sm transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <SocialIcon platform="Instagram" className="w-4 h-4" />
                Instagram
              </a>
            )}
            {facebook && isSafeHref(facebook.url) && (
              <a
                href={facebook.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border-2 border-white/70 hover:border-white text-[#f4f5f7] font-archivo-intro font-bold text-sm transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <SocialIcon platform="Facebook" className="w-4 h-4" />
                Facebook
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
