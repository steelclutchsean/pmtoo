import { z } from "zod";
import { createTRPCRouter, workspaceProcedure } from "../init";

export const searchRouter = createTRPCRouter({
  global: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        query: z.string().min(1).max(200),
        limit: z.number().min(1).max(50).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const projects = await ctx.db.project.findMany({
        where: { workspaceId: ctx.workspace.id },
        select: { id: true, key: true, name: true },
      });

      const projectIds = projects.map((p) => p.id);

      const issues = await ctx.db.issue.findMany({
        where: {
          projectId: { in: projectIds },
          OR: [
            { title: { contains: input.query, mode: "insensitive" } },
            { description: { contains: input.query, mode: "insensitive" } },
            ...(isNaN(Number(input.query))
              ? []
              : [{ number: Number(input.query) }]),
          ],
        },
        take: input.limit,
        orderBy: { updatedAt: "desc" },
        include: {
          status: true,
          assignee: { select: { id: true, name: true, image: true } },
          project: { select: { key: true, name: true } },
        },
      });

      return { issues, projects };
    }),

  quickSearch: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        query: z.string().min(1).max(200),
        projectKey: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const projectFilter = input.projectKey
        ? {
            project: {
              key: input.projectKey,
              workspaceId: ctx.workspace.id,
            },
          }
        : {
            project: { workspaceId: ctx.workspace.id },
          };

      const issues = await ctx.db.issue.findMany({
        where: {
          ...projectFilter,
          OR: [
            { title: { contains: input.query, mode: "insensitive" } },
            ...(isNaN(Number(input.query))
              ? []
              : [{ number: Number(input.query) }]),
          ],
        },
        take: 10,
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          number: true,
          title: true,
          status: { select: { name: true, color: true } },
          project: { select: { key: true } },
        },
      });

      return issues;
    }),
});
