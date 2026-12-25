-- تحديث 3: العربون، ومنع المطنشين. يتشغل بعد update-2 (وإعادته مش بتضر).
alter table shops add column if not exists deposit numeric(10,2) not null default 0 check (deposit >= 0);
alter table bookings add column if not exists deposit numeric(10,2) not null default 0;
alter table bookings add column if not exists deposit_ok boolean not null default false;

-- رقم ماجاش مرتين أو أكتر في آخر 6 شهور
create or replace function is_flagged(p_phone text) returns boolean
language sql stable security definer set search_path = public as
$$ select count(*) >= 2 from bookings b join shops s on s.id = b.shop_id
   where b.client_phone = p_phone and b.status = 'noshow' and s.approved and lower(b.during) > now() - interval '180 days' $$;
revoke execute on function is_flagged(text) from public, anon, authenticated;

-- بتتطبق على حجوزات العملاء بس (صاحب المكان بيضيف اللي هو عايزه)
create or replace function guard_deposit() returns trigger language plpgsql security definer set search_path = public as $$
declare s shops; v_flag boolean; v_can boolean;
begin
  if owns(new.shop_id) then return new; end if;
  new.deposit := 0; new.deposit_ok := false;
  select * into s from shops where id = new.shop_id;
  v_flag := is_flagged(new.client_phone);
  v_can := s.instapay <> '' or s.wallet <> '';
  if v_flag and not v_can then raise exception 'deposit_unavailable'; end if;
  if v_can and (s.deposit > 0 or v_flag) then
    if coalesce(trim(new.prepay_ref), '') = '' or not ((new.prepay_method = 'instapay' and s.instapay <> '') or (new.prepay_method = 'wallet' and s.wallet <> ''))
      then raise exception 'deposit_required'; end if;
    new.deposit := case when s.deposit > 0 and new.total > 0 then least(s.deposit, new.total) when s.deposit > 0 then s.deposit else round(new.total * 0.25) end;
  end if;
  return new;
end $$;
drop trigger if exists bookings_deposit on bookings;
create trigger bookings_deposit before insert on bookings for each row execute function guard_deposit();

-- العميل يعرف لو عربونه اتأكد
create or replace function booking_deposit(p_id uuid, p_token uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select deposit_ok from bookings where id = p_id and manage_token = p_token $$;
grant execute on function booking_deposit(uuid, uuid) to anon, authenticated;
