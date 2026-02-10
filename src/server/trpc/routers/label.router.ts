import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, workspaceProcedure } from "../init";
import { createLabelSchema } from "@/lib/validators";

export const labelRouter = createTRPCRouter({
  create: workspaceProcedure
    .input(
      createLabelSchema.extend({
        workspaceSlug: z.string(),
        projectKey: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      let projectId: string | undefined;

      if (input.projectKey) {
        const project = await ctx.db.project.findUnique({
          where: {
            workspaceId_key: {
              workspaceId: ctx.workspace.id,
              key: input.projectKey,
            },
          },
        });
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        projectId = project.id;
      }

      return ctx.db.label.create({
        data: {
          name: input.name,
          color: input.color,
          workspaceId: projectId ? undefined : ctx.workspace.id,
          projectId,
        },
      });
    }),

  list: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        projectKey: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where: { workspaceId?: string; projectId?: string } = {};

      if (input.projectKey) {
        const project = await ctx.db.project.findUnique({
          where: {
            workspaceId_key: {
              workspaceId: ctx.workspace.id,
              key: input.projectKey,
            },
          },
        });
        if (project) where.projectId = project.id;
      }

      const labels = await ctx.db.label.findMany({
        where: {
          OR: [
            { workspaceId: ctx.workspace.id },
            ...(where.projectId ? [{ projectId: where.projectId }] : []),
          ],
        },
        orderBy: { name: "asc" },
      });

      return labels;
    }),

  update: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        labelId: z.string().cuid(),
        name: z.string().min(1).max(50).optional(),
        color: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { workspaceSlug, labelId, ...data } = input;
      return ctx.db.label.update({ where: { id: labelId }, data });
    }),

  delete: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        labelId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.label.delete({ where: { id: input.labelId } });
      return { success: true };
    }),
});
