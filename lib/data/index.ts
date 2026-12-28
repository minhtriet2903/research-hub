// Lớp truy cập dữ liệu: các trang CHỈ gọi các hàm trong file này.
// Đọc từ Supabase (schema: supabase/migrations). Kết quả được cache ("use cache"),
// mặc định làm mới sau 15 phút; gọi revalidateTag("publications") v.v. sau khi ghi
// để làm mới ngay.
import { cacheTag } from "next/cache";
import { paperPublicUrl } from "@/lib/papers";
import { createPublicClient } from "@/lib/supabase/public";
import type { Member, Publication, PublicationFilters, Topic } from "@/lib/types";

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Supabase: ${result.error.message}`);
  return result.data as T;
}

export async function getMembers(): Promise<Member[]> {
  "use cache";
  cacheTag("members");
  const rows = unwrap(
    await createPublicClient()
      .from("members")
      .select("id, name, title, role, bio, expertise, email, avatar_url")
      .order("sort_order"),
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    title: r.title,
    role: r.role,
    bio: r.bio,
    expertise: r.expertise,
    email: r.email ?? undefined,
    avatarUrl: r.avatar_url ?? undefined,
  }));
}

export async function getTopics(): Promise<Topic[]> {
  "use cache";
  cacheTag("topics");
  const rows = unwrap(
    await createPublicClient()
      .from("topics_with_leads")
      .select("id, slug, name, description, lead_member_ids")
      .order("sort_order"),
  );
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    leadMemberIds: r.lead_member_ids,
  }));
}

/** Toàn bộ công trình, mới nhất trước. Dữ liệu còn nhỏ nên lọc/tìm làm ở phía server Next. */
async function getAllPublications(): Promise<Publication[]> {
  "use cache";
  cacheTag("publications");
  const rows = unwrap(
    await createPublicClient()
      .from("publications_with_topics")
      .select("id, title, authors, year, venue, type, abstract, doi, url, file_path, topic_slugs")
      .order("year", { ascending: false })
      .order("created_at", { ascending: false }),
  );
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    authors: r.authors,
    year: r.year,
    venue: r.venue,
    type: r.type,
    abstract: r.abstract,
    doi: r.doi ?? undefined,
    // Chỉ giữ link http(s): chặn "javascript:" kể cả khi dữ liệu được nhập thẳng vào DB.
    url: typeof r.url === "string" && /^https?:\/\//i.test(r.url) ? r.url : undefined,
    fileUrl: r.file_path ? paperPublicUrl(r.file_path) : undefined,
    topicSlugs: r.topic_slugs,
  }));
}

/** Số công trình theo từng chủ đề, key là slug. */
export async function getPublicationCountsByTopic(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const p of await getAllPublications()) {
    for (const slug of p.topicSlugs) counts[slug] = (counts[slug] ?? 0) + 1;
  }
  return counts;
}

export async function getPublicationYears(): Promise<number[]> {
  const years = (await getAllPublications()).map((p) => p.year);
  return [...new Set(years)].sort((a, b) => b - a);
}

export async function getStats() {
  const [members, topics, publications] = await Promise.all([
    getMembers(),
    getTopics(),
    getAllPublications(),
  ]);
  return {
    members: members.length,
    topics: topics.length,
    publications: publications.length,
  };
}

/** Bỏ dấu tiếng Việt + chữ thường để tìm "xu ly" vẫn khớp "Xử lý". */
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

export async function searchPublications(
  filters: PublicationFilters,
): Promise<Publication[]> {
  const terms = normalize(filters.q ?? "").split(/\s+/).filter(Boolean);

  return (await getAllPublications()).filter((p) => {
    if (filters.topic && !p.topicSlugs.includes(filters.topic)) return false;
    if (filters.year && p.year !== filters.year) return false;
    if (filters.type && p.type !== filters.type) return false;
    if (terms.length === 0) return true;
    const haystack = normalize([p.title, p.abstract, p.venue, ...p.authors].join(" "));
    return terms.every((t) => haystack.includes(t));
  });
}
