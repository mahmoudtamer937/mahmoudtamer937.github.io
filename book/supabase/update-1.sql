-- تحديث 1: مكان النشاط على الخريطة + نشاط التوصيل. يتشغل مرة واحدة في SQL Editor (وإعادته مش بتضر).
alter table shops add column if not exists lat double precision check (lat between -90 and 90);
alter table shops add column if not exists lng double precision check (lng between -180 and 180);
insert into business_types values ('delivery', 'time', true) on conflict do nothing;
