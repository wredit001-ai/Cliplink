import { createClient } from "@/lib/supabase/server";
import { HomeShell, type PortfolioRow } from "@/components/home/home-shell";
import type { JobWithCreator } from "@/components/jobs/job-card";

export default async function HomePage() {
  let portfolios: PortfolioRow[] = [];
  let jobs: JobWithCreator[] = [];

  try {
    const supabase = await createClient();
    const { data: p } = await supabase.from("portfolios").select(`
        id,
        video_url,
        title,
        thumbnail_url,
        editor:profiles!portfolios_editor_id_fkey (
          id,
          full_name,
          avatar_url,
          price_min,
          price_max
        )
      `);

    portfolios = (p ?? []).map((row) => ({
      id: row.id as string,
      video_url: row.video_url as string,
      title: row.title as string | null,
      thumbnail_url: row.thumbnail_url as string | null,
      editor: row.editor as unknown as PortfolioRow["editor"],
    }));

    const { data: j } = await supabase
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
      .order("created_at", { ascending: false })
      .limit(12);

    jobs = (j ?? []) as unknown as JobWithCreator[];
  } catch {
    portfolios = [];
    jobs = [];
  }

  return <HomeShell portfolios={portfolios} jobs={jobs} />;
}
