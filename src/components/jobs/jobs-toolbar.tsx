"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useUserStore } from "@/stores/useUserStore";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function JobsToolbar() {
  const { activeRole } = useUserStore();

  return (
    <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Job board
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Creators post briefs. Editors message to collaborate.
        </p>
      </div>
      {activeRole === "creator" ? (
        <Link
          href="/jobs/new"
          className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
        >
          <Plus className="h-3.5 w-3.5" />
          Post a job
        </Link>
      ) : null}
    </div>
  );
}
