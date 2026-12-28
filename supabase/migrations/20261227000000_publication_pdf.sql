-- =============================================================
-- Đính kèm file PDF cho công trình
-- Chạy SAU 20261214000000_init_schema.sql. Dán vào SQL Editor rồi Run.
-- =============================================================

-- Đường dẫn file trong bucket "papers" (ví dụ "3f2c...e1.pdf"); null = không có file.
alter table public.publications add column file_path text;

-- View dùng p.* nên phải tạo lại để có cột mới (create or replace không chèn cột vào giữa được).
drop view public.publications_with_topics;
create view public.publications_with_topics with (security_invoker = true) as
select
  p.*,
  coalesce(array_agg(t.slug) filter (where t.slug is not null), '{}') as topic_slugs
from public.publications p
left join public.publication_topics pt on pt.publication_id = p.id
left join public.topics t on t.id = pt.topic_id
group by p.id;

grant select on public.publications_with_topics to anon, authenticated;

-- Bucket công khai: ai cũng tải được file qua link public.
-- Upload chỉ đi qua link ký sẵn do server tạo (secret key), nên không cần policy insert cho anon.
-- Giới hạn 20 MB mỗi file, chỉ nhận PDF.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('papers', 'papers', true, 20971520, array['application/pdf'])
on conflict (id) do nothing;
