import Link from "next/link";
import { BookOpen, Compass, Search } from "lucide-react";

const guides = [
  [
    "Introduction to Theology",
    "Build a solid research path through Scripture, doctrine, and historical theology.",
  ],
  [
    "Chaplaincy Ministry",
    "Find pastoral-care, crisis response, ethics, and ministry-practice resources.",
  ],
  [
    "Contemporary Church Issues",
    "Explore resources for leadership, culture, mission, and Christian ethics today.",
  ],
];

export default function ResearchGuidesPage() {
  return (
    <main className="min-h-screen bg-[#f8faf9] px-6 py-12 text-[#0b3327] lg:px-20">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/resources"
          className="text-sm font-semibold text-primary hover:underline"
        >
          ← Back to Digital Library
        </Link>
        <h1 className="mt-5 font-serif text-4xl font-bold">Research Guides</h1>
        <p className="mt-2 max-w-2xl text-[#50625c]">
          Curated starting points for study and ministry research.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {guides.map(([title, description], index) => (
            <article
              key={title}
              className="rounded-2xl border bg-white p-6 shadow-sm"
            >
              <div className="flex size-11 items-center justify-center rounded-xl bg-[#eef5f2] text-primary">
                {index === 0 ? (
                  <BookOpen />
                ) : index === 1 ? (
                  <Compass />
                ) : (
                  <Search />
                )}
              </div>
              <h2 className="mt-5 text-xl font-bold">{title}</h2>
              <p className="mt-3 text-sm leading-6 text-[#50625c]">
                {description}
              </p>
              <Link
                href={`/resources?search=${encodeURIComponent(title)}`}
                className="mt-6 inline-block text-sm font-bold text-primary hover:underline"
              >
                Search this topic →
              </Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
