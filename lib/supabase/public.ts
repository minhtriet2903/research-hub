import { createClient } from "@supabase/supabase-js";

/**
 * Client cho dữ liệu công khai: không đọc cookies, nên dùng được bên trong "use cache".
 * Dùng lib/supabase/server.ts khi cần dữ liệu theo người dùng đăng nhập.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
