import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.text();
  const sig = (await headers()).get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !secret) {
    return NextResponse.json({ error: "Missing webhook config" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, secret);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.order_id;
    const pi =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id;

    if (orderId && pi) {
      const admin = createAdminClient();
      await admin
        .from("orders")
        .update({
          status: "funded",
          stripe_checkout_session_id: session.id,
          stripe_payment_intent_id: pi,
        })
        .eq("id", orderId);
    }
  }

  if (event.type === "account.updated") {
    const account = event.data.object as Stripe.Account;
    const userId = account.metadata?.cliplink_user_id;
    if (userId && account.charges_enabled) {
      const admin = createAdminClient();
      await admin
        .from("profiles")
        .update({ stripe_connect_onboarding_complete: true })
        .eq("id", userId);
    }
  }

  return NextResponse.json({ received: true });
}
