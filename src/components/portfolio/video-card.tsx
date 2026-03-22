"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { VideoModal } from "@/components/video/video-modal";
import { thumbnailFromVideoUrl } from "@/lib/video";
import { cn } from "@/lib/utils";

export type VideoCardEditor = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  price_min: number | null;
  price_max: number | null;
};

export function VideoCard({
  videoUrl,
  title,
  thumbnailUrl,
  editor,
}: {
  videoUrl: string;
  title: string | null;
  thumbnailUrl: string | null;
  editor: VideoCardEditor;
}) {
  const [open, setOpen] = useState(false);
  const thumb = thumbnailUrl ?? thumbnailFromVideoUrl(videoUrl);
  const priceLabel =
    editor.price_min != null && editor.price_max != null
      ? `$${editor.price_min} – $${editor.price_max}`
      : editor.price_min != null
        ? `From $${editor.price_min}`
        : "Ask for quote";

  return (
    <>
      <Card
        className={cn(
          "group cursor-pointer overflow-hidden border border-border bg-card shadow-none transition-shadow hover:shadow-sm",
        )}
        onClick={() => setOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <div className="relative aspect-video w-full bg-muted">
          {thumb ? (
            <Image
              src={thumb}
              alt={title ?? "Video thumbnail"}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              Preview
            </div>
          )}
        </div>
        <div className="space-y-2 border-t border-border p-3">
          <p className="text-sm font-medium text-foreground">{priceLabel}</p>
          <div className="flex items-center justify-between gap-2">
            <Link
              href={`/profile/${editor.id}`}
              className="text-xs text-muted-foreground hover:text-foreground hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              @{editor.full_name ?? "editor"}
            </Link>
          </div>
        </div>
      </Card>
      <VideoModal
        open={open}
        onOpenChange={setOpen}
        url={videoUrl}
        title={title}
      />
    </>
  );
}
