-- التحديث 13: وظيفة الموظف (كاشير، استقبال، ممرض...). يتشغل مرة واحدة، وينفع يتشغل تاني من غير ضرر.
alter table staff add column if not exists role text not null default '' check (char_length(role) <= 30);
notify pgrst, 'reload schema';
