// The home page hero slides, and the photos chosen for them at /admin/hero.
import { cacheTag } from "next/cache";
import type { Slide } from "@/components/HeroCarousel";
import { publicHeroPhotos } from "@/lib/admin/hero";
import { belief, projectHref, type HeroSlideKey } from "@/lib/content";
import { db } from "@/lib/db";
import type { cachedProjects } from "@/lib/projects";

type Projects = Awaited<ReturnType<typeof cachedProjects>>;
type HeroSlide = Slide & { key: HeroSlideKey };

// Photos uploaded in the admin panel, by slide; the admin action refreshes the "hero" tag on every save.
export async function cachedHeroPhotos() {
  "use cache";
  cacheTag("hero");
  return publicHeroPhotos(await db());
}

// Hero-only replacements for a project photo that doesn't suit a full-width banner, keyed by that photo.
const heroPhotos: Record<string, string> = { "/impact/plantation-school.jpeg": "/impact/plant-a-tree.jpeg" };

// Each slide is one topic; project text and photos come from the admin's Projects page. Keys are listed in heroSlideKeys.
const defaultSlides = (projects: Projects): HeroSlide[] => [
  {
    key: "welcome",
    eyebrow: "Welfare · Non-political · Non-profit",
    title: (
      <>
        Protecting rights,
        <br />
        restoring hope.
      </>
    ),
    text: belief,
    cta: { href: "/get-involved", label: "Join us" },
    photo: "Hope Mission volunteers setting up a tent",
    src: "/impact/tent-volunteers.jpg",
  },
  {
    key: "road-iftar",
    eyebrow: "Ramadan · Road Iftar",
    title: (
      <>
        No one breaks
        <br />
        their fast alone.
      </>
    ),
    text: "Our volunteers hand out water and dates by the roadside so travellers can open their fast on time.",
    cta: { href: "/get-involved", label: "Volunteer with us" },
    photo: "Volunteers handing out iftar by the road",
    src: "/impact/iftar-roadside.jpeg",
  },
  ...([
    ["palestine", "Stand with", "Palestine."],
    ["blood-donation", "Give blood.", "Save a life."],
    ["water-taps", "Clean water", "for Thar."],
    ["madrasa-schooling", "Schooling for", "madrasa students."],
    ["plantation", "Plant a tree.", "Grow hope."],
  ] as const).flatMap(([slug, a, b]) => projects.filter((p) => p.slug === slug).map((p) => ({
    key: slug,
    eyebrow: `Project · ${p.title}`,
    title: (
      <>
        {a}
        <br />
        {b}
      </>
    ),
    text: p.text,
    cta: { href: projectHref(slug), label: "See the project" },
    photo: p.title,
    src: heroPhotos[p.photo ?? ""] ?? p.photo,
  }))),
];

// An uploaded photo replaces the slide's own. Its alt is empty: the original description no longer fits, and the slide's text says it all.
export const heroSlides = (projects: Projects, uploads: Partial<Record<string, string>>): HeroSlide[] =>
  defaultSlides(projects).map((s) => (uploads[s.key] ? { ...s, src: uploads[s.key], photo: "" } : s));
