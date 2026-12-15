import { Badge } from "@/components/ui/badge";
import type { Member } from "@/lib/types";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0][0]).toUpperCase();
}

export function MemberCard({ member }: { member: Member }) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border p-5">
      <div className="flex items-center gap-3">
        {member.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.avatarUrl}
            alt={member.name}
            className="h-12 w-12 rounded-full object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-sm font-semibold"
          >
            {initials(member.name)}
          </div>
        )}
        <div>
          <h3 className="font-medium leading-tight">
            {member.title} {member.name}
          </h3>
          <p className="text-sm text-muted-foreground">{member.role}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{member.bio}</p>
      <div className="mt-auto flex flex-wrap gap-1.5">
        {member.expertise.map((e) => (
          <Badge key={e} variant="secondary" className="font-normal">
            {e}
          </Badge>
        ))}
      </div>
      {member.email && (
        <a href={`mailto:${member.email}`} className="text-sm underline-offset-4 hover:underline">
          {member.email}
        </a>
      )}
    </article>
  );
}
