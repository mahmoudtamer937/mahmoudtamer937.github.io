-- بنود صاحب المكان في كل تبويب
alter table owner_records drop constraint if exists owner_records_kind_check;
alter table owner_records add constraint owner_records_kind_check
  check (kind in ('debt','fixed','goal','client','att','leave','closed','reply','supplier','asset','item'));

-- العميل يغيّر الميعاد ومعاه الخدمات، ويطلب خدمة مش في القايمة
create or replace function change_booking(p_id uuid, p_token uuid, p_barber uuid, p_start timestamptz, p_services uuid[], p_note text) returns boolean
language plpgsql security definer set search_path = public as $$
declare b bookings; s shops; v_len interval; v_min int; v_total numeric; v_list jsonb; v_count int; v_local timestamp; v_open timestamp; v_close timestamp;
begin
  select * into b from bookings where id = p_id and manage_token = p_token and status = 'booked'
    and days is null and trip_id is null and lower(during) > now() for update;
  if not found then return false; end if;
  select * into s from shops where id = b.shop_id and active;
  if not found then raise exception 'shop_not_found'; end if;
  if not exists (select 1 from barbers where id = p_barber and shop_id = s.id and active) then raise exception 'barber_not_found'; end if;
  if p_start < now() or p_start > now() + interval '30 days' then raise exception 'bad_time'; end if;
  v_len := upper(b.during) - lower(b.during); v_list := b.services; v_total := b.total;
  if p_services is not null then
    select sum(minutes), sum(price), jsonb_agg(jsonb_build_object('name', name, 'price', price, 'minutes', minutes)), count(*)
      into v_min, v_total, v_list, v_count from services where shop_id = s.id and active and id = any(p_services);
    if v_count = 0 or v_count <> cardinality(p_services) or exists (select 1 from services x where x.id = any(p_services) and x.addon_of is not null and not x.addon_of = any(p_services))
      then raise exception 'bad_services'; end if;
    v_len := make_interval(mins => v_min);
    v_total := case when coalesce(b.coupon_percent, 0) > 0 then round(v_total * (100 - b.coupon_percent) / 100.0) else v_total end;
  end if;
  v_local := p_start at time zone s.tz;
  v_open := v_local::date + s.opens;
  if v_local < v_open and s.closes <= s.opens then v_open := v_open - interval '1 day'; end if;
  v_close := v_open::date + s.closes;
  if s.closes <= s.opens then v_close := v_close + interval '1 day'; end if;
  if v_local < v_open or v_local + v_len > v_close or extract(dow from v_open)::int = any(s.off_days)
     or exists (select 1 from owner_records r where r.shop_id = s.id and r.kind = 'closed' and r.data->>'date' = v_open::date::text)
  then raise exception 'shop_closed'; end if;
  update bookings set during = tstzrange(p_start, p_start + v_len), barber_id = p_barber, services = v_list, total = v_total,
    note = coalesce(left(p_note, 200), note), reminded_day_at = null, reminded_2h_at = null where id = b.id;
  return true;
end $$;
grant execute on function change_booking(uuid, uuid, uuid, timestamptz, uuid[], text) to anon, authenticated;
