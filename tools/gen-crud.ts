
import { promises as fs } from "fs";
import path from "path";

type Field = { name: string; type: "string"|"number"|"boolean"|"date"; required?: boolean };
type Model = {
  table: string;
  fields: Field[];
  permissions?: {
    read?: "public"|"auth";
    create?: "auth"|"role:admin";
    update?: "auth"|"role:admin";
    delete?: "auth"|"role:admin";
  };
};

const MODELS_DIR = path.resolve("models");
const OUT_FILE = path.resolve("server/generated/models.ts");
const CLIENT_OUT_FILE = path.resolve("client/admin/models.generated.ts");
const SQL_FILE = path.resolve("docs/sql_supabase.sql");

function sqlForModel(m: Model) {
  const cols = [
    `id uuid primary key default gen_random_uuid()`,
    ...m.fields.map(f => {
      const t = f.type === "number" ? "numeric" : f.type === "boolean" ? "boolean" : "text";
      const nullability = f.required ? "not null" : "";
      return `${f.name} ${t} ${nullability}`.trim();
    }),
    `created_at timestamptz not null default now()`
  ].join(",\n  ");
  return `create table if not exists public.${m.table} (\n  ${cols}\n);\n\nalter table public.${m.table} enable row level security;\n\ncreate policy "${m.table} readable by anyone"\non public.${m.table} for select\nusing (true);\n`;
}

(async () => {
  const entries = await fs.readdir(MODELS_DIR).catch(() => []);
  const models: Model[] = [];
  for (const file of entries) {
    if (!file.endsWith(".json")) continue;
    const raw = await fs.readFile(path.join(MODELS_DIR, file), "utf8");
    const m = JSON.parse(raw) as Model;
    if (!m.table || !Array.isArray(m.fields)) continue;
    m.permissions = {
      read: m.permissions?.read || "public",
      create: m.permissions?.create || "auth",
      update: m.permissions?.update || "auth",
      delete: m.permissions?.delete || "role:admin",
    };
    models.push(m);
    // append SQL
    await fs.appendFile(SQL_FILE, "\n-- Generated for " + m.table + "\n" + sqlForModel(m));
  }

  const ts = `import type { Model } from "../lib/crud";\n\nexport const models: Model[] = ${JSON.stringify(models, null, 2)};\n`;
  const ui = `export type UiFieldType = 'string'|'number'|'boolean'|'date';\nexport type UiModel = { table: string; fields: { name: string; type: UiFieldType; required?: boolean }[] };\nexport const uiModels: UiModel[] = ${JSON.stringify(models.map(m=>({table:m.table, fields:m.fields})), null, 2)};\n`;
  await fs.writeFile(CLIENT_OUT_FILE, ui, 'utf8');
  await fs.writeFile(OUT_FILE, ts, "utf8");
  console.log("Generated", models.length, "models");
})();
