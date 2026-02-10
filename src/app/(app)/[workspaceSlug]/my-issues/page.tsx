"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/trpc/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PRIORITY_CONFIG } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { Priority } from "@/generated/prisma/enums";

function ProjectIssues({
  workspaceSlug,
  projectKey,
  userId,
}: {
  workspaceSlug: string;
  projectKey: string;
  userId: string;
}) {
  const { data, isLoading } = trpc.issue.list.useQuery({
    workspaceSlug,
    projectKey,
    assigneeIds: [userId],
    limit: 50,
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (!data?.issues.length) return null;

  return (
    <>
      {data.issues.map((issue) => (
        <Link
          key={issue.id}
          href={`/${workspaceSlug}/${issue.project.key}/issues/${issue.number}`}
          className="flex items-center gap-3 rounded-md border border-border px-4 py-3 transition-colors hover:bg-accent/50"
        >
          <span className="min-w-[80px] text-xs font-medium text-muted-foreground">
            {issue.project.key}-{issue.number}
          </span>
          <div
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: issue.status.color }}
            title={issue.status.name}
          />
          <span className="flex-1 truncate text-sm">{issue.title}</span>
          <Badge variant="secondary" className="text-xs">
            {PRIORITY_CONFIG[issue.priority as Priority]?.label ?? "None"}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {issue.project.key}
          </Badge>
        </Link>
      ))}
    </>
  );
}

export default function MyIssuesPage() {
  const params = useParams<{ workspaceSlug: string }>();
  const slug = params.workspaceSlug;
  const { user, isLoading: userLoading } = useCurrentUser();

  const { data: projects, isLoading: projectsLoading } =
    trpc.project.list.useQuery({ workspaceSlug: slug });

  const isLoading = userLoading || projectsLoading;

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!user?.id) {
    return (
      <div className="flex items-center justify-center p-12">
        <p className="text-sm text-muted-foreground">Unable to load user.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">My Issues</h1>

      {!projects || projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
          <h3 className="text-lg font-semibold">No projects found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a project first to start tracking issues.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {projects.map((project) => (
            <ProjectIssues
              key={project.id}
              workspaceSlug={slug}
              projectKey={project.key}
              userId={user!.id!}
            />
          ))}
        </div>
      )}
    </div>
  );
}
