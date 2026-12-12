"use client";

import Link from "next/link";
import { Bell, CalendarClock } from "lucide-react";

import { usePublicSeminaryAnnouncementsQuery } from "@/features/seminary/seminary.hooks";

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
    new Date(value),
  );

export default function ResourceAnnouncementsPage() {
  const announcementsQuery = usePublicSeminaryAnnouncementsQuery();
  const announcements = announcementsQuery.data?.data ?? [];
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
          Library Announcements
        </h1>
        <p className="mt-2 text-[#50625c]">
          Published notices, events, and updates from the seminary.
        </p>
        <section className="mt-8 space-y-4">
          {announcementsQuery.isLoading ? (
            <p className="text-sm text-[#50625c]">Loading announcements…</p>
          ) : announcements.length ? (
            announcements.map((item) => (
              <article
                key={item.id}
                className="flex gap-5 rounded-2xl border bg-white p-6 shadow-sm"
              >
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#eef5f2] text-primary">
                  {item.kind === "EVENT" ? <CalendarClock /> : <Bell />}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#c48a17]">
                    {item.kind === "EVENT" ? "Event" : "Announcement"} ·{" "}
                    {formatDate(item.startsAt)}
                  </p>
                  <h2 className="mt-2 text-xl font-bold">{item.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-[#50625c]">
                    {item.summary || "No summary has been provided."}
                  </p>
                  {item.location && (
                    <p className="mt-3 text-sm font-medium text-primary">
                      {item.location}
                    </p>
                  )}
                </div>
              </article>
            ))
          ) : (
            <p className="rounded-xl border border-dashed bg-white p-10 text-center text-sm text-[#50625c]">
              No published announcements yet.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
