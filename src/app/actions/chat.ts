"use server";

import { createClient } from "@/lib/supabase/server";

export async function startConversation(otherUserId: string, jobId?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_conversation", {
    p_other_user: otherUserId,
    p_job_id: jobId ?? null,
  });
  if (error) throw error;
  return data as string;
}
