import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Client dùng SECRET KEY: bỏ qua RLS, có toàn quyền ghi. CHỈ dùng trong code chạy trên server
 * (Server Actions). Biến SUPABASE_SECRET_KEY không có tiền tố NEXT_PUBLIC_ nên không bao giờ
 * bị gửi xuống trình duyệt.
 *
 * Khi có đăng nhập: chuyển sang lib/supabase/server.ts (theo phiên người dùng) để RLS kiểm tra quyền.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "Thiếu SUPABASE_SECRET_KEY. Lấy trong Supabase Dashboard → Project Settings → API Keys → Secret keys, rồi thêm vào .env.local (và Environment Variables trên Vercel).",
    );
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
