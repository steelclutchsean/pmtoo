import { redirect } from "next/navigation";

export default function ProjectPage({
  params,
}: {
  params: { workspaceSlug: string; projectKey: string };
}) {
  redirect(`/${params.workspaceSlug}/${params.projectKey}/issues`);
}
