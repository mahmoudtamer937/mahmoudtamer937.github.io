-- تحديث 9: عروض النهارده. يتشغل بعد update-8 (وإعادته مش بتضر).
-- العرض = كود خصم صاحب المكان علّم عليه "عروض النهارده"، وصالح لحجز ميعاد في نفس اليوم بس.
alter table coupons add column if not exists is_offer boolean not null default false;

create or replace function todays_offers()
returns table (shop_id uuid, code text, percent int)
language sql stable security definer set search_path = public as
$$ select c.shop_id, c.code, c.percent from coupons c join shops s on s.id = c.shop_id
   where c.is_offer and c.active and s.active and s.approved and c.until = (now() at time zone s.tz)::date $$;

create or replace function apply_coupon(p_id uuid, p_token uuid, p_code text) returns int
language plpgsql security definer set search_path = public as $$
declare b bookings; v int; s shops; c coupons;
begin
  select * into b from bookings where id = p_id and manage_token = p_token and status = 'booked' and coupon is null
    and created_at > now() - interval '10 minutes' for update;
  if not found then return null; end if;
  v := check_coupon(b.shop_id, p_code);
  if v is null then return null; end if;
  select * into s from shops where id = b.shop_id;
  select * into c from coupons where shop_id = b.shop_id and code = upper(trim(p_code));
  -- عرض النهارده مايتطبقش على ميعاد يوم تاني (المحل اللي بيسهر: بعد نص الليل محسوب على نفس اليوم)
  if c.is_offer and (lower(b.during) at time zone s.tz
      - case when s.closes <= s.opens then s.closes::interval else interval '0' end)::date <> c.until then return null; end if;
  update bookings set total = round(total * (100 - v) / 100.0), coupon = upper(trim(p_code)), coupon_percent = v where id = p_id;
  return v;
end $$;

grant execute on function todays_offers(), apply_coupon(uuid, uuid, text) to anon, authenticated;
