"use server";

// Quản lý tài khoản quản trị. Chỉ admin đã đăng nhập mới gọi được.
// Tài khoản tạo ở đây có app_metadata.role = "admin" (chỉ secret key ghi được trường này).

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import {
  isValidUsername,
  normalizeUsername,
  passwordProblem,
  USERNAME_RULE,
  usernameToEmail,
} from "@/lib/auth/username";
import { createAdminClient } from "@/lib/supabase/admin";

export type UserActionResult = { ok: true } | { ok: false; error: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toMessage(e: unknown) {
  return e instanceof Error ? e.message : "Đã có lỗi xảy ra.";
}

export async function createUser(formData: FormData): Promise<UserActionResult> {
  try {
    await requireAdmin();
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }

  const username = normalizeUsername(formData.get("username"));
  const password = formData.get("password");
  const confirm = formData.get("confirm");

  if (!isValidUsername(username)) return { ok: false, error: `Username không hợp lệ. ${USERNAME_RULE}` };
  const problem = passwordProblem(password);
  if (problem) return { ok: false, error: problem };
  if (password !== confirm) return { ok: false, error: "Hai lần nhập mật khẩu không khớp." };

  const { error } = await createAdminClient().auth.admin.createUser({
    email: usernameToEmail(username),
    password: password as string,
    email_confirm: true, // email nội bộ, không gửi thư xác nhận
    user_metadata: { username },
    app_metadata: { role: "admin" },
  });
  if (error) {
    if (error.code === "weak_password")
      return { ok: false, error: "Mật khẩu quá yếu theo cấu hình của Supabase." };
    if (error.code === "email_exists" || error.code === "user_already_exists")
      return { ok: false, error: `Username "${username}" đã tồn tại.` };
    return { ok: false, error: error.message };
  }

  refresh();
  return { ok: true };
}

export async function deleteUser(id: unknown): Promise<UserActionResult> {
  try {
    const me = await requireAdmin();
    if (typeof id !== "string" || !UUID_RE.test(id)) return { ok: false, error: "Tài khoản không hợp lệ." };
    if (id === me.id) return { ok: false, error: "Không thể tự xoá tài khoản đang đăng nhập." };

    const { error } = await createAdminClient().auth.admin.deleteUser(id);
    if (error) throw new Error(error.message);

    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function resetPassword(id: unknown, formData: FormData): Promise<UserActionResult> {
  try {
    await requireAdmin();
    if (typeof id !== "string" || !UUID_RE.test(id)) return { ok: false, error: "Tài khoản không hợp lệ." };

    const password = formData.get("password");
    const problem = passwordProblem(password);
    if (problem) return { ok: false, error: problem };

    const { error } = await createAdminClient().auth.admin.updateUserById(id, {
      password: password as string,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
