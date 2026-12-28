-- =============================================================
-- Chỉ tài khoản admin mới được ghi dữ liệu (qua API bằng publishable key).
-- Chạy SAU 20261227000000_publication_pdf.sql. Dán vào SQL Editor rồi Run.
--
-- Trước đây: mọi tài khoản đã đăng nhập đều ghi được. Nếu Supabase còn bật "Allow new users
-- to sign up", người lạ tự đăng ký bằng publishable key (công khai) rồi sửa dữ liệu được.
-- Giờ: phải có app_metadata.role = 'admin' trong JWT. app_metadata chỉ server (secret key)
-- ghi được, người dùng không tự gán cho mình.
-- Đọc vẫn công khai như cũ. Trang admin ghi bằng secret key (bỏ qua RLS) sau khi requireAdmin().
-- =============================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin'
$$;

do $$
declare
  t text;
begin
  foreach t in array array['members', 'topics', 'topic_leads', 'publications', 'publication_topics']
  loop
    execute format('drop policy if exists "Authenticated insert" on public.%I', t);
    execute format('drop policy if exists "Authenticated update" on public.%I', t);
    execute format('drop policy if exists "Authenticated delete" on public.%I', t);

    execute format('create policy "Admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "Admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "Admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;
