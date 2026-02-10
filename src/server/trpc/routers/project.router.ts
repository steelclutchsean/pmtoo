import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { MemberRole } from "@/generated/prisma/client";
import { createTRPCRouter, workspaceProcedure } from "../init";
import { createProjectSchema } from "@/lib/validators";
import { DEFAULT_STATUSES } from "@/lib/constants";

export const projectRouter = createTRPCRouter({
  create: workspaceProcedure
    .input(
      createProjectSchema.extend({ workspaceSlug: z.string() })
    )
    .mutation(async ({ ctx, input }) => {
      if (
        ctx.membership.role !== MemberRole.ADMIN &&
        ctx.membership.role !== MemberRole.MEMBER
      ) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const existing = await ctx.db.project.findUnique({
        where: {
          workspaceId_key: {
            workspaceId: ctx.workspace.id,
            key: input.key,
          },
        },
      });

      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Project key already exists in this workspace",
        });
      }

      const project = await ctx.db.project.create({
        data: {
          name: input.name,
          key: input.key,
          description: input.description,
          icon: input.icon,
          color: input.color,
          workspaceId: ctx.workspace.id,
          statuses: {
            createMany: {
              data: DEFAULT_STATUSES.map((s) => ({
                name: s.name,
                category: s.category,
                color: s.color,
                position: s.position,
              })),
            },
          },
          members: {
            create: {
              userId: ctx.userId,
              role: MemberRole.ADMIN,
            },
          },
        },
        include: {
          statuses: { orderBy: { position: "asc" } },
        },
      });

      return project;
    }),

  list: workspaceProcedure
    .input(z.object({ workspaceSlug: z.string() }))
    .query(async ({ ctx }) => {
      return ctx.db.project.findMany({
        where: { workspaceId: ctx.workspace.id },
        include: {
          _count: { select: { issues: true, members: true } },
          statuses: { orderBy: { position: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      });
    }),

  getByKey: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        projectKey: z.string(),
      })
    )
    .query(async ({ ctx, input }) => {
      const project = await ctx.db.project.findUnique({
        where: {
          workspaceId_key: {
            workspaceId: ctx.workspace.id,
            key: input.projectKey,
          },
        },
        include: {
          statuses: { orderBy: { position: "asc" } },
          _count: { select: { issues: true, members: true, sprints: true } },
        },
      });

      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }

      return project;
    }),

  update: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        projectKey: z.string(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(1000).optional().nullable(),
        icon: z.string().optional(),
        color: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const project = await ctx.db.project.findUnique({
        where: {
          workspaceId_key: {
            workspaceId: ctx.workspace.id,
            key: input.projectKey,
          },
        },
      });

      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      return ctx.db.project.update({
        where: { id: project.id },
        data: {
          ...(input.name && { name: input.name }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.icon && { icon: input.icon }),
          ...(input.color && { color: input.color }),
        },
      });
    }),

  delete: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        projectKey: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.membership.role !== MemberRole.ADMIN) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const project = await ctx.db.project.findUnique({
        where: {
          workspaceId_key: {
            workspaceId: ctx.workspace.id,
            key: input.projectKey,
          },
        },
      });

      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      await ctx.db.project.delete({ where: { id: project.id } });
      return { success: true };
    }),
});
