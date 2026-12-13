"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Bookmark, Clock3, Search, Trash2 } from "lucide-react";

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
  useCreateMySeminaryLibrarySavedSearchMutation,
  useDeleteMySeminaryLibrarySavedSearchMutation,
  useMySeminaryLibraryBookmarksQuery,
  useMySeminaryLibraryReadingHistoryQuery,
  useMySeminaryLibrarySavedSearchesQuery,
} from "@/features/seminary/seminary.hooks";
import type {
  SeminaryLibraryResource,
  SeminaryLibraryResourceCategory,
} from "@/features/seminary/seminary.types";
import { toApiError } from "@/lib/http-client";
import { useToast } from "@/hooks/use-toast";

const categories: { value: SeminaryLibraryResourceCategory; label: string }[] =
  [
    { value: "EBOOK", label: "E-Books" },
    { value: "ACADEMIC_JOURNAL", label: "Academic Journals" },
    { value: "THESIS_DISSERTATION", label: "Thesis & Dissertations" },
    { value: "ARCHIVE_COLLECTION", label: "Archives & Collections" },
  ];

const slug = (resource: SeminaryLibraryResource) =>
  `${resource.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}-${resource.id}`;

const tabs = [
  ["bookmarks", "My Bookmarks"],
  ["history", "My Reading History"],
  ["searches", "Saved Searches"],
] as const;

function MyLibraryContent() {
  const query = useSearchParams();
  const requestedTab = query.get("tab");
  const tab = tabs.some(([value]) => value === requestedTab)
    ? (requestedTab as (typeof tabs)[number][0])
    : "bookmarks";
  const { toast } = useToast();
  const [label, setLabel] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<
    "ALL" | SeminaryLibraryResourceCategory
  >("ALL");
  const bookmarks = useMySeminaryLibraryBookmarksQuery();
  const history = useMySeminaryLibraryReadingHistoryQuery();
  const savedSearches = useMySeminaryLibrarySavedSearchesQuery();
  const saveSearch = useCreateMySeminaryLibrarySavedSearchMutation();
  const deleteSearch = useDeleteMySeminaryLibrarySavedSearchMutation();
  const personalError = bookmarks.error || history.error || savedSearches.error;

  const saveCurrentSearch = async () => {
    try {
      await saveSearch.mutateAsync({
        label: label || undefined,
        query: search || undefined,
        category: category === "ALL" ? undefined : category,
      });
      setLabel("");
      toast({
        title: "Search saved",
        description: "You can run it again from this page.",
      });
    } catch (error) {
      toast({
        variant: "error",
        title: "Unable to save search",
        description: toApiError(error).message,
      });
    }
  };

  const resources =
    tab === "bookmarks" ? bookmarks.data?.data : history.data?.data;

  return (
    <main className="min-h-screen bg-[#f8faf9] px-6 py-12 text-[#0b3327] lg:px-20">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/resources"
          className="text-sm font-semibold text-primary hover:underline"
        >
          ← Back to Digital Library
        </Link>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-bold">My Library</h1>
            <p className="mt-2 text-[#50625c]">
              Your saved resources, recent reading, and reusable searches.
            </p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#0b3327]/10 pb-4">
          {tabs.map(([value, labelText]) => (
            <Button
              key={value}
              asChild
              variant={tab === value ? "default" : "outline"}
              className="rounded-full"
            >
              <Link href={`/resources/my-library?tab=${value}`}>
                {labelText}
              </Link>
            </Button>
          ))}
        </div>

        {personalError ? (
          <section className="mt-8 rounded-2xl border bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-bold">Sign in to use My Library</h2>
            <p className="mt-2 text-sm text-[#50625c]">
              Bookmarks, reading history, and saved searches are private to your
              account.
            </p>
            <Button asChild className="mt-5">
              <Link href="/auth/access">Sign in</Link>
            </Button>
          </section>
        ) : tab === "searches" ? (
          <section className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveCurrentSearch();
              }}
              className="rounded-2xl border bg-white p-6 shadow-sm"
            >
              <h2 className="text-xl font-bold">Save a search</h2>
              <Input
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                className="mt-5"
                placeholder="Name this search (optional)"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="mt-3"
                placeholder="Search terms"
              />
              <Select
                value={category}
                onValueChange={(value) => setCategory(value as typeof category)}
              >
                <SelectTrigger className="mt-3">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All resource types</SelectItem>
                  {categories.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button className="mt-4 w-full" disabled={saveSearch.isPending}>
                <Search className="size-4" /> Save search
              </Button>
            </form>
            <div className="space-y-3">
              {savedSearches.data?.data.length ? (
                savedSearches.data.data.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 rounded-xl border bg-white p-5 shadow-sm"
                  >
                    <Link
                      href={`/resources?search=${encodeURIComponent(item.query ?? "")}${item.category ? `&category=${item.category}` : ""}`}
                      className="min-w-0"
                    >
                      <p className="font-bold">
                        {item.label || item.query || "Filtered resource search"}
                      </p>
                      <p className="mt-1 text-sm text-[#50625c]">
                        {item.category
                          ? categories.find(
                              (category) => category.value === item.category,
                            )?.label
                          : "All resources"}
                      </p>
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteSearch.mutate(item.id)}
                      aria-label="Delete saved search"
                    >
                      <Trash2 className="size-4 text-red-600" />
                    </Button>
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-[#50625c]">
                  No searches saved yet.
                </p>
              )}
            </div>
          </section>
        ) : (
          <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resources?.length ? (
              resources.map((resource) => (
                <article
                  key={resource.id}
                  className="rounded-2xl border bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-2 text-primary">
                    {tab === "bookmarks" ? (
                      <Bookmark className="size-4" />
                    ) : (
                      <Clock3 className="size-4" />
                    )}
                    <span className="text-xs font-bold uppercase tracking-wide">
                      {tab === "bookmarks"
                        ? "Saved resource"
                        : "Recently viewed"}
                    </span>
                  </div>
                  <h2 className="mt-4 line-clamp-2 text-lg font-bold">
                    {resource.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#50625c]">
                    {resource.author || "Author not specified"}
                  </p>
                  <Button asChild variant="outline" className="mt-5 w-full">
                    <Link href={`/resources/${slug(resource)}`}>
                      Open resource
                    </Link>
                  </Button>
                </article>
              ))
            ) : (
              <p className="col-span-full rounded-xl border border-dashed bg-white p-10 text-center text-sm text-[#50625c]">
                {tab === "bookmarks"
                  ? "Save a resource to create your bookmark list."
                  : "Resources you open will appear in your reading history."}
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

export default function MyLibraryPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f8faf9] px-6 py-12 text-[#0b3327] lg:px-20">
          <p className="mx-auto max-w-6xl text-sm text-[#50625c]">
            Loading your library…
          </p>
        </main>
      }
    >
      <MyLibraryContent />
    </Suspense>
  );
}
