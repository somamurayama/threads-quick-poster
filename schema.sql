-- schema.sql
-- Threads Quick Poster – Supabase テーブル定義
-- Supabase の SQL Editor でこのファイルをそのまま実行してください。

-- ── accounts ─────────────────────────────────────────────────────────────
create table if not exists accounts (
  id               uuid        primary key default gen_random_uuid(),
  threads_user_id  text        not null unique,
  access_token     text        not null,
  label            text,
  proxy_url        text,
  enabled          boolean     not null default true,
  token_expires_at timestamptz,           -- 長期トークン有効期限（60日）
  updated_at       timestamptz not null default now()
);

-- ── schedules ────────────────────────────────────────────────────────────
create table if not exists schedules (
  id               uuid        primary key default gen_random_uuid(),
  account_id       uuid        not null references accounts(id) on delete cascade,
  mode             text        not null default 'TEMPLATE', -- TEMPLATE / MIX / AI
  interval_minutes int         not null default 60,
  next_run         timestamptz not null default now(),
  last_run         timestamptz,
  active           boolean     not null default true
);

create index if not exists idx_schedules_next_run
  on schedules(next_run) where active = true;

-- ── templates ────────────────────────────────────────────────────────────
-- body       : 投稿本文
-- media_url  : 画像URL（複数の場合は改行区切り）
-- time_start : 投稿可能時間帯 開始 (JST)  例: '09:00'
-- time_end   : 投稿可能時間帯 終了 (JST)  例: '23:00'  ※ null = 制限なし
-- last_used_at: pick_next_template が更新 → ローテーション用
create table if not exists templates (
  id           uuid        primary key default gen_random_uuid(),
  body         text,
  media_url    text,
  time_start   time,
  time_end     time,
  last_used_at timestamptz,
  created_at   timestamptz not null default now()
);

create index if not exists idx_templates_rotation
  on templates(last_used_at asc nulls first, created_at asc);

-- ── logs ─────────────────────────────────────────────────────────────────
create table if not exists logs (
  id         uuid        primary key default gen_random_uuid(),
  account_id uuid        references accounts(id) on delete cascade,
  action     text        not null,  -- 'POST' / 'SKIP'
  payload    jsonb,
  result     jsonb,
  ok         boolean     not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_logs_account_created
  on logs(account_id, created_at desc);

-- ── pick_next_template ────────────────────────────────────────────────────
-- 最も古く使われた（または未使用の）テンプレートのIDを1件返し、
-- last_used_at を now() に更新する（ローテーション）。
-- 引数 _account_id は将来の拡張用（現在は全アカウント共通）。
create or replace function pick_next_template(_account_id uuid)
returns uuid
language plpgsql
as $$
declare
  _id uuid;
begin
  select id into _id
  from templates
  order by last_used_at asc nulls first, created_at asc
  limit 1;

  if _id is not null then
    update templates set last_used_at = now() where id = _id;
  end if;

  return _id;
end;
$$;
