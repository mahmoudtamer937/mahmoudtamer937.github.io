-- تحديث 2: مراجعة الأماكن، لوحة الإدارة، التقييمات، والحجز بالأيام والمقاعد.
-- يتشغل في SQL Editor (بيشمل تحديث 1، وإعادته مش بتضر).
alter table shops add column if not exists lat double precision check (lat between -90 and 90);
alter table shops add column if not exists lng double precision check (lng between -180 and 180);
insert into business_types values ('delivery', 'time', true) on conflict do nothing;

-- ---------- الإدارة ومراجعة الأماكن ----------
create table if not exists admins (user_id uuid primary key references auth.users on delete cascade);
alter table admins enable row level security; -- من غير سياسات: محدش يقراه أو يعدله من الموقع

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins where user_id = auth.uid()) $$;

alter table shops add column if not exists approved boolean not null default false;

-- صاحب المكان مايقدرش يوافق على مكانه بنفسه
create or replace function guard_approval() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') and not is_admin() then
    if tg_op = 'INSERT' then new.approved := false; else new.approved := old.approved; end if;
  end if;
  return new;
end $$;
drop trigger if exists shops_approval on shops;
create trigger shops_approval before insert or update on shops for each row execute function guard_approval();

drop policy if exists shop_read on shops;
create policy shop_read on shops for select using ((active and approved) or owner_id = auth.uid() or is_admin());
drop policy if exists shop_admin on shops;
create policy shop_admin on shops for update using (is_admin()) with check (is_admin());

-- المكان اللي لسه ماتقبلش مايستقبلش حجوزات (غير من صاحبه للتجربة)
create or replace function guard_booking() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from shops where id = new.shop_id and approved) and not owns(new.shop_id) then raise exception 'shop_not_found'; end if;
  return new;
end $$;
drop trigger if exists bookings_approval on bookings;
create trigger bookings_approval before insert on bookings for each row execute function guard_booking();

-- ---------- المشغول في حجز الأيام والمقاعد (من غير بيانات عملاء) ----------
create or replace function shop_usage(p_shop uuid)
returns table (id uuid, service_id uuid, trip_id uuid, starts_at timestamptz, days int, seats int)
language sql stable security definer set search_path = public as
$$ select id, service_id, trip_id, lower(during), days, seats from bookings
   where shop_id = p_shop and (days is not null or trip_id is not null)
     and status in ('booked','arrived','done') and upper(during) > now() - interval '1 day' $$;

-- ---------- التقييمات ----------
alter table reviews add column if not exists shop_id uuid references shops on delete cascade;
alter table reviews add column if not exists name text not null default '';
update reviews r set shop_id = b.shop_id from bookings b where b.id = r.booking_id and r.shop_id is null;

-- العميل يعرف حالة حجزه بالرمز السري بتاعه، عشان يقيّم بعد ما يخلص
create or replace function booking_state(p_id uuid, p_token uuid) returns text
language sql stable security definer set search_path = public as
$$ select status from bookings where id = p_id and manage_token = p_token $$;

-- تقييم واحد لكل حجز خلص، وبيظهر بالاسم الأول بس
create or replace function add_review(p_id uuid, p_token uuid, p_stars int, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  select * into b from bookings where id = p_id and manage_token = p_token and status = 'done';
  if not found then raise exception 'not_allowed'; end if;
  insert into reviews (booking_id, shop_id, name, stars, body)
    values (p_id, b.shop_id, split_part(trim(b.client_name), ' ', 1), p_stars, coalesce(p_body, ''))
    on conflict (booking_id) do nothing;
end $$;

drop policy if exists review_admin on reviews;
create policy review_admin on reviews for delete using (is_admin());
grant delete on reviews to authenticated;
grant execute on function is_admin(), shop_usage(uuid), booking_state(uuid, uuid) to anon, authenticated;

-- ---------- خطوة أخيرة (مرة واحدة) ----------
-- اعمل حساب من الموقع، وبعدين شغّل السطر ده لوحده بعد ما تكتب إيميلك مكان النص:
-- insert into admins select id from auth.users where email = 'اكتب-إيميلك-هنا' on conflict do nothing;
