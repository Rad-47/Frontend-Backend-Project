
import type { Express } from "express";
import { z, ZodObject } from "zod";
import { createClient } from "@supabase/supabase-js";
import { requireUser } from "./auth";

export type Field = { name: string; type: "string"|"number"|"boolean"|"date"; required?: boolean };
export type Permissions = {
  read: "public" | "auth";
  create: "auth" | "role:admin";
  update: "auth" | "role:admin";
  delete: "auth" | "role:admin";
};
export type Model = {
  table: string;
  fields: Field[];
  permissions: Permissions;
};

function zodForField(f: Field) {
  let b: any;
  switch (f.type) {
    case "string": b = z.string(); break;
    case "number": b = z.number(); break;
    case "boolean": b = z.boolean(); break;
    case "date": b = z.string(); break; // iso
    default: b = z.any();
  }
  if (f.required) return b;
  return b.optional();
}

export function schemaFor(model: Model) {
  const shape: Record<string, any> = {};
  for (const f of model.fields) shape[f.name] = zodForField(f);
  return z.object(shape);
}

export function mountCrud(app: Express, models: Model[]) {
  const supabase = createClient(
    process.env.SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || ""
  );

  for (const m of models) {
    const createSchema = schemaFor(m);
    const base = `/api/${m.table}`;

    const guard = m.permissions.create === "auth" || m.permissions.create.startsWith("role:")
      ? [requireUser as any]
      : [];
    const updateGuard = m.permissions.update === "auth" || m.permissions.update.startsWith("role:")
      ? [requireUser as any]
      : [];
    const deleteGuard = m.permissions.delete === "auth" || m.permissions.delete.startsWith("role:")
      ? [requireUser as any]
      : [];

    app.get(base, async (req, res) => {
      const page = Math.max(parseInt((req.query.page as string) || "1", 10), 1);
      const pageSize = Math.min(Math.max(parseInt((req.query.pageSize as string) || "20", 10), 1), 100);
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      const { data, error, count } = await supabase.from(m.table).select("*", { count: "exact" }).range(from, to).order("created_at", { ascending: false });
      if (error) return res.status(400).json({ error: error.message });
      res.json({ ok: true, page, pageSize, total: count, items: data });
    });

    app.get(`${base}/:id`, async (req, res) => {
      const { data, error } = await supabase.from(m.table).select("*").eq("id", req.params.id).single();
      if (error) return res.status(404).json({ error: "Not found" });
      res.json({ ok: true, item: data });
    });

    app.post(base, ...guard, async (req, res) => {
      const parsed = createSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
      const { data, error } = await supabase.from(m.table).insert(parsed.data as any).select().single();
      if (error) return res.status(400).json({ error: error.message });
      res.json({ ok: true, item: data });
    });

    app.put(`${base}/:id`, ...updateGuard, async (req, res) => {
      const parsed = createSchema.partial().safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
      const { data, error } = await supabase.from(m.table).update(parsed.data as any).eq("id", req.params.id).select().single();
      if (error) return res.status(400).json({ error: error.message });
      res.json({ ok: true, item: data });
    });

    app.delete(`${base}/:id`, ...deleteGuard, async (req, res) => {
      const { error } = await supabase.from(m.table).delete().eq("id", req.params.id);
      if (error) return res.status(400).json({ error: error.message });
      res.json({ ok: true });
    });
  }
}
