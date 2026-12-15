import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PUBLICATION_TYPE_LABELS, type Topic } from "@/lib/types";

type Defaults = { q?: string; topic?: string; year?: string; type?: string };

const selectClass =
  "h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function SearchForm({
  topics,
  years,
  defaults = {},
}: {
  topics: Topic[];
  years: number[];
  defaults?: Defaults;
}) {
  return (
    // key: dựng lại form khi URL đổi để các ô hiển thị đúng bộ lọc hiện tại
    <Form key={JSON.stringify(defaults)} action="/publications" className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input
          name="q"
          type="search"
          defaultValue={defaults.q}
          placeholder="Ví dụ: ngôn ngữ, Nguyễn Văn An, X-quang…"
          aria-label="Từ khoá"
        />
        <Button type="submit">
          <Search /> Tìm
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select name="topic" defaultValue={defaults.topic ?? ""} className={selectClass} aria-label="Chủ đề">
          <option value="">Tất cả chủ đề</option>
          {topics.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
        <select name="year" defaultValue={defaults.year ?? ""} className={selectClass} aria-label="Năm">
          <option value="">Tất cả các năm</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select name="type" defaultValue={defaults.type ?? ""} className={selectClass} aria-label="Loại">
          <option value="">Tất cả các loại</option>
          {Object.entries(PUBLICATION_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Link
          href="/publications"
          className="px-2 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Xoá bộ lọc
        </Link>
      </div>
    </Form>
  );
}
