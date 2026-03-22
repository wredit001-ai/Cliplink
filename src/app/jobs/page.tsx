import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Job board · ClipLink",
  description: "Browse open video editing briefs and message creators.",
};
import { MaxWidth } from "@/components/layout/max-width";
import { JobCard, type JobWithCreator } from "@/components/jobs/job-card";
import { JobsToolbar } from "@/components/jobs/jobs-toolbar";

export default async function JobsPage() {
  const supabase = await createClient();
  const { data: jobs } = await supabase
    .from("jobs")
    .select(
      `
      id,
      title,
      description,
      budget_min,
      budget_max,
      deadline_at,
      tags,
      creator_id,
      creator:profiles!jobs_creator_id_fkey (
        id,
        full_name,
        avatar_url
      )
    `,
    )
    .eq("status", "open")
    .order("created_at", { ascending: false });

  const list = (jobs ?? []) as unknown as JobWithCreator[];

  return (
    <MaxWidth className="py-10">
      <JobsToolbar />
      <div className="grid gap-4">
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open jobs yet.</p>
        ) : (
          list.map((job) => <JobCard key={job.id} job={job} />)
        )}
      </div>
    </MaxWidth>
  );
}
