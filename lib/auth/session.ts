import "server-only";

import { createClient } from "@/lib/supabase/server";
import { emailToUsername } from "./username";

export type Admin = { id: string; username: string };

/**
 * Người đang đăng nhập, nếu là admin; ngược lại null.
 *
 * - getClaims() kiểm tra chữ ký JWT trong cookie, không chỉ đọc cookie.
 * - Quyền admin lấy từ app_metadata.role: chỉ server (secret key) ghi được trường này,
 *   người dùng không tự sửa được. Tài khoản tự đăng ký qua API (nếu Supabase còn bật
 *   sign up) sẽ không có role nên vẫn bị từ chối.
 * - Đọc cookies nên nơi gọi phải nằm dưới <Suspense> hoặc trong Server Action.
 */
export async function getCurrentAdmin(): Promise<Admin | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  if (claims.app_metadata?.role !== "admin") return null;
  return {
    id: claims.sub,
    username:
      (claims.user_metadata?.username as string | undefined) ?? emailToUsername(claims.email),
  };
}

/** Dùng ở đầu MỌI Server Action ghi dữ liệu. Proxy chặn trang, nhưng action gọi thẳng được. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getCurrentAdmin();
  if (!admin) throw new Error("Bạn cần đăng nhập bằng tài khoản quản trị.");
  return admin;
}
