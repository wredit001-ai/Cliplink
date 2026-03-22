import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MaxWidth } from "@/components/layout/max-width";
import { Card } from "@/components/ui/card";

type ParticipantRow = {
  conversation_id: string;
  user_id: string;
  profiles: { full_name: string | null; avatar_url: string | null } | null;
};

export default async function MessagesIndexPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/messages");

  const { data: mine } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("user_id", user.id);

  const ids = Array.from(
    new Set((mine ?? []).map((m) => m.conversation_id)),
  );
  if (ids.length === 0) {
    return (
      <MaxWidth className="py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Messages</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          No conversations yet. Message a creator from the job board or an editor
          from their profile.
        </p>
      </MaxWidth>
    );
  }

  const { data: parts } = await supabase
    .from("conversation_participants")
    .select(
      `
      conversation_id,
      user_id,
      profiles ( full_name, avatar_url )
    `,
    )
    .in("conversation_id", ids);

  const rows = (parts ?? []) as unknown as ParticipantRow[];

  const labelByConv = new Map<string, string>();
  for (const cid of ids) {
    const others = rows.filter((r) => r.conversation_id === cid && r.user_id !== user.id);
    const name = others[0]?.profiles?.full_name ?? "Conversation";
    labelByConv.set(cid, name);
  }

  const { data: convs } = await supabase
    .from("conversations")
    .select("id, created_at")
    .in("id", ids)
    .order("created_at", { ascending: false });

  return (
    <MaxWidth className="py-10">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Messages</h1>
      <div className="grid gap-3 sm:max-w-md">
        {(convs ?? []).map((c) => (
          <Link key={c.id} href={`/messages/${c.id}`}>
            <Card className="border-border p-4 shadow-none transition-colors hover:bg-muted/40">
              <p className="text-sm font-medium text-foreground">
                {labelByConv.get(c.id) ?? "Conversation"}
              </p>
              <p className="text-xs text-muted-foreground">Open thread</p>
            </Card>
          </Link>
        ))}
      </div>
    </MaxWidth>
  );
}
