-- ============================================================================
-- SoulMate — reference data tables (countries, cities, languages)
-- Run once in the Supabase SQL editor, THEN run the seed script:
--     cd scripts && npm install && node seed-reference-data.mjs
-- Safe to re-run: every statement is idempotent.
--
-- profiles keeps storing plain text (country, city, mother_tongue,
-- languages[]) — these tables are only the source of the picker options, so
-- no change to existing profile rows is needed.
-- ============================================================================

create extension if not exists pg_trgm;

-- ----------------------------------------------------------------------------
-- ref_countries — ~250 rows (ISO 3166-1)
-- ----------------------------------------------------------------------------
create table if not exists ref_countries (
  iso2 text primary key,
  name text not null,
  phone_code text,
  flag text
);
create index if not exists idx_ref_countries_name on ref_countries (lower(name));

-- ----------------------------------------------------------------------------
-- ref_cities — ~148k rows. Lat/long are stored so a real distance filter can
-- replace the (currently inert) distance slider later.
-- ----------------------------------------------------------------------------
create table if not exists ref_cities (
  id bigint generated always as identity primary key,
  country_iso2 text not null references ref_countries(iso2) on delete cascade,
  state_code text not null default '',
  state_name text,
  name text not null,
  latitude double precision,
  longitude double precision,
  unique (country_iso2, state_code, name)
);
create index if not exists idx_ref_cities_country on ref_cities (country_iso2);
create index if not exists idx_ref_cities_name_trgm on ref_cities using gin (name gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- ref_languages — ~7k living languages (ISO 639-3). is_common marks the ~180
-- languages that also have an ISO 639-1 code (shown first, before any search).
-- ----------------------------------------------------------------------------
create table if not exists ref_languages (
  code text primary key,
  name text not null,
  is_common boolean not null default false,
  popularity int -- 1 = shown first; null = not in the curated "popular" list
);
alter table ref_languages add column if not exists popularity int;
create index if not exists idx_ref_languages_name_trgm on ref_languages using gin (name gin_trgm_ops);
create index if not exists idx_ref_languages_common on ref_languages (is_common, name);

-- ----------------------------------------------------------------------------
-- RLS: world-readable, never writable from the app (the seed script uses the
-- service-role key, which bypasses RLS).
-- ----------------------------------------------------------------------------
alter table ref_countries enable row level security;
alter table ref_cities enable row level security;
alter table ref_languages enable row level security;

drop policy if exists "ref_countries_read" on ref_countries;
create policy "ref_countries_read" on ref_countries for select using (true);
drop policy if exists "ref_cities_read" on ref_cities;
create policy "ref_cities_read" on ref_cities for select using (true);
drop policy if exists "ref_languages_read" on ref_languages;
create policy "ref_languages_read" on ref_languages for select using (true);

-- ----------------------------------------------------------------------------
-- Typeahead search. Prefix matches rank first, then popular/common languages,
-- then shorter names. (Dropped first because the return shape changed.)
-- ----------------------------------------------------------------------------
drop function if exists search_cities(text, text, int);
drop function if exists search_languages(text, int);

-- p_country = null searches every country (used by the Discover filters).
create or replace function search_cities(p_country text, p_query text, p_limit int default 30)
returns table (name text, state_name text, country_iso2 text, country_name text)
language sql stable as $$
  select c.name, c.state_name, c.country_iso2, k.name
  from ref_cities c
  join ref_countries k on k.iso2 = c.country_iso2
  where (p_country is null or c.country_iso2 = p_country)
    and c.name ilike '%' || replace(replace(p_query, '%', '\%'), '_', '\_') || '%'
  order by (c.name ilike replace(replace(p_query, '%', '\%'), '_', '\_') || '%') desc,
           length(c.name), c.name, c.state_name
  limit least(greatest(p_limit, 1), 100);
$$;

create or replace function search_languages(p_query text, p_limit int default 30)
returns table (code text, name text, is_common boolean)
language sql stable as $$
  select l.code, l.name, l.is_common
  from ref_languages l
  where coalesce(trim(p_query), '') = ''
     or l.name ilike '%' || replace(replace(trim(p_query), '%', '\%'), '_', '\_') || '%'
  order by (l.name ilike replace(replace(trim(p_query), '%', '\%'), '_', '\_') || '%') desc,
           l.popularity asc nulls last, l.is_common desc, length(l.name), l.name
  limit least(greatest(p_limit, 1), 100);
$$;

grant execute on function search_cities(text, text, int) to anon, authenticated;
grant execute on function search_languages(text, int) to anon, authenticated;
