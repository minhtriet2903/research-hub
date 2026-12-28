"use server";

// Server Actions ghi dữ liệu công trình. Mỗi action có thể bị gọi thẳng từ bên ngoài
// với tham số bất kỳ, nên: (1) kiểm tra quyền admin TRƯỚC mọi việc, kể cả việc dọn file;
// (2) coi mọi tham số là chưa tin được, kiểm tra kiểu, định dạng, độ dài.
// Không có câu SQL nào được ghép chuỗi: supabase-js gửi tham số tách riêng qua PostgREST.

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { isValidPaperPath, MAX_PAPER_BYTES, MAX_PAPER_LABEL, PAPERS_BUCKET } from "@/lib/papers";
import { createAdminClient } from "@/lib/supabase/admin";
import { PUBLICATION_TYPE_LABELS, type PublicationType } from "@/lib/types";

export type ActionResult = { ok: true } | { ok: false; error: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9-]{1,100}$/;
const DOI_RE = /^10\.\d{4,9}\/\S{1,190}$/;

const LIMITS = { title: 500, venue: 300, abstract: 5000, url: 500, author: 120, authors: 50, topics: 50 };

function toMessage(e: unknown) {
  return e instanceof Error ? e.message : "Đã có lỗi xảy ra.";
}

/** Đăng nhập admin chưa? Trả về thông báo lỗi, hoặc null nếu được phép. */
async function denied(): Promise<string | null> {
  try {
    await requireAdmin();
    return null;
  } catch (e) {
    return toMessage(e);
  }
}

/** Chỉ nhận link http(s); chặn "javascript:", "data:"... (XSS khi người xem bấm vào). */
function safeHttpUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Xoá file PDF; lỗi chỉ ghi log. CHỈ gọi sau khi đã qua denied(). */
async function removePaper(path: string | null | undefined) {
  if (!path || !isValidPaperPath(path)) return;
  const { error } = await createAdminClient().storage.from(PAPERS_BUCKET).remove([path]);
  if (error) console.error(`Không xoá được file ${path}: ${error.message}`);
}

// ---------- Upload PDF ----------
// File không đi qua Server Action (giới hạn 1 MB). Trình duyệt xin một link ký sẵn ở đây,
// upload thẳng lên Supabase Storage, rồi gửi `path` vào addPublication / attachPaper.

export type UploadTicket =
  | { ok: true; path: string; token: string }
  | { ok: false; error: string };

export async function createPaperUpload(size: unknown, contentType: unknown): Promise<UploadTicket> {
  const deny = await denied();
  if (deny) return { ok: false, error: deny };
  if (contentType !== "application/pdf") return { ok: false, error: "Chỉ nhận file PDF." };
  if (typeof size !== "number" || !(size > 0) || size > MAX_PAPER_BYTES)
    return { ok: false, error: `File phải nhỏ hơn ${MAX_PAPER_LABEL}.` };

  try {
    // Tên file do server đặt, client không chọn được đường dẫn.
    const path = `${crypto.randomUUID()}.pdf`;
    const { data, error } = await createAdminClient()
      .storage.from(PAPERS_BUCKET)
      .createSignedUploadUrl(path);
    if (error) throw new Error(error.message);
    return { ok: true, path: data.path, token: data.token };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

// ---------- Công trình ----------

export async function addPublication(formData: FormData): Promise<ActionResult> {
  const deny = await denied();
  if (deny) return { ok: false, error: deny }; // không dọn file: người gọi chưa có quyền

  const rawPath = formData.get("file_path");
  const filePath = typeof rawPath === "string" && rawPath !== "" ? rawPath : null;
  if (filePath && !isValidPaperPath(filePath)) return { ok: false, error: "File không hợp lệ." };

  const result = await insertPublication(formData, filePath);
  // Thêm không thành công thì xoá file vừa upload để không còn file mồ côi.
  if (!result.ok) await removePaper(filePath);
  return result;
}

async function insertPublication(formData: FormData, filePath: string | null): Promise<ActionResult> {
  const text = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v.trim() : "";
  };

  const title = text("title");
  const venue = text("venue");
  const abstract = text("abstract");
  const authors = text("authors").split(",").map((a) => a.trim()).filter(Boolean);
  const year = Number(text("year"));
  const type = text("type");
  const doi = text("doi");
  const rawUrl = text("url");
  const topicSlugs = formData.getAll("topics").filter((v): v is string => typeof v === "string");

  if (!title) return { ok: false, error: "Chưa nhập tên công trình." };
  if (title.length > LIMITS.title) return { ok: false, error: `Tên tối đa ${LIMITS.title} ký tự.` };
  if (authors.length === 0) return { ok: false, error: "Chưa nhập tác giả." };
  if (authors.length > LIMITS.authors || authors.some((a) => a.length > LIMITS.author))
    return { ok: false, error: `Tối đa ${LIMITS.authors} tác giả, mỗi tên tối đa ${LIMITS.author} ký tự.` };
  if (!venue) return { ok: false, error: "Chưa nhập nơi công bố." };
  if (venue.length > LIMITS.venue) return { ok: false, error: `Nơi công bố tối đa ${LIMITS.venue} ký tự.` };
  if (abstract.length > LIMITS.abstract)
    return { ok: false, error: `Tóm tắt tối đa ${LIMITS.abstract} ký tự.` };
  if (!Number.isInteger(year) || year < 1900 || year > 2100)
    return { ok: false, error: "Năm không hợp lệ." };
  if (!Object.hasOwn(PUBLICATION_TYPE_LABELS, type)) return { ok: false, error: "Loại không hợp lệ." };
  if (doi && !DOI_RE.test(doi)) return { ok: false, error: "DOI không hợp lệ (dạng 10.xxxx/...)." };
  const url = rawUrl ? safeHttpUrl(rawUrl) : null;
  if (rawUrl && (!url || url.length > LIMITS.url))
    return { ok: false, error: "Đường dẫn phải bắt đầu bằng http:// hoặc https://." };
  if (topicSlugs.length > LIMITS.topics || topicSlugs.some((s) => !SLUG_RE.test(s)))
    return { ok: false, error: "Chủ đề không hợp lệ." };

  try {
    const supabase = createAdminClient();

    const { data: publication, error } = await supabase
      .from("publications")
      .insert({
        title,
        authors,
        year,
        venue,
        type: type as PublicationType,
        abstract,
        doi: doi || null,
        url,
        file_path: filePath,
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

/** Gắn (hoặc thay) file PDF cho công trình đã có. File cũ bị xoá. */
export async function attachPaper(id: unknown, filePath: unknown): Promise<ActionResult> {
  const deny = await denied();
  if (deny) return { ok: false, error: deny };
  if (typeof id !== "string" || !UUID_RE.test(id)) return { ok: false, error: "Công trình không hợp lệ." };
  if (typeof filePath !== "string" || !isValidPaperPath(filePath))
    return { ok: false, error: "File không hợp lệ." };

  try {
    const supabase = createAdminClient();
    const { data: current, error: readError } = await supabase
      .from("publications")
      .select("file_path")
      .eq("id", id)
      .single();
    if (readError) throw new Error(readError.message);

    const { error } = await supabase.from("publications").update({ file_path: filePath }).eq("id", id);
    if (error) throw new Error(error.message);

    if (current.file_path !== filePath) await removePaper(current.file_path);
    updateTag("publications");
    return { ok: true };
  } catch (e) {
    await removePaper(filePath);
    return { ok: false, error: toMessage(e) };
  }
}

export async function deletePublication(id: unknown): Promise<ActionResult> {
  const deny = await denied();
  if (deny) return { ok: false, error: deny };
  if (typeof id !== "string" || !UUID_RE.test(id)) return { ok: false, error: "Công trình không hợp lệ." };

  try {
    // publication_topics tự xoá theo (on delete cascade); file PDF xoá sau khi xoá dòng.
    const { data, error } = await createAdminClient()
      .from("publications")
      .delete()
      .eq("id", id)
      .select("file_path");
    if (error) throw new Error(error.message);

    await removePaper(data[0]?.file_path);
    updateTag("publications");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
