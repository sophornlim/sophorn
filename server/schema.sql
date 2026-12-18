-- ============================================================================
-- Sophorn Lim — dynamic landing page + CMS schema (PostgreSQL / Neon)
-- Safe to run repeatedly: every statement is idempotent.
-- ============================================================================

-- ---------- admin auth ----------
create table if not exists admins (
  id serial primary key,
  username text not null unique,
  password_hash text not null,
  display_name text not null default '',
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_sessions (
  token_hash text primary key,
  admin_id integer not null references admins(id) on delete cascade,
  expires_at timestamptz not null,
  user_agent text,
  ip text,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_sessions_admin on admin_sessions(admin_id);
create index if not exists idx_admin_sessions_expires on admin_sessions(expires_at);

-- ---------- flexible grouped settings (JSON, bilingual *_en / *_km keys) ----------
create table if not exists site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- about / summary ----------
create table if not exists summary_facts (
  id serial primary key,
  label_en text not null default '',
  label_km text not null default '',
  value_en text not null default '',
  value_km text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists summary_stats (
  id serial primary key,
  figure_en text not null default '',
  figure_km text not null default '',
  label_en text not null default '',
  label_km text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- experience ----------
create table if not exists experiences (
  id serial primary key,
  date_range_en text not null default '',
  date_range_km text not null default '',
  title_en text not null default '',
  title_km text not null default '',
  org_en text not null default '',
  org_km text not null default '',
  is_featured boolean not null default false,
  is_wide boolean not null default false,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists experience_bullets (
  id serial primary key,
  experience_id integer not null references experiences(id) on delete cascade,
  text_en text not null default '',
  text_km text not null default '',
  sort_order integer not null default 0
);
create index if not exists idx_experience_bullets_exp on experience_bullets(experience_id);

-- ---------- education ----------
create table if not exists education (
  id serial primary key,
  period_en text not null default '',
  period_km text not null default '',
  degree_en text not null default '',
  degree_km text not null default '',
  school_en text not null default '',
  school_km text not null default '',
  location_en text not null default '',
  location_km text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- certifications ----------
create table if not exists certifications (
  id serial primary key,
  title_en text not null default '',
  title_km text not null default '',
  category_en text not null default '',
  category_km text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- skills & languages ----------
create table if not exists skill_groups (
  id serial primary key,
  title_en text not null default '',
  title_km text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists skills (
  id serial primary key,
  group_id integer not null references skill_groups(id) on delete cascade,
  name_en text not null default '',
  name_km text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_skills_group on skills(group_id);

create table if not exists languages (
  id serial primary key,
  name_en text not null default '',
  name_km text not null default '',
  level_en text not null default '',
  level_km text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- references (table named referees: "references" is a reserved word) ----------
create table if not exists referees (
  id serial primary key,
  initials text not null default '',
  name_en text not null default '',
  name_km text not null default '',
  title_en text not null default '',
  title_km text not null default '',
  org_en text not null default '',
  org_km text not null default '',
  phone text not null default '',
  email text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- achievements / systems ----------
create table if not exists achievements (
  id serial primary key,
  tag_en text not null default '',
  tag_km text not null default '',
  title_en text not null default '',
  title_km text not null default '',
  description_en text not null default '',
  description_km text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- gallery ----------
create table if not exists gallery_photos (
  id serial primary key,
  thumb_url text not null default '',
  large_url text not null default '',
  alt_en text not null default '',
  alt_km text not null default '',
  caption_en text not null default '',
  caption_km text not null default '',
  taken_on date,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  show_in_coverflow boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- knowledge / news signals ----------
create table if not exists signal_categories (
  id serial primary key,
  slug text not null unique,
  label_en text not null default '',
  label_km text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists signals (
  id serial primary key,
  category_slug text not null references signal_categories(slug) on update cascade on delete restrict,
  tag_en text not null default '',
  tag_km text not null default '',
  meta_en text not null default '',
  meta_km text not null default '',
  title_en text not null default '',
  title_km text not null default '',
  body_en text not null default '',
  body_km text not null default '',
  link_label_en text not null default '',
  link_label_km text not null default '',
  link_url text not null default '#news',
  hue integer not null default 210,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_signals_category on signals(category_slug);

-- ---------- media library + activity log ----------
create table if not exists media (
  id serial primary key,
  filename text not null unique,
  original_name text not null default '',
  url text not null,
  mime_type text not null default '',
  size_bytes integer not null default 0,
  uploaded_by integer references admins(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists activity_log (
  id serial primary key,
  admin_id integer references admins(id) on delete set null,
  action text not null,
  entity text not null default '',
  entity_id text not null default '',
  summary text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_log_created on activity_log(created_at desc);

-- ---------- updated_at triggers ----------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
declare
  t text;
  tables text[] := array[
    'admins','site_settings','summary_facts','summary_stats','experiences','education',
    'certifications','skill_groups','skills','languages','referees','achievements',
    'gallery_photos','signal_categories','signals'
  ];
begin
  foreach t in array tables loop
    execute format('drop trigger if exists trg_%1$s_updated on %1$I', t);
    execute format('create trigger trg_%1$s_updated before update on %1$I for each row execute function set_updated_at()', t);
  end loop;
end $$;
