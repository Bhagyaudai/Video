import { NextRequest, NextResponse } from "next/server";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { adjustCredits } from "@/lib/credits";
import { systemLog } from "@/lib/logger";
import { createNotification } from "@/lib/queue";

export async function POST(request: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const stripe = getStripe();
  const sig = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const raw = await request.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid signature" },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as {
      metadata?: { userId?: string; credits?: string; packId?: string };
    };
    const userId = session.metadata?.userId;
    const credits = Number(session.metadata?.credits || 0);
    if (userId && credits > 0) {
      await adjustCredits({
        userId,
        amount: credits,
        reason: `Stripe purchase ${session.metadata?.packId || ""}`.trim(),
        referenceId: event.id,
      });
      await createNotification({
        userId,
        type: "PAYMENT",
        title: "Credits added",
        message: `${credits} credits were added to your account.`,
      });
      await systemLog({
        level: "info",
        category: "payments",
        message: "Checkout completed",
        userId,
        meta: { credits, eventId: event.id },
      });
    }
  }

  return NextResponse.json({ received: true });
}
