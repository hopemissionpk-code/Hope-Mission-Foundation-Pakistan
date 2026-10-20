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

// Navy banner that opens every inner page, matching the home hero.
export function PageIntro({ eyebrow, title, photo, photoSrc, children }: { eyebrow: string; title: string; photo: string; photoSrc?: string; children?: React.ReactNode }) {
  return (
    <section className="bg-navy text-white">
      <div className="wrap grid items-center gap-10 py-14 md:grid-cols-[1.3fr_1fr] md:py-20">
        <div>
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/60">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2" aria-hidden>/</span>
            <span aria-current="page" className="text-white/90">{eyebrow}</span>
          </nav>
          <Eyebrow light>{eyebrow}</Eyebrow>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">{title}</h1>
          {children && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75">{children}</div>}
        </div>
        <PhotoSlot label={photo} src={photoSrc} className="hidden aspect-[4/3] md:block" />
      </div>
    </section>
  );
}

// primary = red, used only for "act" buttons (join, donate, volunteer, apply).
export function Button({ href, children, variant = "primary" }: { href: string; children: React.ReactNode; variant?: "primary" | "outline" | "outline-light" }) {
  const styles = {
    primary: "bg-red text-white hover:bg-red-bright",
    outline: "border-2 border-navy text-navy hover:bg-navy hover:text-white",
    "outline-light": "border-2 border-white/50 text-white hover:border-white hover:bg-white/10",
  }[variant];
  return (
    <Link href={href} className={`inline-flex items-center rounded-full px-7 py-3.5 text-sm font-bold transition ${styles}`}>
      {children}
    </Link>
  );
}
