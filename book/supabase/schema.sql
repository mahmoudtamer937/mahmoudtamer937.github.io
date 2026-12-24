-- ميعادك: قاعدة البيانات للتشغيل الفعلي على Supabase (PostgreSQL)
-- المبالغ بالقرش/الجنيه numeric، والأوقات timestamptz. كل محل له دولة عشان التوسع.
create extension if not exists btree_gist;

-- إضافة دولة جديدة = صف هنا + عنصر في COUNTRIES في js/data.js
create table countries (
  code char(2) primary key,
  currency char(3) not null,
  tz text not null,
  phone_regex text not null
);
insert into countries values ('EG', 'EGP', 'Africa/Cairo', '^01[0125][0-9]{8}$');

create table business_types (
  code text primary key,
  mode text not null check (mode in ('time','daily','seats')),
  needs_address boolean not null default false
);
insert into business_types values
('barber', 'time', false),
  ('salon', 'time', false),
  ('makeup', 'time', false),
  ('spa', 'time', false),
  ('clinic', 'time', false),
  ('dentist', 'time', false),
  ('physio', 'time', false),
  ('vet', 'time', false),
  ('carwash', 'time', false),
  ('mechanic', 'time', false),
  ('plumber', 'time', true),
  ('electric', 'time', true),
  ('ac', 'time', true),
  ('cleaning', 'time', true),
  ('pitch', 'time', false),
  ('padel', 'time', false),
  ('gaming', 'time', false),
  ('gym', 'time', false),
  ('tutor', 'time', false),
  ('photo', 'time', false),
  ('consult', 'time', false),
  ('hotel', 'daily', false),
  ('chalet', 'daily', false),
  ('carrental', 'daily', false),
  ('trips', 'seats', false),
  ('transfer', 'seats', false),
  ('hall', 'daily', false),
  ('equipment', 'daily', false),
  ('shows', 'seats', false),
  ('courses', 'seats', false),
  ('restaurant', 'time', false),
  ('coworking', 'time', false),
  ('nutrition', 'time', false),
  ('therapy', 'time', false),
  ('optician', 'time', false),
  ('lab', 'time', false),
  ('tyres', 'time', false),
  ('painter', 'time', true),
  ('carpenter', 'time', true),
  ('pest', 'time', true),
  ('moving', 'time', true),
  ('laundry', 'time', true),
  ('tailor', 'time', false),
  ('driving', 'time', false),
  ('delivery', 'time', true);

create table shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id),
  name text not null check (char_length(name) between 1 and 50),
  country char(2) not null default 'EG' references countries,
  type text not null default 'barber' references business_types,
  instapay text not null default '', wallet text not null default '',
  gov text not null, city text not null, address text not null default '', phone text not null,
  tz text not null default 'Africa/Cairo',
  opens time not null default '10:00', closes time not null default '00:00',
  off_days int[] not null default '{}',
  loyalty int not null default 0 check (loyalty between 0 and 100),
  active boolean not null default true,
  lat double precision check (lat between -90 and 90), lng double precision check (lng between -180 and 180),
  created_at timestamptz not null default now()
);
create index on shops (country, gov, city) where active;

create table barbers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  name text not null, commission numeric not null default 40 check (commission between 0 and 100),
  active boolean not null default true,
  unique (shop_id, id)
);
create table services (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  name text not null, minutes int not null default 60 check (minutes between 5 and 480),
  qty int not null default 1 check (qty >= 1), -- daily: عدد الوحدات، seats: عدد المقاعد
  price numeric(10,2) not null check (price >= 0),
  active boolean not null default true,
  unique (shop_id, id)
);
-- رحلة أو حصة بميعاد ثابت
create table trips (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  service_id uuid not null,
  starts_at timestamptz not null,
  seats int not null check (seats >= 1),
  price numeric(10,2) not null check (price >= 0),
  unique (shop_id, id),
  foreign key (shop_id, service_id) references services (shop_id, id)
);
create table bookings (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  barber_id uuid,                -- حجز بالساعة
  service_id uuid, days int check (days between 1 and 30),       -- حجز بالأيام
  trip_id uuid, seats int check (seats between 1 and 10),        -- حجز بالمقاعد
  client_name text not null, client_phone text not null default '',
  during tstzrange not null,
  services jsonb not null, total numeric(10,2) not null,
  status text not null default 'booked' check (status in ('booked','arrived','done','cancelled','noshow')),
  manage_token uuid not null default gen_random_uuid(),
  note text not null default '' check (char_length(note) <= 200), address text not null default '' check (char_length(address) <= 150),
  prepay_method text check (prepay_method in ('instapay','wallet')), prepay_ref text check (char_length(prepay_ref) <= 40),
  pay_method text, discount numeric(10,2) not null default 0, tip numeric(10,2) not null default 0,
  commission numeric, paid_on date,
  reminded_day_at timestamptz, reminded_2h_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (shop_id, barber_id) references barbers (shop_id, id),
  foreign key (shop_id, service_id) references services (shop_id, id),
  foreign key (shop_id, trip_id) references trips (shop_id, id),
  check (num_nonnulls(barber_id, days, trip_id) = 1),
  check ((days is null) = (service_id is null) and (trip_id is null) = (seats is null)),
  -- منع الحجز المزدوج على مستوى قاعدة البيانات
  exclude using gist (barber_id with =, during with &&) where (status in ('booked','arrived','done'))
);
create index on bookings (shop_id, lower(during));

create table products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  name text not null, price numeric(10,2) not null, cost numeric(10,2) not null,
  qty int not null default 0 check (qty >= 0),
  unique (shop_id, name)
);
-- كل حركة فلوس (بيع منتج، مصروف، سلفة، صرف مستحقات)
create table moves (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  day date not null,
  type text not null check (type in ('sale','expense','advance','payout')),
  amount numeric(10,2) not null check (amount > 0),
  method text not null default 'cash',
  barber_id uuid references barbers, product_id uuid references products, qty int,
  note text not null default ''
);
create table daily_closes (
  shop_id uuid not null references shops on delete cascade,
  day date not null,
  opening numeric(10,2) not null, expected numeric(10,2) not null, counted numeric(10,2) not null,
  note text not null default '', locked boolean not null default true, reopened int not null default 0,
  primary key (shop_id, day)
);
create table reviews (
  booking_id uuid primary key references bookings on delete cascade,
  stars int not null check (stars between 1 and 5),
  body text not null default '' check (char_length(body) <= 200),
  created_at timestamptz not null default now()
);

-- ---------- الصلاحيات ----------
create or replace function owns(s uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from shops where id = s and owner_id = auth.uid()) $$;

alter table business_types enable row level security;
create policy type_read on business_types for select using (true);
alter table countries enable row level security;
create policy country_read on countries for select using (true);
alter table shops enable row level security;
alter table barbers enable row level security;
alter table services enable row level security;
alter table bookings enable row level security;
alter table trips enable row level security;
alter table products enable row level security;
alter table moves enable row level security;
alter table daily_closes enable row level security;
alter table reviews enable row level security;

create policy shop_read on shops for select using (active or owner_id = auth.uid());
create policy shop_write on shops for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy barber_read on barbers for select using (active or owns(shop_id));
create policy barber_write on barbers for all using (owns(shop_id)) with check (owns(shop_id));
create policy service_read on services for select using (active or owns(shop_id));
create policy service_write on services for all using (owns(shop_id)) with check (owns(shop_id));
create policy trip_read on trips for select using (true);
create policy trip_write on trips for all using (owns(shop_id)) with check (owns(shop_id));
-- العميل ملوش وصول مباشر لجدول الحجوزات (فيه أرقام الموبايلات)
create policy booking_owner on bookings for all using (owns(shop_id)) with check (owns(shop_id));
create policy product_owner on products for all using (owns(shop_id)) with check (owns(shop_id));
create policy move_owner on moves for all using (owns(shop_id)) with check (owns(shop_id));
create policy close_owner on daily_closes for all using (owns(shop_id)) with check (owns(shop_id));
create policy review_read on reviews for select using (true);

-- ---------- دوال العميل (من غير تسجيل) ----------
-- المواعيد المشغولة فقط، من غير أي بيانات عملاء
create or replace function busy_times(p_shop uuid, p_from timestamptz, p_to timestamptz)
returns table (barber_id uuid, during tstzrange)
language sql stable security definer set search_path = public as
$$ select barber_id, during from bookings
   where shop_id = p_shop and status in ('booked','arrived','done') and during && tstzrange(p_from, p_to) $$;

-- السعر والمدة بيتحسبوا هنا، مش من المتصفح
create or replace function create_booking(p_shop uuid, p_barber uuid, p_start timestamptz, p_services uuid[], p_name text, p_phone text,
  p_prepay_method text default null, p_prepay_ref text default null, p_note text default '', p_address text default '')
returns table (booking_id uuid, token uuid)
language plpgsql security definer set search_path = public as $$
declare v_min int; v_total numeric; v_list jsonb; v_count int; s shops; v_local timestamp; v_open timestamp; v_close timestamp;
begin
  select * into s from shops where id = p_shop and active;
  if not found then raise exception 'shop_not_found'; end if;
  if (select mode from business_types where code = s.type) <> 'time' then raise exception 'wrong_booking_mode'; end if;
  if not exists (select 1 from barbers where id = p_barber and shop_id = p_shop and active) then raise exception 'barber_not_found'; end if;
  select sum(minutes), sum(price), jsonb_agg(jsonb_build_object('name', name, 'price', price, 'minutes', minutes)), count(*)
    into v_min, v_total, v_list, v_count from services where shop_id = p_shop and active and id = any(p_services);
  if v_count = 0 or v_count <> cardinality(p_services) then raise exception 'bad_services'; end if;
  if char_length(trim(p_name)) not between 1 and 40 then raise exception 'bad_name'; end if;
  if p_phone !~ (select phone_regex from countries where code = s.country) then raise exception 'bad_phone'; end if;
  if p_start < now() or p_start > now() + interval '30 days' then raise exception 'bad_time'; end if;
  -- داخل مواعيد الشغل (مع مراعاة السهر بعد نص الليل)
  v_local := p_start at time zone s.tz;
  v_open := v_local::date + s.opens;
  if v_local < v_open and s.closes <= s.opens then v_open := v_open - interval '1 day'; end if;
  v_close := v_open::date + s.closes;
  if s.closes <= s.opens then v_close := v_close + interval '1 day'; end if;
  if v_local < v_open or v_local + make_interval(mins => v_min) > v_close
     or extract(dow from v_open)::int = any(s.off_days) then raise exception 'shop_closed'; end if;
  if (select needs_address from business_types where code = s.type) and char_length(trim(p_address)) = 0 then raise exception 'address_required'; end if;
  perform pg_advisory_xact_lock(hashtext(p_shop::text || p_phone));
  if (select count(*) from bookings where shop_id = p_shop and client_phone = p_phone and status = 'booked' and lower(during) > now()) >= 3
    then raise exception 'too_many_bookings'; end if;
  return query insert into bookings (shop_id, barber_id, client_name, client_phone, during, services, total, prepay_method, prepay_ref, note, address)
    values (p_shop, p_barber, trim(p_name), p_phone, tstzrange(p_start, p_start + make_interval(mins => v_min)), v_list, v_total, p_prepay_method, p_prepay_ref, p_note, p_address)
    returning id, manage_token;
end $$;

-- ---------- الحجز بالأيام وبالمقاعد ----------
create or replace function check_client(p_shop uuid, p_name text, p_phone text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(trim(p_name)) not between 1 and 40 then raise exception 'bad_name'; end if;
  if p_phone !~ (select phone_regex from countries c join shops s on s.country = c.code where s.id = p_shop) then raise exception 'bad_phone'; end if;
  perform pg_advisory_xact_lock(hashtext(p_shop::text || p_phone));
  if (select count(*) from bookings where shop_id = p_shop and client_phone = p_phone and status = 'booked' and upper(during) > now()) >= 3
    then raise exception 'too_many_bookings'; end if;
end $$;

-- أقل عدد وحدات فاضية طول المدة
create or replace function units_free(p_service uuid, p_date date, p_days int) returns int
language sql stable security definer set search_path = public as $$
  select min(sv.qty - (select count(*)::int from bookings b join shops sh on sh.id = b.shop_id
      where b.service_id = sv.id and b.status in ('booked','arrived','done')
        and d.day >= (lower(b.during) at time zone sh.tz)::date
        and d.day <  (lower(b.during) at time zone sh.tz)::date + b.days))
  from services sv, lateral (select p_date + i as day from generate_series(0, p_days - 1) i) d
  where sv.id = p_service and sv.active $$;

create or replace function create_stay(p_shop uuid, p_service uuid, p_date date, p_days int, p_name text, p_phone text,
  p_note text default '', p_prepay_method text default null, p_prepay_ref text default null)
returns table (booking_id uuid, token uuid)
language plpgsql security definer set search_path = public as $$
declare s shops; v services; v_start timestamptz; v_today date;
begin
  select sh.* into s from shops sh join business_types t on t.code = sh.type where sh.id = p_shop and sh.active and t.mode = 'daily';
  if not found then raise exception 'shop_not_found'; end if;
  select * into v from services where id = p_service and shop_id = p_shop and active for update; -- يقفل الخدمة لحد ما الحجز يخلص
  if not found then raise exception 'bad_services'; end if;
  v_today := (now() at time zone s.tz)::date;
  if p_days is null or p_days not between 1 and 30 or p_date is null or p_date < v_today or p_date > v_today + 365 then raise exception 'bad_time'; end if;
  perform check_client(p_shop, p_name, p_phone);
  if units_free(p_service, p_date, p_days) < 1 then raise exception 'not_available'; end if;
  v_start := (p_date + s.opens) at time zone s.tz;
  return query insert into bookings (shop_id, service_id, days, client_name, client_phone, during, services, total, note, prepay_method, prepay_ref)
    values (p_shop, p_service, p_days, trim(p_name), p_phone, tstzrange(v_start, v_start + make_interval(days => p_days)),
      jsonb_build_array(jsonb_build_object('name', v.name, 'price', v.price)), v.price * p_days, p_note, p_prepay_method, p_prepay_ref)
    returning id, manage_token;
end $$;

create or replace function seats_left(p_trip uuid) returns int
language sql stable security definer set search_path = public as $$
  select t.seats - coalesce((select sum(b.seats)::int from bookings b where b.trip_id = t.id and b.status in ('booked','arrived','done')), 0)
  from trips t where t.id = p_trip $$;

create or replace function create_seats(p_trip uuid, p_seats int, p_name text, p_phone text,
  p_note text default '', p_prepay_method text default null, p_prepay_ref text default null)
returns table (booking_id uuid, token uuid)
language plpgsql security definer set search_path = public as $$
declare tr trips; v services;
begin
  select * into tr from trips where id = p_trip for update; -- يمنع بيع نفس المقعد مرتين
  if not found or not exists (select 1 from shops sh join business_types t on t.code = sh.type where sh.id = tr.shop_id and sh.active and t.mode = 'seats')
    then raise exception 'shop_not_found'; end if;
  if tr.starts_at <= now() then raise exception 'bad_time'; end if;
  if p_seats is null or p_seats not between 1 and 10 then raise exception 'bad_seats'; end if;
  perform check_client(tr.shop_id, p_name, p_phone);
  if seats_left(p_trip) < p_seats then raise exception 'not_available'; end if;
  select * into v from services where id = tr.service_id;
  return query insert into bookings (shop_id, trip_id, seats, client_name, client_phone, during, services, total, note, prepay_method, prepay_ref)
    values (tr.shop_id, p_trip, p_seats, trim(p_name), p_phone, tstzrange(tr.starts_at, tr.starts_at + interval '1 hour'),
      jsonb_build_array(jsonb_build_object('name', v.name, 'price', tr.price)), tr.price * p_seats, p_note, p_prepay_method, p_prepay_ref)
    returning id, manage_token;
end $$;
revoke execute on function check_client(uuid, text, text) from public, anon, authenticated;

-- ---------- اليوم المقفول مايتعدلش ----------
create or replace function block_closed_day() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_shop uuid; v_day date;
begin
  if tg_table_name = 'moves' then
    if tg_op <> 'INSERT' and exists (select 1 from daily_closes where shop_id = old.shop_id and day = old.day and locked) then raise exception 'day_closed'; end if;
    if tg_op = 'DELETE' then return old; end if;
    v_shop := new.shop_id; v_day := new.day;
  else
    if tg_op <> 'INSERT' and old.paid_on is not null and exists (select 1 from daily_closes where shop_id = old.shop_id and day = old.paid_on and locked) then raise exception 'day_closed'; end if;
    if tg_op = 'DELETE' then return old; end if;
    v_shop := new.shop_id; v_day := new.paid_on;
  end if;
  if exists (select 1 from daily_closes where shop_id = v_shop and day = v_day and locked) then raise exception 'day_closed'; end if;
  return new;
end $$;
create trigger moves_closed before insert or update or delete on moves for each row execute function block_closed_day();
-- تعليم التذكيرات مسموح حتى بعد التقفيل
create trigger bookings_closed before insert or delete or update of status, total, discount, tip, commission, pay_method, paid_on on bookings
  for each row execute function block_closed_day();

-- التذكيرات المستحقة: يقرأها مرسل الرسائل (مهمة مجدولة بمفتاح الخادم فقط)
create or replace function due_reminders()
returns table (booking_id uuid, client_phone text, starts_at timestamptz, kind text)
language sql stable security definer set search_path = public as
$$ select id, client_phone, lower(during), case when lower(during) <= now() + interval '2 hours' then '2h' else 'day' end
   from bookings where status = 'booked' and lower(during) > now() and lower(during) <= now() + interval '24 hours'
     and case when lower(during) <= now() + interval '2 hours' then reminded_2h_at is null else reminded_day_at is null end $$;
revoke execute on function due_reminders() from public, anon, authenticated;
grant execute on function due_reminders() to service_role;

create or replace function cancel_booking(p_id uuid, p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update bookings set status = 'cancelled' where id = p_id and manage_token = p_token and status = 'booked';
  return found;
end $$;

create or replace function add_review(p_id uuid, p_token uuid, p_stars int, p_body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from bookings where id = p_id and manage_token = p_token and status = 'done') then raise exception 'not_allowed'; end if;
  insert into reviews (booking_id, stars, body) values (p_id, p_stars, coalesce(p_body, ''));
end $$;

-- ---------- صلاحيات الوصول (صريحة، ومعاها RLS فوق) ----------
grant usage on schema public to anon, authenticated, service_role;
grant select on countries, business_types, shops, barbers, services, trips, reviews to anon, authenticated;
grant insert, update, delete on shops, barbers, services, trips to authenticated;
grant select, insert, update, delete on bookings, products, moves, daily_closes to authenticated;
grant all on all tables in schema public to service_role;
grant execute on function owns(uuid), busy_times(uuid, timestamptz, timestamptz), units_free(uuid, date, int), seats_left(uuid),
  create_booking(uuid, uuid, timestamptz, uuid[], text, text, text, text, text, text),
  create_stay(uuid, uuid, date, int, text, text, text, text, text), create_seats(uuid, int, text, text, text, text, text),
  cancel_booking(uuid, uuid), add_review(uuid, uuid, int, text) to anon, authenticated;
