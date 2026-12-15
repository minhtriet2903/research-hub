-- =============================================================
-- Research Hub: schema ban đầu
-- Khớp với các kiểu trong lib/types.ts (Member, Topic, Publication)
-- Chạy được bằng `npx supabase db push` hoặc dán vào SQL Editor.
-- =============================================================

-- ---------- Kiểu enum ----------
create type public.publication_type as enum ('journal', 'conference', 'book', 'thesis');

-- ---------- Thành viên ----------
create table public.members (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  title       text not null default '',          -- học hàm / học vị: "PGS.TS."
  role        text not null default '',          -- "Trưởng nhóm", "Nghiên cứu viên"...
  bio         text not null default '',
  expertise   text[] not null default '{}',
  email       text,
  avatar_url  text,
  sort_order  int  not null default 0,           -- thứ tự hiển thị trên landing page
  created_at  timestamptz not null default now()
);

-- ---------- Chủ đề ----------
create table public.topics (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  description text not null default '',
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

-- Thành viên phụ trách chủ đề (n-n)
create table public.topic_leads (
  topic_id  uuid not null references public.topics(id)  on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  primary key (topic_id, member_id)
);

-- ---------- Công trình ----------
create table public.publications (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  authors     text[] not null default '{}',      -- giữ dạng text vì có tác giả ngoài nhóm
  year        int  not null check (year between 1900 and 2100),
  venue       text not null default '',
  type        public.publication_type not null,
  abstract    text not null default '',
  doi         text,
  url         text,
  created_at  timestamptz not null default now()
);

-- Công trình thuộc chủ đề (n-n)
create table public.publication_topics (
  publication_id uuid not null references public.publications(id) on delete cascade,
  topic_id       uuid not null references public.topics(id)       on delete cascade,
  primary key (publication_id, topic_id)
);

create index publications_year_idx           on public.publications (year desc);
create index publications_type_idx           on public.publications (type);
create index publication_topics_topic_id_idx on public.publication_topics (topic_id);
create index topic_leads_member_id_idx       on public.topic_leads (member_id);

-- ---------- View tiện dụng ----------
-- Trả về đúng hình dạng của các kiểu trong lib/types.ts để lớp dữ liệu đọc thẳng.
-- security_invoker = true: view tuân theo RLS của người gọi.
create view public.topics_with_leads with (security_invoker = true) as
select
  t.*,
  coalesce(array_agg(tl.member_id) filter (where tl.member_id is not null), '{}') as lead_member_ids
from public.topics t
left join public.topic_leads tl on tl.topic_id = t.id
group by t.id;

create view public.publications_with_topics with (security_invoker = true) as
select
  p.*,
  coalesce(array_agg(t.slug) filter (where t.slug is not null), '{}') as topic_slugs
from public.publications p
left join public.publication_topics pt on pt.publication_id = p.id
left join public.topics t on t.id = pt.topic_id
group by p.id;

-- ---------- Quyền truy cập (RLS) ----------
-- Ai cũng đọc được (trang public). Chỉ người đã đăng nhập mới thêm/sửa/xoá (trang admin).
-- Khi có phân quyền admin thật, thay `to authenticated` bằng điều kiện kiểm tra vai trò.
alter table public.members            enable row level security;
alter table public.topics             enable row level security;
alter table public.topic_leads        enable row level security;
alter table public.publications       enable row level security;
alter table public.publication_topics enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['members', 'topics', 'topic_leads', 'publications', 'publication_topics']
  loop
    execute format('create policy "Public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "Authenticated insert" on public.%I for insert to authenticated with check (true)', t);
    execute format('create policy "Authenticated update" on public.%I for update to authenticated using (true) with check (true)', t);
    execute format('create policy "Authenticated delete" on public.%I for delete to authenticated using (true)', t);

    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

grant select on public.topics_with_leads, public.publications_with_topics to anon, authenticated;
