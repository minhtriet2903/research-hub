-- =============================================================
-- Research Hub: dữ liệu mẫu (giống lib/data/static-data.ts)
-- Tên người và công trình là HƯ CẤU, chỉ để demo.
-- Chạy sau migration. `npx supabase db reset` tự chạy file này;
-- hoặc dán vào SQL Editor.
-- =============================================================

begin;

-- ---------- Thành viên ----------
insert into public.members (name, title, role, bio, expertise, email, sort_order) values
  ('Nguyễn Văn An',  'PGS.TS.', 'Trưởng nhóm',
   'Hơn 15 năm nghiên cứu về học máy và xử lý ngôn ngữ tự nhiên, chủ nhiệm nhiều đề tài cấp Bộ.',
   array['Học máy', 'Xử lý ngôn ngữ tự nhiên'], 'an.nv@example.edu.vn', 1),
  ('Trần Thị Bình',  'TS.', 'Thành viên chính',
   'Nghiên cứu thị giác máy tính ứng dụng trong nông nghiệp và y tế.',
   array['Thị giác máy tính', 'Học sâu'], 'binh.tt@example.edu.vn', 2),
  ('Lê Minh Châu',   'TS.', 'Thành viên chính',
   'Quan tâm đến khoa học dữ liệu và các hệ thống hỗ trợ ra quyết định.',
   array['Khoa học dữ liệu', 'Hệ hỗ trợ quyết định'], null, 3),
  ('Phạm Quốc Dũng', 'ThS.', 'Nghiên cứu viên',
   'Phát triển các mô hình ngôn ngữ cho tiếng Việt và ứng dụng trong giáo dục.',
   array['Mô hình ngôn ngữ', 'Công nghệ giáo dục'], null, 4),
  ('Võ Thị Hạnh',    'ThS.', 'Nghiên cứu viên',
   'Nghiên cứu IoT và phân tích dữ liệu cảm biến cho đô thị thông minh.',
   array['IoT', 'Phân tích chuỗi thời gian'], null, 5),
  ('Đặng Gia Huy',   'CN.', 'Nghiên cứu sinh',
   'Đang thực hiện luận án về phát hiện bệnh cây trồng từ ảnh.',
   array['Thị giác máy tính'], null, 6);

-- ---------- Chủ đề ----------
insert into public.topics (slug, name, description, sort_order) values
  ('xu-ly-ngon-ngu-tu-nhien', 'Xử lý ngôn ngữ tự nhiên tiếng Việt',
   'Xây dựng bộ dữ liệu, mô hình và công cụ xử lý văn bản tiếng Việt: phân loại, tóm tắt, hỏi đáp và sinh văn bản.', 1),
  ('thi-giac-may-tinh', 'Thị giác máy tính ứng dụng',
   'Nhận dạng và phân tích ảnh cho nông nghiệp chính xác và chẩn đoán hình ảnh y khoa.', 2),
  ('khoa-hoc-du-lieu', 'Khoa học dữ liệu & hỗ trợ ra quyết định',
   'Khai phá dữ liệu giáo dục và kinh tế, xây dựng mô hình dự báo phục vụ quản lý.', 3),
  ('do-thi-thong-minh', 'IoT & đô thị thông minh',
   'Thu thập, xử lý dữ liệu cảm biến môi trường và giao thông theo thời gian thực.', 4);

-- ---------- Người phụ trách chủ đề ----------
insert into public.topic_leads (topic_id, member_id)
select t.id, m.id
from (values
  ('xu-ly-ngon-ngu-tu-nhien', 'Nguyễn Văn An'),
  ('xu-ly-ngon-ngu-tu-nhien', 'Phạm Quốc Dũng'),
  ('thi-giac-may-tinh',       'Trần Thị Bình'),
  ('thi-giac-may-tinh',       'Đặng Gia Huy'),
  ('khoa-hoc-du-lieu',        'Lê Minh Châu'),
  ('do-thi-thong-minh',       'Võ Thị Hạnh'),
  ('do-thi-thong-minh',       'Lê Minh Châu')
) as v(topic_slug, member_name)
join public.topics  t on t.slug = v.topic_slug
join public.members m on m.name = v.member_name;

-- ---------- Công trình + gắn chủ đề ----------
-- Mỗi dòng có cột topic_slugs; chèn công trình rồi tạo liên kết trong cùng một câu lệnh.
with data (title, authors, year, venue, type, abstract, doi, topic_slugs) as (
  values
  ('Mô hình ngôn ngữ tiền huấn luyện cho phân loại văn bản hành chính tiếng Việt',
   array['Phạm Quốc Dũng', 'Nguyễn Văn An'], 2025, 'Tạp chí Khoa học và Công nghệ', 'journal',
   'Đề xuất quy trình tinh chỉnh mô hình ngôn ngữ tiền huấn luyện cho bài toán phân loại văn bản hành chính, đạt độ chính xác vượt các phương pháp truyền thống.',
   null, array['xu-ly-ngon-ngu-tu-nhien']),
  ('A Lightweight CNN for Rice Leaf Disease Detection on Mobile Devices',
   array['Đặng Gia Huy', 'Trần Thị Bình'], 2025, 'International Conference on Computing and Communication Technologies', 'conference',
   'We present a compact convolutional network that detects common rice leaf diseases with high accuracy while running in real time on low-end smartphones.',
   '10.0000/example.2025.001', array['thi-giac-may-tinh']),
  ('Dự báo kết quả học tập của sinh viên bằng mô hình học máy kết hợp',
   array['Lê Minh Châu', 'Nguyễn Văn An'], 2024, 'Tạp chí Giáo dục', 'journal',
   'Nghiên cứu sử dụng dữ liệu điểm và hoạt động học tập để cảnh báo sớm sinh viên có nguy cơ học vụ.',
   null, array['khoa-hoc-du-lieu']),
  ('Real-time Air Quality Monitoring with Low-cost IoT Sensors',
   array['Võ Thị Hạnh', 'Lê Minh Châu'], 2024, 'Journal of Sensor Networks', 'journal',
   'A calibration pipeline for low-cost particulate sensors deployed across an urban area, with evaluation against reference stations.',
   null, array['do-thi-thong-minh', 'khoa-hoc-du-lieu']),
  ('Tóm tắt văn bản tiếng Việt dựa trên mô hình sinh',
   array['Nguyễn Văn An', 'Phạm Quốc Dũng'], 2023, 'Hội nghị Quốc gia về Công nghệ Thông tin (FAIR)', 'conference',
   'Đánh giá các mô hình sinh văn bản trên bộ dữ liệu tin tức tiếng Việt và đề xuất cải tiến cho văn bản dài.',
   null, array['xu-ly-ngon-ngu-tu-nhien']),
  ('Phân đoạn ảnh X-quang phổi bằng mạng U-Net cải tiến',
   array['Trần Thị Bình'], 2023, 'Tạp chí Y sinh học', 'journal',
   'Cải tiến kiến trúc U-Net với cơ chế chú ý để phân đoạn vùng phổi trên ảnh X-quang, hỗ trợ chẩn đoán.',
   null, array['thi-giac-may-tinh']),
  ('Giáo trình Học máy ứng dụng',
   array['Nguyễn Văn An', 'Lê Minh Châu', 'Trần Thị Bình'], 2022, 'NXB Đại học Quốc gia', 'book',
   'Giáo trình cho sinh viên đại học, bao gồm lý thuyết nền tảng và các bài thực hành bằng Python.',
   null, array['khoa-hoc-du-lieu', 'thi-giac-may-tinh', 'xu-ly-ngon-ngu-tu-nhien']),
  ('Hệ thống giám sát giao thông đô thị dựa trên dữ liệu cảm biến',
   array['Võ Thị Hạnh'], 2022, 'Luận văn Thạc sĩ', 'thesis',
   'Thiết kế và triển khai thử nghiệm hệ thống thu thập, phân tích lưu lượng giao thông tại các nút giao trọng điểm.',
   null, array['do-thi-thong-minh'])
),
inserted as (
  insert into public.publications (title, authors, year, venue, type, abstract, doi)
  select title, authors, year, venue, type::public.publication_type, abstract, doi
  from data
  returning id, title
)
insert into public.publication_topics (publication_id, topic_id)
select i.id, t.id
from inserted i
join data d on d.title = i.title
cross join lateral unnest(d.topic_slugs) as s(slug)
join public.topics t on t.slug = s.slug;

commit;
