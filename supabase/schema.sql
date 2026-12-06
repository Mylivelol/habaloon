-- הרצה חד-פעמית ב-Supabase: SQL Editor -> New query -> Run
create extension if not exists pgcrypto;

create table if not exists businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_key text not null unique,             -- שם מנורמל (trim + lowercase) למניעת כפילויות
  whatsapp_group text not null default '',
  email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  sort int not null default 100,
  created_at timestamptz not null default now()
);
insert into team_members (name, sort) values ('לירון',1),('אודי',2),('יפית',3)
on conflict (name) do nothing;

create table if not exists quotes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  agent_name text not null,
  content text not null,
  quoted_by text not null,                    -- נשמר כטקסט כדי שהיסטוריה לא תישבר אם איש צוות הוסר
  year int not null check (year between 2000 and 2100),
  month int not null check (month between 1 and 12),
  created_at timestamptz not null default now(),   -- תאריך הזנה (אוטומטי)
  updated_at timestamptz not null default now()
);
create index if not exists quotes_period_idx on quotes (business_id, year, month);

create table if not exists whatsapp_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  content text not null default '',
  source text not null default 'paste' check (source in ('upload','paste')),
  file_name text,
  updated_at timestamptz not null default now(),
  unique (business_id, year, month)
);

create table if not exists emails (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  gmail_id text,                              -- null = הוזן ידנית
  subject text not null default '',
  from_addr text not null default '',
  to_addr text not null default '',
  sent_at timestamptz,
  snippet text not null default '',
  body text not null default '',
  source text not null default 'gmail' check (source in ('gmail','manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, gmail_id)
);
create index if not exists emails_period_idx on emails (business_id, year, month);

-- הגנה: הגישה למסד מתבצעת רק מהשרת עם service_role. אין מדיניות => מפתח anon לא יכול לקרוא/לכתוב.
alter table businesses enable row level security;
alter table team_members enable row level security;
alter table quotes enable row level security;
alter table whatsapp_logs enable row level security;
alter table emails enable row level security;

-- ---- הגדרות מתוך האפליקציה ----
create table if not exists settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
create table if not exists mailboxes (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  refresh_token text not null,
  created_at timestamptz not null default now()
);
alter table settings enable row level security;
alter table mailboxes enable row level security;
grant all on settings, mailboxes to service_role;
