import { addPortfolioItem } from "@/app/actions/portfolio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PortfolioManager() {
  return (
    <form
      action={addPortfolioItem}
      className="grid max-w-xl gap-3 rounded-lg border border-border p-4"
    >
      <div className="space-y-2">
        <Label htmlFor="video_url">Video URL</Label>
        <Input
          id="video_url"
          name="video_url"
          required
          placeholder="YouTube / Vimeo / TikTok public link"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="title">Title (optional)</Label>
        <Input id="title" name="title" placeholder="Commercial reel" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="category">Category (optional)</Label>
        <Input id="category" name="category" placeholder="Cinematic" />
      </div>
      <Button type="submit" size="sm" variant="secondary">
        Add to portfolio
      </Button>
    </form>
  );
}
