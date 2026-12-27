-- تحديث 8: إضافات جوه الخدمات، وأنواع حجز جديدة. يتشغل بعد update-7 (وإعادته مش بتضر).
alter table services add column if not exists addon_of uuid;
insert into business_types (code, mode, needs_address) values
  ('nails', 'time', false),
  ('lashes', 'time', false),
  ('laser', 'time', false),
  ('tattoo', 'time', false),
  ('derma', 'time', false),
  ('homenurse', 'time', true),
  ('chiro', 'time', false),
  ('petgroom', 'time', false),
  ('petstay', 'daily', false),
  ('detailing', 'time', false),
  ('towing', 'time', true),
  ('locksmith', 'time', true),
  ('gardener', 'time', true),
  ('interior', 'time', true),
  ('phonefix', 'time', false),
  ('babysit', 'time', true),
  ('translator', 'time', false),
  ('accountant', 'time', false),
  ('visa', 'time', false),
  ('planner', 'time', false),
  ('catering', 'time', false),
  ('studio', 'time', false),
  ('cinema', 'seats', false),
  ('museum', 'seats', false),
  ('yoga', 'time', false),
  ('swimming', 'time', false),
  ('martial', 'time', false),
  ('dance', 'time', false),
  ('tennis', 'time', false),
  ('bowling', 'time', false),
  ('escape', 'time', false),
  ('karaoke', 'time', false),
  ('kidsparty', 'time', false),
  ('horse', 'time', false),
  ('boat', 'time', false),
  ('diving', 'seats', false),
  ('guide', 'time', false),
  ('airport', 'time', false),
  ('parking', 'daily', false),
  ('camping', 'daily', false),
  ('bikes', 'daily', false),
  ('storage', 'daily', false)
on conflict (code) do nothing;
create or replace function addons_ready() returns boolean language sql immutable as $$ select true $$;
grant execute on function addons_ready() to anon, authenticated;

-- إضافات الإيجار (لكل يوم) والرحلات (لكل فرد): السعر بيتحسب في القاعدة
drop function if exists create_stay(uuid, uuid, date, int, text, text, text, text, text);
create or replace function create_stay(p_shop uuid, p_service uuid, p_date date, p_days int, p_name text, p_phone text,
  p_note text default '', p_prepay_method text default null, p_prepay_ref text default null,
  p_extras uuid[] default '{}')
returns table (booking_id uuid, token uuid)
language plpgsql security definer set search_path = public as $$
declare x_list jsonb; x_sum numeric; x_count int; s shops; v services; v_start timestamptz; v_today date;
begin
  select sh.* into s from shops sh join business_types t on t.code = sh.type where sh.id = p_shop and sh.active and t.mode = 'daily';
  if not found then raise exception 'shop_not_found'; end if;
  select * into v from services where id = p_service and shop_id = p_shop and active and addon_of is null for update; -- يقفل الخدمة لحد ما الحجز يخلص
  if not found then raise exception 'bad_services'; end if;
  v_today := (now() at time zone s.tz)::date;
  if p_days is null or p_days not between 1 and 30 or p_date is null or p_date < v_today or p_date > v_today + 365 then raise exception 'bad_time'; end if;
  perform check_client(p_shop, p_name, p_phone);
  if units_free(p_service, p_date, p_days) < 1 then raise exception 'not_available'; end if;
  v_start := (p_date + s.opens) at time zone s.tz;
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'price', price)), '[]'), coalesce(sum(price), 0), count(*)
    into x_list, x_sum, x_count from services where shop_id = p_shop and active and addon_of = p_service and id = any(coalesce(p_extras, '{}'));
  if x_count <> coalesce(cardinality(p_extras), 0) then raise exception 'bad_services'; end if;
  return query insert into bookings (shop_id, service_id, days, client_name, client_phone, during, services, total, note, prepay_method, prepay_ref)
    values (p_shop, p_service, p_days, trim(p_name), p_phone, tstzrange(v_start, v_start + make_interval(days => p_days)),
      jsonb_build_array(jsonb_build_object('name', v.name, 'price', v.price)) || x_list, (v.price + x_sum) * p_days, p_note, p_prepay_method, p_prepay_ref)
    returning id, manage_token;
end $$;
drop function if exists create_seats(uuid, int, text, text, text, text, text);
create or replace function create_seats(p_trip uuid, p_seats int, p_name text, p_phone text,
  p_note text default '', p_prepay_method text default null, p_prepay_ref text default null,
  p_extras uuid[] default '{}')
returns table (booking_id uuid, token uuid)
language plpgsql security definer set search_path = public as $$
declare x_list jsonb; x_sum numeric; x_count int; tr trips; v services;
begin
  select * into tr from trips where id = p_trip for update; -- يمنع بيع نفس المقعد مرتين
  if not found or not exists (select 1 from shops sh join business_types t on t.code = sh.type where sh.id = tr.shop_id and sh.active and t.mode = 'seats')
    then raise exception 'shop_not_found'; end if;
  if tr.starts_at <= now() then raise exception 'bad_time'; end if;
  if p_seats is null or p_seats not between 1 and 10 then raise exception 'bad_seats'; end if;
  perform check_client(tr.shop_id, p_name, p_phone);
  if seats_left(p_trip) < p_seats then raise exception 'not_available'; end if;
  select * into v from services where id = tr.service_id;
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'price', price)), '[]'), coalesce(sum(price), 0), count(*)
    into x_list, x_sum, x_count from services where shop_id = tr.shop_id and active and addon_of = tr.service_id and id = any(coalesce(p_extras, '{}'));
  if x_count <> coalesce(cardinality(p_extras), 0) then raise exception 'bad_services'; end if;
  return query insert into bookings (shop_id, trip_id, seats, client_name, client_phone, during, services, total, note, prepay_method, prepay_ref)
    values (tr.shop_id, p_trip, p_seats, trim(p_name), p_phone, tstzrange(tr.starts_at, tr.starts_at + interval '1 hour'),
      jsonb_build_array(jsonb_build_object('name', v.name, 'price', tr.price)) || x_list, (tr.price + x_sum) * p_seats, p_note, p_prepay_method, p_prepay_ref)
    returning id, manage_token;
end $$;
grant execute on function create_stay(uuid, uuid, date, int, text, text, text, text, text, uuid[]), create_seats(uuid, int, text, text, text, text, text, uuid[]) to anon, authenticated;
