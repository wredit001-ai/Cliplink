import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const orderId = params.id;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: order } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (!order) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (order.creator_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (order.status !== "funded") {
      return NextResponse.json({ error: "Order not funded" }, { status: 400 });
    }

    if (!order.delivery_url) {
      return NextResponse.json(
        { error: "Delivery link required before release" },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data: editor } = await admin
      .from("profiles")
      .select("stripe_connect_account_id, stripe_connect_onboarding_complete")
      .eq("id", order.editor_id)
      .single();

    const destination = editor?.stripe_connect_account_id as string | null;
    if (!destination || !editor?.stripe_connect_onboarding_complete) {
      return NextResponse.json(
        { error: "Editor payouts not ready" },
        { status: 400 },
      );
    }

    const stripe = getStripe();
    const transfer = await stripe.transfers.create({
      amount: order.amount_cents,
      currency: order.currency,
      destination,
      metadata: { order_id: order.id },
    });

    await admin
      .from("orders")
      .update({
        status: "released",
        stripe_transfer_id: transfer.id,
      })
      .eq("id", order.id);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Release failed" }, { status: 500 });
  }
}
