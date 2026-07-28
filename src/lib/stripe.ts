import Stripe from "stripe";

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeInstance) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key || key.includes("placeholder")) {
      throw new Error("Stripe is not configured. Set STRIPE_SECRET_KEY.");
    }
    stripeInstance = new Stripe(key, {
      apiVersion: "2026-06-24.dahlia",
      typescript: true,
    });
  }
  return stripeInstance;
}

export const CREDIT_PACKS = [
  {
    id: "starter",
    name: "Starter",
    credits: 200,
    priceId: process.env.STRIPE_PRICE_STARTER || "price_starter",
    amount: 1900,
    description: "200 generation credits",
  },
  {
    id: "pro",
    name: "Pro",
    credits: 800,
    priceId: process.env.STRIPE_PRICE_PRO || "price_pro",
    amount: 4900,
    description: "800 generation credits",
  },
  {
    id: "studio",
    name: "Studio",
    credits: 2500,
    priceId: process.env.STRIPE_PRICE_STUDIO || "price_studio",
    amount: 12900,
    description: "2500 generation credits",
  },
] as const;

export function getPackByPriceId(priceId: string) {
  return CREDIT_PACKS.find((p) => p.priceId === priceId);
}

export function isStripeConfigured() {
  const key = process.env.STRIPE_SECRET_KEY;
  return Boolean(key && !key.includes("placeholder") && key.startsWith("sk_"));
}
