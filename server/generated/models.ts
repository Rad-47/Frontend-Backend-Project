
import type { Model } from "../lib/crud";

export const models: Model[] = [
  {
    table: "products",
    fields: [
      { name: "name", type: "string", required: true },
      { name: "price", type: "number", required: true },
      { name: "image_urls", type: "string" }
    ],
    permissions: { read: "public", create: "auth", update: "auth", delete: "role:admin" }
  }
];
