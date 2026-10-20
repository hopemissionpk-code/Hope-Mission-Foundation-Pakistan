import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui";
import { donationTypes, nav, org, socials } from "@/lib/content";

const involve = [
  { href: "/get-involved", label: "Become a volunteer" },
  { href: "/chapters", label: "Open a city chapter" },
  { href: "/get-involved#support", label: "Support a project" },
  { href: "/projects", label: "See our projects" },
];

// Brand marks for the social links (24×24). Threads has no simple mark, so it uses an @ outline in its style.
export const socialIcons: Record<string, React.ReactNode> = {
  Facebook: <path fill="currentColor" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />,
  X: <path fill="currentColor" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />,
  Instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="2" width="20" height="20" rx="5.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="17.6" cy="6.4" r="0.6" fill="currentColor" />
    </g>
  ),
  YouTube: <path fill="currentColor" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />,
  LinkedIn: <path fill="currentColor" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065Zm1.782 13.019H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />,
  Threads: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
    </g>
  ),
};

export default function SiteFooter() {
  return (
    <footer className="bg-green-dark text-white/75">
      {/* Call to action */}
      <div className="border-b border-white/10">
        <div className="wrap flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center md:py-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime">Stand with us</p>
            <p className="mt-3 max-w-2xl text-2xl font-extrabold leading-tight text-white md:text-3xl">
              Every bit of help reaches someone in need.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href="/get-involved#support">Donate now →</Button>
            <Button href="/get-involved" variant="outline-light">Volunteer</Button>
          </div>
        </div>
      </div>

      <div className="grid wrap gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr_1.2fr]">
        <div>
          <div className="flex items-center gap-4">
            <Image src="/logo.png" alt="" width={64} height={64} className="rounded-full" />
            <p className="text-lg font-extrabold leading-tight text-white">{org.name}</p>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed">
            A welfare, social, non-political and non-profit organization.
          </p>
          {/* w-fit keeps the RTL line under the English text instead of floating to the right edge. */}
          <p className="mt-3 w-fit font-urdu text-xl text-lime" lang="ur" dir="rtl">{org.taglineUr}</p>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-lime">Explore</h2>
          <ul className="mt-5 space-y-1 text-sm">
            {nav.map((n) => (
              <li key={n.href}><Link href={n.href} className="-mx-2 inline-block rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white">{n.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-lime">Get involved</h2>
          <ul className="mt-5 space-y-1 text-sm">
            {involve.map((n) => (
              <li key={n.label}><Link href={n.href} className="-mx-2 inline-block rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white">{n.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-lime">Donate</h2>
          <ul className="mt-5 space-y-1 text-sm">
            {donationTypes.map((d) => (
              <li key={d}><Link href={`/get-involved?cause=${encodeURIComponent(d)}#support`} className="-mx-2 inline-block rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white">{d}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-lime">Reach us</h2>
          <ul className="mt-5 space-y-1 text-sm">
            <li><a href={`tel:${org.phone.replace("-", "")}`} className="transition hover:text-white">{org.phone}</a></li>
            <li><a href={`mailto:${org.email}`} className="break-all transition hover:text-white">{org.email}</a></li>
          </ul>
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {socials.map((s) => (
              <li key={s.name}>
                <a
                  href={s.href}
                  aria-label={s.name}
                  title={s.name}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition hover:border-lime hover:bg-lime hover:text-navy motion-safe:hover:-translate-y-0.5"
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
                    {socialIcons[s.name]}
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="wrap flex flex-col gap-3 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {org.name}. {org.taglineEn}.</p>
          <a href="#top" className="transition hover:text-white">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
