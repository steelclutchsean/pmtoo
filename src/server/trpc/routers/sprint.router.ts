import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { SprintStatus, StatusCategory } from "@/generated/prisma/client";
import { createTRPCRouter, workspaceProcedure } from "../init";
import { createSprintSchema } from "@/lib/validators";

export const sprintRouter = createTRPCRouter({
  create: workspaceProcedure
    .input(
      createSprintSchema.extend({
        workspaceSlug: z.string(),
        projectKey: z.string(),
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

      return ctx.db.sprint.create({
        data: {
          name: input.name,
          description: input.description,
          startDate: input.startDate,
          endDate: input.endDate,
          projectId: project.id,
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

      const sprints = await ctx.db.sprint.findMany({
        where: { projectId: project.id },
        include: {
          _count: { select: { issues: true } },
          issues: {
            select: { status: { select: { category: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return sprints.map((sprint) => {
        const total = sprint.issues.length;
        const completed = sprint.issues.filter(
          (i) => i.status.category === StatusCategory.COMPLETED
        ).length;
        const inProgress = sprint.issues.filter(
          (i) => i.status.category === StatusCategory.STARTED
        ).length;

        return {
          ...sprint,
          issues: undefined,
          progress: {
            total,
            completed,
            inProgress,
            percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
          },
        };
      });
    }),

  getById: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        sprintId: z.string().cuid(),
      })
    )
    .query(async ({ ctx, input }) => {
      const sprint = await ctx.db.sprint.findUnique({
        where: { id: input.sprintId },
        include: {
          project: { select: { key: true, id: true, name: true } },
          issues: {
            include: {
              status: true,
              assignee: { select: { id: true, name: true, image: true } },
              labels: { include: { label: true } },
              project: { select: { key: true } },
            },
            orderBy: { sortOrder: "asc" },
          },
        },
      });

      if (!sprint) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      return sprint;
    }),

  update: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        sprintId: z.string().cuid(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(1000).optional().nullable(),
        startDate: z.coerce.date().optional().nullable(),
        endDate: z.coerce.date().optional().nullable(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { workspaceSlug, sprintId, ...data } = input;
      return ctx.db.sprint.update({ where: { id: sprintId }, data });
    }),

  start: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        sprintId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.sprint.update({
        where: { id: input.sprintId },
        data: {
          status: SprintStatus.ACTIVE,
          startDate: new Date(),
        },
      });
    }),

  complete: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        sprintId: z.string().cuid(),
        moveToSprintId: z.string().cuid().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const sprint = await ctx.db.sprint.update({
        where: { id: input.sprintId },
        data: { status: SprintStatus.COMPLETED },
      });

      if (input.moveToSprintId) {
        await ctx.db.issue.updateMany({
          where: {
            sprintId: input.sprintId,
            status: {
              category: {
                notIn: [StatusCategory.COMPLETED, StatusCategory.CANCELLED],
              },
            },
          },
          data: { sprintId: input.moveToSprintId },
        });
      } else {
        await ctx.db.issue.updateMany({
          where: {
            sprintId: input.sprintId,
            status: {
              category: {
                notIn: [StatusCategory.COMPLETED, StatusCategory.CANCELLED],
              },
            },
          },
          data: { sprintId: null },
        });
      }

      return sprint;
    }),

  addIssues: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        sprintId: z.string().cuid(),
        issueIds: z.array(z.string().cuid()),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.issue.updateMany({
        where: { id: { in: input.issueIds } },
        data: { sprintId: input.sprintId },
      });
      return { success: true };
    }),

  removeIssues: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        sprintId: z.string().cuid(),
        issueIds: z.array(z.string().cuid()),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.issue.updateMany({
        where: {
          id: { in: input.issueIds },
          sprintId: input.sprintId,
        },
        data: { sprintId: null },
      });
      return { success: true };
    }),
});
