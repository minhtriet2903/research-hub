import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MemberCard } from "@/components/site/member-card";
import { getMembers, getStats } from "@/lib/data";

export default async function HomePage() {
  const [members, stats] = await Promise.all([getMembers(), getStats()]);

  return (
    <div className="flex flex-col gap-20">
      <section className="flex flex-col gap-6 pt-8">
        <p className="text-sm font-medium text-muted-foreground">Nhóm nghiên cứu</p>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Nghiên cứu trí tuệ nhân tạo và khoa học dữ liệu phục vụ cộng đồng
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Chúng tôi phát triển các phương pháp học máy, xử lý ngôn ngữ và thị giác máy tính,
          và đưa chúng vào giải quyết bài toán thực tế trong giáo dục, y tế và nông nghiệp.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/topics">Xem chủ đề nghiên cứu</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/publications">Tìm công trình</Link>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-3 divide-x rounded-xl border">
        <Stat value={stats.members} label="Thành viên" />
        <Stat value={stats.topics} label="Chủ đề nghiên cứu" />
        <Stat value={stats.publications} label="Công trình" />
      </section>

      <section className="flex flex-col gap-6">
        <div>
          <h2 className="text-2xl font-semibold">Đội ngũ nghiên cứu</h2>
          <p className="text-muted-foreground">Những người đứng sau các công trình của nhóm.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => (
            <MemberCard key={m.id} member={m} />
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 p-6">
      <span className="text-3xl font-bold">{value}</span>
      <span className="text-center text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
