/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  LoaderCircle,
  Quote,
  Star,
} from "lucide-react";
import {
  IconBrandFacebook,
  IconBrandLinkedin,
  IconBrandWhatsapp,
  IconBrandX,
  IconMail,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import {
  useAddSeminaryLibraryResourceFavoriteMutation,
  usePublicSeminaryLibraryResourceQuery,
  useRecordPublicSeminaryLibraryResourceDownloadMutation,
  useRemoveSeminaryLibraryResourceFavoriteMutation,
} from "@/features/seminary/seminary.hooks";
import type { SeminaryLibraryResourceCategory } from "@/features/seminary/seminary.types";
import { useToast } from "@/hooks/use-toast";
import { toApiError } from "@/lib/http-client";

const categoryLabel: Record<SeminaryLibraryResourceCategory, string> = {
  EBOOK: "E-Book",
  ACADEMIC_JOURNAL: "Academic Journal",
  THESIS_DISSERTATION: "Thesis & Dissertation",
  ARCHIVE_COLLECTION: "Archive & Collection",
};

const formatDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(
        new Date(value),
      )
    : "Not specified";

const referenceCount = (html: string) => (html.match(/<li\b/gi) ?? []).length;

const limitReferences = (html: string, limit: number) => {
  let rendered = 0;
  return html.replace(/<li\b[\s\S]*?<\/li>/gi, (item) => {
    rendered += 1;
    return rendered <= limit ? item : "";
  });
};

export default function PublicLibraryResourcePage() {
  const [showAllReferences, setShowAllReferences] = useState(false);
  const [copiedCitation, setCopiedCitation] = useState<string | null>(null);
  const [isInLibrary, setIsInLibrary] = useState(false);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [downloadsCount, setDownloadsCount] = useState(0);
  const { toast } = useToast();
  const params = useParams<{ resourceSlug: string }>();
  const resourceSlug = Array.isArray(params.resourceSlug)
    ? params.resourceSlug[0]
    : params.resourceSlug;
  const resourceQuery = usePublicSeminaryLibraryResourceQuery(
    resourceSlug ?? "",
  );
  const addFavoriteMutation = useAddSeminaryLibraryResourceFavoriteMutation();
  const removeFavoriteMutation =
    useRemoveSeminaryLibraryResourceFavoriteMutation();
  const downloadMutation =
    useRecordPublicSeminaryLibraryResourceDownloadMutation();
  const resource = resourceQuery.data?.data;

  useEffect(() => {
    if (!resource) return;
    setIsInLibrary(Boolean(resource.isFavorited));
    setFavoritesCount(resource.favorites);
    setDownloadsCount(resource.downloads);
  }, [resource]);
  const referencesTotal = resource?.references
    ? referenceCount(resource.references)
    : 0;
  const referencesHtml =
    resource?.references && !showAllReferences
      ? limitReferences(resource.references, 6)
      : resource?.references;

  if (resourceQuery.isLoading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center text-[#0b3327]">
        <LoaderCircle className="mr-2 size-5 animate-spin" /> Loading library
        resource…
      </main>
    );
  }

  if (!resource) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 text-center text-[#0b3327]">
        <h1 className="font-serif text-3xl font-bold">Resource not found</h1>
        <p className="mt-3 text-sm text-[#31463f]">
          This resource may no longer be published or the link is incomplete.
        </p>
        <Button asChild className="mt-6 bg-[#003f2b] hover:bg-[#07533a]">
          <Link href="/resources">
            <ArrowLeft className="size-4" /> Back to the library
          </Link>
        </Button>
      </main>
    );
  }

  const publicationYear = resource.publicationDate
    ? new Date(resource.publicationDate).getFullYear()
    : "n.d.";
  const publicationLabel =
    resource.journalSection || categoryLabel[resource.category];
  const doiLink = resource.doi
    ? resource.doi.startsWith("http")
      ? resource.doi
      : `https://doi.org/${resource.doi.replace(/^doi:\s*/i, "")}`
    : null;
  const citationIdentifier = doiLink ?? resource.iz ?? "";
  const statisticValue = new Intl.NumberFormat("en").format;
  const shareUrl = typeof window === "undefined" ? "" : window.location.href;
  const shareMessage = encodeURIComponent(resource.title);
  const encodedShareUrl = encodeURIComponent(shareUrl);
  const citations = [
    [
      "APA",
      `${resource.author || "Unknown author"}. (${publicationYear}). ${resource.title}. ${publicationLabel}.`,
    ],
    [
      "AMA",
      `${resource.author || "Unknown author"}. ${resource.title}. ${publicationLabel}. ${publicationYear}.`,
    ],
    [
      "Chicago",
      `${resource.author || "Unknown author"}. ${publicationYear}. “${resource.title}.” ${publicationLabel}.`,
    ],
    [
      "EndNote",
      `${resource.author || "Unknown author"} (${formatDate(resource.publicationDate)}) ${resource.title}. ${publicationLabel}.`,
    ],
    [
      "IEEE",
      `[1] ${resource.author || "Unknown author"}, “${resource.title},” ${publicationLabel}, ${publicationYear}.`,
    ],
    [
      "ISNAD",
      `${resource.author || "Unknown author"}. “${resource.title}.” ${publicationLabel} (${formatDate(resource.publicationDate)}).`,
    ],
    [
      "JAMA",
      `${resource.author || "Unknown author"}. ${resource.title}. ${publicationLabel}. ${publicationYear}.`,
    ],
    [
      "MLA",
      `${resource.author || "Unknown author"}. “${resource.title}.” ${publicationLabel}, ${publicationYear}.`,
    ],
    [
      "Vancouver",
      `${resource.author || "Unknown author"}. ${resource.title}. ${publicationLabel}. ${publicationYear}.`,
    ],
  ] as const;
  const copyCitation = async (style: string, citation: string) => {
    const text = `${citation}${citationIdentifier ? ` ${citationIdentifier}` : ""}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement("textarea");
        input.value = text;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        input.remove();
      }
      setCopiedCitation(style);
      window.setTimeout(() => setCopiedCitation(null), 1800);
    } catch {
      setCopiedCitation(null);
    }
  };

  const handleLibraryToggle = async () => {
    try {
      const response = isInLibrary
        ? await removeFavoriteMutation.mutateAsync(resource.id)
        : await addFavoriteMutation.mutateAsync(resource.id);
      setIsInLibrary(Boolean(response.data.isFavorited));
      setFavoritesCount(response.data.favorites ?? favoritesCount);
      toast({
        title: isInLibrary
          ? "Removed from your library"
          : "Added to your library",
        description: isInLibrary
          ? "This resource is no longer saved to your library."
          : "This resource is now saved to your library.",
      });
    } catch (error) {
      const apiError = toApiError(error);
      toast({
        variant: "error",
        title: "Unable to update your library",
        description:
          apiError.code === "UNAUTHORIZED"
            ? "Please sign in before saving resources to your library."
            : apiError.message,
      });
    }
  };

  const recordDownload = () => {
    void downloadMutation
      .mutateAsync(resource.id)
      .then((response) => {
        setDownloadsCount(response.data.downloads ?? downloadsCount);
      })
      .catch(() => undefined);
  };

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-8 text-[#17352c] sm:px-7 lg:px-12 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <Button
          asChild
          variant="ghost"
          className="mb-5 text-[#0b4b39] hover:bg-white/60"
        >
          <Link href="/resources">
            <ArrowLeft className="size-4" /> Back to Digital Library
          </Link>
        </Button>

        <section className="rounded-3xl border border-white/80 bg-white p-7 shadow-[5px_6px_0_rgba(67,57,42,0.16)] sm:p-10 lg:p-14">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_190px] lg:items-start">
            <div>
              <span className="inline-flex rounded-md border border-[#0b4b39]/20 bg-[#eef5f2] px-3 py-1 text-xs font-bold uppercase text-[#0b4b39]">
                {resource.journalSection || categoryLabel[resource.category]}
              </span>
              <h1 className="mt-6 max-w-5xl bg-linear-to-r from-[#003f2b] via-[#087547] to-[#1b8b57] bg-clip-text font-serif text-4xl font-bold text-transparent sm:text-5xl lg:text-6xl">
                {resource.title}
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#50625c]">
                <span>{categoryLabel[resource.category]}</span>
                <span className="hidden sm:inline">|</span>
                <span>{formatDate(resource.publicationDate)}</span>
                {resource.primaryLanguage && (
                  <>
                    <span className="hidden sm:inline">|</span>
                    <span>{resource.primaryLanguage}</span>
                  </>
                )}
              </div>
              <p className="mt-5 text-lg font-medium text-[#17352c]">
                {resource.author || "Author not specified"}
              </p>
            </div>
            <div className="group mx-auto w-40 perspective-[1000px] sm:w-44">
              {resource.thumbnailUrl ? (
                <img
                  src={resource.thumbnailUrl}
                  alt={`Cover for ${resource.title}`}
                  className="aspect-3/4 w-full origin-left rounded-lg border bg-[#f8faf9] object-contain p-2 shadow-[14px_18px_22px_rgba(16,57,42,0.28),3px_5px_0_rgba(8,63,43,0.18)] transition duration-500 ease-out transform-[rotateY(-8deg)_rotateX(2deg)] group-hover:transform-[rotateY(-2deg)_rotateX(0deg)_translateY(-4px)]"
                />
              ) : (
                <div className="flex aspect-3/4 origin-left items-center justify-center rounded-lg border bg-[#eef5f2] text-[#0b4b39] shadow-[14px_18px_22px_rgba(16,57,42,0.28),3px_5px_0_rgba(8,63,43,0.18)] transition duration-500 ease-out transform-[rotateY(-8deg)_rotateX(2deg)] group-hover:transform-[rotateY(-2deg)_rotateX(0deg)_translateY(-4px)]">
                  <BookOpen className="size-10" />
                </div>
              )}
            </div>
          </div>
          <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_190px] lg:items-center">
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild className="h-12 rounded-full px-8!">
                <a
                  href={resource.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={recordDownload}
                >
                  <Download className="size-5" /> Open PDF
                </a>
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={() =>
                  document
                    .getElementById("resource-citations")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className="h-12 rounded-full border-primary px-8! text-primary hover:bg-primary hover:text-white"
              >
                <Quote className="size-5" /> Cite
              </Button>
            </div>
            <div className="flex justify-start lg:justify-center">
              <Button
                size="lg"
                variant="secondary"
                type="button"
                onClick={handleLibraryToggle}
                disabled={
                  addFavoriteMutation.isPending ||
                  removeFavoriteMutation.isPending
                }
                className="group h-12 gap-x-4 rounded-full pl-8! pr-2! hover:bg-primary hover:text-white"
              >
                {isInLibrary ? "In my library" : "Add to my library"}
                <span className="ml-auto rounded-full bg-primary p-2 text-white transition-colors group-hover:bg-white group-hover:text-primary">
                  <Star
                    className="size-3.5"
                    fill={isInLibrary ? "currentColor" : "none"}
                  />
                </span>
              </Button>
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-8">
            <article className="rounded-3xl border border-white/80 bg-white p-7 shadow-[5px_6px_0_rgba(67,57,42,0.16)] sm:p-10">
              <h2 className="font-serif text-3xl font-bold">Abstract</h2>
              <p className="mt-6 whitespace-pre-line text-[1.05rem] leading-8 text-[#344840]">
                {resource.abstract ||
                  resource.description ||
                  "No abstract has been provided for this resource."}
              </p>

              {resource.keywords.length > 0 && (
                <section className="mt-12">
                  <h2 className="font-serif text-3xl font-bold">Keywords</h2>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {resource.keywords.map((keyword) => (
                      <span
                        key={keyword}
                        className="rounded-full bg-[#eef5f2] px-3 py-1.5 text-sm font-medium text-[#0b4b39]"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {resource.references && (
                <section className="mt-12 border-t border-[#0b3327]/10 pt-10">
                  <h2 className="font-serif text-3xl font-bold">References</h2>
                  <div
                    className="prose prose-stone mt-5 max-w-none leading-7 text-[#344840] [&_ol]:pl-6 [&_li]:my-2"
                    dangerouslySetInnerHTML={{ __html: referencesHtml ?? "" }}
                  />
                  {referencesTotal > 6 && (
                    <div className="mt-7 flex justify-center">
                      <Button
                        type="button"
                        size="lg"
                        onClick={() => setShowAllReferences((value) => !value)}
                        className="min-w-40 h-12! rounded-full bg-primary px-6 text-white hover:bg-primary/90"
                      >
                        {showAllReferences ? (
                          <>
                            <ChevronUp className="size-5" /> Show less
                          </>
                        ) : (
                          <>
                            <ChevronDown className="size-5" /> Show all (
                            {referencesTotal})
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </section>
              )}
            </article>

            <section className="rounded-3xl border border-white/80 bg-white p-7 shadow-[5px_6px_0_rgba(67,57,42,0.16)] sm:p-10">
              <h2 className="font-serif text-3xl font-bold">Details</h2>
              <dl className="mt-7 grid gap-x-12 gap-y-7 sm:grid-cols-2">
                {[
                  ["Primary language", resource.primaryLanguage],
                  ["Subjects", resource.subjects.join(", ")],
                  ["Journal section", resource.journalSection],
                  ["Publication date", formatDate(resource.publicationDate)],
                  ["Author / editor", resource.author],
                  ["Resource type", categoryLabel[resource.category]],
                  ["DOI", resource.doi],
                  ["IZ", resource.iz],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div
                      key={label as string}
                      className="border-b border-[#0b3327]/10 pb-5"
                    >
                      <dt className="text-xs font-bold uppercase tracking-wider text-[#687771]">
                        {label}
                      </dt>
                      <dd className="mt-2 font-semibold text-[#17352c]">
                        {value}
                      </dd>
                    </div>
                  ))}
              </dl>
            </section>

            <section
              id="resource-citations"
              className="rounded-3xl border border-white/80 bg-white p-7 shadow-[5px_6px_0_rgba(67,57,42,0.16)] sm:p-10"
            >
              <h2 className="font-serif text-3xl font-bold">Cite</h2>
              <div className="mt-7 divide-y divide-[#0b3327]/10">
                {citations.map(([style, citation]) => (
                  <div
                    key={style}
                    className="grid gap-10 py-5 sm:grid-cols-[80px_minmax(0,1fr)_auto] sm:items-center"
                  >
                    <p className="font-bold text-[#17352c]">{style}</p>
                    <p className="text-sm text-[#50625c]">
                      {citation}
                      {citationIdentifier && (
                        <>
                          {" "}
                          {doiLink ? (
                            <a
                              href={doiLink}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-[#0b4b39] underline decoration-[#0b4b39]/40 underline-offset-2 hover:text-primary"
                            >
                              {doiLink}
                            </a>
                          ) : (
                            citationIdentifier
                          )}
                        </>
                      )}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Copy ${style} citation`}
                      onClick={() => copyCitation(style, citation)}
                    >
                      {copiedCitation === style ? (
                        <Check className="size-4" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-white/80 bg-white p-7 text-center shadow-[5px_6px_0_rgba(67,57,42,0.16)] sm:p-10">
              <a
                href="https://creativecommons.org/licenses/by-nc/4.0/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-col items-center gap-4 text-sm leading-6 text-[#344840] hover:text-primary"
              >
                <img
                  src="https://licensebuttons.net/l/by-nc/4.0/88x31.png"
                  alt="Creative Commons Attribution-NonCommercial 4.0 International License"
                  className="h-auto w-22"
                />
                <span>
                  This resource is licensed under a{" "}
                  <span className="font-medium underline">
                    Creative Commons Attribution-NonCommercial 4.0 International
                    License
                  </span>
                  .
                </span>
              </a>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-white/80 bg-white p-6 shadow-[5px_6px_0_rgba(67,57,42,0.16)]">
              <h2 className="font-serif text-2xl font-bold">
                Article statistics
              </h2>
              <dl className="mt-5 divide-y divide-[#0b3327]/10">
                {[
                  ["Total article views", statisticValue(resource.views)],
                  ["Total article downloads", statisticValue(downloadsCount)],
                  ["Total favorites", statisticValue(favoritesCount)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <dt className="text-sm text-[#344840]">{label}</dt>
                    <dd className="font-bold text-primary">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="rounded-3xl border border-white/80 bg-white p-6 shadow-[5px_6px_0_rgba(67,57,42,0.16)]">
              <h2 className="font-serif text-2xl font-bold">Resource file</h2>
              <p className="mt-4 truncate text-sm text-[#50625c]">
                {resource.fileName}
              </p>
              <Button
                asChild
                className="mt-5 w-full bg-[#003f2b] hover:bg-[#07533a]"
              >
                <a
                  href={resource.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={recordDownload}
                >
                  <Download className="size-4" /> Open / download
                </a>
              </Button>
            </section>
            <section className="rounded-3xl border border-white/80 bg-white p-6 shadow-[5px_6px_0_rgba(67,57,42,0.16)]">
              <h2 className="font-serif text-2xl font-bold">Explore</h2>
              <Button asChild variant="outline" className="mt-5 w-full">
                <Link href="/resources">
                  <FileText className="size-4" /> Browse library
                </Link>
              </Button>
              <Button asChild variant="ghost" className="mt-2 w-full">
                <a href={resource.fileUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" /> Source link
                </a>
              </Button>
            </section>
            <section className="rounded-3xl border border-white/80 bg-white p-6 shadow-[5px_6px_0_rgba(67,57,42,0.16)]">
              <h2 className="font-serif text-2xl font-bold">Share</h2>
              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  {
                    label: "Facebook",
                    href: `https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}`,
                    icon: <IconBrandFacebook className="size-4" />,
                  },
                  {
                    label: "X",
                    href: `https://x.com/intent/post?url=${encodedShareUrl}&text=${shareMessage}`,
                    icon: <IconBrandX className="size-4" />,
                  },
                  {
                    label: "LinkedIn",
                    href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedShareUrl}`,
                    icon: <IconBrandLinkedin className="size-4" />,
                  },
                  {
                    label: "WhatsApp",
                    href: `https://wa.me/?text=${shareMessage}%20${encodedShareUrl}`,
                    icon: <IconBrandWhatsapp className="size-4" />,
                  },
                  {
                    label: "Email",
                    href: `mailto:?subject=${shareMessage}&body=${encodedShareUrl}`,
                    icon: <IconMail className="size-4" />,
                  },
                ].map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target={
                      item.href.startsWith("mailto:") ? undefined : "_blank"
                    }
                    rel="noreferrer"
                    aria-label={`Share on ${item.label}`}
                    className="flex size-10 items-center justify-center rounded-full border border-[#0b3327]/20 text-[#0b4b39] transition hover:border-primary hover:bg-primary hover:text-white"
                  >
                    {item.icon}
                  </a>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
