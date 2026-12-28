-- KOMEKDESK · migration 0007 · login attempts, for rate limiting
begin;

create table login_attempts (
  id          bigint generated always as identity primary key,
  ip_hash     text not null,
  email       text not null,
  created_at  timestamptz not null default now()
);

create index login_attempts_ip_idx on login_attempts (ip_hash, created_at);
create index login_attempts_email_idx on login_attempts (email, created_at);

commit;
