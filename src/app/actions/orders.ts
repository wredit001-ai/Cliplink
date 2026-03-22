"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createOffer(input: {
  conversationId: string;
  title: string;
  amountCents: number;
  revisionsIncluded: number;
  deliverBy: string | null;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: conv } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", input.conversationId)
    .single();
  if (!conv) throw new Error("Conversation not found");

  const { data: participants } = await supabase
    .from("conversation_participants")
    .select("user_id")
    .eq("conversation_id", input.conversationId);

  const ids = participants?.map((p) => p.user_id) ?? [];
  if (!ids.includes(user.id)) throw new Error("Not a participant");

  const creatorId = ids.find((id) => id !== user.id);
  if (!creatorId) throw new Error("Missing counterparty");

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      conversation_id: input.conversationId,
      creator_id: creatorId,
      editor_id: user.id,
      title: input.title,
      amount_cents: input.amountCents,
      revisions_included: input.revisionsIncluded,
      deliver_by: input.deliverBy,
      status: "pending",
    })
    .select("id")
    .single();

  if (orderError || !order) throw orderError ?? new Error("Order failed");

  const summary = `${input.title} — $${(input.amountCents / 100).toFixed(2)}`;

  const { error: msgError } = await supabase.from("messages").insert({
    conversation_id: input.conversationId,
    sender_id: user.id,
    message_type: "offer",
    body: summary,
    metadata: { order_id: order.id },
  });

  if (msgError) throw msgError;

  revalidatePath(`/messages/${input.conversationId}`);
}

export async function setDeliveryUrl(orderId: string, deliveryUrl: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("orders")
    .update({ delivery_url: deliveryUrl.trim() })
    .eq("id", orderId)
    .eq("editor_id", user.id)
    .eq("status", "funded");

  if (error) throw error;
  revalidatePath("/messages");
}
