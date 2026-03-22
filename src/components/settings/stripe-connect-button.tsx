"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function StripeConnectButton() {
  const [loading, setLoading] = useState(false);

  async function connect() {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/connect");
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(data.error ?? "Could not start Stripe onboarding");
        setLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      toast.error("Could not start Stripe onboarding");
      setLoading(false);
    }
  }

  return (
    <Button type="button" size="sm" disabled={loading} onClick={() => connect()}>
      {loading ? "Redirecting…" : "Connect Stripe"}
    </Button>
  );
}
