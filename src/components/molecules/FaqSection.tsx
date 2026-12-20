import type { FaqItem } from '@/lib/seo';

interface FaqSectionProps {
  title: string;
  items: FaqItem[];
  className?: string;
}

const FaqSection = ({ title, items, className = '' }: FaqSectionProps) => {
  if (items.length === 0) return null;

  return (
    <section className={`mx-auto w-full max-w-3xl py-8 ${className}`}>
      <h2 className="mb-4 text-center text-xl font-bold text-gray-800">{title}</h2>
      <div className="space-y-2.5">
        {items.map((item) => (
          <details
            key={item.question}
            className="group rounded-xl bg-white/80 px-4 py-3 shadow-sm ring-1 ring-gray-100 open:bg-white"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm sm:text-base font-semibold text-gray-800">
              <span>{item.question}</span>
              <span
                aria-hidden="true"
                className="shrink-0 text-gray-400 transition-transform duration-200 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-2.5 text-sm leading-relaxed text-gray-600">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
};

export default FaqSection;
