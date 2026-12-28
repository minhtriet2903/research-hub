// Quy tắc username / mật khẩu, dùng chung cho server, trình duyệt và scripts/create-admin.mjs
// (file .mjs chép lại regex này: sửa ở đây thì sửa cả ở đó).
//
// Supabase Auth đăng nhập bằng email, nên mỗi username được đổi thành một email nội bộ
// "<username>@research-hub.invalid". Đuôi .invalid là tên miền dành riêng (RFC 2606),
// không bao giờ nhận được thư, nên không có email nào bị gửi đi.

export const USERNAME_EMAIL_DOMAIN = "research-hub.invalid";

/**
 * 3–32 ký tự: chữ thường a–z, số, dấu chấm, gạch dưới, gạch ngang;
 * bắt đầu và kết thúc bằng chữ hoặc số. Danh sách trắng chặt nên username không thể
 * mang ký tự lạ (@, khoảng trắng, dấu nháy, ký tự điều khiển...) vào email hay câu truy vấn.
 */
export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/;
export const USERNAME_RULE =
  "3–32 ký tự: chữ thường không dấu, số, dấu chấm, gạch dưới, gạch ngang; bắt đầu và kết thúc bằng chữ hoặc số.";

/** Giới hạn của bcrypt là 72 byte, nên chặn trên theo byte UTF-8. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72;

export function normalizeUsername(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

export function isValidUsername(username: string): boolean {
  return USERNAME_RE.test(username);
}

export function passwordProblem(password: unknown): string | null {
  if (typeof password !== "string" || password.length < PASSWORD_MIN)
    return `Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự.`;
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES)
    return `Mật khẩu tối đa ${PASSWORD_MAX_BYTES} byte (khoảng ${PASSWORD_MAX_BYTES} ký tự không dấu).`;
  return null;
}

/** Chỉ gọi sau khi isValidUsername(username) đúng. */
export function usernameToEmail(username: string): string {
  if (!isValidUsername(username)) throw new Error("Username không hợp lệ.");
  return `${username}@${USERNAME_EMAIL_DOMAIN}`;
}

export function emailToUsername(email: string | undefined): string {
  const suffix = `@${USERNAME_EMAIL_DOMAIN}`;
  if (!email) return "";
  return email.endsWith(suffix) ? email.slice(0, -suffix.length) : email;
}

/**
 * Chỉ cho quay lại một trang trong khu quản trị sau khi đăng nhập.
 * Chặn open redirect như "//evil.com", "/\\evil.com", "https://evil.com".
 */
export function safeAdminPath(next: unknown): string {
  if (typeof next !== "string") return "/admin";
  if (next !== "/admin" && !/^\/admin\/[a-z0-9/_-]*$/.test(next)) return "/admin";
  return next;
}
