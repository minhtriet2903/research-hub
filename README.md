# Research Hub

Website giới thiệu nhóm nghiên cứu: đội ngũ, các chủ đề nghiên cứu và tra cứu công trình đã công bố.

Xây dựng bằng **Next.js 16** (App Router, Cache Components), **Supabase** (Postgres), **Tailwind CSS** và shadcn/ui.

## Các trang

| Đường dẫn | Nội dung |
|---|---|
| `/` | Giới thiệu nhóm, số liệu tổng quan, danh sách thành viên |
| `/topics` | Các chủ đề nghiên cứu, người phụ trách, số công trình của từng chủ đề |
| `/publications` | Tìm công trình theo từ khoá (gõ không dấu cũng được), lọc theo chủ đề, năm, loại. Bộ lọc nằm trên URL nên có thể chia sẻ link |
| `/admin` | Trang quản trị (bản demo): danh sách công trình, thêm và xoá |

> **Lưu ý:** `/admin` **chưa có xác thực**: ai có link cũng vào được. Thêm và xoá ở đây chỉ thay đổi trên trình duyệt, **không ghi vào database**, tải lại trang là mất.

## Chạy trên máy

Yêu cầu: Node.js 20 trở lên và một project Supabase (gói Free là đủ).

```bash
npm install
cp .env.example .env.local   # rồi điền giá trị thật, xem bên dưới
npm run dev                  # http://localhost:3000
```

### Biến môi trường

Lấy trong Supabase Dashboard → **Project Settings → API**, điền vào `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-hoặc-anon-key>
```

`.env.local` đã nằm trong `.gitignore`. Đừng điền giá trị thật vào `.env.example`, vì file đó được commit.

## Thiết lập database

Chạy lần lượt hai file trong **Supabase Dashboard → SQL Editor**:

1. [`supabase/migrations/20261214000000_init_schema.sql`](supabase/migrations/20261214000000_init_schema.sql): tạo bảng, view và quyền truy cập (RLS).
2. [`supabase/seed.sql`](supabase/seed.sql): dữ liệu mẫu (tên người và công trình là **hư cấu**, thay bằng dữ liệu thật của nhóm).

Mỗi file chỉ chạy một lần: chạy lại sẽ báo lỗi bảng đã tồn tại, hoặc bị trùng dữ liệu.

Nếu dùng Supabase CLI: `npx supabase link --project-ref <ref>` rồi `npx supabase db push` để tạo bảng (không tự chạy seed).

### Cấu trúc dữ liệu

| Bảng / view | Nội dung |
|---|---|
| `members` | Thành viên: tên, học hàm/học vị, vai trò, giới thiệu, chuyên môn, email, ảnh, thứ tự hiển thị |
| `topics` | Chủ đề nghiên cứu, có `slug` riêng dùng trên URL |
| `topic_leads` | Thành viên phụ trách chủ đề (n-n) |
| `publications` | Công trình. `type` là một trong `journal`, `conference`, `book`, `thesis`. `authors` là danh sách tên vì có tác giả ngoài nhóm |
| `publication_topics` | Công trình thuộc chủ đề (n-n) |
| `topics_with_leads`, `publications_with_topics` | View gộp sẵn quan hệ, trả về đúng dạng các kiểu trong `lib/types.ts` |

**Quyền truy cập:** ai cũng đọc được. Thêm, sửa, xoá chỉ dành cho người đã đăng nhập, nhưng **bất kỳ** tài khoản nào đã đăng nhập đều làm được. Cần siết lại khi có phân quyền admin.

## Cấu trúc code

```
app/
  (site)/              3 trang công khai + header/footer chung
  admin/               trang quản trị (demo)
  auth/, protected/    luồng đăng nhập có sẵn từ template Supabase (chưa dùng)
components/
  site/                thành phần của trang công khai
  admin/               bảng và form quản lý công trình
  ui/                  shadcn/ui
lib/
  types.ts             kiểu dữ liệu dùng chung
  data/index.ts        lớp truy cập dữ liệu: các trang chỉ lấy dữ liệu qua đây
  supabase/            client Supabase (public.ts: không cookies, dùng cho dữ liệu công khai)
supabase/              migration và seed
```

### Cache dữ liệu

Các hàm trong `lib/data/index.ts` dùng `"use cache"`, nên dữ liệu sửa trên Supabase **sẽ hiện lên web trong vòng tối đa 15 phút**. Mỗi nhóm dữ liệu có tag (`members`, `topics`, `publications`): khi trang admin ghi được vào database thì gọi `revalidateTag(...)` để web cập nhật ngay.

Tìm kiếm công trình lấy toàn bộ danh sách rồi lọc trên server Next.js. Cách này phù hợp khi còn ít hơn vài nghìn công trình.

## Deploy lên Vercel

1. Đẩy code lên GitHub.
2. Trên [vercel.com](https://vercel.com), chọn **Add New → Project** và import repo.
3. Thêm hai biến `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` trong **Settings → Environment Variables**. Lúc build cũng truy vấn Supabase, nên thiếu biến thì build lỗi.
4. Deploy. Từ đó mỗi lần push lên GitHub, Vercel tự deploy lại.

**Không deploy lên GitHub Pages được**, vì GitHub Pages chỉ phục vụ file tĩnh, còn web cần server cho trang tìm kiếm, phần làm mới session (`proxy.ts`) và cache.

### Giới hạn gói miễn phí

- **Vercel Hobby:** chỉ dùng cho mục đích cá nhân, phi thương mại.
- **Supabase Free:** project bị **tạm dừng nếu không có hoạt động khoảng 1 tuần**. Khi đó web không lấy được dữ liệu và deploy cũng lỗi. Vào dashboard bấm **Restore** để chạy lại.

Xem bảng giá hiện hành của Vercel và Supabase để biết giới hạn chính xác.

## Việc tiếp theo

- [ ] Bảo vệ `/admin` bằng Supabase Auth (đã có sẵn trang `/auth/login` và `proxy.ts`)
- [ ] Cho trang admin ghi thật vào database bằng Server Actions, kèm `revalidateTag`
- [ ] Trang quản trị cho Chủ đề và Thành viên
- [ ] Phân quyền admin trong RLS thay cho "mọi tài khoản đã đăng nhập"
- [ ] Thay dữ liệu mẫu bằng dữ liệu thật của nhóm

## Lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` | Build production (cần biến môi trường và Supabase đang chạy) |
| `npm run start` | Chạy bản đã build |
| `npm run lint` | Kiểm tra lint |
