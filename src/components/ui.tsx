import Image from "next/image";
import Link from "next/link";

// Shows a real photo from public/ when `src` is given (optimized by next/image + sharp); otherwise a framed placeholder.
export function PhotoSlot({ label, src, className = "", sizes = "(min-width: 768px) 50vw, 100vw", preload }: { label: string; src?: string; className?: string; sizes?: string; preload?: boolean }) {
  return (
    <figure
      className={`relative overflow-hidden rounded-2xl bg-[repeating-linear-gradient(135deg,#eceae2_0_12px,#f4f2ec_12px_24px)] ${className}`}
    >
      {src ? (
        <Image src={src} alt={label} fill sizes={sizes} preload={preload} className="object-cover" />
      ) : (
        <figcaption className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-muted">
          Photo · {label}
        </figcaption>
      )}
    </figure>
  );
}

export function Eyebrow({ children, light }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] ${light ? "text-lime" : "text-green"}`}>
      <span className={`h-0.5 w-8 ${light ? "bg-lime" : "bg-green"}`} aria-hidden />
      {children}
    </p>
  );
}

// Banner that opens every inner page. `contain` shows the whole image uncropped, for logos. With a photo: full-bleed image fading into white behind the text; without: navy with a placeholder.
export function PageIntro({ eyebrow, title, photo, photoSrc, contain, children }: { eyebrow: string; title: string; photo: string; photoSrc?: string; contain?: boolean; children?: React.ReactNode }) {
  const text = (
    <>
      <div className="intro-left"><Eyebrow light={!photoSrc}>{eyebrow}</Eyebrow></div>
      <h1 className={`intro-up mt-10 text-4xl font-extrabold leading-[1.4] [animation-delay:150ms] md:text-6xl ${photoSrc ? "text-green" : ""}`}>{title}</h1>
      {children && <div className={`intro-up mt-6 max-w-2xl text-lg leading-relaxed [animation-delay:300ms] ${photoSrc ? "text-ink" : "text-white/75"}`}>{children}</div>}
    </>
  );

  if (photoSrc) {
    return (
      <section className="relative overflow-hidden bg-white">
        {/* Phones: image sits in its own block above the text instead of behind it, so nothing overlaps. */}
        <div className="intro-right relative h-64 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[70%]">
          <Image src={photoSrc} alt={photo} fill preload sizes="(min-width: 768px) 70vw, 100vw" className={contain ? "object-contain p-6 md:p-16" : "object-cover"} />
        </div>
        {/* White wash from the left so the text stays readable over the photo. */}
        <div className="absolute inset-0 hidden bg-gradient-to-r from-white from-35% via-white/85 via-47% to-transparent to-62% md:block" aria-hidden />
        <div className="wrap relative pb-16 pt-6 md:py-36">
          <div className="max-w-xl">{text}</div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-navy text-white">
      <div className="wrap grid items-center gap-10 py-14 md:grid-cols-[1.3fr_1fr] md:py-20">
        <div>{text}</div>
        <PhotoSlot label={photo} src={photoSrc} className="intro-right hidden aspect-[4/3] [animation-delay:200ms] md:block" />
      </div>
    </section>
  );
}

// primary = red, used only for "act" buttons (join, donate, volunteer, apply).
export function Button({ href, children, variant = "primary" }: { href: string; children: React.ReactNode; variant?: "primary" | "outline" | "outline-light" }) {
  // External links (e.g. the membership Google Form) open in a new tab.
  const ext = href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const styles = {
    primary: "bg-red text-white hover:bg-red-bright",
    outline: "border-2 border-navy text-navy hover:bg-navy hover:text-white",
    "outline-light": "border-2 border-white/50 text-white hover:border-white hover:bg-white/10",
  }[variant];
  return (
    <Link href={href} {...ext} className={`inline-flex items-center rounded-full px-7 py-3.5 text-sm font-bold transition ${styles}`}>
      {children}
    </Link>
  );
}
