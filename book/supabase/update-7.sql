-- تحديث 7: خصوصية العمولات، وقبول الأماكن أوتوماتيك بعد التحقق. يتشغل بعد update-6 (وإعادته مش بتضر).

-- ---------- الخصوصية: نسبة عمولة الفريق يشوفها صاحب المكان بس ----------
revoke select on barbers from anon, authenticated;
grant select (id, shop_id, name, active) on barbers to anon, authenticated;
create or replace function shop_team(p_shop uuid) returns table (id uuid, commission numeric)
language sql stable security definer set search_path = public as
$$ select b.id, b.commission from barbers b where b.shop_id = p_shop and owns(p_shop) $$;

-- ---------- التحقق ----------
create table if not exists shop_verifications (
  shop_id uuid primary key references shops on delete cascade,
  owner_id uuid not null,
  full_name text not null,
  mobile text not null,
  id_number text not null,
  id_path text not null,
  id_back_path text not null,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
-- اللي المدير وقفه مايرجعش يتقبل أوتوماتيك، حتى لو مسح المكان وعمله تاني
create table if not exists blocked_ids (
  id_number text not null default '', owner_id uuid not null,
  primary key (owner_id, id_number)
);
alter table shop_verifications enable row level security;
alter table blocked_ids enable row level security; -- من غير سياسات
drop policy if exists verify_admin on shop_verifications;
create policy verify_admin on shop_verifications for all using (is_admin()) with check (false);
revoke all on shop_verifications, blocked_ids from anon, authenticated;
grant select, delete on shop_verifications to authenticated;
grant all on shop_verifications, blocked_ids to service_role;

create or replace function remember_block() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then return new; end if;
  if old.approved and not new.approved then
    insert into blocked_ids (owner_id, id_number)
    select new.owner_id, coalesce((select id_number from shop_verifications where shop_id = new.id), '') on conflict do nothing;
  elsif new.approved and not old.approved then
    delete from blocked_ids where owner_id = new.owner_id;
  end if;
  return new;
end $$;
drop trigger if exists shops_block on shops;
create trigger shops_block after update of approved on shops for each row execute function remember_block();

-- صورة البطاقة: مكان خاص، مش عام
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('id-cards', 'id-cards', false, 2097152, '{image/jpeg}')
on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = '{image/jpeg}';
create or replace function can_add_id(folder text) returns boolean
language sql stable security definer set search_path = public as
$$ select folder = auth.uid()::text and (select count(*) from storage.objects o where o.bucket_id = 'id-cards' and (storage.foldername(o.name))[1] = folder) < 12 $$;
grant execute on function can_add_id(text) to authenticated;
drop policy if exists id_upload on storage.objects;
create policy id_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'id-cards' and can_add_id((storage.foldername(name))[1]));
drop policy if exists id_see on storage.objects;
create policy id_see on storage.objects for select to authenticated
  using (bucket_id = 'id-cards' and (is_admin() or (storage.foldername(name))[1] = auth.uid()::text));
drop policy if exists id_delete on storage.objects;
create policy id_delete on storage.objects for delete to authenticated
  using (bucket_id = 'id-cards' and is_admin());

-- الرقم القومي المصري: 14 رقم، تاريخ ميلاد حقيقي، 18 سنة على الأقل، وكود محافظة معروف
create or replace function eg_id_ok(n text) returns boolean language plpgsql immutable as $$
declare born date;
begin
  if n !~ '^[23][0-9]{13}$' then return false; end if;
  begin
    born := make_date((case substr(n, 1, 1) when '2' then 1900 else 2000 end) + substr(n, 2, 2)::int, substr(n, 4, 2)::int, substr(n, 6, 2)::int);
  exception when others then return false;
  end;
  return born <= current_date - interval '18 years' and born > date '1915-01-01'
    and substr(n, 8, 2) = any (array['01','02','03','04','11','12','13','14','15','16','17','18','19','21','22','23','24','25','26','27','28','29','31','32','33','34','35','88']);
end $$;

-- بيرجع قايمة الناقص. لو فاضية يبقى المكان اتقبل
create or replace function submit_verification(p_shop uuid, p_name text, p_id text, p_path text, p_back text, p_mobile text) returns text[]
language plpgsql security definer set search_path = public as $$
declare s shops; missing text[] := '{}';
begin
  select * into s from shops where id = p_shop and owner_id = auth.uid() for update;
  if not found then raise exception 'not_allowed'; end if;
  if s.approved then return missing; end if;
  if exists (select 1 from blocked_ids b where b.owner_id = auth.uid() or (b.id_number <> '' and b.id_number = p_id)) then return array['blocked']; end if;
  if char_length(trim(s.name)) < 3 then missing := missing || 'shop_name'::text; end if;
  if s.country = 'EG' and s.phone !~ '^01[0125][0-9]{8}$' then missing := missing || 'phone'::text; end if;
  if not coalesce(case when s.country = 'EG' then p_mobile ~ '^01[0125][0-9]{8}$' else p_mobile ~ '^\+?[0-9]{8,15}$' end, false) then missing := missing || 'mobile'::text; end if;
  if char_length(trim(s.address)) < 5 then missing := missing || 'address'::text; end if;
  if not exists (select 1 from services where shop_id = s.id and active and price > 0) then missing := missing || 'services'::text; end if;
  if coalesce(array_length(regexp_split_to_array(trim(p_name), '\s+'), 1), 0) < 3 then missing := missing || 'full_name'::text; end if;
  if not coalesce(eg_id_ok(p_id), false) then missing := missing || 'id_number'::text;
  elsif exists (select 1 from shop_verifications v where v.id_number = p_id and v.owner_id <> auth.uid()) then missing := missing || 'id_used'::text; end if;
  -- صورتين مختلفتين (وش وضهر) في فولدر صاحب الحساب
  if p_path is null or p_back is null or p_path = p_back
    or (select count(*) from storage.objects where bucket_id = 'id-cards' and name in (p_path, p_back) and (storage.foldername(name))[1] = auth.uid()::text) < 2
    then missing := missing || 'id_photo'::text; end if;
  if s.lat is null or s.lng is null then missing := missing || 'location'::text; end if;
  if (select count(*) from shop_photos where shop_id = s.id) < 2 then missing := missing || 'photos'::text; end if;
  if array_length(missing, 1) is null then
    insert into shop_verifications (shop_id, owner_id, full_name, mobile, id_number, id_path, id_back_path, approved)
    values (s.id, auth.uid(), trim(p_name), p_mobile, p_id, p_path, p_back, true)
    on conflict (shop_id) do update set full_name = excluded.full_name, mobile = excluded.mobile, id_number = excluded.id_number, id_path = excluded.id_path, id_back_path = excluded.id_back_path, approved = true, created_at = now();
    update shops set approved = true where id = s.id;
  end if;
  return missing;
end $$;
-- ---------- البلاغات عن الأماكن ----------
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  reason text not null check (reason in ('fake', 'money', 'wrong', 'bad', 'other')),
  body text not null default '' check (char_length(body) <= 500),
  created_at timestamptz not null default now()
);
alter table reports enable row level security;
drop policy if exists report_admin on reports;
create policy report_admin on reports for all using (is_admin()) with check (false);
revoke all on reports from anon, authenticated;
grant select, delete on reports to authenticated;
grant all on reports to service_role;
create or replace function report_shop(p_shop uuid, p_reason text, p_body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from shops where id = p_shop and active and approved) then raise exception 'shop_not_found'; end if;
  if (select count(*) from reports where created_at > now() - interval '1 hour') >= 40
    or (select count(*) from reports where shop_id = p_shop and created_at > now() - interval '1 hour') >= 5 then raise exception 'too_many'; end if;
  insert into reports (shop_id, reason, body) values (p_shop, p_reason, trim(coalesce(p_body, '')));
end $$;
grant execute on function report_shop(uuid, text, text) to anon, authenticated;

create or replace function verify_ready() returns boolean language sql immutable as $$ select true $$;
revoke execute on function submit_verification(uuid, text, text, text, text, text) from anon, public;
grant execute on function submit_verification(uuid, text, text, text, text, text) to authenticated;
grant execute on function shop_team(uuid), verify_ready() to anon, authenticated;
