"use server";

import { updateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { PUBLICATION_TYPE_LABELS, type PublicationType } from "@/lib/types";

export type ActionResult = { ok: true } | { ok: false; error: string };

/**
 * Điểm kiểm tra quyền duy nhất cho mọi thao tác ghi.
 * CHƯA CÓ ĐĂNG NHẬP: hiện cho phép tất cả. Khi làm auth, kiểm tra người dùng ở đây
 * và throw nếu không phải admin.
 */
async function assertCanWrite() {}

function toMessage(e: unknown) {
  return e instanceof Error ? e.message : "Đã có lỗi xảy ra.";
}

export async function addPublication(formData: FormData): Promise<ActionResult> {
  try {
    await assertCanWrite();

    const text = (k: string) => String(formData.get(k) ?? "").trim();
    const title = text("title");
    const venue = text("venue");
    const authors = text("authors").split(",").map((a) => a.trim()).filter(Boolean);
    const year = Number(text("year"));
    const type = text("type");
    const topicSlugs = formData.getAll("topics").map(String);

    if (!title) return { ok: false, error: "Chưa nhập tên công trình." };
    if (authors.length === 0) return { ok: false, error: "Chưa nhập tác giả." };
    if (!venue) return { ok: false, error: "Chưa nhập nơi công bố." };
    if (!Number.isInteger(year) || year < 1900 || year > 2100)
      return { ok: false, error: "Năm không hợp lệ." };
    if (!(type in PUBLICATION_TYPE_LABELS)) return { ok: false, error: "Loại không hợp lệ." };

    const supabase = createAdminClient();

    const { data: publication, error } = await supabase
      .from("publications")
      .insert({
        title,
        authors,
        year,
        venue,
        type: type as PublicationType,
        abstract: text("abstract"),
        doi: text("doi") || null,
        url: text("url") || null,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    if (topicSlugs.length > 0) {
      const { data: topics, error: topicError } = await supabase
        .from("topics")
        .select("id")
        .in("slug", topicSlugs);
      const { error: linkError } = topicError
        ? { error: topicError }
        : await supabase
            .from("publication_topics")
            .insert(topics.map((t) => ({ publication_id: publication.id, topic_id: t.id })));

      if (linkError) {
        // Không gắn được chủ đề thì huỷ luôn công trình vừa tạo để không bị dữ liệu dở dang.
        await supabase.from("publications").delete().eq("id", publication.id);
        throw new Error(linkError.message);
      }
    }

    updateTag("publications");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function deletePublication(id: string): Promise<ActionResult> {
  try {
    await assertCanWrite();

    // publication_topics tự xoá theo (on delete cascade)
    const { error } = await createAdminClient().from("publications").delete().eq("id", id);
    if (error) throw new Error(error.message);

    updateTag("publications");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
