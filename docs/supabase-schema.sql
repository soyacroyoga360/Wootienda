-- Wootienda / Directorio Negocios - Supabase schema
-- Ejecutar en Supabase SQL Editor sobre una base nueva o de desarrollo.

begin;

-- Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "unaccent";
create extension if not exists "pg_trgm";

-- Shared trigger helper
create or replace function public.update_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Reserved route slugs
create or replace function public.is_reserved_slug(slug_to_check text)
returns boolean
language sql
stable
set search_path = public
as $$
  select lower(slug_to_check) = any (array[
    'dashboard', 'login', 'register', 'blog', 'admin', 'api', 'auth',
    'settings', 'appearance', 'business', 'products', 'product', 'pricing',
    'planes', 'checkout', 'success', 'cancel', 'help', 'support', 'docs',
    'contact', 'about', 'terms', 'privacy', 'favicon.ico'
  ]);
$$;

-- Businesses
create table if not exists public.businesses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug varchar(100) unique not null,
  business_name varchar(255) not null,
  category varchar(100) not null default 'general',
  industry varchar(100),
  description text,
  short_description varchar(300),
  email varchar(255),
  phone varchar(50),
  whatsapp varchar(50),
  website varchar(500),
  city varchar(100),
  department varchar(100),
  country varchar(100),
  address text,
  schedule text,
  logo_url text,
  banner_url text,
  theme varchar(50) default 'default',
  primary_color varchar(7) default '#EE1D6D',
  is_active boolean default true,
  is_verified boolean default false,
  plan varchar(20) default 'free',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint businesses_user_unique unique (user_id),
  constraint businesses_slug_format check (slug ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?$'),
  constraint businesses_slug_min_length check (char_length(slug) >= 3),
  constraint businesses_slug_max_length check (char_length(slug) <= 100),
  constraint businesses_slug_not_reserved check (not public.is_reserved_slug(slug)),
  constraint businesses_primary_color_format check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  constraint businesses_plan_check check (plan in ('free', 'pro', 'business'))
);

create index if not exists idx_businesses_user_id on public.businesses(user_id);
create index if not exists idx_businesses_slug on public.businesses(slug);
create index if not exists idx_businesses_category on public.businesses(category);
create index if not exists idx_businesses_city on public.businesses(city);
create index if not exists idx_businesses_active on public.businesses(is_active) where is_active = true;
create index if not exists idx_businesses_search on public.businesses using gin (
  (business_name || ' ' || coalesce(description, '') || ' ' || coalesce(city, '') || ' ' || coalesce(country, '')) gin_trgm_ops
);

drop trigger if exists businesses_updated_at on public.businesses;
create trigger businesses_updated_at
  before update on public.businesses
  for each row execute function public.update_updated_at();

-- Product categories
create table if not exists public.product_categories (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name varchar(100) not null,
  slug varchar(100) not null,
  icon varchar(50) default 'Package',
  custom_icon_url text,
  display_order integer default 0,
  created_at timestamptz default now(),
  constraint product_categories_unique_per_business unique (business_id, slug),
  constraint product_categories_slug_format check (slug ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?$')
);

create index if not exists idx_product_categories_business on public.product_categories(business_id);
create index if not exists idx_product_categories_order on public.product_categories(business_id, display_order);

-- Products
create table if not exists public.products (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id uuid references public.product_categories(id) on delete set null,
  name varchar(255) not null,
  description text,
  short_description varchar(300),
  price numeric(12, 2),
  compare_at_price numeric(12, 2),
  currency varchar(3), -- vacía = la moneda de la tienda (businesses.currency)
  category varchar(100),
  tags text[] default '{}',
  image_url text,
  images text[] default '{}',
  ai_generated_description boolean default false,
  ai_generated_image boolean default false,
  display_order integer default 0,
  is_active boolean default true,
  is_featured boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint products_price_non_negative check (price is null or price >= 0),
  constraint products_compare_price_non_negative check (compare_at_price is null or compare_at_price >= 0),
  constraint products_currency_length check (char_length(currency) = 3)
);

create index if not exists idx_products_business_id on public.products(business_id);
create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_products_category on public.products(category);
create index if not exists idx_products_active on public.products(is_active) where is_active = true;
create index if not exists idx_products_featured on public.products(business_id, is_featured) where is_featured = true;
create index if not exists idx_products_display_order on public.products(business_id, display_order);
create index if not exists idx_products_tags on public.products using gin(tags);
create index if not exists idx_products_search on public.products using gin (
  (name || ' ' || coalesce(description, '') || ' ' || coalesce(category, '')) gin_trgm_ops
);

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.update_updated_at();

-- Google Business Profile link, for pulling the real rating on the landing page
alter table public.businesses add column if not exists google_place_id varchar(255);
alter table public.businesses add column if not exists typography varchar(50) default 'default';
-- Plantilla de la tienda (estructura de la página); ids en src/lib/store-templates.ts.
-- Vacía = la sugerida para su rubro.
alter table public.businesses add column if not exists template varchar(50);

-- Moneda en la que la tienda publica sus precios. No se convierte nada: solo
-- cambia cómo se muestran. Un producto puede llevar otra en products.currency.
alter table public.businesses add column if not exists currency varchar(3) not null default 'COP';
alter table public.businesses drop constraint if exists businesses_currency_check;
alter table public.businesses add constraint businesses_currency_check check (currency in ('COP', 'USD'));

-- Antes products.currency nacía en 'COP' sin usarse. Se vacía una sola vez: si
-- la columna ya no tiene valor por defecto, las monedas puestas son elegidas.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products'
      and column_name = 'currency' and column_default is not null
  ) then
    alter table public.products alter column currency drop default;
    alter table public.products disable trigger user;
    update public.products set currency = null;
    alter table public.products enable trigger user;
  end if;
end $$;
alter table public.products drop constraint if exists products_currency_check;
alter table public.products add constraint products_currency_check check (currency in ('COP', 'USD'));

-- Fotos de la galería de la sección Nosotros, en orden.
alter table public.businesses add column if not exists about_photos text[] default '{}';

-- Equipo: las personas que aparecen en la sección "Nosotros" de la tienda.
create table if not exists public.team_members (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name varchar(120) not null,
  role varchar(120),
  bio text,
  photo_url text,
  display_order integer default 0,
  created_at timestamptz default now()
);

create index if not exists idx_team_members_business on public.team_members(business_id, display_order);

alter table public.team_members enable row level security;

drop policy if exists "Team members: public read active business" on public.team_members;
create policy "Team members: public read active business"
  on public.team_members for select
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.is_active = true
  ));

drop policy if exists "Team members: owner full access" on public.team_members;
create policy "Team members: owner full access"
  on public.team_members for all
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ));

-- Reviews left directly by visitors on the public landing page
create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_name varchar(100) not null,
  rating smallint not null,
  comment text,
  created_at timestamptz default now(),
  constraint reviews_rating_range check (rating between 1 and 5)
);

create index if not exists idx_reviews_business on public.reviews(business_id);
create index if not exists idx_reviews_business_date on public.reviews(business_id, created_at desc);

-- Social links
create table if not exists public.social_links (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  platform varchar(50) not null,
  url text not null,
  display_order integer default 0,
  created_at timestamptz default now(),
  constraint social_links_unique_business_platform unique (business_id, platform),
  constraint social_links_platform_check check (platform in (
    'instagram', 'facebook', 'tiktok', 'twitter', 'x', 'linkedin',
    'youtube', 'website', 'telegram', 'whatsapp'
  ))
);

create index if not exists idx_social_links_business on public.social_links(business_id);
create index if not exists idx_social_links_order on public.social_links(business_id, display_order);

-- Monthly business stats
create table if not exists public.business_stats (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  total_views integer default 0,
  unique_visitors integer default 0,
  product_views integer default 0,
  contact_clicks integer default 0,
  month integer not null,
  year integer not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint business_stats_unique_month unique (business_id, month, year),
  constraint business_stats_month_check check (month between 1 and 12),
  constraint business_stats_year_check check (year between 2024 and 2200),
  constraint business_stats_non_negative check (
    total_views >= 0 and unique_visitors >= 0 and product_views >= 0 and contact_clicks >= 0
  )
);

create index if not exists idx_business_stats_business on public.business_stats(business_id);
create index if not exists idx_business_stats_period on public.business_stats(year, month);

drop trigger if exists business_stats_updated_at on public.business_stats;
create trigger business_stats_updated_at
  before update on public.business_stats
  for each row execute function public.update_updated_at();

-- Slug history
create table if not exists public.slug_history (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  old_slug varchar(100) not null,
  new_slug varchar(100) not null,
  changed_at timestamptz default now()
);

create index if not exists idx_slug_history_business on public.slug_history(business_id);
create index if not exists idx_slug_history_old on public.slug_history(old_slug);

create or replace function public.track_slug_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.slug is distinct from new.slug then
    insert into public.slug_history (business_id, old_slug, new_slug)
    values (old.id, old.slug, new.slug);
  end if;
  return new;
end;
$$;

drop trigger if exists businesses_track_slug_change on public.businesses;
create trigger businesses_track_slug_change
  after update of slug on public.businesses
  for each row execute function public.track_slug_change();

-- Blog posts
create table if not exists public.blog_posts (
  id uuid primary key default uuid_generate_v4(),
  slug varchar(200) unique not null,
  title varchar(500) not null,
  content text not null,
  excerpt varchar(500),
  cover_image_url text,
  author varchar(255) default 'Equipo Editorial',
  tags text[] default '{}',
  is_published boolean default false,
  published_at timestamptz,
  meta_title varchar(70),
  meta_description varchar(160),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint blog_posts_slug_format check (slug ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?$')
);

create index if not exists idx_blog_posts_slug on public.blog_posts(slug);
create index if not exists idx_blog_posts_published on public.blog_posts(is_published, published_at desc);
create index if not exists idx_blog_posts_tags on public.blog_posts using gin(tags);

drop trigger if exists blog_posts_updated_at on public.blog_posts;
create trigger blog_posts_updated_at
  before update on public.blog_posts
  for each row execute function public.update_updated_at();

-- AI generations
create table if not exists public.ai_generations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type varchar(20) not null,
  prompt text not null,
  result text,
  model varchar(100),
  tokens_used integer default 0,
  product_id uuid references public.products(id) on delete set null,
  created_at timestamptz default now(),
  constraint ai_generations_type_check check (type in ('text', 'image')),
  constraint ai_generations_tokens_non_negative check (tokens_used >= 0)
);

create index if not exists idx_ai_generations_user on public.ai_generations(user_id);
create index if not exists idx_ai_generations_type on public.ai_generations(type);
create index if not exists idx_ai_generations_date on public.ai_generations(user_id, created_at desc);
create index if not exists idx_ai_generations_product on public.ai_generations(product_id);

-- RPC helpers
create or replace function public.generate_slug_from_name(business_name text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  base_slug text;
  final_slug text;
  counter integer := 0;
begin
  base_slug := lower(unaccent(trim(business_name)));
  base_slug := regexp_replace(base_slug, '[^a-z0-9\s-]', '', 'g');
  base_slug := regexp_replace(base_slug, '\s+', '-', 'g');
  base_slug := regexp_replace(base_slug, '-+', '-', 'g');
  base_slug := trim(both '-' from base_slug);

  if base_slug is null or char_length(base_slug) < 3 then
    base_slug := 'negocio';
  end if;

  final_slug := left(base_slug, 90);

  while public.is_reserved_slug(final_slug)
    or exists (select 1 from public.businesses where slug = final_slug)
  loop
    counter := counter + 1;
    final_slug := left(base_slug, 90) || '-' || counter;
  end loop;

  return final_slug;
end;
$$;

create or replace function public.check_slug_availability(slug_to_check varchar)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if slug_to_check is null
    or slug_to_check !~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?$'
    or char_length(slug_to_check) < 3
    or char_length(slug_to_check) > 100
    or public.is_reserved_slug(slug_to_check)
  then
    return false;
  end if;

  return not exists (
    select 1 from public.businesses where slug = slug_to_check
  );
end;
$$;

create or replace function public.search_businesses(
  search_term text default '',
  filter_category text default null,
  filter_city text default null,
  page_limit integer default 20,
  page_offset integer default 0
)
returns table (
  id uuid,
  slug varchar,
  business_name varchar,
  short_description varchar,
  category varchar,
  city varchar,
  country varchar,
  logo_url text,
  similarity real
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select
    b.id,
    b.slug,
    b.business_name,
    b.short_description,
    b.category,
    b.city,
    b.country,
    b.logo_url,
    case
      when coalesce(search_term, '') = '' then 1.0::real
      else similarity(
        b.business_name || ' ' || coalesce(b.description, '') || ' ' || coalesce(b.city, '') || ' ' || coalesce(b.country, ''),
        search_term
      )
    end as similarity
  from public.businesses b
  where b.is_active = true
    and public.has_active_license(b.user_id)
    and (
      coalesce(search_term, '') = ''
      or (b.business_name || ' ' || coalesce(b.description, '') || ' ' || coalesce(b.city, '') || ' ' || coalesce(b.country, '')) % search_term
    )
    and (filter_category is null or b.category = filter_category)
    and (filter_city is null or b.city = filter_city)
  order by similarity desc, b.created_at desc
  limit least(greatest(page_limit, 1), 100)
  offset greatest(page_offset, 0);
end;
$$;

create or replace function public.count_ai_generations_this_month(uid uuid)
returns integer
language sql
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.ai_generations
  where user_id = uid
    and created_at >= date_trunc('month', now());
$$;

create or replace function public.increment_business_stat(
  target_business_id uuid,
  stat_type text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_month integer := extract(month from now())::integer;
  current_year integer := extract(year from now())::integer;
begin
  insert into public.business_stats (business_id, month, year, total_views, unique_visitors, product_views, contact_clicks)
  values (
    target_business_id,
    current_month,
    current_year,
    case when stat_type = 'page_view' then 1 else 0 end,
    0,
    case when stat_type = 'product_view' then 1 else 0 end,
    case when stat_type = 'contact_click' then 1 else 0 end
  )
  on conflict (business_id, month, year)
  do update set
    total_views = public.business_stats.total_views + case when stat_type = 'page_view' then 1 else 0 end,
    product_views = public.business_stats.product_views + case when stat_type = 'product_view' then 1 else 0 end,
    contact_clicks = public.business_stats.contact_clicks + case when stat_type = 'contact_click' then 1 else 0 end,
    updated_at = now();
end;
$$;

-- Create a business automatically after Supabase Auth signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  metadata_slug text;
  metadata_name text;
  final_slug text;
begin
  metadata_slug := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
  metadata_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');

  if metadata_slug is null then
    final_slug := public.generate_slug_from_name(coalesce(metadata_name, split_part(new.email, '@', 1), 'negocio'));
  else
    final_slug := public.generate_slug_from_name(metadata_slug);
  end if;

  insert into public.businesses (user_id, slug, business_name, email, currency)
  values (
    new.id,
    final_slug,
    coalesce(metadata_name, final_slug),
    new.email,
    case when new.raw_user_meta_data ->> 'currency' = 'USD' then 'USD' else 'COP' end
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.businesses enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.social_links enable row level security;
alter table public.business_stats enable row level security;
alter table public.slug_history enable row level security;
alter table public.blog_posts enable row level security;
alter table public.ai_generations enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "Businesses: public read active" on public.businesses;
create policy "Businesses: public read active"
  on public.businesses for select
  using (is_active = true);

drop policy if exists "Businesses: owner full access" on public.businesses;
create policy "Businesses: owner full access"
  on public.businesses for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Product categories: public read active business" on public.product_categories;
create policy "Product categories: public read active business"
  on public.product_categories for select
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.is_active = true
  ));

drop policy if exists "Product categories: owner full access" on public.product_categories;
create policy "Product categories: owner full access"
  on public.product_categories for all
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ));

drop policy if exists "Products: public read active" on public.products;
create policy "Products: public read active"
  on public.products for select
  using (
    is_active = true
    and exists (
      select 1 from public.businesses b
      where b.id = business_id and b.is_active = true
    )
  );

drop policy if exists "Products: owner full access" on public.products;
create policy "Products: owner full access"
  on public.products for all
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ));

drop policy if exists "Social links: public read active business" on public.social_links;
create policy "Social links: public read active business"
  on public.social_links for select
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.is_active = true
  ));

drop policy if exists "Social links: owner full access" on public.social_links;
create policy "Social links: owner full access"
  on public.social_links for all
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ));

drop policy if exists "Business stats: owner read" on public.business_stats;
create policy "Business stats: owner read"
  on public.business_stats for select
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ));

drop policy if exists "Business stats: service role write" on public.business_stats;
create policy "Business stats: service role write"
  on public.business_stats for all
  using ((select auth.role()) = 'service_role')
  with check ((select auth.role()) = 'service_role');

drop policy if exists "Slug history: owner read" on public.slug_history;
create policy "Slug history: owner read"
  on public.slug_history for select
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ));

drop policy if exists "Slug history: service role write" on public.slug_history;
create policy "Slug history: service role write"
  on public.slug_history for all
  using ((select auth.role()) = 'service_role')
  with check ((select auth.role()) = 'service_role');

drop policy if exists "Blog posts: public read published" on public.blog_posts;
create policy "Blog posts: public read published"
  on public.blog_posts for select
  using (is_published = true);

drop policy if exists "Blog posts: service role full access" on public.blog_posts;
create policy "Blog posts: service role full access"
  on public.blog_posts for all
  using ((select auth.role()) = 'service_role')
  with check ((select auth.role()) = 'service_role');

drop policy if exists "AI generations: user own data" on public.ai_generations;
create policy "AI generations: user own data"
  on public.ai_generations for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Reviews: public read active business" on public.reviews;
create policy "Reviews: public read active business"
  on public.reviews for select
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.is_active = true
  ));

drop policy if exists "Reviews: public insert active business" on public.reviews;

drop policy if exists "Reviews: owner delete" on public.reviews;
create policy "Reviews: owner delete"
  on public.reviews for delete
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and b.user_id = (select auth.uid())
  ));

-- Storage bucket and policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-assets',
  'business-assets',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Business assets: public read" on storage.objects;
drop policy if exists "Business assets: owner read" on storage.objects;
create policy "Business assets: owner read"
  on storage.objects for select
  using (bucket_id = 'business-assets' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists "Business assets: auth upload own folder" on storage.objects;
create policy "Business assets: auth upload own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'business-assets'
    and (select auth.role()) = 'authenticated'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "Business assets: auth update own files" on storage.objects;
create policy "Business assets: auth update own files"
  on storage.objects for update
  using (
    bucket_id = 'business-assets'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'business-assets'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "Business assets: auth delete own files" on storage.objects;
create policy "Business assets: auth delete own files"
  on storage.objects for delete
  using (
    bucket_id = 'business-assets'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

-- ============================================================
-- Licencias
-- Solo el service role (panel /admin) puede escribir aquí.
-- ============================================================

-- La primera vez que se crea la tabla, las cuentas existentes reciben 30 días
-- para que sus tiendas no se apaguen al desplegar.
do $$
begin
  if to_regclass('public.licenses') is null then
    create table public.licenses (
      user_id uuid primary key references auth.users(id) on delete cascade,
      expires_at timestamptz,
      billing_cycle varchar(10),
      updated_by varchar(255),
      updated_at timestamptz not null default now(),
      constraint licenses_billing_cycle_check check (billing_cycle in ('monthly', 'annual'))
    );
    insert into public.licenses (user_id, expires_at)
    select user_id, now() + interval '30 days' from public.businesses;
  end if;
end;
$$;

-- Plan de IA: adicional a la licencia. Nadie lo tiene hasta que se active.
alter table public.licenses add column if not exists ai_expires_at timestamptz;

alter table public.licenses enable row level security;
revoke insert, update, delete, truncate on public.licenses from anon, authenticated;

drop policy if exists "Licenses: owner read" on public.licenses;
create policy "Licenses: owner read"
  on public.licenses for select
  using ((select auth.uid()) = user_id);

create or replace function public.has_active_license(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.licenses
    where user_id = uid and expires_at > now()
  );
$$;

-- La IA requiere licencia vigente Y plan de IA vigente.
create or replace function public.has_ai_plan(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.licenses
    where user_id = uid and expires_at > now() and ai_expires_at > now()
  );
$$;

-- Límites del plan Pro: 30 categorías y 30 productos por categoría.
create or replace function public.enforce_product_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_category text := lower(trim(coalesce(new.category, '')));
begin
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;
  -- Editar otros campos de un producto existente no vuelve a contar.
  if tg_op = 'UPDATE' and lower(trim(coalesce(old.category, ''))) = new_category then
    return new;
  end if;
  -- Serializa las altas del mismo negocio para que no se salten el límite a la vez.
  perform pg_advisory_xact_lock(hashtext(new.business_id::text));

  if (
    select count(*) from public.products
    where business_id = new.business_id and lower(trim(coalesce(category, ''))) = new_category and id <> new.id
  ) >= 30 then
    raise exception 'Tu plan permite hasta 30 productos por categoría.' using errcode = '23514';
  end if;

  if new_category <> ''
    and not exists (
      select 1 from public.products
      where business_id = new.business_id and lower(trim(coalesce(category, ''))) = new_category and id <> new.id
    )
    and (
      select count(distinct lower(trim(category))) from public.products
      where business_id = new.business_id and trim(coalesce(category, '')) <> '' and id <> new.id
    ) >= 30
  then
    raise exception 'Tu plan permite hasta 30 categorías.' using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists products_plan_limits on public.products;
create trigger products_plan_limits
  before insert or update on public.products
  for each row execute function public.enforce_product_limits();

-- 'active' | 'unavailable' (sin licencia vigente) | 'missing'
create or replace function public.store_status(store_slug text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select case when public.has_active_license(b.user_id) then 'active' else 'unavailable' end
      from public.businesses b
      where b.slug = store_slug
    ),
    'missing'
  );
$$;

-- Bloquea las escrituras de usuarios sin licencia, con un error explícito.
create or replace function public.enforce_license()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' and not public.has_active_license(auth.uid()) then
    raise exception 'Tu licencia no está activa. Comunícate con soporte para renovarla.'
      using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['businesses', 'product_categories', 'products', 'social_links'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_require_license', t);
    execute format(
      'create trigger %I before insert or update or delete on public.%I for each row execute function public.enforce_license()',
      t || '_require_license', t
    );
  end loop;
end;
$$;

drop trigger if exists reviews_require_license on public.reviews;
create trigger reviews_require_license
  before update or delete on public.reviews
  for each row execute function public.enforce_license();

drop trigger if exists ai_generations_require_license on public.ai_generations;
create trigger ai_generations_require_license
  before insert on public.ai_generations
  for each row execute function public.enforce_license();

-- La tienda pública solo se muestra con licencia vigente.
drop policy if exists "Businesses: public read active" on public.businesses;
create policy "Businesses: public read active"
  on public.businesses for select
  using (is_active = true and public.has_active_license(user_id));

drop policy if exists "Business assets: license required to upload" on storage.objects;
create policy "Business assets: license required to upload"
  on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'business-assets' or public.has_active_license((select auth.uid())));

drop policy if exists "Business assets: license required to update" on storage.objects;
create policy "Business assets: license required to update"
  on storage.objects as restrictive for update to authenticated
  using (bucket_id <> 'business-assets' or public.has_active_license((select auth.uid())));

drop policy if exists "Business assets: license required to delete" on storage.objects;
create policy "Business assets: license required to delete"
  on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'business-assets' or public.has_active_license((select auth.uid())));

-- El dueño no puede marcarse como verificado ni cambiar columnas de plan.
create or replace function public.protect_business_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    if tg_op = 'INSERT' then
      new.is_verified = false;
      new.plan = 'free';
    else
      new.is_verified = old.is_verified;
      new.plan = old.plan;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists businesses_protect_columns on public.businesses;
create trigger businesses_protect_columns
  before insert or update on public.businesses
  for each row execute function public.protect_business_columns();

-- ============================================================
-- Modo soporte: los administradores de Wootienda editan cualquier tienda
-- desde su propia cuenta, sin la contraseña del cliente.
-- Quién es administrador lo decide esta tabla (solo el service role escribe).
-- ============================================================
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from anon, authenticated;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $
  select exists (select 1 from public.platform_admins where user_id = (select auth.uid()));
$;
revoke execute on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

do $
declare
  t text;
begin
  foreach t in array array['businesses', 'product_categories', 'products', 'social_links', 'reviews', 'team_members'] loop
    execute format('drop policy if exists "Admins: full access" on public.%I', t);
    execute format(
      'create policy "Admins: full access" on public.%I for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin())',
      t
    );
  end loop;
end;
$;

-- Fotos: el administrador puede leer y escribir en la carpeta de cualquier cliente.
drop policy if exists "Business assets: admins full access" on storage.objects;
create policy "Business assets: admins full access"
  on storage.objects for all to authenticated
  using (bucket_id = 'business-assets' and public.is_platform_admin())
  with check (bucket_id = 'business-assets' and public.is_platform_admin());

-- La licencia no frena al administrador (ayuda también a quien la tiene vencida).
create or replace function public.enforce_license()
returns trigger
language plpgsql
security definer
set search_path = public
as $
begin
  if coalesce(auth.role(), '') = 'authenticated'
    and not public.has_active_license(auth.uid())
    and not public.is_platform_admin() then
    raise exception 'Tu licencia no está activa. Comunícate con soporte para renovarla.'
      using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$;

drop trigger if exists team_members_require_license on public.team_members;
create trigger team_members_require_license
  before insert or update or delete on public.team_members
  for each row execute function public.enforce_license();

drop policy if exists "Business assets: license required to upload" on storage.objects;
create policy "Business assets: license required to upload"
  on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'business-assets' or public.has_active_license((select auth.uid())) or public.is_platform_admin());

drop policy if exists "Business assets: license required to update" on storage.objects;
create policy "Business assets: license required to update"
  on storage.objects as restrictive for update to authenticated
  using (bucket_id <> 'business-assets' or public.has_active_license((select auth.uid())) or public.is_platform_admin());

drop policy if exists "Business assets: license required to delete" on storage.objects;
create policy "Business assets: license required to delete"
  on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'business-assets' or public.has_active_license((select auth.uid())) or public.is_platform_admin());

-- Registro: cada cambio que un administrador hace en una tienda ajena.
create table if not exists public.admin_audit_log (
  id bigserial primary key,
  admin_id uuid not null,
  business_id uuid,
  table_name text not null,
  action text not null,
  row_id text,
  created_at timestamptz default now()
);
create index if not exists idx_admin_audit_business on public.admin_audit_log(business_id, created_at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;

create or replace function public.log_admin_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $
declare
  rec record := case when tg_op = 'DELETE' then old else new end;
  biz uuid;
  owner uuid;
begin
  if coalesce(auth.role(), '') <> 'authenticated' or not public.is_platform_admin() then
    return rec;
  end if;
  if tg_table_name = 'businesses' then
    biz := rec.id;
    owner := rec.user_id;
  else
    biz := rec.business_id;
    select user_id into owner from public.businesses where id = biz;
  end if;
  if owner is distinct from auth.uid() then
    insert into public.admin_audit_log (admin_id, business_id, table_name, action, row_id)
    values (auth.uid(), biz, tg_table_name, lower(tg_op), rec.id::text);
  end if;
  return rec;
end;
$;

do $
declare
  t text;
begin
  foreach t in array array['businesses', 'product_categories', 'products', 'social_links', 'reviews', 'team_members'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_log_admin', t);
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function public.log_admin_change()',
      t || '_log_admin', t
    );
  end loop;
end;
$;

revoke execute on function public.log_admin_change() from public, anon, authenticated;

-- Funciones internas que la web no llama: fuera de la API pública.
revoke execute on function public.increment_business_stat(uuid, text) from public, anon, authenticated;
revoke execute on function public.count_ai_generations_this_month(uuid) from public, anon, authenticated;
revoke execute on function public.generate_slug_from_name(text) from public, anon, authenticated;
grant execute on function public.increment_business_stat(uuid, text) to service_role;

commit;
