import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchForm } from "@/components/site/search-form";
import { PublicationResults } from "@/components/site/publication-results";
import { getPublicationYears, getTopics } from "@/lib/data";

export const metadata: Metadata = {
  title: "Công trình nghiên cứu",
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function PublicationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [topics, years] = await Promise.all([getTopics(), getPublicationYears()]);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Công trình nghiên cứu</h1>
        <p className="text-muted-foreground">
          Tìm theo tên bài, tác giả, nơi công bố hoặc nội dung tóm tắt.
        </p>
      </header>

      {/* searchParams chỉ có khi có request, nên phần đọc nó nằm trong Suspense */}
      <Suspense fallback={<SearchForm topics={topics} years={years} />}>
        <SearchFormWithParams searchParams={searchParams} topics={topics} years={years} />
      </Suspense>

      <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải…</p>}>
        <PublicationResults searchParams={searchParams} topics={topics} />
      </Suspense>
    </div>
  );
}

async function SearchFormWithParams({
  searchParams,
  ...props
}: { searchParams: SearchParams } & React.ComponentProps<typeof SearchForm>) {
  const params = await searchParams;
  const get = (k: string) => (typeof params[k] === "string" ? params[k] : undefined);
  return (
    <SearchForm
      {...props}
      defaults={{ q: get("q"), topic: get("topic"), year: get("year"), type: get("type") }}
    />
  );
}
