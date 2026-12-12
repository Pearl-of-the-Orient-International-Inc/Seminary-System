import Link from "next/link";

const guides = [
  [
    "Search the catalogue",
    "Use the search field and resource-type filter to narrow the library.",
  ],
  [
    "Save resources",
    "Sign in, then select Add to my library on a resource page to bookmark it.",
  ],
  [
    "Use your personal library",
    "Open My Library to revisit bookmarks, reading history, and saved searches.",
  ],
  [
    "Download and cite",
    "Open the resource file from its detail page, then use Cite or Citation Generator.",
  ],
];

export default function UserGuidesPage() {
  return (
    <main className="min-h-screen bg-[#f8faf9] px-6 py-12 text-[#0b3327] lg:px-20">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/resources"
          className="text-sm font-semibold text-primary hover:underline"
        >
          ← Back to Digital Library
        </Link>
        <h1 className="mt-5 font-serif text-4xl font-bold">
          Digital Library User Guides
        </h1>
        <p className="mt-2 text-[#50625c]">
          A quick guide to finding, saving, and citing learning resources.
        </p>
        <ol className="mt-8 space-y-4">
          {guides.map(([title, description], index) => (
            <li
              key={title}
              className="flex gap-5 rounded-2xl border bg-white p-6 shadow-sm"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-white">
                {index + 1}
              </span>
              <div>
                <h2 className="font-bold">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-[#50625c]">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
