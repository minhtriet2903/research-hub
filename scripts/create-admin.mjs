// Tạo tài khoản admin đầu tiên (hoặc đặt lại mật khẩu nếu username đã có).
// Chạy trên máy, dùng SUPABASE_SECRET_KEY trong .env.local:
//
//   npm run create-admin -- <username>
//
// Mật khẩu được hỏi khi chạy, không truyền trên dòng lệnh (để không lưu vào lịch sử shell).
// Quy tắc username / mật khẩu chép từ lib/auth/username.ts: sửa ở đó thì sửa cả ở đây.

import { createInterface } from "node:readline/promises";
import { stdin, stdout, exit } from "node:process";
import { createClient } from "@supabase/supabase-js";

const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/;
const EMAIL_DOMAIN = "research-hub.invalid";
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72;

function fail(message) {
  console.error(`Lỗi: ${message}`);
  exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) fail("Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SECRET_KEY trong .env.local.");

const username = (process.argv[2] ?? "").trim().toLowerCase();
if (!USERNAME_RE.test(username))
  fail("Username 3–32 ký tự: a–z, 0–9, dấu chấm, gạch dưới, gạch ngang. Ví dụ: npm run create-admin -- admin");

const rl = createInterface({ input: stdin, output: stdout });
const password = await rl.question(`Mật khẩu cho "${username}" (ít nhất ${PASSWORD_MIN} ký tự): `);
const confirm = await rl.question("Nhập lại mật khẩu: ");
rl.close();

if (password.length < PASSWORD_MIN) fail(`Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự.`);
if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) fail(`Mật khẩu tối đa ${PASSWORD_MAX_BYTES} byte.`);
if (password !== confirm) fail("Hai lần nhập mật khẩu không khớp.");

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `${username}@${EMAIL_DOMAIN}`;

const { error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { username },
  app_metadata: { role: "admin" },
});

if (!error) {
  console.log(`Đã tạo tài khoản admin "${username}". Đăng nhập tại /login.`);
  exit(0);
}

if (error.code !== "email_exists" && error.code !== "user_already_exists") fail(error.message);

// Đã có: tìm user, đặt lại mật khẩu và đảm bảo có quyền admin.
let existing;
for (let page = 1; !existing; page++) {
  const { data, error: listError } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
  if (listError) fail(listError.message);
  existing = data.users.find((u) => u.email === email);
  if (data.users.length < 1000) break;
}
if (!existing) fail(`Không tìm thấy "${username}" dù Supabase báo đã tồn tại.`);

const { error: updateError } = await supabase.auth.admin.updateUserById(existing.id, {
  password,
  app_metadata: { ...existing.app_metadata, role: "admin" },
});
if (updateError) fail(updateError.message);
console.log(`"${username}" đã có: đã đặt lại mật khẩu và gán quyền admin.`);
