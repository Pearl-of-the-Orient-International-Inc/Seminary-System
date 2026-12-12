"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePublicSeminaryLibraryResourcesQuery } from "@/features/seminary/seminary.hooks";

const categoryName: Record<string, string> = {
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
    : "n.d.";

export default function CitationGeneratorPage() {
  const resources =
    usePublicSeminaryLibraryResourcesQuery({ limit: 100 }).data?.data ?? [];
  const [selected, setSelected] = useState("");
  const [copied, setCopied] = useState("");
  const resource = resources.find((item) => item.id === selected);
  const publicationYear = resource?.publicationDate
    ? new Date(resource.publicationDate).getFullYear()
    : "n.d.";
  const publicationLabel = resource
    ? resource.journalSection || categoryName[resource.category]
    : "";
  const doiLink = resource?.doi
    ? resource.doi.startsWith("http")
      ? resource.doi
      : `https://doi.org/${resource.doi.replace(/^doi:\s*/i, "")}`
    : null;
  const citations = useMemo(
    () =>
      !resource
        ? []
        : [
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
          ],
    [publicationLabel, publicationYear, resource],
  );
  const copy = async (style: string, text: string) => {
    await navigator.clipboard.writeText(`${text} ${doiLink ?? ""}`.trim());
    setCopied(style);
    window.setTimeout(() => setCopied(""), 1500);
  };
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
          Citation Generator
        </h1>
        <p className="mt-2 text-[#50625c]">
          Choose a library resource to copy a ready-to-use citation.
        </p>
        <Select value={selected} onValueChange={setSelected}>
          <SelectTrigger className="mt-8 h-12 w-full bg-white">
            <SelectValue placeholder="Choose a resource" />
          </SelectTrigger>
          <SelectContent>
            {resources.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <section className="mt-6 divide-y rounded-2xl border bg-white px-6 shadow-sm">
          {citations.length ? (
            citations.map(([style, text]) => (
              <div
                key={style}
                className="grid gap-4 py-5 sm:grid-cols-[90px_1fr_auto] sm:items-center"
              >
                <strong>{style}</strong>
                <p className="text-sm leading-6 text-[#50625c]">
                  {text}
                  {doiLink && (
                    <>
                      {" "}
                      <a
                        href={doiLink}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-[#0b4b39] underline decoration-[#0b4b39]/40 underline-offset-2 hover:text-primary"
                      >
                        {doiLink}
                      </a>
                    </>
                  )}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => copy(style, text)}
                  aria-label={`Copy ${style} citation`}
                >
                  {copied === style ? (
                    <Check className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
              </div>
            ))
          ) : (
            <p className="py-10 text-center text-sm text-[#50625c]">
              Select a resource to generate citations.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
