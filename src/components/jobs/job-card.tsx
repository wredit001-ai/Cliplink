"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { startConversation } from "@/app/actions/chat";

export type JobWithCreator = {
  id: string;
  title: string;
  description: string | null;
  budget_min: number | null;
  budget_max: number | null;
  deadline_at: string | null;
  tags: string[];
  creator_id: string;
  creator: {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
};

function budgetLabel(job: JobWithCreator) {
  if (job.budget_min != null && job.budget_max != null) {
    return `$${job.budget_min} – $${job.budget_max}`;
  }
  if (job.budget_min != null) return `From $${job.budget_min}`;
  if (job.budget_max != null) return `Up to $${job.budget_max}`;
  return "Budget TBD";
}

export function JobCard({ job }: { job: JobWithCreator }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onMessage() {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login?redirect=/jobs");
      setLoading(false);
      return;
    }
    try {
      const id = await startConversation(job.creator_id, job.id);
      router.push(`/messages/${id}`);
    } catch {
      setLoading(false);
    }
  }

  return (
    <Card className="border border-border p-4 shadow-none">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <h3 className="text-base font-medium text-foreground">{job.title}</h3>
          <p className="text-sm text-muted-foreground">
            Budget: {budgetLabel(job)}
            {job.deadline_at
              ? ` · Due ${new Date(job.deadline_at).toLocaleDateString()}`
              : ""}
          </p>
          {job.description ? (
            <p className="line-clamp-2 text-sm text-muted-foreground">{job.description}</p>
          ) : null}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {job.tags?.map((t) => (
              <Badge key={t} variant="secondary" className="font-normal">
                {t}
              </Badge>
            ))}
          </div>
          {job.creator ? (
            <p className="text-xs text-muted-foreground">
              Posted by{" "}
              <Link
                href={`/profile/${job.creator.id}`}
                className="underline-offset-2 hover:underline"
              >
                @{job.creator.full_name ?? "creator"}
              </Link>
            </p>
          ) : null}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
          disabled={loading}
          onClick={() => onMessage()}
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Message
        </Button>
      </div>
    </Card>
  );
}
