
-- Run this in Supabase SQL editor to create the products table compatible with the function above.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric not null,
  image_urls text[] default '{}',
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

create policy "Products are readable by anyone"
on public.products for select
using (true);

create policy "Authenticated can insert products"
on public.products for insert
with check (auth.role() = 'authenticated');


-- Orders table (example)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  total numeric not null default 0,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

create policy "Orders readable by owner"
on public.orders for select
using (auth.uid() = user_id);

create policy "Orders insertable by owner"
on public.orders for insert
with check (auth.uid() = user_id);
