import { ExternalLink, FileDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { searchPublications } from "@/lib/data";
import {
  PUBLICATION_TYPE_LABELS,
  type PublicationFilters,
  type PublicationType,
  type Topic,
} from "@/lib/types";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function parseFilters(params: Awaited<SearchParams>): PublicationFilters {
  const str = (k: string) => {
    const v = params[k];
    return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
  };
  const year = Number(str("year"));
  const type = str("type");
  return {
    q: str("q"),
    topic: str("topic"),
    year: Number.isInteger(year) && year > 0 ? year : undefined,
    type: type && type in PUBLICATION_TYPE_LABELS ? (type as PublicationType) : undefined,
  };
}

export async function PublicationResults({
  searchParams,
  topics,
}: {
  searchParams: SearchParams;
  topics: Topic[];
}) {
  const filters = parseFilters(await searchParams);
  const results = await searchPublications(filters);
  const topicName = new Map(topics.map((t) => [t.slug, t.name]));

  return (
    <section className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">Tìm thấy {results.length} công trình</p>

      {results.length === 0 ? (
        <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          Không có công trình nào khớp. Thử từ khoá khác hoặc bỏ bớt bộ lọc.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {results.map((p) => {
            const link = p.url ?? (p.doi ? `https://doi.org/${p.doi}` : undefined);
            return (
              <li key={p.id} className="flex flex-col gap-2 rounded-xl border p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{p.year}</span>
                  <span>·</span>
                  <span>{PUBLICATION_TYPE_LABELS[p.type]}</span>
                </div>
                <h2 className="font-semibold leading-snug">
                  {link ? (
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-start gap-1 underline-offset-4 hover:underline"
                    >
                      {p.title} <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0" />
                    </a>
                  ) : (
                    p.title
                  )}
                </h2>
                <p className="text-sm">{p.authors.join(", ")}</p>
                <p className="text-sm italic text-muted-foreground">{p.venue}</p>
                <p className="text-sm text-muted-foreground">{p.abstract}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {p.topicSlugs.map((slug) => (
                    <Badge key={slug} variant="outline" className="font-normal">
                      {topicName.get(slug) ?? slug}
                    </Badge>
                  ))}
                  {p.fileUrl && (
                    <a
                      href={p.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-auto inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-accent"
                    >
                      <FileDown className="h-3.5 w-3.5" /> Tải PDF
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
