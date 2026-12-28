-- =============================================================
-- Research Hub: 3 dòng dữ liệu mẫu cho mỗi bảng (tên người, công trình là HƯ CẤU)
-- Dán vào Supabase Dashboard → SQL Editor rồi bấm Run.
-- Chạy lại nhiều lần không bị trùng; dùng được cùng hoặc không cùng seed.sql.
-- =============================================================

begin;

-- ---------- members (3 dòng) ----------
insert into public.members (name, title, role, bio, expertise, email, sort_order)
select v.* from (values
  ('Hoàng Thị Lan', 'PGS.TS.', 'Trưởng nhóm',
   'Nghiên cứu về an toàn thông tin và học máy bảo vệ quyền riêng tư.',
   array['An toàn thông tin', 'Học máy'], 'lan.ht@example.edu.vn', 10),
  ('Bùi Đức Minh', 'TS.', 'Thành viên chính',
   'Phát triển hệ thống nhúng và thiết bị đeo theo dõi sức khoẻ.',
   array['Hệ thống nhúng', 'Y tế số'], 'minh.bd@example.edu.vn', 11),
  ('Ngô Thanh Tâm', 'ThS.', 'Nghiên cứu viên',
   'Xây dựng mô hình dự báo năng lượng tái tạo từ dữ liệu thời tiết.',
   array['Năng lượng tái tạo', 'Dự báo chuỗi thời gian'], null, 12)
) as v(name, title, role, bio, expertise, email, sort_order)
where not exists (select 1 from public.members m where m.name = v.name);

-- ---------- topics (3 dòng) ----------
insert into public.topics (slug, name, description, sort_order) values
  ('an-toan-thong-tin', 'An toàn thông tin',
   'Phát hiện xâm nhập, bảo vệ dữ liệu và học máy bảo toàn quyền riêng tư.', 10),
  ('y-te-so', 'Y tế số',
   'Thiết bị đeo, theo dõi sức khoẻ từ xa và phân tích dữ liệu y tế.', 11),
  ('nang-luong-tai-tao', 'Năng lượng tái tạo',
   'Dự báo và tối ưu vận hành hệ thống điện mặt trời, điện gió.', 12)
on conflict (slug) do nothing;

-- ---------- topic_leads (3 dòng) ----------
insert into public.topic_leads (topic_id, member_id)
select t.id, m.id
from (values
  ('an-toan-thong-tin',  'Hoàng Thị Lan'),
  ('y-te-so',            'Bùi Đức Minh'),
  ('nang-luong-tai-tao', 'Ngô Thanh Tâm')
) as v(topic_slug, member_name)
join public.topics  t on t.slug = v.topic_slug
join public.members m on m.name = v.member_name
on conflict do nothing;

-- ---------- publications (3 dòng) ----------
insert into public.publications (title, authors, year, venue, type, abstract, doi)
select v.title, v.authors, v.year, v.venue, v.type::public.publication_type, v.abstract, v.doi
from (values
  ('Phát hiện tấn công mạng bằng học liên kết trên dữ liệu phân tán',
   array['Hoàng Thị Lan', 'Ngô Thanh Tâm'], 2025, 'Tạp chí An toàn thông tin', 'journal',
   'Đề xuất mô hình học liên kết giúp nhiều tổ chức cùng huấn luyện bộ phát hiện xâm nhập mà không chia sẻ dữ liệu gốc.',
   null),
  ('Low-power Wearable for Continuous Heart Rate Monitoring',
   array['Bùi Đức Minh'], 2024, 'International Symposium on Embedded Systems', 'conference',
   'A wearable prototype that tracks heart rate continuously for a week on a single charge, validated against clinical devices.',
   '10.0000/example.2024.042'),
  ('Dự báo công suất điện mặt trời ngắn hạn bằng mạng LSTM',
   array['Ngô Thanh Tâm', 'Hoàng Thị Lan'], 2023, 'Luận văn Thạc sĩ', 'thesis',
   'Sử dụng dữ liệu thời tiết và lịch sử vận hành để dự báo công suất phát của nhà máy điện mặt trời trong 24 giờ tới.',
   null)
) as v(title, authors, year, venue, type, abstract, doi)
where not exists (select 1 from public.publications p where p.title = v.title);

-- ---------- publication_topics (3 dòng) ----------
insert into public.publication_topics (publication_id, topic_id)
select p.id, t.id
from (values
  ('Phát hiện tấn công mạng bằng học liên kết trên dữ liệu phân tán', 'an-toan-thong-tin'),
  ('Low-power Wearable for Continuous Heart Rate Monitoring',         'y-te-so'),
  ('Dự báo công suất điện mặt trời ngắn hạn bằng mạng LSTM',          'nang-luong-tai-tao')
) as v(title, topic_slug)
join public.publications p on p.title = v.title
join public.topics       t on t.slug  = v.topic_slug
on conflict do nothing;

commit;
