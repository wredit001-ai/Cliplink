import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { createJob } from "@/app/actions/jobs";
import { MaxWidth } from "@/components/layout/max-width";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default async function NewJobPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/jobs/new");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "creator") {
    return (
      <MaxWidth className="py-16">
        <p className="text-sm text-muted-foreground">
          Only creator accounts can post jobs. Switch your profile role in{" "}
          <Link href="/settings" className="underline">
            Settings
          </Link>
          .
        </p>
      </MaxWidth>
    );
  }

  return (
    <MaxWidth className="max-w-xl py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Post a job</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Describe the edit, budget, and references. Editors will message you.
        </p>
      </div>
      <form action={createJob} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" required placeholder="e.g. 10min travel vlog edit" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            rows={5}
            placeholder="Style references, pacing, deliverables…"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="budget_min">Budget min (USD)</Label>
            <Input id="budget_min" name="budget_min" type="number" min={0} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="budget_max">Budget max (USD)</Label>
            <Input id="budget_max" name="budget_max" type="number" min={0} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="deadline_at">Deadline</Label>
          <Input id="deadline_at" name="deadline_at" type="date" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reference_video_url">Reference video URL</Label>
          <Input
            id="reference_video_url"
            name="reference_video_url"
            placeholder="YouTube / Vimeo / TikTok link"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tags">Tags (comma separated)</Label>
          <Input id="tags" name="tags" placeholder="Cinematic, 4K, YouTube" />
        </div>
        <div className="flex gap-2">
          <Button type="submit">Publish</Button>
          <Link
            href="/jobs"
            className={cn(buttonVariants({ variant: "outline", size: "default" }))}
          >
            Cancel
          </Link>
        </div>
      </form>
    </MaxWidth>
  );
}
