import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MaxWidth } from "@/components/layout/max-width";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StripeConnectButton } from "@/components/settings/stripe-connect-button";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/settings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .or(`creator_id.eq.${user.id},editor_id.eq.${user.id}`)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <MaxWidth className="max-w-2xl py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Identity, payouts, and recent orders.
      </p>

      <section className="mt-8 space-y-4">
        <Card className="border-border shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              Profile role:{" "}
              <Badge variant="secondary" className="font-normal">
                {profile?.role ?? "unknown"}
              </Badge>
            </p>
            <p>
              <Link href="/profile" className="underline-offset-2 hover:underline">
                Open your public profile
              </Link>
            </p>
          </CardContent>
        </Card>

        {profile?.role === "editor" ? (
          <Card className="border-border shadow-none">
            <CardHeader>
              <CardTitle className="text-base">Stripe payouts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                Connect Stripe Express to receive transfers when creators release
                funds.
              </p>
              <p>
                Status:{" "}
                {profile.stripe_connect_onboarding_complete ? (
                  <span className="text-cl-success">Ready</span>
                ) : (
                  <span>Not connected</span>
                )}
              </p>
              <StripeConnectButton />
            </CardContent>
          </Card>
        ) : null}

        <Card className="border-border shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Recent orders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {(orders ?? []).length === 0 ? (
              <p className="text-muted-foreground">No orders yet.</p>
            ) : (
              (orders ?? []).map((o) => (
                <div
                  key={o.id}
                  className="flex flex-col gap-1 border-b border-border py-2 last:border-0"
                >
                  <p className="font-medium text-foreground">
                    {o.title ?? "Project"}
                  </p>
                  <p className="text-muted-foreground">
                    {(o.amount_cents / 100).toFixed(2)} {o.currency.toUpperCase()} ·{" "}
                    {o.status}
                  </p>
                  {o.conversation_id ? (
                    <Link
                      href={`/messages/${o.conversation_id}`}
                      className="text-xs underline-offset-2 hover:underline"
                    >
                      Open conversation
                    </Link>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </MaxWidth>
  );
}
