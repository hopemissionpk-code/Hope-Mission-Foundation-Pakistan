import type { Metadata } from "next";
import { Button, Eyebrow, PageIntro, PhotoSlot } from "@/components/ui";
import StoryCarousel from "@/components/StoryCarousel";
import Icon from "@/components/Icon";
import Image from "next/image";
import Link from "next/link";

const intro =
  "Hope Mission Foundation Pakistan is a welfare-focused initiative dedicated to promoting compassion, social responsibility, human dignity, education, community welfare, and human rights. Our purpose is to support deserving individuals and families, encourage youth participation, and build stronger, more caring communities.";

export const metadata: Metadata = { title: "About us", description: intro };

// Follows the story text: education, welfare, healthcare, youth, humanitarian help.
const storyPhotos = [
  { label: "Madrasa students learning", src: "/mudrasa.jpeg" },
  { label: "Computer skills in our IT lab", src: "/impact/it-lab.jpeg" },
  { label: "School fee support for girls", src: "/impact/school-girls.jpeg" },
  { label: "Supporting a deserving family", src: "/impact/handing-over.jpeg" },
  { label: "Blood donation drive", src: "/impact/blood-donation.jpeg" },
  { label: "Students planting trees", src: "/impact/school-students.jpeg" },
  { label: "Clean water in Thar", src: "/impact/thar-water.jpg" },
  { label: "Food relief for Palestine", src: "/impact/palestine-food.jpg" },
];

// Drawn from the values named in our mission, vision and story.
const coreValues = [
  { name: "Compassion", icon: "heart" },
  { name: "Human Dignity", icon: "users" },
  { name: "Unity", icon: "users" },
  { name: "Education", icon: "book" },
  { name: "Human Rights", icon: "flag" },
  { name: "Social Responsibility", icon: "home" },
  { name: "Transparency", icon: "message" },
  { name: "Non-Discrimination", icon: "heart" },
  { name: "Youth Empowerment", icon: "sprout" },
  { name: "Women Empowerment", icon: "scissors" },
  { name: "Kindness in Action", icon: "package" },
  { name: "Hope", icon: "sprout" },
];

// The four parts of "Our approach", shown as steps.
const approachSteps = [
  { title: "Identify & verify", text: "We identify deserving cases and verify each one before support is given.", icon: "users" },
  { title: "Coordinate", text: "We work with relevant professionals and trusted partners to deliver help properly.", icon: "message" },
  { title: "Engage volunteers", text: "We encourage volunteers to take part in community initiatives.", icon: "heart" },
  { title: "Stay transparent", text: "We promote transparency in how every donation and resource is used.", icon: "flag" },
];

const missionVision = [
  {
    label: "Our Mission",
    heading: "What We Strive For",
    paras: [
      "Our mission is to support vulnerable communities, assist deserving families, promote access to education and basic healthcare, empower young people and women, and raise awareness about human rights and social responsibility.",
      "We aim to encourage transparent welfare practices, responsible volunteering, and community participation to help create a more compassionate society.",
    ],
  },
  {
    label: "Our Vision",
    heading: "The Future We Aim to Build",
    paras: [
      "Our vision is a society where every individual is treated with dignity, deserving families have access to essential support, young people can develop their potential, and human rights are respected without discrimination.",
      "We aspire to build a culture of kindness, unity, opportunity, and lasting community development throughout Pakistan.",
    ],
  },
];

const standFor = [
  { title: "Community Welfare", photo: "/impact/handing-over.jpeg", text: "Supporting deserving families through planned welfare initiatives, essential supplies, financial assistance, and educational support." },
  { title: "Education & Youth Development", photo: "/impact/it-lab.jpeg", text: "Encouraging learning opportunities, computer skills, creative activities, character development, and youth participation in community service." },
  { title: "Health & Medical Assistance", photo: "/impact/blood-donation.jpeg", text: "Promoting health awareness, free medical camp initiatives, blood donation, and improved access to essential medicines." },
  { title: "Human Rights & Humanitarian Support", photo: "/impact/palestine-food.jpg", text: "Raising awareness about the rights and dignity of vulnerable communities, including people affected by humanitarian crises in Palestine, Gaza, Kashmir, and other regions." },
  { title: "Women Empowerment", photo: "/impact/sewing.jpeg", text: "Encouraging skills development, welfare assistance, awareness, and opportunities that help women strengthen their independence and contribute to their communities." },
  { title: "Environmental Responsibility", photo: "/impact/plantation.jpeg", text: "Promoting tree plantation, environmental awareness, and community participation in protecting the environment." },
];

const initiatives = [
  { text: "Food and ration assistance for deserving families.", icon: "package" },
  { text: "Educational support for schoolchildren and madrasa students.", icon: "book" },
  { text: "IT labs and computer skills training.", icon: "laptop" },
  { text: "Medical assistance and blood donation initiatives.", icon: "droplet" },
  { text: "Tree plantation and environmental awareness.", icon: "sprout" },
  { text: "School fee assistance for deserving children.", icon: "book" },
  { text: "Sewing machines and vocational training.", icon: "scissors" },
  { text: "Access to water in underserved communities.", icon: "waves" },
  { text: "Small business and livelihood support.", icon: "store" },
  { text: "Wedding essentials assistance for deserving families.", icon: "heart" },
  { text: "Human rights awareness and humanitarian relief advocacy.", icon: "megaphone" },
];

export default function About() {
  return (
    <>
      <PageIntro eyebrow="About Hope Mission Foundation Pakistan" title="Protecting Rights, Restoring Hope" photo="Our volunteers" photoSrc="/about-hero.jpeg" />

      {/* Our story: photo beside text */}
      <section className="bg-white">
        <div className="wrap grid items-center gap-10 py-16 md:grid-cols-[2fr_3fr] md:gap-16 md:py-20">
        <StoryCarousel photos={storyPhotos} className="aspect-[4/3]" />
        <div className="text-lg leading-relaxed text-muted">
          <Eyebrow>Our story</Eyebrow>
          <p className="mt-6">
            At the heart of Hope Mission Foundation Pakistan is a simple but powerful belief:{" "}
            <span className="font-semibold text-green">every human being deserves dignity, opportunity, and compassion, regardless of their background.</span>
          </p>
          <p className="mt-4">
            Our vision is to build a society where every child has the opportunity to learn, every deserving family can access essential support, and every individual is treated with respect and humanity. Guided by the values of kindness, unity, and social responsibility, we aim to support vulnerable communities across Pakistan through welfare initiatives, education, healthcare, youth development, and humanitarian assistance.
          </p>
          {/* Native disclosure keeps the text beside the photo short without client JS. */}
          <details className="group">
            <summary className="mt-4 inline-block cursor-pointer list-none font-semibold text-red hover:underline [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Read more</span>
              <span className="hidden group-open:inline">Read less</span>
            </summary>
            <p className="mt-4">
              Our planned initiatives include supporting children&rsquo;s education, providing essential resources to deserving families, promoting blood donation, improving access to clean water, empowering women through skills development, and raising awareness about human rights in Palestine, Gaza, Kashmir, and other affected regions. We believe that lasting change begins when communities come together with a shared purpose.
            </p>
            <p className="mt-4">
              Today, Hope Mission Foundation Pakistan strives to turn compassion into meaningful action by encouraging volunteers, engaging communities, and promoting responsible welfare practices. Our journey is guided by one enduring belief:{" "}
              <span className="font-semibold text-green">every act of kindness can create hope, and every step towards helping others can contribute to a brighter future.</span>
            </p>
            <p className="mt-4 border-l-4 border-green pl-4 italic text-ink">
              Together, we aspire to protect rights, empower communities, and restore hope for generations to come.
            </p>
          </details>
        </div>
        </div>
      </section>

      {/* President's message: portrait beside the letter */}
      <section className="bg-paper">
        <div className="wrap grid items-start gap-10 py-16 md:grid-cols-[1fr_2fr] md:gap-16 md:py-20">
          <div className="reveal-left md:sticky md:top-28">
            <PhotoSlot label="Ayesha Tufail" src="/team/ayesha-tufail.jpeg" className="aspect-[4/5]" sizes="(min-width: 768px) 33vw, 100vw" />
            <p className="mt-5 text-xl font-bold">Ayesha Tufail</p>
            <p className="text-sm font-semibold text-green">Founder &amp; President</p>
          </div>
          <div className="reveal-right text-lg leading-relaxed text-muted">
            <Eyebrow>President&rsquo;s message</Eyebrow>
            <p className="mt-6">
              At Hope Mission Foundation Pakistan, our mission is guided by compassion, humanity, and the belief that every individual deserves dignity, opportunity, and hope. We strive to support deserving families, promote education, improve access to healthcare, empower youth and women, and raise awareness about human rights and social responsibility.
            </p>
            <p className="mt-4">
              Our commitment extends beyond borders, particularly to the people of Gaza and Palestine, who continue to face immense humanitarian challenges. We believe that standing with vulnerable communities, raising awareness, and supporting humanitarian relief through trusted partners are important steps towards building a more just and compassionate world.
            </p>
            <p className="mt-4">
              Through our planned welfare initiatives, educational support programs, medical assistance, blood donation campaigns, environmental activities, and skills development opportunities, we aim to encourage communities to work together for meaningful and lasting change. We believe that even a small act of kindness can bring hope to a family and make a positive difference in someone&rsquo;s life.
            </p>
            <p className="mt-4">
              None of this vision can be pursued alone. The dedication of our volunteers, the support of our community, and the generosity of those who stand with our mission are essential to creating a stronger and more caring society.
            </p>
            <p className="mt-4">
              Together, let us continue working towards a future where human rights are respected, vulnerable families are supported, and every person has the opportunity to live with dignity and hope.
            </p>
            <p className="mt-6 border-l-4 border-green pl-4 font-semibold italic text-ink">
              May Allah (SWT) guide us, strengthen our efforts, and grant us the ability to serve humanity with sincerity, compassion, and integrity. Ameen.
            </p>
          </div>
        </div>
      </section>

      {/* Mission & vision: centered columns on a tinted band */}
      <section className="bg-mint">
        <div className="wrap grid gap-14 py-20 text-center md:grid-cols-2 md:gap-20">
          {missionVision.map((c) => (
            <div key={c.label} className={`mx-auto max-w-lg ${c.label === "Our Mission" ? "reveal-left" : "reveal-right"}`}>
              <h2 className="flex items-center justify-center gap-4 text-2xl font-extrabold">
                <span className="h-0.5 w-10 bg-red" aria-hidden />
                {c.label}
                <span className="h-0.5 w-10 bg-red" aria-hidden />
              </h2>
              <h3 className="mt-6 text-lg font-bold">{c.heading}</h3>
              <p className="mt-4 font-semibold leading-relaxed text-ink">{c.paras[0]}</p>
              <p className="mt-4 leading-relaxed text-muted">{c.paras[1]}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core values: list on a glass panel over a darkened photo */}
      <section className="pt-24">
        <div className="reveal wrap text-center">
          <Eyebrow>Our core values</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">The principles that guide us</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">
            Every project, every decision, and every act of service at Hope Mission Foundation Pakistan is grounded in these values.
          </p>
        </div>
        <div className="relative mt-12 overflow-hidden">
          <Image src="/impact/volunteers.jpeg" alt="" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-navy/80" aria-hidden />
          <div className="wrap relative py-20">
            <ul className="reveal mx-auto grid max-w-5xl gap-4 rounded-2xl border border-white/15 bg-white/10 p-8 backdrop-blur-sm sm:grid-cols-2 md:p-12 lg:grid-cols-3">
              {coreValues.map((v) => (
                <li key={v.name} className="flex items-center gap-4 rounded-xl px-3 py-3 text-white transition hover:bg-white/10">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime/20 text-lime">
                    <Icon name={v.icon} className="h-5 w-5" />
                  </span>
                  <span className="font-semibold">{v.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* What we stand for: card grid */}
      <section className="bg-paper">
        <div className="wrap py-24">
          <div className="reveal text-center">
            <Eyebrow>What we stand for</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">Where we put our hands to work</h2>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {standFor.map((f, i) => (
              <article key={f.title} className={`${i % 2 ? "reveal-right" : "reveal-left"} group flex flex-col overflow-hidden rounded-2xl border border-rule bg-white transition hover:-translate-y-1 hover:border-green hover:shadow-lg`}>
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image src={f.photo} alt={f.title} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  <span className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white font-extrabold text-green shadow transition group-hover:bg-green group-hover:text-white">
                    {i + 1}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-8">
                  <h3 className="text-xl font-bold">{f.title}</h3>
                  <p className="mt-3 flex-1 leading-relaxed text-muted">{f.text}</p>
                  <Link href="/get-involved#support" className="mt-6 inline-flex self-start rounded-full bg-red px-6 py-2.5 text-sm font-bold text-white transition hover:bg-red-bright">
                    Donate now
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Key initiatives: icon tiles, centered so the odd last row has no empty cell */}
      <section className="wrap py-24">
        <div className="reveal text-center">
          <Eyebrow>Our key initiatives</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">Our proposed project areas</h2>
        </div>
        <ul className="mt-14 flex flex-wrap justify-center gap-5">
          {initiatives.map((w, i) => (
            <li
              key={w.text}
              className="reveal group relative flex w-full items-start gap-5 overflow-hidden rounded-2xl border border-rule bg-white p-6 transition hover:-translate-y-1 hover:border-green hover:shadow-lg sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.84rem)]"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-mint text-green transition group-hover:bg-green group-hover:text-white">
                <Icon name={w.icon} className="h-6 w-6" />
              </span>
              <p className="pt-2.5 font-semibold leading-snug">{w.text}</p>
              <span className="absolute -bottom-3 right-3 text-6xl font-extrabold text-green/10" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Our approach: headline, then the approach as four numbered steps */}
      <section className="relative overflow-hidden bg-green-dark text-white">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-lime/10 blur-3xl" aria-hidden />
        <div className="wrap relative py-24">
          <div className="reveal mx-auto max-w-3xl text-center">
            <Eyebrow light>Our approach</Eyebrow>
            <p className="mt-6 text-2xl font-bold leading-snug md:text-4xl">
              We believe meaningful welfare begins with <span className="text-lime">understanding community needs</span> and using available resources responsibly.
            </p>
          </div>
          <ol className="relative mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {approachSteps.map((st, i) => (
              <li key={st.title} className={`${i % 2 ? "reveal-right" : "reveal-left"} relative rounded-2xl border border-white/10 bg-white/5 p-8 transition hover:-translate-y-1 hover:bg-white/10`}>
                <span className="relative grid h-14 w-14 place-items-center rounded-full bg-lime text-green-dark shadow-lg">
                  <Icon name={st.icon} className="h-6 w-6" />
                </span>
                <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-lime">Step {i + 1}</p>
                <h3 className="mt-2 text-xl font-bold">{st.title}</h3>
                <p className="mt-3 leading-relaxed text-white/75">{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Join us */}
      <section className="reveal wrap py-24 text-center">
        <Eyebrow>Join us in making a difference</Eyebrow>
        <p className="mx-auto mt-8 max-w-3xl text-2xl font-semibold leading-relaxed md:text-3xl">
          Positive change begins when people work together. Whether through volunteering, supporting a welfare initiative, sharing awareness, or contributing resources, every sincere effort can help strengthen a community.
        </p>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Together, we can work towards a more compassionate, inclusive, and hopeful Pakistan.
        </p>
        <p className="mt-10 font-bold">Hope Mission Foundation Pakistan</p>
        <p className="italic text-muted">Protecting Rights, Restoring Hope</p>
        <div className="mt-10 flex justify-center">
          <Button href="/get-involved">Get involved</Button>
        </div>
      </section>
    </>
  );
}
