"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startConversation } from "@/app/actions/chat";

export function ProfileMessageButton({ editorId }: { editorId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onClick() {
    setLoading(true);
    try {
      const id = await startConversation(editorId);
      router.push(`/messages/${id}`);
    } catch {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="gap-1.5"
      disabled={loading}
      onClick={() => onClick()}
    >
      <MessageCircle className="h-3.5 w-3.5" />
      Message
    </Button>
  );
}
