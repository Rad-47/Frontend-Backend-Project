
# Prisma (Optional)

You **do not** need Prisma to use this system. This folder is provided only if you prefer Prisma for DB access.

## Use steps
1) Set `DATABASE_URL` (Postgres) in your environment. You can use the Supabase project's connection string.
2) Install Prisma:
   npm i -D prisma
   npm i @prisma/client
3) Generate client & apply schema:
   npx prisma generate
   npx prisma migrate dev --name init
4) In Netlify functions or your Node server, you can use:
   import { PrismaClient } from "@prisma/client";
   const prisma = new PrismaClient();

Make sure your schema/table design matches routes you expose.
