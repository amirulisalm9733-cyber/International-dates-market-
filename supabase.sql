-- INTERNATIONAL DATES MARKET: safe additive migration. Existing products/orders are preserved.
create extension if not exists pgcrypto;

-- Create base tables when this is a fresh Supabase project. Existing tables/data are preserved.
create table if not exists public.products (
  id text primary key, name text not null, category text not null default 'other',
  price numeric(10,2) not null default 0, unit text not null default 'কেজি',
  description text, image_url text, image_urls jsonb not null default '[]'::jsonb,
  stock numeric(10,2), cost_price numeric(10,2), active boolean not null default true,
  sort_order integer not null default 0, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(), customer_name text not null, phone text not null,
  method text, payment_method text default 'COD', details jsonb not null default '{}'::jsonb,
  total numeric(10,2) not null default 0, status text not null default 'Pending',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.products add column if not exists name text;
alter table public.products add column if not exists category text default 'other';
alter table public.products add column if not exists price numeric(10,2) default 0;
alter table public.products add column if not exists unit text default 'কেজি';
alter table public.products add column if not exists description text;
alter table public.products add column if not exists image_url text;
alter table public.products add column if not exists active boolean not null default true;
alter table public.products add column if not exists sort_order integer not null default 0;
alter table public.products add column if not exists stock numeric(10,2);
alter table public.products add column if not exists image_urls jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists cost_price numeric(10,2);
alter table public.products add column if not exists updated_at timestamptz not null default now();
alter table public.orders add column if not exists payment_method text default 'COD';
alter table public.orders add column if not exists updated_at timestamptz not null default now();
create table if not exists public.admin_users(user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz default now());
create table if not exists public.store_settings(id integer primary key default 1 check(id=1),store_name text not null default 'International Dates Market',address text default '',whatsapp text default '919239102755',delivery_enabled boolean not null default true,free_delivery_min_kg numeric not null default 2,delivery_charge numeric not null default 30,updated_at timestamptz default now());
insert into public.store_settings(id) values(1) on conflict(id) do nothing;
create table if not exists public.expenses(id uuid primary key default gen_random_uuid(),expense_date date not null default current_date,title text not null,amount numeric(10,2) not null check(amount>=0),notes text,created_at timestamptz default now());
create table if not exists public.reviews(id uuid primary key default gen_random_uuid(),product_id text references public.products(id) on delete set null,customer_name text not null,rating integer not null check(rating between 1 and 5),comment text,approved boolean not null default false,created_at timestamptz default now());
create table if not exists public.coupons(id uuid primary key default gen_random_uuid(),code text unique not null,discount_percent numeric(5,2) default 0,discount_amount numeric(10,2) default 0,min_order numeric(10,2) default 0,active boolean default true,expires_at timestamptz,created_at timestamptz default now());
alter table public.products enable row level security; alter table public.orders enable row level security; alter table public.admin_users enable row level security; alter table public.store_settings enable row level security; alter table public.expenses enable row level security; alter table public.reviews enable row level security; alter table public.coupons enable row level security;
create or replace function public.is_billa_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.admin_users where user_id=auth.uid()) $$;
-- Admin allowlist: only a user explicitly inserted by project owner in admin_users gets admin access.
drop policy if exists "Anyone can read active products" on public.products; drop policy if exists "Authenticated users manage products" on public.products;
drop policy if exists "Billa public read products" on public.products; drop policy if exists "Billa public read products" on public.products;
create policy "Billa public read products" on public.products for select to anon,authenticated using(active=true or public.is_billa_admin());
drop policy if exists "Billa admin manage products" on public.products;
create policy "Billa admin manage products" on public.products for all to authenticated using(public.is_billa_admin()) with check(public.is_billa_admin());
drop policy if exists "Anyone can submit orders" on public.orders; drop policy if exists "Authenticated users view orders" on public.orders; drop policy if exists "Authenticated users update orders" on public.orders;
drop policy if exists "Customers submit orders" on public.orders;
create policy "Customers submit orders" on public.orders for insert to anon,authenticated with check(true);
drop policy if exists "Billa admin read orders" on public.orders;
create policy "Billa admin read orders" on public.orders for select to authenticated using(public.is_billa_admin());
drop policy if exists "Billa admin update orders" on public.orders;
create policy "Billa admin update orders" on public.orders for update to authenticated using(public.is_billa_admin()) with check(public.is_billa_admin());
drop policy if exists "Billa admin manage settings" on public.store_settings;
create policy "Billa admin manage settings" on public.store_settings for all to authenticated using(public.is_billa_admin()) with check(public.is_billa_admin());
drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings for select to anon,authenticated using(true);
drop policy if exists "Billa admin manage expenses" on public.expenses;
create policy "Billa admin manage expenses" on public.expenses for all to authenticated using(public.is_billa_admin()) with check(public.is_billa_admin());
drop policy if exists "Public submit reviews" on public.reviews;
create policy "Public submit reviews" on public.reviews for insert to anon,authenticated with check(rating between 1 and 5);
drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews" on public.reviews for select to anon,authenticated using(approved=true or public.is_billa_admin());
drop policy if exists "Billa admin manage reviews" on public.reviews;
create policy "Billa admin manage reviews" on public.reviews for all to authenticated using(public.is_billa_admin()) with check(public.is_billa_admin());
drop policy if exists "Public read active coupons" on public.coupons;
create policy "Public read active coupons" on public.coupons for select to anon,authenticated using(active=true and (expires_at is null or expires_at>now()) or public.is_billa_admin());
drop policy if exists "Billa admin manage coupons" on public.coupons;
create policy "Billa admin manage coupons" on public.coupons for all to authenticated using(public.is_billa_admin()) with check(public.is_billa_admin());
grant usage on schema public to anon,authenticated;
grant select on public.products,public.store_settings,public.reviews,public.coupons to anon,authenticated;
grant insert on public.orders,public.reviews to anon,authenticated;
grant select,insert,update,delete on public.products,public.orders,public.store_settings,public.expenses,public.reviews,public.coupons,public.admin_users to authenticated;
-- IMPORTANT: after creating your Supabase Auth user, run this with that user's UUID:
-- insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');
-- Disable public sign-ups in Supabase Authentication settings.
-- Existing product rows and order rows are not dropped or overwritten by this migration.


-- Product image storage: public image viewing, admin-only uploads/changes.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('idm-product-images','idm-product-images',true,8388608,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict(id) do update set public=true,file_size_limit=8388608,allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif'];
drop policy if exists "IDM public read product images" on storage.objects;
create policy "IDM public read product images" on storage.objects for select to anon,authenticated using(bucket_id='idm-product-images');
drop policy if exists "IDM admin upload product images" on storage.objects;
create policy "IDM admin upload product images" on storage.objects for insert to authenticated with check(bucket_id='idm-product-images' and public.is_billa_admin());
drop policy if exists "IDM admin update product images" on storage.objects;
create policy "IDM admin update product images" on storage.objects for update to authenticated using(bucket_id='idm-product-images' and public.is_billa_admin()) with check(bucket_id='idm-product-images' and public.is_billa_admin());
drop policy if exists "IDM admin delete product images" on storage.objects;
create policy "IDM admin delete product images" on storage.objects for delete to authenticated using(bucket_id='idm-product-images' and public.is_billa_admin());
grant execute on function public.is_billa_admin() to authenticated;


-- Safe customer tracking endpoint: exposes only order status and basic timestamp/method.
create or replace function public.idm_track_order(order_id text)
returns table(id text,status text,created_at timestamptz,method text)
language sql stable security definer set search_path=public as $$
  select o.id::text,o.status::text,o.created_at,o.method::text
  from public.orders o where o.id::text=order_id limit 1;
$$;
grant execute on function public.idm_track_order(text) to anon,authenticated;
