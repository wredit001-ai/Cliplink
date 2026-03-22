"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ReactPlayer = dynamic(() => import("react-player"), {
  ssr: false,
  loading: () => (
    <div className="flex aspect-video w-full items-center justify-center rounded-md border border-border bg-muted text-sm text-muted-foreground">
      Loading player…
    </div>
  ),
});

export function VideoModal({
  open,
  onOpenChange,
  url,
  title,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  url: string;
  title: string | null;
}) {
  const [ready, setReady] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl border-border p-0 sm:p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>{title ?? "Video"}</DialogTitle>
        </DialogHeader>
        <div className="overflow-hidden rounded-lg border border-border bg-black">
          <div className="relative aspect-video w-full">
            <ReactPlayer
              src={url}
              width="100%"
              height="100%"
              controls
              playing={open && ready}
              onReady={() => setReady(true)}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
