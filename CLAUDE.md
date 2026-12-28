# Research Hub

Web giới thiệu nhóm nghiên cứu (Next.js 16 + Supabase, deploy Vercel). Giao diện tiếng Việt.

**Đọc `docs/TECHNICAL.md` trước khi làm việc.** File đó mô tả kiến trúc, luồng dữ liệu, schema, các quy tắc cache và trạng thái hiện tại, nên không cần đọc lại toàn bộ source. Khi thay đổi kiến trúc, schema, biến môi trường hay quy ước, **cập nhật file đó** (kể cả ngày và commit ở đầu file).

Cũng làm theo `AGENTS.md`: Next.js bản này khác nhiều so với các bản cũ, nên đọc `node_modules/next/dist/docs/` trước khi dùng API lạ.

## Quy tắc chính
- Trang chỉ lấy dữ liệu qua `lib/data/index.ts`. Đổi tên snake_case (DB) sang camelCase (TS) chỉ làm ở đó.
- `cacheComponents: true`: dữ liệu await phải ở trong `"use cache"` hoặc dưới `<Suspense>`. Trong `"use cache"` không dùng cookies, nên dùng `createPublicClient()`.
- Ghi dữ liệu: Server Action gọi `requireAdmin()` (lib/auth/session.ts) **đầu tiên**, kiểm tra mọi tham số (kiểu, định dạng, độ dài), rồi `updateTag(<tag>)`. Không ghép chuỗi SQL hay filter PostgREST từ dữ liệu người dùng; link chỉ nhận `http(s)`. Xem mục 4b của `docs/TECHNICAL.md`.
- `/admin/*` phải đăng nhập (username + mật khẩu, quyền admin = `app_metadata.role`). Tài khoản do admin tạo ở `/admin/users`, không có trang tự đăng ký.
- Đổi schema: tạo file migration **mới** trong `supabase/migrations/`, không sửa file cũ.
- Không commit `.env.local` và key. `SUPABASE_SECRET_KEY` không bao giờ có tiền tố `NEXT_PUBLIC_`.

## Kiểm tra
- Lint: `npx eslint app components lib` (`npm run lint` báo hàng nghìn lỗi giả từ `.next/`).
- Build: `npm run build` (cần `.env.local`, và Supabase phải đang chạy).
- Môi trường: Windows, không có Python, Docker, psql hay `gh`. Kiểm tra SQL bằng PGlite.
