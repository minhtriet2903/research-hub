import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm, LoginFormWithNext } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Đăng nhập",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Đăng nhập</h1>
        <p className="text-sm text-muted-foreground">
          Dành cho thành viên quản trị. Tài khoản do quản trị viên cấp.
        </p>
      </div>
      {/* Đọc ?next= trên URL nên cần Suspense (cacheComponents). Fallback là cùng form,
          để HTML ban đầu đã có ô nhập. */}
      <Suspense fallback={<LoginForm />}>
        <LoginFormWithNext />
      </Suspense>
    </div>
  );
}
