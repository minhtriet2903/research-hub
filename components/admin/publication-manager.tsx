"use client";

// DEMO: thêm/xoá chỉ thay đổi state trên trình duyệt, tải lại trang là mất.
// Khi có Supabase: chuyển handleAdd/handleDelete thành Server Actions ghi vào bảng publications.
import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  PUBLICATION_TYPE_LABELS,
  type Publication,
  type PublicationType,
  type Topic,
} from "@/lib/types";

const fieldClass =
  "flex w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function PublicationManager({
  initialPublications,
  topics,
}: {
  initialPublications: Publication[];
  topics: Topic[];
}) {
  const [publications, setPublications] = useState(initialPublications);
  const [showForm, setShowForm] = useState(false);
  const topicName = new Map(topics.map((t) => [t.slug, t.name]));

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? "").trim();

    const publication: Publication = {
      id: crypto.randomUUID(),
      title: text("title"),
      authors: text("authors").split(",").map((a) => a.trim()).filter(Boolean),
      year: Number(text("year")),
      venue: text("venue"),
      type: text("type") as PublicationType,
      topicSlugs: data.getAll("topics").map(String),
      abstract: text("abstract"),
    };

    setPublications((prev) => [publication, ...prev]);
    setShowForm(false);
  }

  function handleDelete(p: Publication) {
    if (!confirm(`Xoá công trình "${p.title}"?`)) return;
    setPublications((prev) => prev.filter((x) => x.id !== p.id));
  }

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Công trình nghiên cứu</h1>
          <p className="text-sm text-muted-foreground">
            {publications.length} công trình · Bản demo, thay đổi sẽ mất khi tải lại trang.
          </p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)}>
            <Plus /> Thêm công trình
          </Button>
        )}
      </header>

      {showForm && (
        <form onSubmit={handleAdd} className="flex flex-col gap-4 rounded-xl border p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Thêm công trình mới</h2>
            <Button type="button" variant="ghost" size="icon" onClick={() => setShowForm(false)} aria-label="Đóng">
              <X />
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
            <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
              <legend className="mb-1.5 text-sm font-medium">Chủ đề</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {topics.map((t) => (
                  <label key={t.slug} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="topics" value={t.slug} className="h-4 w-4" />
                    {t.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="abstract">Tóm tắt</Label>
              <textarea id="abstract" name="abstract" rows={3} className={`${fieldClass} py-2`} />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Huỷ
            </Button>
            <Button type="submit">Lưu</Button>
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
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {publications.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  Chưa có công trình nào.
                </td>
              </tr>
            )}
            {publications.map((p) => (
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
                <td className="px-4 py-3 text-right">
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
