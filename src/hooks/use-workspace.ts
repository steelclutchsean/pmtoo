"use client";

import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";

export function useWorkspace() {
  const params = useParams<{ workspaceSlug: string }>();
  const slug = params?.workspaceSlug;

  const { data, isLoading, error } = trpc.workspace.getBySlug.useQuery(
    { workspaceSlug: slug! },
    { enabled: !!slug }
  );

  return { workspace: data, isLoading, error, slug: slug ?? "" };
}
