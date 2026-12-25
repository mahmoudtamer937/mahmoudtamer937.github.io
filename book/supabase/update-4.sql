-- تحديث 4: أكواد الخصم. يتشغل بعد update-3 (وإعادته مش بتضر).
create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  code text not null check (char_length(code) between 3 and 20),
  percent int not null check (percent between 1 and 90),
  until date not null,
  active boolean not null default true,
  unique (shop_id, code)
);
alter table bookings add column if not exists coupon text;
alter table bookings add column if not exists coupon_percent int;

-- الأكواد بيشوفها ويعدلها صاحب المكان بس. العميل بيسأل عن كود واحد بالدالة.
alter table coupons enable row level security;
drop policy if exists coupon_owner on coupons;
create policy coupon_owner on coupons for all using (owns(shop_id)) with check (owns(shop_id));
revoke all on coupons from anon;
grant select, insert, update on coupons to authenticated;
grant all on coupons to service_role;

create or replace function check_coupon(p_shop uuid, p_code text) returns int
language sql stable security definer set search_path = public as
$$ select c.percent from coupons c join shops s on s.id = c.shop_id
   where c.shop_id = p_shop and c.code = upper(trim(p_code)) and c.active and c.until >= (now() at time zone s.tz)::date $$;

-- الخصم بيتحسب هنا على الحجز اللي لسه معمول، مرة واحدة
create or replace function apply_coupon(p_id uuid, p_token uuid, p_code text) returns int
language plpgsql security definer set search_path = public as $$
declare b bookings; v int;
begin
  select * into b from bookings where id = p_id and manage_token = p_token and status = 'booked' and coupon is null
    and created_at > now() - interval '10 minutes' for update;
  if not found then return null; end if;
  v := check_coupon(b.shop_id, p_code);
  if v is null then return null; end if;
  update bookings set total = round(total * (100 - v) / 100.0), coupon = upper(trim(p_code)), coupon_percent = v where id = p_id;
  return v;
end $$;
grant execute on function check_coupon(uuid, text), apply_coupon(uuid, uuid, text) to anon, authenticated;
