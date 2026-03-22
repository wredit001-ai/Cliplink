"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Message, Order } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { setDeliveryUrl } from "@/app/actions/orders";
import { cn } from "@/lib/utils";

function statusLabel(status: Order["status"]) {
  switch (status) {
    case "pending":
      return "Awaiting payment";
    case "funded":
      return "Funded";
    case "released":
      return "Released";
    case "canceled":
      return "Canceled";
    default:
      return status;
  }
}

export function OfferBubble({
  message,
  order: orderProp,
  currentUserId,
}: {
  message: Message;
  order: Order | undefined;
  currentUserId: string;
}) {
  const router = useRouter();
  const [order, setOrder] = useState<Order | undefined>(orderProp);
  const [paying, setPaying] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [delivery, setDelivery] = useState("");
  const [savingDelivery, setSavingDelivery] = useState(false);

  useEffect(() => {
    setOrder(orderProp);
  }, [orderProp]);

  useEffect(() => {
    if (order) return;
    const oid = message.metadata?.order_id as string | undefined;
    if (!oid) return;
    const supabase = createClient();
    void supabase
      .from("orders")
      .select("*")
      .eq("id", oid)
      .single()
      .then(({ data }) => {
        if (data) setOrder(data as Order);
      });
  }, [message.metadata, order]);

  useEffect(() => {
    if (order?.delivery_url) setDelivery(order.delivery_url);
  }, [order?.delivery_url]);

  const isCreator = order?.creator_id === currentUserId;
  const isEditor = order?.editor_id === currentUserId;

  const amount = useMemo(() => {
    if (!order) return null;
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: order.currency.toUpperCase(),
    }).format(order.amount_cents / 100);
  }, [order]);

  async function pay() {
    if (!order) return;
    setPaying(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(data.error ?? "Checkout failed");
        setPaying(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      toast.error("Checkout failed");
      setPaying(false);
    }
  }

  async function release() {
    if (!order) return;
    setReleasing(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/release`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Release failed");
        setReleasing(false);
        return;
      }
      toast.success("Funds released to the editor");
      router.refresh();
    } catch {
      toast.error("Release failed");
      setReleasing(false);
    }
  }

  async function saveDelivery() {
    if (!order) return;
    setSavingDelivery(true);
    try {
      await setDeliveryUrl(order.id, delivery);
      toast.success("Delivery link saved");
      router.refresh();
    } catch {
      toast.error("Could not save delivery link");
    } finally {
      setSavingDelivery(false);
    }
  }

  if (!order) {
    return (
      <Card className="inline-block max-w-md border-border text-left shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Quote</CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground">
          Loading order…
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "inline-block max-w-md border-border text-left shadow-none",
      )}
    >
      <CardHeader className="space-y-1 pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">ORDER OFFER</CardTitle>
          <Badge variant="secondary" className="font-normal">
            {statusLabel(order.status)}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {order.title ?? "Project"}
        </p>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>
          <span className="text-muted-foreground">Amount</span>{" "}
          <span className="font-semibold text-foreground">{amount}</span>
        </p>
        <p className="text-muted-foreground">
          Includes {order.revisions_included} revision
          {order.revisions_included === 1 ? "" : "s"}
          {order.deliver_by
            ? ` · Due ${new Date(order.deliver_by).toLocaleDateString()}`
            : ""}
        </p>
        {order.delivery_url ? (
          <p className="text-xs">
            <span className="text-muted-foreground">Delivery: </span>
            <a
              href={order.delivery_url}
              className="text-foreground underline underline-offset-2"
              target="_blank"
              rel="noreferrer"
            >
              Open deliverable
            </a>
          </p>
        ) : null}
      </CardContent>
      <CardFooter className="flex flex-col items-stretch gap-3 border-t border-border pt-3">
        {isCreator && order.status === "pending" ? (
          <Button type="button" size="sm" disabled={paying} onClick={() => pay()}>
            Pay securely via Stripe
          </Button>
        ) : null}
        {isEditor && order.status === "funded" ? (
          <div className="space-y-2">
            <Label htmlFor={`delivery-${order.id}`} className="text-xs">
              Deliverable link (Drive, Frame.io, etc.)
            </Label>
            <Input
              id={`delivery-${order.id}`}
              value={delivery}
              onChange={(e) => setDelivery(e.target.value)}
              placeholder="https://"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={savingDelivery || !delivery.trim()}
              onClick={() => saveDelivery()}
            >
              Save delivery link
            </Button>
          </div>
        ) : null}
        {isCreator && order.status === "funded" && order.delivery_url ? (
          <Button
            type="button"
            size="sm"
            variant="default"
            disabled={releasing}
            onClick={() => release()}
          >
            Release funds
          </Button>
        ) : null}
        <p className="text-[11px] leading-snug text-muted-foreground">
          Funds are collected to ClipLink and transferred to the editor when you
          release them.
        </p>
      </CardFooter>
    </Card>
  );
}
