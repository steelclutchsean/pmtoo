import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { ViewType } from "@/generated/prisma/client";
import { createTRPCRouter, workspaceProcedure } from "../init";

export const viewRouter = createTRPCRouter({
  create: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        projectKey: z.string(),
        name: z.string().min(1).max(100),
        description: z.string().max(500).optional(),
        filters: z.record(z.string(), z.unknown()),
        sorting: z.record(z.string(), z.unknown()).optional(),
        grouping: z.string().optional(),
        viewType: z.nativeEnum(ViewType).default(ViewType.LIST),
        isShared: z.boolean().default(false),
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

      return ctx.db.savedView.create({
        data: {
          name: input.name,
          description: input.description,
          filters: input.filters as object,
          sorting: input.sorting as object | undefined,
          grouping: input.grouping,
          viewType: input.viewType,
          isShared: input.isShared,
          projectId: project.id,
          creatorId: ctx.userId,
        },
      });
    }),

  list: workspaceProcedure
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
      });

      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      return ctx.db.savedView.findMany({
        where: {
          projectId: project.id,
          OR: [{ creatorId: ctx.userId }, { isShared: true }],
        },
        include: {
          creator: { select: { id: true, name: true, image: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }),

  getById: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        viewId: z.string().cuid(),
      })
    )
    .query(async ({ ctx, input }) => {
      const view = await ctx.db.savedView.findUnique({
        where: { id: input.viewId },
        include: {
          creator: { select: { id: true, name: true, image: true } },
        },
      });

      if (!view) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      return view;
    }),

  update: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        viewId: z.string().cuid(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(500).optional().nullable(),
        filters: z.record(z.string(), z.unknown()).optional(),
        sorting: z.record(z.string(), z.unknown()).optional(),
        grouping: z.string().optional().nullable(),
        viewType: z.nativeEnum(ViewType).optional(),
        isShared: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { workspaceSlug, viewId, filters, sorting, ...rest } = input;
      return ctx.db.savedView.update({
        where: { id: viewId },
        data: {
          ...rest,
          ...(filters !== undefined && { filters: filters as object }),
          ...(sorting !== undefined && { sorting: sorting as object }),
        },
      });
    }),

  delete: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        viewId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.savedView.delete({ where: { id: input.viewId } });
      return { success: true };
    }),
});
