import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { CheckoutSchema } from "@/lib/validators/schemas";
import { CREDIT_PACKS, getStripe, isStripeConfigured } from "@/lib/stripe";
import { AuthError } from "@/lib/auth-helpers";
import { absoluteUrl } from "@/lib/utils";
import { adjustCredits } from "@/lib/credits";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    await requireUser();
    return jsonOk({
      packs: CREDIT_PACKS,
      stripeConfigured: isStripeConfigured(),
    });
  });
}

export async function POST(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const body = parseJson(CheckoutSchema, await request.json());
    const pack = CREDIT_PACKS.find((p) => p.id === body.packId);
    if (!pack) throw new AuthError("Invalid pack", 400);

    if (!isStripeConfigured()) {
      // Demo checkout: grant credits immediately
      const updated = await adjustCredits({
        userId: user.id,
        amount: pack.credits,
        reason: `Demo purchase: ${pack.name}`,
      });
      return jsonOk({
        demo: true,
        credits: updated.credits,
        message: "Stripe not configured — demo credits granted",
      });
    }

    const stripe = getStripe();
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer: customerId,
      line_items: [{ price_data: {
        currency: "usd",
        product_data: { name: `${pack.name} Credits`, description: pack.description },
        unit_amount: pack.amount,
      }, quantity: 1 }],
      success_url: absoluteUrl("/settings?checkout=success"),
      cancel_url: absoluteUrl("/settings?checkout=cancel"),
      metadata: {
        userId: user.id,
        packId: pack.id,
        credits: String(pack.credits),
      },
    });

    return jsonOk({ url: session.url, sessionId: session.id });
  });
}
