import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getMembers, getPublicationCountsByTopic, getTopics } from "@/lib/data";

export const metadata: Metadata = {
  title: "Chủ đề nghiên cứu",
};

export default async function TopicsPage() {
  const [topics, members, counts] = await Promise.all([
    getTopics(),
    getMembers(),
    getPublicationCountsByTopic(),
  ]);
  const memberById = new Map(members.map((m) => [m.id, m]));

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Chủ đề nghiên cứu</h1>
        <p className="text-muted-foreground">
          Các hướng nghiên cứu chính mà nhóm đang theo đuổi.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {topics.map((topic) => {
          const leads = topic.leadMemberIds
            .map((id) => memberById.get(id))
            .filter((m) => m !== undefined);
          const count = counts[topic.slug] ?? 0;

          return (
            <article key={topic.id} className="flex flex-col gap-4 rounded-xl border p-6">
              <h2 className="text-xl font-semibold">{topic.name}</h2>
              <p className="text-sm text-muted-foreground">{topic.description}</p>
              {leads.length > 0 && (
                <p className="text-sm">
                  <span className="text-muted-foreground">Phụ trách: </span>
                  {leads.map((m) => `${m.title} ${m.name}`).join(", ")}
                </p>
              )}
              <Link
                href={`/publications?topic=${topic.slug}`}
                className="mt-auto inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
              >
                {count} công trình <ArrowRight className="h-4 w-4" />
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
