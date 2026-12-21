import { Footer } from "@/components/landing/Footer";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  items?: string[];
};

type LegalDocumentProps = {
  title: string;
  updated: string;
  intro: string[];
  sections: LegalSection[];
};

export function LegalDocument({ title, updated, intro, sections }: LegalDocumentProps) {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <article className="mx-auto w-full max-w-[800px] px-6 pt-36 pb-24 md:pt-44">
        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900">{title}</h1>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Last updated: {updated}
        </p>
        <div className="mt-8 space-y-4 text-[17px] leading-relaxed text-slate-600">
          {intro.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        {sections.map((section, index) => (
          <section key={section.heading} className="mt-12">
            <h2 className="text-2xl font-black text-slate-900">
              {index + 1}. {section.heading}
            </h2>
            {section.paragraphs?.map((text) => (
              <p key={text} className="mt-4 text-[17px] leading-relaxed text-slate-600">
                {text}
              </p>
            ))}
            {section.items && (
              <ul className="mt-4 list-disc space-y-2 pl-6 text-[17px] leading-relaxed text-slate-600">
                {section.items.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
      <Footer />
    </div>
  );
}
