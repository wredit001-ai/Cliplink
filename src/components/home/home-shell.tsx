"use client";

import Link from "next/link";
import { useUserStore } from "@/stores/useUserStore";
import { VideoCard, type VideoCardEditor } from "@/components/portfolio/video-card";
import { JobCard, type JobWithCreator } from "@/components/jobs/job-card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MaxWidth } from "@/components/layout/max-width";

export type PortfolioRow = {
  id: string;
  video_url: string;
  title: string | null;
  thumbnail_url: string | null;
  editor: VideoCardEditor | null;
};

export function HomeShell({
  portfolios,
  jobs,
}: {
  portfolios: PortfolioRow[];
  jobs: JobWithCreator[];
}) {
  const { activeRole } = useUserStore();

  if (activeRole === "editor") {
    return (
      <MaxWidth className="py-10">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Job board
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Open briefs from creators. Message them to collaborate.
            </p>
          </div>
          <Link
            href="/jobs"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            View all jobs
          </Link>
        </div>
        <div className="grid gap-4">
          {jobs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open jobs yet.</p>
          ) : (
            jobs.map((job) => <JobCard key={job.id} job={job} />)
          )}
        </div>
      </MaxWidth>
    );
  }

  return (
    <MaxWidth className="py-10">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Find the perfect editor for your next viral video
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Browse portfolios embedded from YouTube, Vimeo, TikTok, and more — without leaving ClipLink.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {portfolios.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No portfolios yet. Editors can add video links from their profile.
          </p>
        ) : (
          portfolios.map((p) =>
            p.editor ? (
              <VideoCard
                key={p.id}
                videoUrl={p.video_url}
                title={p.title}
                thumbnailUrl={p.thumbnail_url}
                editor={p.editor}
              />
            ) : null,
          )
        )}
      </div>
    </MaxWidth>
  );
}
