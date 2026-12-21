import { db } from "@/lib/db";
import { publicHeroPhotos } from "@/lib/admin/hero";
import { publicProjects } from "@/lib/admin/projects";
import { requireAdmin } from "@/lib/auth/session";
import { heroSlides } from "@/lib/hero";
import { PageHeader } from "../ui";
import { updateHeroPhoto } from "./actions";
import HeroPhotoForm from "./HeroPhotoForm";

export const instant = false;
export const metadata = { title: "Home slides" };

export default async function HeroPage() {
  await requireAdmin("content.manage");
  const d = await db();
  const [projects, uploads] = await Promise.all([publicProjects(d), publicHeroPhotos(d)]);
  return (
    <div className="grid gap-6">
      <PageHeader title="Home slides" intro="The photos in the sliding banner at the top of the home page. A new photo appears on the website as soon as you save. Removing it brings back the original." />
      <div className="grid gap-4 xl:grid-cols-2">
        {heroSlides(projects, {}).map((s, i) => (
          <HeroPhotoForm key={s.key} action={updateHeroPhoto.bind(null, s.key)} label={`Slide ${i + 1}: ${s.eyebrow}`} current={uploads[s.key]} original={s.src} />
        ))}
      </div>
    </div>
  );
}
