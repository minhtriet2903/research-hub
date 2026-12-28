// Cấu hình file PDF đính kèm công trình. Dùng được cả ở server lẫn trình duyệt.
// Bucket được tạo trong supabase/migrations/20261227000000_publication_pdf.sql.

export const PAPERS_BUCKET = "papers";

/** Phải khớp file_size_limit của bucket trong migration. */
export const MAX_PAPER_BYTES = 20 * 1024 * 1024;
export const MAX_PAPER_LABEL = "20 MB";

/** Tên file do server đặt: <uuid>.pdf. Chặn mọi đường dẫn khác do client gửi lên. */
const PAPER_PATH_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;

export function isValidPaperPath(path: string) {
  return PAPER_PATH_RE.test(path);
}

export function paperPublicUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PAPERS_BUCKET}/${path}`;
}
