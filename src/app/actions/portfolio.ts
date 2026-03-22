"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { thumbnailFromVideoUrl } from "@/lib/video";

export async function addPortfolioItem(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const video_url = String(formData.get("video_url") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  if (!video_url) throw new Error("Video URL required");

  const thumb = thumbnailFromVideoUrl(video_url);

  const { error } = await supabase.from("portfolios").insert({
    editor_id: user.id,
    video_url,
    title: title || null,
    category: category || null,
    thumbnail_url: thumb,
  });

  if (error) throw error;
  revalidatePath(`/profile/${user.id}`);
  revalidatePath("/");
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const bio = String(formData.get("bio") ?? "").trim();
  const price_min = formData.get("price_min")
    ? Number(formData.get("price_min"))
    : null;
  const price_max = formData.get("price_max")
    ? Number(formData.get("price_max"))
    : null;
  const role = String(formData.get("role") ?? "").trim() as "creator" | "editor";

  const { error } = await supabase
    .from("profiles")
    .update({
      bio: bio || null,
      price_min: Number.isFinite(price_min as number) ? price_min : null,
      price_max: Number.isFinite(price_max as number) ? price_max : null,
      role: role === "editor" ? "editor" : "creator",
      price_range:
        Number.isFinite(price_min as number) && Number.isFinite(price_max as number)
          ? { min: price_min, max: price_max }
          : null,
    })
    .eq("id", user.id);

  if (error) throw error;
  revalidatePath(`/profile/${user.id}`);
}
