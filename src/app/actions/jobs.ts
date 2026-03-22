"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createJob(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "creator") {
    throw new Error("Only creators can post jobs");
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const budgetMin = formData.get("budget_min")
    ? Number(formData.get("budget_min"))
    : null;
  const budgetMax = formData.get("budget_max")
    ? Number(formData.get("budget_max"))
    : null;
  const reference_video_url = String(
    formData.get("reference_video_url") ?? "",
  ).trim();
  const deadline_at = String(formData.get("deadline_at") ?? "").trim();
  const tagsRaw = String(formData.get("tags") ?? "").trim();
  const tags = tagsRaw
    ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  if (!title) throw new Error("Title required");

  const { error } = await supabase.from("jobs").insert({
    creator_id: user.id,
    title,
    description: description || null,
    budget_min: Number.isFinite(budgetMin as number) ? budgetMin : null,
    budget_max: Number.isFinite(budgetMax as number) ? budgetMax : null,
    reference_video_url: reference_video_url || null,
    deadline_at: deadline_at ? new Date(deadline_at).toISOString() : null,
    tags,
    status: "open",
  });

  if (error) throw error;
  revalidatePath("/jobs");
  revalidatePath("/");
  redirect("/jobs");
}
