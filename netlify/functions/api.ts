
import express from "express";
import serverless from "serverless-http";
import cors from "cors";
import { json as bodyParserJson } from "express";
import morgan from "morgan";
import { apiLimiter } from "../../server/lib/rate";
import { requireUser, requireRole } from "../../server/lib/auth";
import { presignPut } from "../../server/lib/uploads";
import { mountCrud } from "../../server/lib/crud";
import { models } from "../../server/generated/models";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

// --- Env ---
const requiredEnv = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
for (const k of requiredEnv) {
  if (!process.env[k]) {
    console.warn(`[autobackend] Missing env var ${k}. Some routes may fail until you set it.`);
  }
}

const supabase = createClient(
  process.env.SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || ""
);

const app = express();
app.use(cors({ origin: (process.env.ALLOWED_ORIGINS || '*').split(',').map(s=>s.trim()) }));
app.use(morgan('tiny'));
app.use(apiLimiter);
app.use(bodyParserJson());

// --- Health ---
app.get("/api/ping", (_req, res) => {
  res.json({ ok: true, message: "pong" });
});

// --- Auth: magic link sign-in request (email OTP) ---
const emailSchema = z.object({ email: z.string().email() });
app.post("/api/auth/magic-link", async (req, res) => {
  const parsed = emailSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { email } = parsed.data;
  try {
    const { data, error } = await supabase.auth.signInWithOtp({ email });
    if (error) return res.status(400).json({ error: error.message });
    res.json({ ok: true, data });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Auth error" });
  }
});

// --- Example: Products CRUD (minimal) ---
const productCreateSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative(),
  imageUrls: z.array(z.string().url()).optional().default([]),
});

// NOTE: For simplicity we store in a Supabase table named "products".
// You must run the provided SQL to create it.
app.post("/api/products", requireUser, async (req, res) => {
  const parsed = productCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const { data, error } = await supabase.from("products").insert({
      name: parsed.data.name,
      price: parsed.data.price,
      image_urls: parsed.data.imageUrls,
    }).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ ok: true, product: data });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Create error" });
  }
});

app.get("/api/products", async (req, res) => {
  const page = Math.max(parseInt((req.query.page as string) || "1", 10), 1);
  const pageSize = Math.min(Math.max(parseInt((req.query.pageSize as string) || "20", 10), 1), 100);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  try {
    const { data, error, count } = await supabase
      .from("products")
      .select("*", { count: "exact" })
      .range(from, to)
      .order("created_at", { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json({ ok: true, page, pageSize, total: count, products: data });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "List error" });
  }
});

mountCrud(app, models);
export const handler = serverless(app);


// --- Uploads: presign a PUT URL (authenticated)
app.post("/api/uploads/presign", requireUser, async (req, res) => {
  const { key, contentType } = req.body || {};
  if (!key || !contentType) return res.status(400).json({ error: "key and contentType are required" });
  try {
    const signed = await presignPut(key, contentType, 60 * 5);
    res.json({ ok: true, ...signed });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Presign error" });
  }
});


// --- Stripe Checkout: create session ---
app.post("/api/checkout/create", requireUser, async (req, res) => {
  try {
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", { apiVersion: "2024-06-20" as any });
    const { lineItems, successUrl, cancelUrl, orderId } = req.body || {};
    if (!Array.isArray(lineItems) || !successUrl || !cancelUrl) {
      return res.status(400).json({ error: "lineItems[], successUrl, cancelUrl required" });
    }
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: lineItems,
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: orderId ? { orderId } : undefined
    });
    res.json({ ok: true, id: session.id, url: session.url });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Stripe error" });
  }
});
