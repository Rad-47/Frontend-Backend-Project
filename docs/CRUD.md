
# Auto CRUD Generator

Describe your data models as JSON files in `/models/*.json`, then run:

```
npm run gen:crud
```

This will:
- update `docs/sql_supabase.sql` with the required tables and RLS,
- generate `server/generated/models.ts` with the model list,
- expose **REST CRUD** at `/api/<table>` and `/api/<table>/:id`.

## Example model
`models/Customer.json`
```json
{
  "table": "customers",
  "fields": [
    { "name": "email", "type": "string", "required": true },
    { "name": "name", "type": "string" },
    { "name": "is_vip", "type": "boolean" }
  ],
  "permissions": { "read": "auth", "create": "auth", "update": "auth", "delete": "role:admin" }
}
```

## Endpoints
- `GET /api/customers` — list
- `GET /api/customers/:id` — read one
- `POST /api/customers` — create (auth)
- `PUT /api/customers/:id` — update (auth)
- `DELETE /api/customers/:id` — delete (admin)

> Note: after updating models, re-deploy so the function includes the generated model list.
