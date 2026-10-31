import { PhotoSlot } from "@/components/ui";

// A leader's portrait beside their message, used on About and Structure.
function Message({ heading, name, role, photo, aspect = "aspect-[4/3]", className = "", children }: { heading: string; name: string; role: string; photo: string; aspect?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`wrap grid items-start gap-10 border-b-2 border-green py-16 md:grid-cols-[1fr_3fr] md:gap-12 md:py-20 ${className}`}>
      <div className="rise relative mr-5 mt-5">
        <span className="absolute -left-5 -top-5 h-full w-full rounded-lg border-2 border-green" aria-hidden />
        <PhotoSlot label={name} src={photo} className={`${aspect} rounded-lg`} sizes="(min-width: 768px) 25vw, 100vw" />
      </div>
      <div className="rise leading-loose text-ink">
        <h2 className="text-3xl font-extrabold md:text-4xl">{heading}</h2>
        <p className="mt-5 font-bold">{name} <span className="font-semibold text-green">· {role}</span></p>
        {children}
      </div>
    </div>
  );
}

export function CoFounderMessage({ className = "" }: { className?: string }) {
  return (
    <Message heading="Co-Founder’s Message" name="Hafiz Talha Abubakar" role="Co-Founder" photo="/team/hafiz-talha-abubakar-portrait.jpeg" aspect="aspect-[5/7]" className={className}>
      <p className="mt-6">
        At Hope Mission Foundation Pakistan, we believe humanity is not merely a word; it is a responsibility. It calls us to stand beside those who suffer, speak for those whose voices go unheard, and bring hope to those who feel forgotten.
      </p>
      <p className="mt-6">
        Our mission is to support vulnerable families, promote education and healthcare, empower women and youth, protect human rights, and create opportunities for those in need. We believe every human being deserves dignity, justice, and equal opportunities, regardless of background or circumstances.
      </p>
      <p className="mt-6">
        Our hearts remain with the people of Gaza and Palestine, reminding us that standing against injustice and protecting innocent lives is a shared moral responsibility. We are equally committed to environmental protection, clean water, tree plantation, and building a healthier, more sustainable future for generations to come.
      </p>
      <p className="mt-6 font-bold italic">
        Our mission is simple: to serve humanity without discrimination, defend human dignity without fear, protect our environment with responsibility, and become a voice for those who cannot make themselves heard.
      </p>
    </Message>
  );
}

export default function PresidentMessage({ className = "" }: { className?: string }) {
  return (
    <Message heading="President’s Message" name="Ayesha Tufail" role="Founder & President" photo="/team/ayesha-tufail.jpeg" aspect="aspect-[3/4]" className={className}>
        <p className="mt-6">
          At Hope Mission Foundation Pakistan, our mission is guided by compassion, humanity, and the belief that every individual deserves dignity, opportunity, and hope. We strive to support deserving families, promote education, improve access to healthcare, empower youth and women, and raise awareness about human rights and social responsibility.
        </p>
        <p className="mt-6">
          Our commitment extends beyond borders, particularly to the people of Gaza and Palestine, who continue to face immense humanitarian challenges. We believe that standing with vulnerable communities, raising awareness, and supporting humanitarian relief through trusted partners are important steps towards building a more just and compassionate world.
        </p>
        {/* Summary moves below the text when open, so "read less" sits at the end like the reference. */}
        <details className="group flex flex-col">
          <summary className="mt-6 self-start cursor-pointer list-none text-muted group-open:order-last hover:text-green hover:underline [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">read more</span>
            <span className="hidden group-open:inline">read less</span>
          </summary>
          <p className="mt-6">
            Through our planned welfare initiatives, educational support programs, medical assistance, blood donation campaigns, environmental activities, and skills development opportunities, we aim to encourage communities to work together for meaningful and lasting change. We believe that even a small act of kindness can bring hope to a family and make a positive difference in someone&rsquo;s life.
          </p>
          <p className="mt-6">
            None of this vision can be pursued alone. The dedication of our volunteers, the support of our community, and the generosity of those who stand with our mission are essential to creating a stronger and more caring society.
          </p>
          <p className="mt-6">
            Together, let us continue working towards a future where human rights are respected, vulnerable families are supported, and every person has the opportunity to live with dignity and hope.
          </p>
          <p className="mt-6 font-bold">
            May Allah (SWT) guide us, strengthen our efforts, and grant us the ability to serve humanity with sincerity, compassion, and integrity. Ameen.
          </p>
        </details>
    </Message>
  );
}
