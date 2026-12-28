"use client";

import { createPaperUpload } from "@/app/admin/actions";
import { MAX_PAPER_BYTES, MAX_PAPER_LABEL, PAPERS_BUCKET } from "@/lib/papers";
import { createClient } from "@/lib/supabase/client";

export type UploadResult = { ok: true; path: string } | { ok: false; error: string };

/** Upload PDF thẳng từ trình duyệt lên Supabase Storage qua link ký sẵn do server cấp. */
export async function uploadPaper(file: File): Promise<UploadResult> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return { ok: false, error: "Chỉ nhận file PDF." };
  if (file.size > MAX_PAPER_BYTES) return { ok: false, error: `File phải nhỏ hơn ${MAX_PAPER_LABEL}.` };

  const ticket = await createPaperUpload(file.size, "application/pdf");
  if (!ticket.ok) return ticket;

  const { error } = await createClient()
    .storage.from(PAPERS_BUCKET)
    .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: "application/pdf" });
  if (error) return { ok: false, error: `Upload thất bại: ${error.message}` };

  return { ok: true, path: ticket.path };
}
