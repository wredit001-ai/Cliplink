"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Message, Order } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { createOffer } from "@/app/actions/orders";
import { OfferBubble } from "@/components/messages/offer-bubble";
import { cn } from "@/lib/utils";

export function ChatRoom({
  conversationId,
  initialMessages,
  orders,
  currentUserId,
  canOffer,
}: {
  conversationId: string;
  initialMessages: Message[];
  orders: Order[];
  currentUserId: string;
  canOffer: boolean;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  const [quoteTitle, setQuoteTitle] = useState("");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [quoteRevisions, setQuoteRevisions] = useState("2");
  const [quoteDue, setQuoteDue] = useState("");
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const ordersById = new Map(orders.map((o) => [o.id, o]));

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`room:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages((m) => [...m, payload.new as Message]);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage() {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    const supabase = createClient();
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: currentUserId,
      body,
      message_type: "text",
    });
    setSending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setText("");
  }

  async function submitQuote() {
    const title = quoteTitle.trim();
    const dollars = Number(quoteAmount);
    const revisions = Number(quoteRevisions);
    if (!title || !Number.isFinite(dollars) || dollars <= 0) {
      toast.error("Add a title and valid amount");
      return;
    }
    setQuoteSubmitting(true);
    try {
      await createOffer({
        conversationId,
        title,
        amountCents: Math.round(dollars * 100),
        revisionsIncluded: Number.isFinite(revisions) ? revisions : 0,
        deliverBy: quoteDue ? new Date(quoteDue).toISOString() : null,
      });
      toast.success("Quote sent");
      router.refresh();
      setShowQuote(false);
      setQuoteTitle("");
      setQuoteAmount("");
      setQuoteRevisions("2");
      setQuoteDue("");
    } catch {
      toast.error("Could not create quote");
    } finally {
      setQuoteSubmitting(false);
    }
  }

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "flex",
                m.sender_id === currentUserId ? "justify-end" : "justify-start",
              )}
            >
              {m.message_type === "offer" ? (
                <OfferBubble
                  message={m}
                  order={
                    typeof m.metadata?.order_id === "string"
                      ? ordersById.get(m.metadata.order_id as string)
                      : undefined
                  }
                  currentUserId={currentUserId}
                />
              ) : (
                <p
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-lg border border-border px-3 py-2 text-sm",
                    m.sender_id === currentUserId
                      ? "bg-foreground text-background"
                      : "bg-card text-foreground",
                  )}
                >
                  {m.body}
                </p>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-border bg-background px-4 py-3">
        <div className="mx-auto flex max-w-2xl flex-col gap-3">
          {canOffer ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowQuote((s) => !s)}
              >
                Create quote
              </Button>
            </div>
          ) : null}

          {showQuote && canOffer ? (
            <div className="space-y-3 rounded-lg border border-border p-3">
              <div className="space-y-1.5">
                <Label htmlFor="qt">Service title</Label>
                <Input
                  id="qt"
                  value={quoteTitle}
                  onChange={(e) => setQuoteTitle(e.target.value)}
                  placeholder="4K cinematic edit"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="qa">Amount (USD)</Label>
                  <Input
                    id="qa"
                    type="number"
                    min={1}
                    step="0.01"
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qr">Revisions</Label>
                  <Input
                    id="qr"
                    type="number"
                    min={0}
                    value={quoteRevisions}
                    onChange={(e) => setQuoteRevisions(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qd">Deliver by</Label>
                <Input
                  id="qd"
                  type="date"
                  value={quoteDue}
                  onChange={(e) => setQuoteDue(e.target.value)}
                />
              </div>
              <Button
                type="button"
                size="sm"
                disabled={quoteSubmitting}
                onClick={() => submitQuote()}
              >
                Send quote
              </Button>
            </div>
          ) : null}

          <div className="flex gap-2">
            <Textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message…"
              className="min-h-0 resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
            />
            <Button
              type="button"
              className="self-end"
              disabled={sending || !text.trim()}
              onClick={() => sendMessage()}
            >
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
