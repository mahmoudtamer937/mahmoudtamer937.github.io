-- تحديث 5: صور المكان. يتشغل بعد update-4 (وإعادته مش بتضر).
create table if not exists shop_photos (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  path text not null unique check (split_part(path, '/', 1) = shop_id::text and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  created_at timestamptz not null default now()
);
alter table shop_photos enable row level security;
-- الصور بتظهر لمين بيشوف المكان نفسه
drop policy if exists photo_read on shop_photos;
create policy photo_read on shop_photos for select using (exists (select 1 from shops s where s.id = shop_id));
drop policy if exists photo_add on shop_photos;
create policy photo_add on shop_photos for insert with check (owns(shop_id));
drop policy if exists photo_del on shop_photos;
create policy photo_del on shop_photos for delete using (owns(shop_id) or is_admin());
revoke all on shop_photos from anon, authenticated;
grant select on shop_photos to anon, authenticated;
grant insert, delete on shop_photos to authenticated;
grant all on shop_photos to service_role;

-- أقصى 6 صور للمكان
create or replace function guard_photos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from shops where id = new.shop_id for update;
  if (select count(*) from shop_photos where shop_id = new.shop_id) >= 6 then raise exception 'too_many_photos'; end if;
  return new;
end $$;
drop trigger if exists photos_limit on shop_photos;
create trigger photos_limit before insert on shop_photos for each row execute function guard_photos();

-- مكان تخزين الملفات: صور JPEG بس، وأقصى حجم 1 ميجا
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shop-photos', 'shop-photos', true, 1048576, '{image/jpeg}')
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = '{image/jpeg}';

-- كل صاحب مكان يرفع في فولدر مكانه بس (فيه هامش لملف فشل حفظه)
create or replace function can_add_photo(folder text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from shops s where s.id::text = folder and s.owner_id = auth.uid())
   and (select count(*) from storage.objects o where o.bucket_id = 'shop-photos' and (storage.foldername(o.name))[1] = folder) < 12 $$;
create or replace function can_manage_photo(folder text) returns boolean
language sql stable security definer set search_path = public as
$$ select is_admin() or exists (select 1 from shops s where s.id::text = folder and s.owner_id = auth.uid()) $$;
grant execute on function can_add_photo(text), can_manage_photo(text) to authenticated;

drop policy if exists shop_photo_upload on storage.objects;
create policy shop_photo_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'shop-photos' and can_add_photo((storage.foldername(name))[1]));
drop policy if exists shop_photo_see on storage.objects;
create policy shop_photo_see on storage.objects for select to authenticated
  using (bucket_id = 'shop-photos' and can_manage_photo((storage.foldername(name))[1]));
drop policy if exists shop_photo_delete on storage.objects;
create policy shop_photo_delete on storage.objects for delete to authenticated
  using (bucket_id = 'shop-photos' and can_manage_photo((storage.foldername(name))[1]));
