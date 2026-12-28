-- سجلات صاحب المكان: الآجل، المصروفات الثابتة، الهدف، ملاحظات العملاء، الحضور، الأجازات، أيام القفل، الرد على التقييمات
create table if not exists owner_records (
  id uuid primary key,
  shop_id uuid not null references shops(id) on delete cascade,
  kind text not null check (kind in ('debt','fixed','goal','client','att','leave','closed','reply','supplier','asset')),
  data jsonb not null default '{}' check (pg_column_size(data) < 2000),
  public boolean not null default false,
  created_at timestamptz not null default now(),
  check (public = (kind in ('closed','reply','leave')))
);
create index if not exists owner_records_shop on owner_records (shop_id);
alter table owner_records enable row level security;
drop policy if exists records_owner on owner_records;
create policy records_owner on owner_records for all using (owns(shop_id)) with check (owns(shop_id));
drop policy if exists records_public on owner_records;
create policy records_public on owner_records for select using (public);
grant select on owner_records to anon;
grant select, insert, update, delete on owner_records to authenticated;

-- مفيش حجز في يوم المكان قافل فيه
create or replace function block_holiday() returns trigger
language plpgsql security definer set search_path = public as $$
declare s shops;
begin
  if new.days is not null or new.trip_id is not null or new.status <> 'booked' or owns(new.shop_id) then return new; end if;
  select * into s from shops where id = new.shop_id;
  if exists (select 1 from owner_records r where r.shop_id = new.shop_id and r.kind = 'closed' and r.data->>'date' =
      ((lower(new.during) at time zone s.tz) - case when s.closes <= s.opens then s.closes::interval else interval '0' end)::date::text)
  then raise exception 'shop_closed'; end if;
  return new;
end $$;
drop trigger if exists bookings_holiday on bookings;
create trigger bookings_holiday before insert on bookings for each row execute function block_holiday();

-- ---------- حسابات الموظفين ----------
create table if not exists staff (
  id uuid primary key,
  shop_id uuid not null references shops(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  barber_id uuid references barbers(id),
  code text unique,
  user_id uuid unique references auth.users(id),
  created_at timestamptz not null default now()
);
alter table staff enable row level security;
drop policy if exists staff_owner on staff;
create policy staff_owner on staff for all using (owns(shop_id)) with check (owns(shop_id));
grant select, insert, update, delete on staff to authenticated;

create or replace function join_staff(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or exists (select 1 from staff where user_id = auth.uid()) then return false; end if;
  update staff set user_id = auth.uid(), code = null where code = upper(trim(p_code)) and user_id is null;
  return found;
end $$;
create or replace function my_staff() returns table (id uuid, shop_id uuid, barber_id uuid, name text)
language sql stable security definer set search_path = public as
$$ select id, shop_id, barber_id, name from staff where user_id = auth.uid() $$;
create or replace function is_staff_for(p_shop uuid, p_barber uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from staff where user_id = auth.uid() and shop_id = p_shop and (barber_id is null or barber_id = p_barber)) $$;
grant execute on function join_staff(text), my_staff() to authenticated;
grant execute on function is_staff_for(uuid, uuid) to anon, authenticated;

drop policy if exists booking_staff_read on bookings;
create policy booking_staff_read on bookings for select using (is_staff_for(shop_id, barber_id) and lower(during) > now() - interval '40 days');
drop policy if exists booking_staff_add on bookings;
create policy booking_staff_add on bookings for insert with check (is_staff_for(shop_id, barber_id));
drop policy if exists booking_staff_edit on bookings;
create policy booking_staff_edit on bookings for update using (is_staff_for(shop_id, barber_id) and lower(during) > now() - interval '40 days') with check (is_staff_for(shop_id, barber_id));

-- الموظف يغيّر الحالة والحساب بس، والعمولة القاعدة هي اللي بتحطها
create or replace function guard_staff() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if owns(new.shop_id) or not is_staff_for(new.shop_id, new.barber_id) then return new; end if;
  if tg_op = 'UPDATE' and (old.status = 'done' and (new.total, new.status, new.tip, new.discount) is distinct from (old.total, old.status, old.tip, old.discount)
      or (new.shop_id, new.barber_id, new.client_name, new.client_phone, new.during) is distinct from (old.shop_id, old.barber_id, old.client_name, old.client_phone, old.during))
  then raise exception 'not_allowed'; end if;
  if new.status = 'done' then new.commission := coalesce((select commission from barbers where id = new.barber_id), 0); end if;
  return new;
end $$;
drop trigger if exists bookings_staff on bookings;
create trigger bookings_staff before insert or update on bookings for each row execute function guard_staff();

-- ---------- استبيان الرضا: العميل يبعته، وصاحب المكان بس يشوفه ----------
create table if not exists surveys (
  booking_id uuid primary key references bookings(id) on delete cascade,
  shop_id uuid not null references shops(id) on delete cascade,
  score int not null check (score between 1 and 5),
  again boolean not null default true,
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
alter table surveys enable row level security;
drop policy if exists surveys_owner on surveys;
create policy surveys_owner on surveys for select using (owns(shop_id));
grant select on surveys to authenticated;
create or replace function add_survey(p_booking uuid, p_score int, p_again boolean, p_note text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into surveys (booking_id, shop_id, score, again, note)
    select id, shop_id, p_score, coalesce(p_again, true), left(coalesce(p_note, ''), 200) from bookings where id = p_booking and status = 'done'
    on conflict (booking_id) do nothing;
  return found;
end $$;
grant execute on function add_survey(uuid, int, boolean, text) to anon, authenticated;

-- الموظف يشوف مكانه حتى قبل ما يتوافق عليه
grant execute on function my_staff() to anon;
drop policy if exists shop_staff on shops;
create policy shop_staff on shops for select using (exists (select 1 from my_staff() m where m.shop_id = shops.id));
