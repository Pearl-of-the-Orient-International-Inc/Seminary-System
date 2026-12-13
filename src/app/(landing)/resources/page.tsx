/* eslint-disable @next/next/no-img-element */
/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  HelpCircle,
  Mail,
  Newspaper,
  Phone,
  Search,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  usePublicSeminaryAnnouncementsQuery,
  usePublicSeminaryLibraryResourcesQuery,
} from "@/features/seminary/seminary.hooks";
import type {
  SeminaryLibraryResource,
  SeminaryLibraryResourceCategory,
} from "@/features/seminary/seminary.types";

const resourceTypes: {
  title: string;
  description: string;
  category: SeminaryLibraryResourceCategory;
  icon: LucideIcon;
}[] = [
  {
    title: "E-Books",
    description: "Access thousands of digital books and reference materials.",
    category: "EBOOK",
    icon: BookOpen,
  },
  {
    title: "Academic Journals",
    description: "Scholarly articles and peer-reviewed journals.",
    category: "ACADEMIC_JOURNAL",
    icon: Newspaper,
  },
  {
    title: "Thesis & Dissertations",
    description: "Research papers and academic dissertations.",
    category: "THESIS_DISSERTATION",
    icon: FileText,
  },
  {
    title: "Archives & Collections",
    description: "Historical documents and special collections.",
    category: "ARCHIVE_COLLECTION",
    icon: Archive,
  },
];

const categoryLabel: Record<SeminaryLibraryResourceCategory, string> = {
  EBOOK: "E-Book",
  ACADEMIC_JOURNAL: "Academic Journal",
  THESIS_DISSERTATION: "Thesis & Dissertation",
  ARCHIVE_COLLECTION: "Archive & Collection",
};

const resourceSlug = (resource: SeminaryLibraryResource) =>
  `${resource.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}-${resource.id}`;

const quickLinks = [
  { label: "My Bookmarks", href: "/resources/my-library?tab=bookmarks" },
  { label: "My Reading History", href: "/resources/my-library?tab=history" },
  { label: "Saved Searches", href: "/resources/my-library?tab=searches" },
  { label: "Citation Generator", href: "/resources/citation-generator" },
];

const ResourcesContent = () => {
  const params = useSearchParams();
  const [search, setSearch] = useState(() => params.get("search") ?? "");
  const [category, setCategory] = useState<
    "ALL" | SeminaryLibraryResourceCategory
  >(() => (params.get("category") as SeminaryLibraryResourceCategory) ?? "ALL");
  const [showAll, setShowAll] = useState(false);
  const resourcesQuery = usePublicSeminaryLibraryResourcesQuery({ limit: 100 });
  const announcementsQuery = usePublicSeminaryAnnouncementsQuery();
  const resources = resourcesQuery.data?.data ?? [];
  const announcements = announcementsQuery.data?.data ?? [];
  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();
    return resources.filter((resource) => {
      const matchesCategory =
        category === "ALL" || resource.category === category;
      const matchesSearch =
        !query ||
        [
          resource.title,
          resource.author,
          resource.description,
          resource.abstract,
          resource.subjects.join(" "),
        ]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [category, resources, search]);
  const visibleResources = showAll
    ? filteredResources
    : filteredResources.slice(0, 4);

  return (
    <main className="bg-white text-[#0b3327]">
      <section className="relative isolate min-h-72 overflow-hidden bg-[#082f25] text-white">
        <Image
          src="/resources.jpg"
          alt="Digital library resources"
          fill
          priority
          sizes="100vw"
          className="absolute inset-0 -z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(0,42,35,0.98)_0%,rgba(0,52,39,0.88)_46%,rgba(0,52,39,0.38)_78%,rgba(0,52,39,0.28)_100%)]" />

        <div className="container mx-auto px-6 py-12 lg:px-20">
          <nav className="flex items-center gap-2 text-xs font-semibold text-white/76">
            <Link href="/" className="hover:text-[#f5b739]">
              Home
            </Link>
            <span>›</span>
            <span className="text-[#f5b739]">Resources</span>
            <span>›</span>
            <span className="text-[#f5b739]">Digital Library</span>
          </nav>

          <h1 className="mt-5 font-serif text-4xl font-bold leading-tight tracking-normal sm:text-5xl">
            Digital Library
          </h1>
          <div className="mt-5 h-1 w-20 bg-[#f5b739]" />
          <p className="mt-5 max-w-xl text-sm leading-6 text-white/88 sm:text-base">
            Access a wide collection of digital resources to support your
            studies, research, and spiritual growth.
          </p>
        </div>
      </section>

      <section className="px-6 py-10 lg:px-20">
        <div className="container mx-auto grid gap-8 lg:grid-cols-[minmax(0,1fr)_310px]">
          <div>
            <section className="rounded-md bg-[#f8faf9] p-6 shadow-[0_12px_30px_rgba(10,51,39,0.06)] ring-1 ring-[#0b3327]/5">
              <h2 className="text-xl font-bold">Search the Library</h2>
              <div className="mt-5 flex flex-col gap-3 md:flex-row">
                <div className="flex min-h-11 flex-1 items-center gap-3 rounded-md border border-[#0b3327]/10 bg-white px-4">
                  <Search className="size-4 text-[#0b4b39]" />
                  <Input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setShowAll(true);
                    }}
                    placeholder="Search books, articles, journals, authors, topics..."
                    className="h-9 border-0 px-0 shadow-none focus-visible:ring-0"
                  />
                </div>
                <Select
                  value={category}
                  onValueChange={(value) => {
                    setCategory(
                      value as "ALL" | SeminaryLibraryResourceCategory,
                    );
                    setShowAll(true);
                  }}
                >
                  <SelectTrigger className="h-11 min-w-52 border-[#0b3327]/10 bg-white text-sm font-semibold text-[#0b3327]">
                    <SelectValue placeholder="All resources" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All resources</SelectItem>
                    {resourceTypes.map((type) => (
                      <SelectItem key={type.category} value={type.category}>
                        {type.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-[#31463f]">
                <span className="font-bold text-[#0b3327]">
                  Popular searches:
                </span>
                {[
                  "Bible Commentary",
                  "Church History",
                  "Systematic Theology",
                  "Ministry",
                  "Christian Ethics",
                ].map((term) => (
                  <Link
                    key={term}
                    href="/resources"
                    className="hover:text-[#c48a17]"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </section>

            <section className="mt-10">
              <h2 className="text-2xl font-bold">Browse by Resource Type</h2>
              <div className="mt-3 h-1 w-16 bg-[#f5b739]" />
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {resourceTypes.map((type) => {
                  const Icon = type.icon;

                  return (
                    <article
                      key={type.title}
                      className="rounded-md border border-[#0b3327]/10 bg-white p-5 text-center shadow-[0_12px_30px_rgba(10,51,39,0.06)]"
                    >
                      <Icon
                        className="mx-auto size-9 text-[#0b4b39]"
                        strokeWidth={1.6}
                      />
                      <h3 className="mt-4 text-sm font-extrabold">
                        {type.title}
                      </h3>
                      <p className="mt-2 text-xs text-[#31463f]">
                        {type.description}
                      </p>
                      <p className="mt-5 text-xs font-bold text-[#c48a17]">
                        {
                          resources.filter(
                            (resource) => resource.category === type.category,
                          ).length
                        }{" "}
                        available
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="mt-10">
              <h2 className="text-2xl font-bold">Featured Resources</h2>
              <div className="mt-3 h-1 w-16 bg-[#f5b739]" />
              {resourcesQuery.isLoading ? (
                <p className="mt-6 text-sm text-[#31463f]">
                  Loading published resources…
                </p>
              ) : visibleResources.length === 0 ? (
                <p className="mt-6 text-sm text-[#31463f]">
                  No published resources match your search yet.
                </p>
              ) : (
                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleResources.map((resource) => (
                    <article
                      key={resource.id}
                      className="overflow-hidden rounded-md border border-[#0b3327]/10 bg-white shadow-[0_12px_30px_rgba(10,51,39,0.06)]"
                    >
                      <div className="flex h-44 items-center justify-center bg-[#eef5f2] p-4">
                        {resource.thumbnailUrl ? (
                          <img
                            src={resource.thumbnailUrl}
                            alt={`Cover for ${resource.title}`}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <BookOpen className="size-10 text-[#0b4b39]" />
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="line-clamp-2 text-sm font-extrabold leading-tight">
                          {resource.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#31463f]">
                          {resource.author || "Author not specified"}
                        </p>
                        <p className="mt-2 text-xs font-bold text-[#c48a17]">
                          {categoryLabel[resource.category]}
                        </p>
                        <p className="mt-3 line-clamp-2 min-h-10 text-xs leading-5 text-[#31463f]">
                          {resource.description ||
                            resource.abstract ||
                            "No description provided."}
                        </p>
                        <Button
                          asChild
                          variant="outline"
                          className="mt-4 h-9 w-full rounded-md bg-white text-xs font-bold text-[#0b4b39] shadow-none"
                        >
                          <Link href={`/resources/${resourceSlug(resource)}`}>
                            View resource <ArrowRight className="size-3" />
                          </Link>
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              <div className="mt-7 flex justify-center">
                <Button
                  onClick={() => setShowAll((value) => !value)}
                  disabled={filteredResources.length <= 4}
                  className="h-11 rounded-md bg-[#003f2b] px-7 text-sm font-semibold text-white shadow-none hover:bg-[#07533a]"
                >
                  {showAll ? "Show Featured" : "View All Resources"}
                  <ArrowRight className="size-4" strokeWidth={2.5} />
                </Button>
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-md bg-[#f8faf9] p-6 shadow-[0_12px_30px_rgba(10,51,39,0.06)] ring-1 ring-[#0b3327]/5">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Bell className="size-5 text-[#c48a17]" />
                Library Announcements
              </h2>
              <div className="mt-5 space-y-5">
                {announcements.length ? (
                  announcements.slice(0, 3).map((item) => {
                    const Icon =
                      item.kind === "EVENT"
                        ? CalendarClock
                        : item.category === "ACADEMIC"
                          ? BookOpen
                          : Bell;

                    return (
                      <article key={item.title} className="flex gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#eef5f2] text-[#0b4b39]">
                          <Icon className="size-5" strokeWidth={1.6} />
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs leading-5 text-[#31463f]">
                            {item.summary || "No summary has been provided."}
                          </p>
                        </div>
                      </article>
                    );
                  })
                ) : (
                  <p className="text-sm text-[#50625c]">
                    No published announcements yet.
                  </p>
                )}
              </div>
              <Link
                href="/resources/announcements"
                className="mt-6 flex items-center gap-2 text-sm font-bold text-[#c48a17] hover:text-[#0b4b39]"
              >
                View All Announcements
                <ArrowRight className="size-4" />
              </Link>
            </section>

            <section className="rounded-md bg-[#f8faf9] p-6 shadow-[0_12px_30px_rgba(10,51,39,0.06)] ring-1 ring-[#0b3327]/5">
              <h2 className="text-lg font-bold">Quick Links</h2>
              <div className="mt-5 space-y-3">
                {quickLinks.map(({ label, href }, index) => (
                  <Link
                    key={label}
                    href={href}
                    className="flex items-center justify-between rounded-md bg-white px-3 py-2 text-sm font-semibold text-[#0b3327] ring-1 ring-[#0b3327]/5 hover:text-[#c48a17]"
                  >
                    <span className="flex items-center gap-2">
                      {index === 0 ? (
                        <Bookmark className="size-4 text-[#0b4b39]" />
                      ) : index === 5 ? (
                        <HelpCircle className="size-4 text-[#0b4b39]" />
                      ) : (
                        <CheckCircle2 className="size-4 text-[#0b4b39]" />
                      )}
                      {label}
                    </span>
                    <ChevronRight className="size-4" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="rounded-md bg-[#f8faf9] p-6 shadow-[0_12px_30px_rgba(10,51,39,0.06)] ring-1 ring-[#0b3327]/5">
              <h2 className="text-lg font-bold">Need Help?</h2>
              <p className="mt-3 text-sm leading-6 text-[#31463f]">
                Our library staff is here to assist you.
              </p>
              <div className="mt-5 space-y-3 text-sm text-[#31463f]">
                <div className="flex items-center gap-3">
                  <Phone className="size-4 text-[#0b4b39]" />
                  <span>(043) 123-4567 loc. 105</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="size-4 text-[#0b4b39]" />
                  <span>library@potsc.edu.ph</span>
                </div>
                <div className="flex items-center gap-3">
                  <Download className="size-4 text-[#0b4b39]" />
                  <span>Mon - Fri: 8:00 AM - 5:00 PM</span>
                </div>
              </div>
              <Button className="mt-6 h-11 w-full rounded-md bg-[#003f2b] px-5 text-sm font-semibold text-white shadow-none hover:bg-[#07533a]">
                Ask a Librarian
                <ArrowRight className="size-4" strokeWidth={2.5} />
              </Button>
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
};

const Page = () => (
  <Suspense
    fallback={
      <main className="min-h-screen bg-white text-[#0b3327]">
        <div className="container mx-auto px-6 py-24 text-sm text-[#50625c] lg:px-20">
          Loading Digital Library…
        </div>
      </main>
    }
  >
    <ResourcesContent />
  </Suspense>
);

export default Page;
