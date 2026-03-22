"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MaxWidth } from "@/components/layout/max-width";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function LoginInner() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/";
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    setLoading(true);
    const supabase = createClient();
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(redirect)}`,
      },
    });
    if (error) setLoading(false);
  }

  return (
    <MaxWidth className="flex min-h-[60vh] items-center justify-center py-16">
      <Card className="w-full max-w-md border-border shadow-none">
        <CardHeader>
          <CardTitle className="text-xl">Sign in to ClipLink</CardTitle>
          <CardDescription>
            We use Google OAuth only — built for a global, low-friction signup
            experience.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            type="button"
            className="w-full"
            disabled={loading}
            onClick={() => signInWithGoogle()}
          >
            Continue with Google
          </Button>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full")}
          >
            Back to home
          </Link>
        </CardContent>
      </Card>
    </MaxWidth>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
