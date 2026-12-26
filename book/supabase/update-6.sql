-- تحديث 6: الملاحظات، قايمة الانتظار، وعدد زيارات صفحة المكان. يتشغل بعد update-5 (وإعادته مش بتضر).
create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 3 and 1000),
  contact text not null default '' check (char_length(contact) <= 100),
  created_at timestamptz not null default now()
);
create table if not exists waitlist (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  day date not null,
  name text not null check (char_length(name) between 1 and 40),
  phone text not null check (phone ~ '^[0-9]{7,15}$'),
  created_at timestamptz not null default now(),
  unique (shop_id, day, phone)
);
create table if not exists shop_views (
  shop_id uuid not null references shops on delete cascade,
  day date not null,
  views int not null default 0,
  primary key (shop_id, day)
);

alter table feedback enable row level security;
alter table waitlist enable row level security;
alter table shop_views enable row level security;
drop policy if exists feedback_admin on feedback;
create policy feedback_admin on feedback for all using (is_admin()) with check (false);
drop policy if exists waitlist_owner on waitlist;
create policy waitlist_owner on waitlist for all using (owns(shop_id)) with check (false);
drop policy if exists views_owner on shop_views;
create policy views_owner on shop_views for select using (owns(shop_id));
revoke all on feedback, waitlist, shop_views from anon, authenticated;
grant select, delete on feedback, waitlist to authenticated;
grant select on shop_views to authenticated;
grant all on feedback, waitlist, shop_views to service_role;

-- الإضافة من الدوال دي بس، وبحدود عشان محدش يغرّق القاعدة
create or replace function send_feedback(p_body text, p_contact text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from feedback where created_at > now() - interval '1 hour') >= 30 then raise exception 'too_many'; end if;
  insert into feedback (body, contact) values (trim(p_body), trim(coalesce(p_contact, '')));
end $$;

create or replace function join_waitlist(p_shop uuid, p_day date, p_name text, p_phone text) returns void
language plpgsql security definer set search_path = public as $$
declare v_today date;
begin
  select (now() at time zone tz)::date into v_today from shops where id = p_shop and active and approved;
  if v_today is null then raise exception 'shop_not_found'; end if;
  if p_day < v_today or p_day > v_today + 365 then raise exception 'not_available'; end if;
  if (select count(*) from waitlist where shop_id = p_shop and day = p_day) >= 50
    or (select count(*) from waitlist where shop_id = p_shop and phone = p_phone and day >= v_today) >= 5 then raise exception 'too_many'; end if;
  insert into waitlist (shop_id, day, name, phone) values (p_shop, p_day, trim(p_name), p_phone) on conflict (shop_id, day, phone) do nothing;
end $$;

create or replace function count_view(p_shop uuid) returns void
language sql security definer set search_path = public as $$
  insert into shop_views (shop_id, day, views)
  select id, (now() at time zone tz)::date, 1 from shops where id = p_shop and active and approved and owner_id is distinct from auth.uid()
  on conflict (shop_id, day) do update set views = shop_views.views + 1;
$$;

-- الحجز اللي العميل عمله بنفسه (مش اللي صاحب المكان سجله)
alter table bookings add column if not exists online boolean not null default false;
create or replace function mark_online() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.online := not coalesce(owns(new.shop_id), false); return new; end $$;
drop trigger if exists bookings_online on bookings;
create trigger bookings_online before insert on bookings for each row execute function mark_online();

-- لعبة الكروت: أكواد وافق صاحبها إنها تظهر للناس
alter table coupons add column if not exists in_game boolean not null default false;
create or replace function game_cards() returns table (shop_id uuid, code text, percent int, until date)
language sql security definer set search_path = public as
$$ select c.shop_id, c.code, c.percent, c.until from coupons c join shops s on s.id = c.shop_id
   where c.in_game and c.active and s.active and s.approved and c.until >= (now() at time zone s.tz)::date order by random() limit 20 $$;
grant execute on function game_cards() to anon, authenticated;

create or replace function extras_ready() returns boolean language sql immutable as $$ select true $$;
grant execute on function send_feedback(text, text), join_waitlist(uuid, date, text, text), count_view(uuid), extras_ready() to anon, authenticated;
