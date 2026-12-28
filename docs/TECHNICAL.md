# Research Hub: Tài liệu kỹ thuật

> Cập nhật lần cuối: 2026-12-28, sau commit `edded9c` (thêm upload PDF, đăng nhập username/mật khẩu, quản lý tài khoản; chưa commit). Khi thay đổi kiến trúc, schema hay quy ước, sửa luôn file này.

Tài liệu này mô tả web đang làm gì, code nằm ở đâu, dữ liệu đi như thế nào và các quy ước cần giữ. Đọc xong là có thể sửa tiếp mà không cần đọc lại toàn bộ source.

---

## 1. Tổng quan

Website giới thiệu một nhóm nghiên cứu: đội ngũ, chủ đề nghiên cứu, tra cứu công trình. Có trang quản trị (phải đăng nhập) để thêm/xoá công trình, upload PDF và quản lý tài khoản quản trị.

| Thành phần | Phiên bản / ghi chú |
|---|---|
| Next.js | **16.5** (App Router). Bật `cacheComponents: true` trong `next.config.ts`. Khác nhiều so với Next 13–15, xem mục 7 và tài liệu trong `node_modules/next/dist/docs/` |
| React | 19 |
| Supabase | `@supabase/supabase-js` và `@supabase/ssr` (bản `latest`) |
| Giao diện | Tailwind CSS 3, shadcn/ui (`components/ui`), icon `lucide-react`, dark mode bằng `next-themes` |
| Deploy | Vercel (tự deploy khi push `main`), repo `github.com/minhtriet2903/research-hub` |
| Ngôn ngữ giao diện | Tiếng Việt, `<html lang="vi">` |

Dự án được tạo từ template "Next.js + Supabase Starter". Luồng đăng nhập bằng email của template (`/auth/*`, `/protected`) **đã bị gỡ**, thay bằng đăng nhập username (mục 4b). Vài file thừa khác vẫn còn (mục 10).

## 2. Trạng thái hiện tại

**Đã làm:**
- 3 trang công khai đọc dữ liệu từ Supabase: giới thiệu, chủ đề, tìm kiếm công trình.
- Trang `/admin`: xem, **thêm, xoá công trình thật** trên Supabase; **upload PDF** khi thêm, hoặc đính kèm/thay PDF cho công trình đã có (mục 4a).
- **Đăng nhập username + mật khẩu**, khoá `/admin`; trang `/admin/users` tạo, xoá tài khoản và đặt lại mật khẩu (mục 4b).
- Schema database, RLS (chỉ admin ghi được), dữ liệu mẫu.
- Đã deploy lên Vercel.

**Brochure** giới thiệu web để đi trình bày (Claude Doc, sửa và xuất PDF được): https://claude.ai/artifact/6XyTV7gviC46S8o2GQYu4V. Khi thêm hoặc đổi chức năng, cập nhật mục "Lộ trình phát triển" và các mục liên quan trong brochure.

**Chưa làm:**
- Sửa công trình. Quản lý chủ đề và thành viên (menu admin đang ghi "Sắp có").
- Upload ảnh thành viên (cột `avatar_url` đã có, chưa có giao diện).

## 3. Các trang

| URL | File | Loại render | Ghi chú |
|---|---|---|---|
| `/` | `app/(site)/page.tsx` | Tĩnh, cache 15 phút | Hero, số liệu tổng quan, lưới thành viên (`components/site/member-card.tsx`) |
| `/topics` | `app/(site)/topics/page.tsx` | Tĩnh, cache 15 phút | Mỗi chủ đề có link tới `/publications?topic=<slug>` |
| `/publications` | `app/(site)/publications/page.tsx` | Partial Prerender | Phần đọc `searchParams` nằm trong `<Suspense>` (bắt buộc với cacheComponents) |
| `/login` | `app/(site)/login/page.tsx` | Tĩnh | Form `components/auth/login-form.tsx`, nhận `?next=` để quay lại trang admin |
| `/admin` | `app/admin/page.tsx` và `layout.tsx` | Partial Prerender | **Phải đăng nhập admin.** Layout riêng có sidebar (`components/admin/admin-nav.tsx`), tên người đăng nhập, nút Đăng xuất |
| `/admin/users` | `app/admin/users/page.tsx` | Partial Prerender | **Phải đăng nhập admin.** Danh sách tài khoản, tạo, xoá, đặt lại mật khẩu (`components/admin/user-manager.tsx`) |

- `app/(site)/` là route group (dấu ngoặc không xuất hiện trên URL). `app/(site)/layout.tsx` chứa header (logo, `NavLinks`, nút "Đăng nhập" trỏ `/admin`: đã đăng nhập thì vào thẳng, chưa thì proxy chuyển sang `/login`) và footer (`ThemeSwitcher`).
- `app/layout.tsx` là root layout: font, ThemeProvider, metadata. Tiêu đề trang theo mẫu `"%s · Research Hub"`.

### Trang tìm kiếm `/publications`
- Form dùng `next/form` (`components/site/search-form.tsx`), method GET. Các tham số `q`, `topic`, `year`, `type` nằm trên URL.
- `components/site/publication-results.tsx` đọc `searchParams`, kiểm tra hợp lệ qua `parseFilters()`, rồi gọi `searchPublications()`.
- Form có `key={JSON.stringify(defaults)}` để các ô hiện đúng giá trị khi URL đổi mà không tải lại trang.
- Tìm kiếm **không phân biệt dấu**: hàm `normalize()` trong `lib/data/index.ts` dùng NFD, bỏ dấu, đổi đ thành d, chuyển chữ thường. Mọi từ khoá đều phải khớp (AND), tìm trong tên bài, tóm tắt, nơi công bố và tác giả.

## 4. Luồng dữ liệu

```
ĐỌC (trang công khai + admin)
  page.tsx (Server Component)
    → lib/data/index.ts        ← CÁC TRANG CHỈ GỌI FILE NÀY
        "use cache" + cacheTag(...)
    → lib/supabase/public.ts   (client không cookies, publishable key)
    → Supabase: bảng members, view topics_with_leads, view publications_with_topics

GHI (trang admin)
  components/admin/publication-manager.tsx (Client Component)
    → app/admin/actions.ts     ("use server": addPublication, deletePublication, attachPaper, createPaperUpload)
        requireAdmin()         ← kiểm tra quyền ĐẦU TIÊN trong mọi action (lib/auth/session.ts)
    → lib/supabase/admin.ts    (SECRET KEY, bỏ qua RLS, chỉ chạy trên server)
    → updateTag("publications") → Next render lại trang hiện tại và gửi xuống client
```

### 4a. Upload PDF
```
Trình duyệt (components/admin/upload-paper.ts: uploadPaper(file))
  1. Kiểm tra là PDF và ≤ 20 MB
  2. Server Action createPaperUpload(size, type)  → server đặt tên <uuid>.pdf,
     tạo link upload ký sẵn bằng secret key (hạn 2 giờ), trả { path, token }
  3. Trình duyệt upload THẲNG lên Supabase Storage: uploadToSignedUrl(path, token, file)
  4. Gửi path cho addPublication (form thêm) hoặc attachPaper(id, path) (nút trên từng dòng)
```
- File **không đi qua Server Action** vì Server Action chỉ nhận tối đa 1 MB.
- Bucket `papers` là **public**: ai có link cũng tải được. Giới hạn 20 MB, chỉ nhận `application/pdf`. Hai giới hạn này đặt cả trong migration lẫn `lib/papers.ts`, **sửa thì sửa cả hai chỗ**.
- `isValidPaperPath()` chỉ nhận đúng dạng `<uuid>.pdf`, nên client không gửi được đường dẫn tuỳ ý.
- Dọn file: thêm thất bại thì xoá file vừa upload; `attachPaper` xoá file cũ; `deletePublication` xoá file của công trình. Xoá file lỗi chỉ ghi log. Nếu người dùng upload xong rồi đóng trang thì vẫn có thể còn file mồ côi (hiếm).
- DB chỉ lưu `file_path`. `lib/data/index.ts` đổi thành `fileUrl` (link public) bằng `paperPublicUrl()`.
- Trang `/publications` có nút "Tải PDF" khi có file; bảng admin có cột PDF và nút đính kèm/thay (`components/admin/attach-paper-button.tsx`).

### 4b. Đăng nhập và phân quyền
**Username → email nội bộ.** Supabase Auth đăng nhập bằng email, nên username `triet` được lưu thành email `triet@research-hub.invalid` (đuôi `.invalid` không bao giờ nhận thư, RFC 2606). Không có email nào được gửi; không có "quên mật khẩu qua email": admin đặt lại mật khẩu cho nhau ở `/admin/users`.

**Admin = `app_metadata.role === "admin"`.** Chỉ secret key ghi được `app_metadata`, người dùng không tự gán được (khác `user_metadata`). Mọi tài khoản tạo ở `/admin/users` hoặc bằng `npm run create-admin` đều là admin. Tài khoản không có role (ví dụ tự đăng ký qua API) bị từ chối ở mọi lớp.

| Lớp | File | Kiểm tra |
|---|---|---|
| Proxy (chặn trang) | `lib/supabase/proxy.ts` | `PROTECTED_PATHS = ["/admin"]`: không phải admin thì chuyển sang `/login?next=...` |
| Server Action | `lib/auth/session.ts`: `requireAdmin()` | Gọi đầu tiên trong mọi action ghi, **trước cả việc dọn file**. Action gọi thẳng được, không qua trang, nên không dựa vào proxy |
| Trang có dữ liệu nhạy cảm | `app/admin/users/page.tsx` | Gọi `getCurrentAdmin()` ngay tại chỗ lấy dữ liệu |
| Database (RLS) | migration `20261228000000_admin_only_writes.sql` | Ghi qua API cần JWT có role admin (`public.is_admin()`) |

**Các file:**
- `lib/auth/username.ts`: quy tắc username (`USERNAME_RE`: 3–32 ký tự a–z 0–9 `. _ -`, đầu cuối là chữ/số), mật khẩu (8 ký tự đến 72 byte, giới hạn của bcrypt), `usernameToEmail`, `safeAdminPath` (chống open redirect: chỉ nhận `/admin` và `/admin/...`). Dùng được cả ở trình duyệt.
- `lib/auth/session.ts` (`server-only`): `getCurrentAdmin()` dùng `auth.getClaims()` (kiểm tra chữ ký JWT), `requireAdmin()`. Đọc cookies nên nơi gọi phải nằm dưới `<Suspense>` hoặc trong Server Action.
- `lib/auth/actions.ts`: `login` (dùng với `useActionState`), `logout`. Sai gì cũng chỉ báo "Sai tên đăng nhập hoặc mật khẩu" để không lộ username nào tồn tại. Đúng mật khẩu nhưng không phải admin thì đăng xuất ngay.
- `app/admin/users/actions.ts`: `createUser`, `deleteUser` (không tự xoá mình), `resetPassword`. Dùng `refresh()` để tải lại danh sách.
- `scripts/create-admin.mjs`: tạo admin đầu tiên, hoặc đặt lại mật khẩu và gán quyền admin cho username đã có: `npm run create-admin -- <username>`. Hỏi mật khẩu khi chạy (không truyền trên dòng lệnh). **Chép lại regex của `lib/auth/username.ts`**: sửa một chỗ thì sửa cả hai.

**Chống injection và các lỗi bảo mật thường gặp** (giữ nguyên khi sửa code):
- **SQL injection:** không ghép chuỗi SQL ở đâu cả; supabase-js gửi tham số tách riêng qua PostgREST. Không dùng `.or()` hay `.filter()` với chuỗi tự ghép từ dữ liệu người dùng. Giá trị đưa vào `.in()` được kiểm tra trước (slug chủ đề theo `SLUG_RE`).
- **Kiểm tra mọi tham số của Server Action** (kiểu, định dạng, độ dài), vì client gửi được bất cứ gì: id theo `UUID_RE`, đường dẫn file theo `isValidPaperPath`, giới hạn độ dài trong `LIMITS` (`app/admin/actions.ts`).
- **XSS:** React tự escape; không dùng `dangerouslySetInnerHTML`. Link công trình chỉ nhận `http(s)://` (`safeHttpUrl` khi ghi, kiểm tra lại trong `lib/data/index.ts` khi đọc), chặn `javascript:`. DOI theo `DOI_RE`.
- **Open redirect:** `?next=` qua `safeAdminPath()`.
- **CSRF:** Server Action của Next tự kiểm tra Origin.
- **Dò mật khẩu:** Supabase Auth tự giới hạn số lần đăng nhập (lỗi 429 hiện "thử lại sau"). Mọi lần đăng nhập đi từ server Vercel nên giới hạn tính chung cho cả web.

**Cấu hình cần làm trên Supabase Dashboard** (Authentication → Sign In / Providers): **tắt "Allow new users to sign up"**, giữ provider Email bật (đăng nhập mật khẩu dùng nó). Code đã chặn tài khoản không phải admin, nhưng tắt đăng ký là lớp phòng thủ thêm.

### `lib/data/index.ts`: lớp truy cập dữ liệu
| Hàm | Cache tag | Ghi chú |
|---|---|---|
| `getMembers()` | `members` | Sắp theo `sort_order` |
| `getTopics()` | `topics` | Đọc view `topics_with_leads`, sắp theo `sort_order` |
| `getAllPublications()` (nội bộ) | `publications` | Đọc view `publications_with_topics`, mới nhất trước |
| `getPublicationCountsByTopic()`, `getPublicationYears()`, `getStats()` | (dùng lại các hàm trên) | Tính trong bộ nhớ |
| `searchPublications(filters)` | (dùng lại `getAllPublications`) | Lọc trong bộ nhớ. Ổn khi còn dưới vài nghìn công trình. Nhiều hơn thì chuyển sang lọc trong Postgres (cần extension `unaccent` để giữ tìm không dấu) |

- Database dùng tên cột **snake_case**, TypeScript dùng **camelCase**. Việc đổi tên **chỉ làm trong `lib/data/index.ts`**, ví dụ `avatar_url` thành `avatarUrl`, `topic_slugs` thành `topicSlugs`, `lead_member_ids` thành `leadMemberIds`.
- Kiểu dữ liệu nằm trong `lib/types.ts`: `Member`, `Topic`, `Publication`, `PublicationFilters`, `PublicationType`, `PUBLICATION_TYPE_LABELS` (nhãn tiếng Việt cho 4 loại).
- Client Supabase chưa có type sinh tự động (`supabase gen types`), nên `rows` có kiểu lỏng. Nếu thêm type sinh tự động thì truyền generic `Database` vào `createClient`.

### Trang admin (`publication-manager.tsx`)
- Nhận `publications` từ server qua props, không giữ bản sao trong state. Sau khi action chạy xong, `updateTag` khiến server gửi props mới.
- Xoá dùng `useOptimistic`: dòng biến mất ngay, lỗi thì hiện lại. Thêm dùng `useTransition` (`isSaving`), lỗi hiện thành dòng thông báo đỏ.
- Action trả về `{ ok: true } | { ok: false, error }`, **không throw ra client**.
- `addPublication` không chạy trong transaction: tạo công trình trước, rồi gắn chủ đề. Nếu gắn chủ đề lỗi thì xoá công trình vừa tạo.

## 5. Các client Supabase

| File | Dùng khi | Key |
|---|---|---|
| `lib/supabase/public.ts`: `createPublicClient()` | Đọc dữ liệu công khai, **dùng được trong `"use cache"`** | Publishable |
| `lib/supabase/admin.ts`: `createAdminClient()` | Ghi từ Server Actions. Có `import "server-only"` | **Secret**, bỏ qua RLS |
| `lib/supabase/server.ts` | Phiên đăng nhập (đọc/ghi cookies): `lib/auth/session.ts`, `lib/auth/actions.ts`. **Không dùng trong `"use cache"`** | Publishable và phiên người dùng |
| `lib/supabase/client.ts` | Trong trình duyệt: chỉ dùng để upload PDF qua link ký sẵn | Publishable |
| `lib/supabase/proxy.ts` | Gọi từ `proxy.ts` (tên mới của middleware trong Next 16) để làm mới phiên | |

**Proxy và đăng nhập:** `lib/supabase/proxy.ts` làm mới phiên cho mọi request, và chỉ chặn các đường dẫn trong `PROTECTED_PATHS` (hiện `["/admin"]`), xem mục 4b. Template gốc chặn **mọi trang**, đã sửa vì trang công khai phải vào tự do.

## 6. Database

**File:**
| File | Nội dung | Chạy được nhiều lần? |
|---|---|---|
| `supabase/migrations/20261214000000_init_schema.sql` | Bảng, enum, index, view, RLS, grant | Không |
| `supabase/seed.sql` | 6 thành viên, 4 chủ đề, 8 công trình (hư cấu) | Không (bị trùng) |
| `supabase/migrations/20261227000000_publication_pdf.sql` | Cột `file_path`, tạo lại view `publications_with_topics`, bucket Storage `papers` | Không |
| `supabase/migrations/20261228000000_admin_only_writes.sql` | Hàm `public.is_admin()`; chính sách ghi chỉ cho admin | Không |
| `supabase/sample-data.sql` | Thêm 3 dòng mỗi bảng (hư cấu), tên khác seed | **Có** (`on conflict` / `not exists`) |

Cách chạy: dán vào Supabase Dashboard → SQL Editor. Chưa dùng Supabase CLI và chưa `supabase init`, nên chưa có `supabase/config.toml`.

**Bảng:**
```
members(id uuid PK, name, title, role, bio, expertise text[], email?, avatar_url?, sort_order, created_at)
topics(id uuid PK, slug UNIQUE, name, description, sort_order, created_at)
topic_leads(topic_id → topics, member_id → members)                 PK kép, on delete cascade
publications(id uuid PK, title, authors text[], year 1900–2100, venue,
             type publication_type, abstract, doi?, url?, file_path?, created_at)
publication_topics(publication_id → publications, topic_id → topics) PK kép, on delete cascade
enum publication_type: journal | conference | book | thesis
```
- `publications.authors` là **mảng tên**, không liên kết với `members`, vì có tác giả ngoài nhóm.
- View `topics_with_leads` (thêm cột `lead_member_ids uuid[]`) và `publications_with_topics` (thêm cột `topic_slugs text[]`) đều có `security_invoker = true` để tuân theo RLS.

**RLS** (cùng một bộ cho cả 5 bảng, tạo bằng vòng lặp `do $$` trong migration):
- `select`: `anon` và `authenticated` đều được.
- `insert`, `update`, `delete`: chỉ tài khoản có `app_metadata.role = 'admin'` (hàm `public.is_admin()`, từ migration `20261228...`). Trước migration đó, mọi tài khoản đã đăng nhập đều ghi được.
- Trang admin ghi bằng secret key (**bỏ qua RLS**) sau khi đã qua `requireAdmin()`. RLS là lớp chặn cho ai gọi thẳng API bằng publishable key.

**Thứ tự triển khai khi có migration mới:** chạy migration trên Supabase **trước**, rồi mới push code. Nếu push trước, build trên Vercel lỗi vì code đọc cột chưa có (lỗi kiểu `column ... does not exist`).

**Thay đổi schema:** tạo file migration **mới** `supabase/migrations/<YYYYMMDDHHMMSS>_<tên>.sql`, không sửa file cũ (vì đã chạy trên production). Sau đó cập nhật `lib/types.ts`, phần đổi tên trong `lib/data/index.ts`, và view nếu cột cần hiện qua view. Lưu ý view `p.*` không tự có cột mới: phải `create or replace view`.

## 7. Cache và các quy tắc của Next 16 cần nhớ

- **`cacheComponents: true`:** dữ liệu bất đồng bộ (await) phải hoặc nằm trong hàm `"use cache"`, hoặc nằm dưới `<Suspense>`. Nếu không, build báo lỗi "Uncached data was accessed outside of `<Suspense>`". Đọc `searchParams`, `params`, `cookies()` hoặc `headers()` cũng phải nằm dưới `<Suspense>`.
- **`params` và `searchParams` là Promise**, phải `await`.
- Trong hàm `"use cache"` **không gọi được `cookies()`**. Vì vậy đọc công khai dùng `createPublicClient()`.
- Cache mặc định làm mới sau **15 phút** (sửa trực tiếp trên Supabase Dashboard thì chờ tối đa 15 phút, hoặc Redeploy).
- Sau khi ghi trong Server Action, gọi **`updateTag(tag)`** để thấy ngay. `revalidateTag(tag, "max")` dùng ngoài Server Action (ví dụ trong Route Handler hoặc webhook), cơ chế stale-while-revalidate. `revalidateTag` một tham số đã bị bỏ (deprecated).
- Các tag đang dùng: `members`, `topics`, `publications`. Thêm thao tác ghi thành viên hoặc chủ đề thì nhớ `updateTag("members")` hoặc `updateTag("topics")`.
- `middleware.ts` giờ là **`proxy.ts`** (hàm export tên `proxy`).
- Trước khi dùng API Next lạ, đọc `node_modules/next/dist/docs/` (đây là yêu cầu trong `AGENTS.md`).

## 8. Biến môi trường

| Biến | Bắt buộc | Dùng ở |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Có, **kể cả lúc build** (build truy vấn Supabase) | Mọi client |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Có, kể cả lúc build | `public.ts`, `server.ts`, `client.ts`, `proxy.ts` |
| `SUPABASE_SECRET_KEY` | Có, cho trang admin (ghi dữ liệu, upload, quản lý tài khoản) và `npm run create-admin`. Thiếu thì trang công khai và đăng nhập vẫn chạy | `lib/supabase/admin.ts`, `scripts/create-admin.mjs` |

- Trên máy: `.env.local` (đã nằm trong `.gitignore`). Trên Vercel: Settings → Environment Variables, và **phải Redeploy** sau khi sửa.
- **Không bao giờ** thêm tiền tố `NEXT_PUBLIC_` cho secret key, và không commit key.
- `lib/utils.ts` có `hasEnvVars`: nếu thiếu hai biến public thì proxy bỏ qua việc kiểm tra phiên.

## 9. Deploy

- Push lên `main` thì Vercel tự clone, chạy `npm install` và `next build`, rồi deploy. Push nhánh khác thì có bản Preview.
- Project Vercel đã được **nối lại** với `research-hub`. Lúc đầu nó nối với một repo do Vercel tự tạo khi chọn "Clone" template. Code có sẵn thì luôn dùng **Import**.
- **Không dùng được GitHub Pages**, vì web cần server (searchParams, proxy, cache, Server Actions).
- Gói miễn phí: Vercel Hobby chỉ dùng cho mục đích phi thương mại. Supabase Free **tạm dừng project sau khoảng 1 tuần không hoạt động**, khi đó web mất dữ liệu và build lỗi. Vào dashboard bấm Restore.

## 10. Lưu ý và vấn đề đã biết

- **`npm run lint` báo khoảng 14.000 lỗi**, gần như toàn bộ nằm trong `.next/` vì cấu hình eslint không bỏ qua thư mục build. Nên lint từng thư mục: `npx eslint app components lib`. Sửa triệt để: thêm `.next/**` vào ignores trong `eslint.config.mjs`.
- `npx tsc --noEmit` có thể báo lỗi ở `.next/dev/types/...` do type cũ. Dùng `npm run build` để kiểm tra TypeScript.
- `.env.example` **đã bị xoá**, nhưng README vẫn hướng dẫn `cp .env.example .env.local`. Cần tạo lại file với giá trị mẫu hoặc sửa README.
- Code thừa của template còn lại: `hero.tsx`, `next-logo.tsx`, `supabase-logo.tsx`, `components/ui/checkbox.tsx` (không trang nào dùng). Luồng email của template (`app/auth/*`, `app/protected/*`, các form login/sign-up/forgot-password, `auth-button`, `logout-button`, `deploy-button`, `env-var-warning`, `components/tutorial/*`) đã bị xoá; lấy lại từ git nếu cần.
- Build cục bộ lỗi `column ... file_path does not exist` nghĩa là Supabase chưa chạy migration PDF (mục 6).
- Máy phát triển chạy Windows, không có Python, Docker, psql hay `gh`. Có Node, Git Bash và PowerShell. Git cảnh báo LF thành CRLF là bình thường.
- Kiểm tra SQL khi không có Postgres: dùng PGlite (`npm i @electric-sql/pglite` trong thư mục tạm). Trước khi chạy migration cần giả lập phần của Supabase: `create role anon; create role authenticated;`, schema `storage` với bảng `buckets`, và schema `auth` với hàm `auth.jwt()` đọc `current_setting('request.jwt.claims', true)::jsonb`.

## 11. Cách làm các việc thường gặp

**Thêm trường cho công trình** (ví dụ `pages`):
1. Tạo migration mới: `alter table publications add column pages text;` và `create or replace view publications_with_topics ...`.
2. Thêm `pages?: string` vào `Publication` trong `lib/types.ts`.
3. Thêm cột vào `select(...)` và phần đổi tên trong `getAllPublications()`.
4. Thêm ô nhập trong `publication-manager.tsx` và đọc giá trị trong `addPublication` (`app/admin/actions.ts`).
5. Hiển thị trong `publication-results.tsx`.

**Thêm trang quản trị Chủ đề hoặc Thành viên:**
- Tạo `app/admin/topics/page.tsx` theo mẫu của `app/admin/page.tsx`, kèm action (gọi `requireAdmin()` đầu tiên, kiểm tra mọi tham số, rồi `updateTag("topics")`).
- Chuyển mục từ `comingSoon` sang `links` trong `components/admin/admin-nav.tsx`.
- Trang mới dưới `/admin/...` tự được proxy chặn.

**Thêm vai trò khác ngoài admin** (ví dụ chỉ được thêm công trình, không quản lý tài khoản): đặt `app_metadata.role` khác khi tạo user, sửa `getCurrentAdmin()` / proxy / `public.is_admin()` để phân biệt, và kiểm tra vai trò trong từng action.

## 12. Kiểm tra sau khi sửa

```bash
npx eslint app components lib     # lint (đừng dùng npm run lint, xem mục 10)
npm run build                     # TypeScript + build; cần .env.local và Supabase đang chạy
npx next start -p 3000            # chạy bản build để thử
curl -s -o /dev/null -w '%{http_code}' localhost:3000/publications?q=hoc
```
Khi chưa đăng nhập: trang công khai và `/login` trả 200; `/admin` và `/admin/users` trả 307 sang `/login?next=...`.

## 13. Việc tiếp theo (backlog)

- [ ] Sửa công trình
- [ ] Quản trị Chủ đề và Thành viên, upload ảnh lên Supabase Storage (làm theo mẫu upload PDF, mục 4a)
- [ ] Gỡ file PDF khỏi công trình (hiện chỉ thay được, chưa gỡ được)
- [ ] Đổi mật khẩu của chính mình (hiện admin khác đặt lại giúp, hoặc dùng `npm run create-admin`)
- [ ] Thay dữ liệu mẫu bằng dữ liệu thật, sửa nội dung hero ở `app/(site)/page.tsx`
- [ ] Tạo lại `.env.example`, sửa cấu hình eslint bỏ qua `.next`
- [ ] Dọn nốt code thừa của template (mục 10)
- [ ] (Khi dữ liệu lớn) Tìm kiếm trong Postgres bằng `unaccent` và full-text search, có phân trang
