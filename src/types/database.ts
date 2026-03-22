export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: "creator" | "editor";
  price_min: number | null;
  price_max: number | null;
  price_range: Record<string, unknown> | null;
  stripe_connect_account_id: string | null;
  stripe_connect_onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
};

export type Portfolio = {
  id: string;
  editor_id: string;
  video_url: string;
  title: string | null;
  thumbnail_url: string | null;
  category: string | null;
  created_at: string;
};

export type Job = {
  id: string;
  creator_id: string;
  title: string;
  description: string | null;
  budget_min: number | null;
  budget_max: number | null;
  reference_video_url: string | null;
  deadline_at: string | null;
  status: string;
  tags: string[];
  created_at: string;
};

export type Conversation = {
  id: string;
  job_id: string | null;
  created_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string | null;
  message_type: "text" | "offer";
  metadata: Record<string, unknown>;
  created_at: string;
};

export type Order = {
  id: string;
  conversation_id: string | null;
  creator_id: string;
  editor_id: string;
  job_id: string | null;
  title: string | null;
  amount_cents: number;
  currency: string;
  revisions_included: number;
  deliver_by: string | null;
  status: "pending" | "funded" | "released" | "canceled";
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_transfer_id: string | null;
  delivery_url: string | null;
  created_at: string;
  updated_at: string;
};
