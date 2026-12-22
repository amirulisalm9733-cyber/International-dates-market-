-- International Dates Market schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.admin_users(user_id uuid primary key references auth.users(id) on delete cascade,created_at timestamptz default now());
create table if not exists public.customer_profiles(user_id uuid primary key references auth.users(id) on delete cascade,phone text,full_name text,address text,created_at timestamptz default now());
create table if not exists public.products(id text primary key,name text not null,category text not null default 'other',price numeric(12,2) not null default 0,unit text default 'কেজি',description text,image_url text,image_urls jsonb not null default '[]',stock numeric(12,2),cost_price numeric(12,2),active boolean not null default true,sort_order int default 0,created_at timestamptz default now(),updated_at timestamptz default now());
create table if not exists public.orders(id uuid primary key default gen_random_uuid(),customer_id uuid references auth.users(id) on delete set null,customer_name text not null,phone text not null,address text,notes text,payment_method text default 'COD',items jsonb not null default '[]',subtotal numeric(12,2) not null default 0,delivery_fee numeric(12,2) not null default 0,total numeric(12,2) not null default 0,status text not null default 'Pending',created_at timestamptz default now(),updated_at timestamptz default now());
create table if not exists public.store_settings(id int primary key default 1 check(id=1),store_name text not null default 'International Dates Market',address text default '',whatsapp text default '919647625612',delivery_enabled boolean default true,free_delivery_min_kg numeric default 2,delivery_charge numeric default 30,updated_at timestamptz default now());
create table if not exists public.site_content(id int primary key default 1 check(id=1),announcement text,hero_eyebrow text,hero_title text,hero_text text,hero_image text,logo_url text,footer_text text,menu_json jsonb default '[]',updated_at timestamptz default now());
create table if not exists public.expenses(id uuid primary key default gen_random_uuid(),expense_date date default current_date,title text not null,amount numeric(12,2) not null check(amount>=0),notes text);
create table if not exists public.reviews(id uuid primary key default gen_random_uuid(),product_id text references products(id) on delete set null,customer_name text not null,rating int check(rating between 1 and 5),comment text,approved boolean default false,created_at timestamptz default now());
create table if not exists public.coupons(id uuid primary key default gen_random_uuid(),code text unique not null,discount_percent numeric(5,2) default 0,discount_amount numeric(12,2) default 0,min_order numeric(12,2) default 0,active boolean default true,expires_at timestamptz);
insert into store_settings(id) values(1) on conflict do nothing;
insert into site_content(id,menu_json) values(1,'[{"label":"দোকান","href":"#shop"},{"label":"ডেলিভারি","href":"#delivery"},{"label":"যোগাযোগ","href":"#contact"}]'::jsonb) on conflict do nothing;
create or replace function public.is_idm_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.admin_users where user_id=auth.uid()) $$;
alter table admin_users enable row level security;alter table customer_profiles enable row level security;alter table products enable row level security;alter table orders enable row level security;alter table store_settings enable row level security;alter table site_content enable row level security;alter table expenses enable row level security;alter table reviews enable row level security;alter table coupons enable row level security;
drop policy if exists "public products read" on products;create policy "public products read" on products for select to anon,authenticated using(active=true or is_idm_admin());
drop policy if exists "admin products write" on products;create policy "admin products write" on products for all to authenticated using(is_idm_admin()) with check(is_idm_admin());
drop policy if exists "admin list" on admin_users;create policy "admin list" on admin_users for select to authenticated using(user_id=auth.uid() or is_idm_admin());
drop policy if exists "admin manage profiles" on customer_profiles;create policy "admin manage profiles" on customer_profiles for all to authenticated using(is_idm_admin()) with check(is_idm_admin());
drop policy if exists "customer own profile" on customer_profiles;create policy "customer own profile" on customer_profiles for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists "customer own orders read" on orders;create policy "customer own orders read" on orders for select to authenticated using(customer_id=auth.uid() or is_idm_admin());
drop policy if exists "customer own order insert" on orders;
drop policy if exists "public guest order insert" on orders;
create policy "public guest order insert" on orders for insert to anon,authenticated
with check (
  customer_id is null
  and length(trim(customer_name)) > 0
  and length(trim(phone)) > 0
  and length(trim(coalesce(address,''))) > 0
  and jsonb_typeof(items) = 'array'
  and jsonb_array_length(items) > 0
  and subtotal >= 0 and delivery_fee >= 0 and total >= 0
);
grant insert on public.orders to anon, authenticated;
grant select on public.products, public.store_settings, public.site_content to anon, authenticated;
drop policy if exists "admin update orders" on orders;create policy "admin update orders" on orders for update to authenticated using(is_idm_admin()) with check(is_idm_admin());
drop policy if exists "admin settings read" on store_settings;create policy "public settings read" on store_settings for select to anon,authenticated using(true);
drop policy if exists "admin settings write" on store_settings;create policy "admin settings write" on store_settings for all to authenticated using(is_idm_admin()) with check(is_idm_admin());
drop policy if exists "public content read" on site_content;create policy "public content read" on site_content for select to anon,authenticated using(true);
drop policy if exists "admin content write" on site_content;create policy "admin content write" on site_content for all to authenticated using(is_idm_admin()) with check(is_idm_admin());
drop policy if exists "admin expenses" on expenses;create policy "admin expenses" on expenses for all to authenticated using(is_idm_admin()) with check(is_idm_admin());
drop policy if exists "public reviews read" on reviews;create policy "public reviews read" on reviews for select to anon,authenticated using(approved=true or is_idm_admin());
drop policy if exists "admin reviews manage" on reviews;create policy "admin reviews manage" on reviews for all to authenticated using(is_idm_admin()) with check(is_idm_admin());
drop policy if exists "admin coupons" on coupons;create policy "admin coupons" on coupons for all to authenticated using(is_idm_admin()) with check(is_idm_admin());
-- Customer account and self-service cancellation are not used in guest-checkout mode.
create or replace function public.customer_cancel_order(p_order_id uuid) returns boolean language plpgsql security definer set search_path=public as $$ begin update public.orders set status='Cancelled',updated_at=now() where id=p_order_id and customer_id=auth.uid() and status in ('Pending','Confirmed'); return found; end; $$;
grant execute on function public.customer_cancel_order(uuid) to authenticated;
-- Public tracking reveals status only; do not expose name, phone, address, or order items.
create or replace function public.track_order_public(p_order_id uuid) returns json language sql security definer set search_path=public as $$ select json_build_object('status',status) from public.orders where id=p_order_id $$;
grant execute on function public.track_order_public(uuid) to anon,authenticated;
-- Storage: public read images, authenticated admins upload/delete.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('idm-product-images','idm-product-images',true,8388608,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
drop policy if exists "public read IDM images" on storage.objects;create policy "public read IDM images" on storage.objects for select to anon,authenticated using(bucket_id='idm-product-images');
drop policy if exists "IDM admin upload images" on storage.objects;create policy "IDM admin upload images" on storage.objects for insert to authenticated with check(bucket_id='idm-product-images' and public.is_idm_admin());
drop policy if exists "IDM admin update images" on storage.objects;create policy "IDM admin update images" on storage.objects for update to authenticated using(bucket_id='idm-product-images' and public.is_idm_admin()) with check(bucket_id='idm-product-images' and public.is_idm_admin());
drop policy if exists "IDM admin delete images" on storage.objects;create policy "IDM admin delete images" on storage.objects for delete to authenticated using(bucket_id='idm-product-images' and public.is_idm_admin());
