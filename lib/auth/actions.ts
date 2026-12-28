"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  isValidUsername,
  normalizeUsername,
  passwordProblem,
  safeAdminPath,
  usernameToEmail,
} from "./username";

export type LoginState = { error?: string; username?: string };

// Một thông báo chung cho mọi trường hợp sai, để không lộ username nào tồn tại.
const BAD_CREDENTIALS = "Sai tên đăng nhập hoặc mật khẩu.";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = normalizeUsername(formData.get("username"));
  const password = formData.get("password");

  // Kiểm tra trước khi gọi Supabase: dữ liệu sai dạng không bao giờ đi tiếp.
  if (!isValidUsername(username) || passwordProblem(password) !== null) {
    return { error: BAD_CREDENTIALS, username };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(username),
    password: password as string,
  });

  if (error) {
    if (error.status === 429)
      return { error: "Đăng nhập sai quá nhiều lần. Thử lại sau ít phút.", username };
    return { error: BAD_CREDENTIALS, username };
  }

  // Đúng mật khẩu nhưng không phải admin: đăng xuất ngay, không giữ phiên.
  if (data.user?.app_metadata?.role !== "admin") {
    await supabase.auth.signOut();
    return { error: BAD_CREDENTIALS, username };
  }

  redirect(safeAdminPath(formData.get("next")));
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
