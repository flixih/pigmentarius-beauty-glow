create or replace function public.club_random(n int) returns text
language sql volatile set search_path = public as $$
  select left(translate(encode(decode(replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-',''),'hex'),'base64'), E'+/=\n', 'xy'), n)
$$;

alter table public.clients
  add column card_token text unique,
  add column referral_code text unique,
  add column referred_by uuid references public.clients(id) on delete set null,
  add column acq_source text,
  add column acq_medium text,
  add column acq_campaign text,
  add column acq_landing text,
  add column wants_openings boolean not null default false,
  add column openings_categories text[] not null default '{}';
create index clients_referred_by_idx on public.clients (referred_by);

create or replace function public.club_referral_code(p_name text) returns text
language plpgsql volatile set search_path = public as $$
declare
  base text;
  code text;
  i int := 0;
begin
  base := left(regexp_replace(translate(upper(coalesce(p_name,'')), 'ÁÉÍÓÚÜÑÀÈÌÒÙÂÊÎÔÛÇ', 'AEIOUUNAEIOUAEIOUC'), '[^A-Z]', '', 'g'), 8);
  if base = '' then base := 'CLUB'; end if;
  loop
    i := i + 1;
    if i <= 40 then code := base || lpad(floor(random() * 100)::int::text, 2, '0');
    else code := base || lpad(floor(random() * 10000)::int::text, 4, '0');
    end if;
    exit when not exists (select 1 from public.clients where referral_code = code);
  end loop;
  return code;
end $$;

create or replace function public.clients_set_codes() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.card_token is null then new.card_token := public.club_random(12); end if;
  if new.referral_code is null then new.referral_code := public.club_referral_code(new.first_name); end if;
  return new;
end $$;

revoke execute on function public.club_random(int), public.club_referral_code(text), public.clients_set_codes() from public, anon;
grant execute on function public.club_random(int), public.club_referral_code(text), public.clients_set_codes() to authenticated, service_role;

create trigger clients_set_codes before insert on public.clients
  for each row execute function public.clients_set_codes();

update public.clients set card_token = public.club_random(12) where card_token is null;
do $$
declare r record;
begin
  for r in select id, first_name from public.clients where referral_code is null loop
    update public.clients set referral_code = public.club_referral_code(r.first_name) where id = r.id;
  end loop;
end $$;

alter table public.appointments add column source jsonb;

alter table public.settings
  add column stamp_tag_key text not null default public.club_random(16),
  add column referral_value numeric not null default 10,
  add column referral_value_type text not null default 'amount' check (referral_value_type in ('percent','amount')),
  add column referral_valid_days integer not null default 90;

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  day date not null default ((now() at time zone 'America/Puerto_Rico')::date),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (client_id, day)
);
create index checkins_status_idx on public.checkins (status, created_at);
grant select, insert, update, delete on public.checkins to authenticated;
grant all on public.checkins to service_role;
alter table public.checkins enable row level security;
create policy "Admins manage checkins" on public.checkins for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.rewards drop constraint rewards_type_check;
alter table public.rewards add constraint rewards_type_check
  check (type in ('second_visit','loyalty','birthday','winback','manual','referral'));
alter table public.sms_messages drop constraint sms_messages_type_check;
alter table public.sms_messages add constraint sms_messages_type_check
  check (type in ('confirmation','reminder','review','second_visit','loyalty','rebook','winback','birthday','campaign','welcome','owner_alert','other','card','opening','referral'));