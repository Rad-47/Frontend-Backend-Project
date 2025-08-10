
import type { Handler } from "@netlify/functions";
import { Resend } from "resend";

export const handler: Handler = async (event) => {
  try {
    const { to, subject, html } = JSON.parse(event.body || "{}");
    if (!to || !subject || !html) {
      return { statusCode: 400, body: JSON.stringify({ error: "to, subject, html required" }) };
    }
    const resend = new Resend(process.env.RESEND_API_KEY || "");
    const sent = await resend.emails.send({ from: process.env.RESEND_FROM || "noreply@example.com", to, subject, html });
    return { statusCode: 200, body: JSON.stringify({ ok: true, id: sent.id }) };
  } catch (e: any) {
    return { statusCode: 500, body: JSON.stringify({ error: e?.message || "Email error" }) };
  }
};
