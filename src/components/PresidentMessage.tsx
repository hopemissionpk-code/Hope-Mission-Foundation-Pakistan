import { PhotoSlot } from "@/components/ui";

// Founder's portrait beside her message, used on About and Structure.
export default function PresidentMessage({ className = "" }: { className?: string }) {
  return (
    <div className={`wrap grid items-start gap-10 border-b-2 border-green py-16 md:grid-cols-[1fr_3fr] md:gap-12 md:py-20 ${className}`}>
      <div className="rise relative mr-5 mt-5">
        <span className="absolute -left-5 -top-5 h-full w-full rounded-lg border-2 border-green" aria-hidden />
        <PhotoSlot label="Ayesha Tufail" src="/team/ayesha-tufail.jpeg" className="aspect-[4/3] rounded-lg" sizes="(min-width: 768px) 25vw, 100vw" />
      </div>
      <div className="rise leading-loose text-ink">
        <h2 className="text-3xl font-extrabold md:text-4xl">President&rsquo;s Message</h2>
        <p className="mt-5 font-bold">Ayesha Tufail <span className="font-semibold text-green">· Founder &amp; President</span></p>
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
      </div>
    </div>
  );
}
