import { PublicationManager } from "@/components/admin/publication-manager";
import { getTopics, searchPublications } from "@/lib/data";

export default async function AdminPublicationsPage() {
  const [publications, topics] = await Promise.all([searchPublications({}), getTopics()]);

  return <PublicationManager publications={publications} topics={topics} />;
}
