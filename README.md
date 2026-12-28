# Research Hub

Website giới thiệu nhóm nghiên cứu: đội ngũ, các chủ đề nghiên cứu và tra cứu công trình đã công bố.

Xây dựng bằng **Next.js 16** (App Router, Cache Components), **Supabase** (Postgres), **Tailwind CSS** và shadcn/ui.

## Các trang

| Đường dẫn | Nội dung |
|---|---|
| `/` | Giới thiệu nhóm, số liệu tổng quan, danh sách thành viên |
| `/topics` | Các chủ đề nghiên cứu, người phụ trách, số công trình của từng chủ đề |
| `/publications` | Tìm công trình theo từ khoá (gõ không dấu cũng được), lọc theo chủ đề, năm, loại. Bộ lọc nằm trên URL nên có thể chia sẻ link |
| `/login` | Đăng nhập bằng username và mật khẩu |
| `/admin` | Trang quản trị (**phải đăng nhập**): danh sách công trình, thêm, xoá, upload PDF |
| `/admin/users` | Quản lý tài khoản quản trị: tạo, xoá, đặt lại mật khẩu |

Không có trang tự đăng ký: tài khoản do admin tạo ở `/admin/users`. Tài khoản đầu tiên tạo bằng lệnh `npm run create-admin` (xem [Tạo tài khoản admin đầu tiên](#tạo-tài-khoản-admin-đầu-tiên)).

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
SUPABASE_SECRET_KEY=<secret-key>
```

`SUPABASE_SECRET_KEY` (mục **API Keys → Secret keys**) có toàn quyền trên database, chỉ dùng trên server cho các thao tác ghi ở trang admin. **Không** thêm tiền tố `NEXT_PUBLIC_`, không commit, không chia sẻ. Thiếu biến này thì trang công khai vẫn chạy, nhưng trang admin không ghi được và không tạo được tài khoản.

`.env.local` đã nằm trong `.gitignore`. Đừng điền giá trị thật vào `.env.example`, vì file đó được commit.

## Thiết lập database

Chạy lần lượt các file trong **Supabase Dashboard → SQL Editor**, đúng thứ tự:

1. [`supabase/migrations/20261214000000_init_schema.sql`](supabase/migrations/20261214000000_init_schema.sql): tạo bảng, view và quyền truy cập (RLS).
2. [`supabase/seed.sql`](supabase/seed.sql): dữ liệu mẫu (tên người và công trình là **hư cấu**, thay bằng dữ liệu thật của nhóm).
3. [`supabase/migrations/20261227000000_publication_pdf.sql`](supabase/migrations/20261227000000_publication_pdf.sql): cột file PDF và bucket Storage `papers`.
4. [`supabase/migrations/20261228000000_admin_only_writes.sql`](supabase/migrations/20261228000000_admin_only_writes.sql): chỉ tài khoản admin mới ghi được dữ liệu.

**Chạy migration trước khi push code mới**: nếu code đọc cột mà database chưa có, build trên Vercel sẽ lỗi.

Trong **Authentication → Sign In / Providers**: **tắt "Allow new users to sign up"** (tài khoản do admin tạo), giữ provider **Email** bật.

Mỗi file chỉ chạy một lần: chạy lại sẽ báo lỗi bảng đã tồn tại, hoặc bị trùng dữ liệu.

Nếu dùng Supabase CLI: `npx supabase link --project-ref <ref>` rồi `npx supabase db push` để tạo bảng (không tự chạy seed).

### Tạo tài khoản admin đầu tiên

Sau khi chạy migration và điền `SUPABASE_SECRET_KEY` vào `.env.local`:

```bash
npm run create-admin -- <username>     # ví dụ: npm run create-admin -- triet
```

Lệnh hỏi mật khẩu (ít nhất 8 ký tự), rồi tạo tài khoản. Nếu username đã có, lệnh đặt lại mật khẩu và gán quyền admin. Sau đó đăng nhập ở `/login`; các tài khoản tiếp theo tạo ở `/admin/users`.

Username: 3–32 ký tự gồm chữ thường không dấu, số, dấu chấm, gạch dưới, gạch ngang. Bên trong, Supabase lưu username dưới dạng email `<username>@research-hub.invalid` (không có thư nào được gửi).

### Cấu trúc dữ liệu

| Bảng / view | Nội dung |
|---|---|
| `members` | Thành viên: tên, học hàm/học vị, vai trò, giới thiệu, chuyên môn, email, ảnh, thứ tự hiển thị |
| `topics` | Chủ đề nghiên cứu, có `slug` riêng dùng trên URL |
| `topic_leads` | Thành viên phụ trách chủ đề (n-n) |
| `publications` | Công trình. `type` là một trong `journal`, `conference`, `book`, `thesis`. `authors` là danh sách tên vì có tác giả ngoài nhóm |
| `publication_topics` | Công trình thuộc chủ đề (n-n) |
| `topics_with_leads`, `publications_with_topics` | View gộp sẵn quan hệ, trả về đúng dạng các kiểu trong `lib/types.ts` |

**Quyền truy cập:** ai cũng đọc được. Thêm, sửa, xoá chỉ dành cho tài khoản admin (`app_metadata.role = 'admin'`, chỉ server gán được). Chi tiết bảo mật ở [docs/TECHNICAL.md](docs/TECHNICAL.md) mục 4b.

## Cấu trúc code

```
app/
  (site)/              3 trang công khai + header/footer chung
  (site)/login/        trang đăng nhập
  admin/               trang quản trị + Server Actions (actions.ts); admin/users/ quản lý tài khoản
components/
  site/                thành phần của trang công khai
  admin/               bảng, form quản lý công trình và tài khoản
  auth/                form đăng nhập
  ui/                  shadcn/ui
lib/
  types.ts             kiểu dữ liệu dùng chung
  data/index.ts        lớp truy cập dữ liệu: các trang chỉ lấy dữ liệu qua đây
  auth/                quy tắc username, kiểm tra phiên (requireAdmin), login/logout
  supabase/            client Supabase: public.ts (đọc dữ liệu công khai), admin.ts (ghi bằng secret key, chỉ server)
supabase/              migration và seed
```

### Cache dữ liệu

Các hàm trong `lib/data/index.ts` dùng `"use cache"`, nên dữ liệu sửa trên Supabase **sẽ hiện lên web trong vòng tối đa 15 phút**. Mỗi nhóm dữ liệu có tag (`members`, `topics`, `publications`). Thêm/xoá ở trang admin gọi `updateTag("publications")` nên web cập nhật ngay. Sửa trực tiếp trên Supabase Dashboard thì phải chờ tối đa 15 phút.

Tìm kiếm công trình lấy toàn bộ danh sách rồi lọc trên server Next.js. Cách này phù hợp khi còn ít hơn vài nghìn công trình.

## Deploy lên Vercel

1. Đẩy code lên GitHub.
2. Trên [vercel.com](https://vercel.com), chọn **Add New → Project** và import repo.
3. Thêm các biến `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` và `SUPABASE_SECRET_KEY` trong **Settings → Environment Variables**. Lúc build cũng truy vấn Supabase, nên thiếu hai biến đầu thì build lỗi.
4. Deploy. Từ đó mỗi lần push lên GitHub, Vercel tự deploy lại.

**Không deploy lên GitHub Pages được**, vì GitHub Pages chỉ phục vụ file tĩnh, còn web cần server cho trang tìm kiếm, phần làm mới session (`proxy.ts`) và cache.

### Giới hạn gói miễn phí

- **Vercel Hobby:** chỉ dùng cho mục đích cá nhân, phi thương mại.
- **Supabase Free:** project bị **tạm dừng nếu không có hoạt động khoảng 1 tuần**. Khi đó web không lấy được dữ liệu và deploy cũng lỗi. Vào dashboard bấm **Restore** để chạy lại.

Xem bảng giá hiện hành của Vercel và Supabase để biết giới hạn chính xác.

## Việc tiếp theo

- [ ] Sửa công trình (hiện mới có thêm và xoá)
- [ ] Trang quản trị cho Chủ đề và Thành viên
- [ ] Đổi mật khẩu của chính mình
- [ ] Thay dữ liệu mẫu bằng dữ liệu thật của nhóm

## Lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` | Build production (cần biến môi trường và Supabase đang chạy) |
| `npm run start` | Chạy bản đã build |
| `npm run lint` | Kiểm tra lint |
| `npm run create-admin -- <username>` | Tạo tài khoản admin (hoặc đặt lại mật khẩu) |
