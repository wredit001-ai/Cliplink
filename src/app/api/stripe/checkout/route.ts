import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { createClient } from "@/lib/supabase/server";
import { getStripe, appUrl } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    const { orderId } = (await req.json()) as { orderId?: string };
    if (!orderId) {
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: order, error } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.creator_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (order.status !== "pending") {
      return NextResponse.json({ error: "Order not payable" }, { status: 400 });
    }

    const stripe = getStripe();
    const origin = appUrl();

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: order.currency,
            unit_amount: order.amount_cents,
            product_data: {
              name: order.title ?? "ClipLink project",
              description: "Funds held by ClipLink until you release them.",
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${origin}/messages/${order.conversation_id}?paid=1`,
      cancel_url: `${origin}/messages/${order.conversation_id}`,
      metadata: { order_id: order.id },
      payment_intent_data: {
        metadata: { order_id: order.id },
      },
    });

    await supabase
      .from("orders")
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", order.id);

    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Checkout failed" }, { status: 500 });
  }
}
