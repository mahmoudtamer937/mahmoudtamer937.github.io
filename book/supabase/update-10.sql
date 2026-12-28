-- سجلات صاحب المكان: الآجل، المصروفات الثابتة، الهدف، ملاحظات العملاء، الحضور، الأجازات، أيام القفل، الرد على التقييمات
create table if not exists owner_records (
  id uuid primary key,
  shop_id uuid not null references shops(id) on delete cascade,
  kind text not null check (kind in ('debt','fixed','goal','client','att','leave','closed','reply','supplier','asset','package','sub','gift')),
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
