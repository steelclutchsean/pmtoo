"use client";

import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";

export function useProject() {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const slug = params?.workspaceSlug;
  const key = params?.projectKey;

  const { data, isLoading, error } = trpc.project.getByKey.useQuery(
    { workspaceSlug: slug!, projectKey: key! },
    { enabled: !!slug && !!key }
  );

  return { project: data, isLoading, error, projectKey: key ?? "" };
}
