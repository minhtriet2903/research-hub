"use client";

// Thêm/xoá gọi Server Actions (app/admin/actions.ts) ghi thẳng vào Supabase.
// Sau khi ghi, server gửi lại danh sách mới qua props `publications`.
import { useOptimistic, useState, useTransition } from "react";
import { FileText, Loader2, Plus, Trash2, X } from "lucide-react";
import { addPublication, deletePublication } from "@/app/admin/actions";
import { MAX_PAPER_LABEL } from "@/lib/papers";
import { AttachPaperButton } from "./attach-paper-button";
import { uploadPaper } from "./upload-paper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PUBLICATION_TYPE_LABELS, type Publication, type Topic } from "@/lib/types";

const fieldClass =
  "flex w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function PublicationManager({
  publications,
  topics,
}: {
  publications: Publication[];
  topics: Topic[];
}) {
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const [savingStep, setSavingStep] = useState("");
  const [, startDeleting] = useTransition();
  // Ẩn ngay dòng đang xoá, không chờ server trả về
  const [visible, removeOptimistic] = useOptimistic(publications, (list, id: string) =>
    list.filter((p) => p.id !== id),
  );
  const topicName = new Map(topics.map((t) => [t.slug, t.name]));

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    // File không gửi qua Server Action: upload thẳng lên Storage, chỉ gửi đường dẫn.
    const file = formData.get("file");
    formData.delete("file");
    setError(null);
    startSaving(async () => {
      if (file instanceof File && file.size > 0) {
        setSavingStep("Đang tải file…");
        const upload = await uploadPaper(file);
        if (!upload.ok) return setError(upload.error);
        formData.set("file_path", upload.path);
      }
      setSavingStep("Đang lưu…");
      const result = await addPublication(formData);
      if (result.ok) setShowForm(false);
      else setError(result.error);
    });
  }

  function handleDelete(p: Publication) {
    if (!confirm(`Xoá công trình "${p.title}"?`)) return;
    setError(null);
    startDeleting(async () => {
      removeOptimistic(p.id);
      const result = await deletePublication(p.id);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Công trình nghiên cứu</h1>
          <p className="text-sm text-muted-foreground">{visible.length} công trình</p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)}>
            <Plus /> Thêm công trình
          </Button>
        )}
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <button onClick={() => setError(null)} aria-label="Đóng thông báo">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAdd} className="flex flex-col gap-4 rounded-xl border p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Thêm công trình mới</h2>
            <Button type="button" variant="ghost" size="icon" onClick={() => setShowForm(false)} aria-label="Đóng">
              <X />
            </Button>
          </div>

          <fieldset disabled={isSaving} className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="title">Tên công trình *</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="authors">Tác giả * (cách nhau bằng dấu phẩy)</Label>
              <Input id="authors" name="authors" required placeholder="Nguyễn Văn A, Trần Thị B" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="year">Năm *</Label>
              <Input
                id="year"
                name="year"
                type="number"
                required
                min={1900}
                max={2100}
                defaultValue={new Date().getFullYear()}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="type">Loại *</Label>
              <select id="type" name="type" required className={`${fieldClass} h-9`}>
                {Object.entries(PUBLICATION_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="venue">Nơi công bố *</Label>
              <Input id="venue" name="venue" required placeholder="Tên tạp chí / hội nghị / NXB" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="doi">DOI</Label>
              <Input id="doi" name="doi" placeholder="10.xxxx/xxxxx" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="url">Đường dẫn</Label>
              <Input id="url" name="url" type="url" placeholder="https://..." />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="file">File PDF (không bắt buộc, tối đa {MAX_PAPER_LABEL})</Label>
              <Input id="file" name="file" type="file" accept="application/pdf,.pdf" className="py-1.5" />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-medium">Chủ đề</span>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {topics.map((t) => (
                  <label key={t.slug} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="topics" value={t.slug} className="h-4 w-4" />
                    {t.name}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="abstract">Tóm tắt</Label>
              <textarea id="abstract" name="abstract" rows={3} className={`${fieldClass} py-2`} />
            </div>
          </fieldset>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={isSaving}>
              Huỷ
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="animate-spin" /> {savingStep}
                </>
              ) : (
                "Lưu"
              )}
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Tên công trình</th>
              <th className="px-4 py-3 font-medium">Năm</th>
              <th className="px-4 py-3 font-medium">Loại</th>
              <th className="px-4 py-3 font-medium">Chủ đề</th>
              <th className="px-4 py-3 font-medium">PDF</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {visible.length === 0 && (
              <tr>
                <td colSpan={6}className="px-4 py-10 text-center text-muted-foreground">
                  Chưa có công trình nào.
                </td>
              </tr>
            )}
            {visible.map((p) => (
              <tr key={p.id} className="align-top">
                <td className="px-4 py-3">
                  <div className="font-medium">{p.title}</div>
                  <div className="text-xs text-muted-foreground">{p.authors.join(", ")}</div>
                </td>
                <td className="px-4 py-3 tabular-nums">{p.year}</td>
                <td className="whitespace-nowrap px-4 py-3">{PUBLICATION_TYPE_LABELS[p.type]}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {p.topicSlugs.map((s) => topicName.get(s) ?? s).join(", ") || "—"}
                </td>
                <td className="px-4 py-3">
                  {p.fileUrl ? (
                    <a
                      href={p.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium underline-offset-4 hover:underline"
                    >
                      <FileText className="h-4 w-4" /> Xem
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <AttachPaperButton publicationId={p.id} hasFile={!!p.fileUrl} onError={setError} />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(p)}
                    aria-label={`Xoá ${p.title}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
