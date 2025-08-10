
import type { Handler } from "@netlify/functions";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", { apiVersion: "2024-06-20" });

export const handler: Handler = async (event) => {
  try {
    const sig = event.headers["stripe-signature"];
    if (!sig) return { statusCode: 400, body: "Missing signature" };

    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
    const raw = event.body || "";

    let evt: Stripe.Event;
    try {
      evt = stripe.webhooks.constructEvent(raw, sig, endpointSecret);
    } catch (err: any) {
      return { statusCode: 400, body: `Webhook signature verification failed: ${err.message}` };
    }

    const supabase = createClient(
      process.env.SUPABASE_URL || "",
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || ""
    );

    // Handle a couple of common events
    switch (evt.type) {
      case "payment_intent.succeeded": {
        const pi = evt.data.object as Stripe.PaymentIntent;
        const orderId = (pi.metadata && pi.metadata.orderId) || null;
        if (orderId) {
          await supabase.from("orders").update({ total: (pi.amount_received || 0)/100 }).eq("id", orderId);
        }
        break;
      }
      case "checkout.session.completed": {
        const session = evt.data.object as Stripe.Checkout.Session;
        const orderId = (session.metadata && session.metadata.orderId) || null;
        if (orderId) {
          await supabase.from("orders").update({ total: (session.amount_total || 0)/100 }).eq("id", orderId);
        }
        break;
      }
    }

    return { statusCode: 200, body: JSON.stringify({ received: true }) };
  } catch (e: any) {
    return { statusCode: 500, body: e?.message || "Webhook error" };
  }
};
