import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { SiteHeader } from "@/components/layout/site-header";
import { createClient } from "@/lib/supabase/server";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "ClipLink — Video creators meet editors",
  description:
    "A minimalist marketplace for video creators and editors. Portfolios, job board, messages, and secure Stripe payouts.",
  openGraph: {
    title: "ClipLink",
    description: "Video creation marketplace for creators and editors.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let headerUser: {
    id: string;
    email: string | undefined;
    full_name: string | null;
    avatar_url: string | null;
  } | null = null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      headerUser = {
        id: user.id,
        email: user.email,
        full_name:
          (user.user_metadata?.full_name as string | undefined) ??
          (user.user_metadata?.name as string | undefined) ??
          null,
        avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
      };
    }
  } catch {
    headerUser = null;
  }

  return (
    <html lang="en" className={cn(inter.variable)} suppressHydrationWarning>
      <body className="min-h-dvh bg-background font-sans antialiased">
        <SiteHeader user={headerUser} />
        <main className="min-h-[calc(100dvh-3.5rem)]">{children}</main>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
