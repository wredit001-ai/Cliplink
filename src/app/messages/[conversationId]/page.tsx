import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChatRoom } from "@/components/messages/chat-room";
import type { Message, Order } from "@/types/database";

export default async function ConversationPage({
  params,
}: {
  params: { conversationId: string };
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?redirect=/messages/${params.conversationId}`);

  const { data: part } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("conversation_id", params.conversationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!part) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", params.conversationId)
    .order("created_at", { ascending: true });

  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .eq("conversation_id", params.conversationId);

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const canOffer = profile?.role === "editor";

  return (
    <ChatRoom
      conversationId={params.conversationId}
      initialMessages={(messages ?? []) as Message[]}
      orders={(orders ?? []) as Order[]}
      currentUserId={user.id}
      canOffer={canOffer}
    />
  );
}
