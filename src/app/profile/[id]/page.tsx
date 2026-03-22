import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MaxWidth } from "@/components/layout/max-width";
import { VideoCard } from "@/components/portfolio/video-card";
import type { VideoCardEditor } from "@/components/portfolio/video-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateProfile } from "@/app/actions/portfolio";
import { ProfileMessageButton } from "@/components/profile/profile-message-button";
import { PortfolioManager } from "@/components/profile/portfolio-manager";

export default async function ProfilePage({
  params,
}: {
  params: { id: string };
}) {
  const profileId = params.id.trim();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const profileResp = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .single();

  let profile = profileResp.data;

  if (!profile && user?.id === profileId) {
    const meta = user.user_metadata ?? {};
    const full_name =
      (typeof meta.full_name === "string" && meta.full_name.trim()) ||
      (typeof meta.name === "string" && meta.name.trim()) ||
      null;
    const avatar_url =
      typeof meta.avatar_url === "string" ? meta.avatar_url : null;

    const ups = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          full_name,
          avatar_url,
        },
        { onConflict: "id" },
      )
      .select("*")
      .single();

    if (ups.data) {
      profile = ups.data;
    } else {
      const again = await supabase
        .from("profiles")
        .select("*")
        .eq("id", profileId)
        .single();
      profile = again.data;
    }
  }

  if (!profile) notFound();

  const isOwn = user?.id === profile.id;

  const { data: portfolios } = await supabase
    .from("portfolios")
    .select("*")
    .eq("editor_id", profile.id)
    .order("created_at", { ascending: false });

  const editorShape: VideoCardEditor = {
    id: profile.id,
    full_name: profile.full_name,
    avatar_url: profile.avatar_url,
    price_min: profile.price_min,
    price_max: profile.price_max,
  };

  const priceLabel =
    profile.price_min != null && profile.price_max != null
      ? `$${profile.price_min} – $${profile.price_max}`
      : "Ask for quote";

  return (
    <MaxWidth className="py-10">
      <div className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {profile.full_name ?? "Creator"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {profile.role === "editor" ? "Editor" : "Creator"} · {priceLabel}
          </p>
          {profile.bio ? (
            <p className="mt-3 max-w-xl text-sm text-muted-foreground">{profile.bio}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {user && !isOwn && profile.role === "editor" ? (
            <ProfileMessageButton editorId={profile.id} />
          ) : null}
          {isOwn ? (
            <Link
              href="/settings"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Edit in settings
            </Link>
          ) : null}
        </div>
      </div>

      {isOwn ? (
        <section className="mt-8 space-y-4">
          <h2 className="text-lg font-medium">Profile details</h2>
          <form
            action={updateProfile}
            className="grid max-w-xl gap-4 rounded-lg border border-border p-4"
          >
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                name="bio"
                rows={4}
                defaultValue={profile.bio ?? ""}
                placeholder="Cinematic storytelling expert…"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="price_min">Price min (USD)</Label>
                <Input
                  id="price_min"
                  name="price_min"
                  type="number"
                  min={0}
                  defaultValue={profile.price_min ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price_max">Price max (USD)</Label>
                <Input
                  id="price_max"
                  name="price_max"
                  type="number"
                  min={0}
                  defaultValue={profile.price_max ?? ""}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Account role</Label>
              <select
                id="role"
                name="role"
                defaultValue={profile.role}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              >
                <option value="creator">Creator</option>
                <option value="editor">Editor</option>
              </select>
              <p className="text-xs text-muted-foreground">
                Controls who can post jobs vs. send quotes. UI role switch is separate.
              </p>
            </div>
            <Button type="submit" size="sm">
              Save profile
            </Button>
          </form>
        </section>
      ) : null}

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-medium">Portfolio</h2>
        </div>
        {isOwn ? (
          <PortfolioManager />
        ) : null}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(portfolios ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No videos yet.</p>
          ) : (
            (portfolios ?? []).map((p) => (
              <VideoCard
                key={p.id}
                videoUrl={p.video_url}
                title={p.title}
                thumbnailUrl={p.thumbnail_url}
                editor={editorShape}
              />
            ))
          )}
        </div>
      </section>
    </MaxWidth>
  );
}
