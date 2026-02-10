import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { ActivityType, Prisma } from "@/generated/prisma/client";
import { createTRPCRouter, workspaceProcedure } from "../init";
import {
  createIssueSchema,
  updateIssueSchema,
  issueFilterSchema,
} from "@/lib/validators";

export const issueRouter = createTRPCRouter({
  create: workspaceProcedure
    .input(
      createIssueSchema.extend({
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
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }

      const updated = await ctx.db.project.update({
        where: { id: project.id },
        data: { issueCounter: { increment: 1 } },
        select: { issueCounter: true },
      });

      const maxSortOrder = await ctx.db.issue.aggregate({
        where: { projectId: project.id, statusId: input.statusId },
        _max: { sortOrder: true },
      });

      const issue = await ctx.db.issue.create({
        data: {
          number: updated.issueCounter,
          title: input.title,
          description: input.description,
          priority: input.priority,
          statusId: input.statusId,
          projectId: project.id,
          creatorId: ctx.userId,
          assigneeId: input.assigneeId,
          sprintId: input.sprintId,
          parentId: input.parentId,
          dueDate: input.dueDate,
          storyPoints: input.storyPoints,
          sortOrder: (maxSortOrder._max.sortOrder ?? 0) + 1000,
          labels: input.labelIds.length
            ? {
                createMany: {
                  data: input.labelIds.map((labelId) => ({ labelId })),
                },
              }
            : undefined,
        },
        include: {
          status: true,
          assignee: { select: { id: true, name: true, image: true } },
          creator: { select: { id: true, name: true, image: true } },
          labels: { include: { label: true } },
          project: { select: { key: true } },
        },
      });

      await ctx.db.activity.create({
        data: {
          action: ActivityType.CREATED,
          issueId: issue.id,
          userId: ctx.userId,
        },
      });

      return issue;
    }),

  list: workspaceProcedure
    .input(
      issueFilterSchema.extend({
        workspaceSlug: z.string(),
        projectKey: z.string(),
        cursor: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
        sortBy: z
          .enum(["createdAt", "updatedAt", "priority", "sortOrder", "number"])
          .default("createdAt"),
        sortOrder: z.enum(["asc", "desc"]).default("desc"),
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

      const where: Prisma.IssueWhereInput = {
        projectId: project.id,
        ...(input.statuses?.length && {
          statusId: { in: input.statuses },
        }),
        ...(input.priorities?.length && {
          priority: { in: input.priorities },
        }),
        ...(input.assigneeIds?.length && {
          assigneeId: { in: input.assigneeIds },
        }),
        ...(input.sprintIds?.length && {
          sprintId: { in: input.sprintIds },
        }),
        ...(input.labelIds?.length && {
          labels: { some: { labelId: { in: input.labelIds } } },
        }),
        ...(input.search && {
          OR: [
            { title: { contains: input.search, mode: "insensitive" as Prisma.QueryMode } },
            {
              number: isNaN(Number(input.search))
                ? undefined
                : Number(input.search),
            },
          ].filter(Boolean),
        }),
        ...(input.parentId !== undefined && { parentId: input.parentId }),
      };

      const issues = await ctx.db.issue.findMany({
        where,
        take: input.limit + 1,
        ...(input.cursor && { cursor: { id: input.cursor }, skip: 1 }),
        orderBy: { [input.sortBy]: input.sortOrder },
        include: {
          status: true,
          assignee: { select: { id: true, name: true, image: true } },
          labels: { include: { label: true } },
          project: { select: { key: true } },
          _count: { select: { subIssues: true, comments: true } },
        },
      });

      let nextCursor: string | undefined;
      if (issues.length > input.limit) {
        const nextItem = issues.pop();
        nextCursor = nextItem!.id;
      }

      return { issues, nextCursor };
    }),

  listForBoard: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        projectKey: z.string(),
        sprintId: z.string().optional(),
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
        },
      });

      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const issues = await ctx.db.issue.findMany({
        where: {
          projectId: project.id,
          ...(input.sprintId && { sprintId: input.sprintId }),
        },
        orderBy: { sortOrder: "asc" },
        include: {
          status: true,
          assignee: { select: { id: true, name: true, image: true } },
          labels: { include: { label: true } },
          project: { select: { key: true } },
          _count: { select: { subIssues: true, comments: true } },
        },
      });

      const columns = project.statuses.map((status) => ({
        status,
        issues: issues.filter((i) => i.statusId === status.id),
      }));

      return { columns, project };
    }),

  getByKey: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        projectKey: z.string(),
        issueNumber: z.number(),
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

      const issue = await ctx.db.issue.findUnique({
        where: {
          projectId_number: {
            projectId: project.id,
            number: input.issueNumber,
          },
        },
        include: {
          status: true,
          project: { select: { key: true, id: true, name: true } },
          assignee: { select: { id: true, name: true, email: true, image: true } },
          creator: { select: { id: true, name: true, email: true, image: true } },
          labels: { include: { label: true } },
          sprint: true,
          parent: {
            select: {
              id: true,
              number: true,
              title: true,
              project: { select: { key: true } },
            },
          },
          _count: { select: { subIssues: true, comments: true } },
          subIssues: {
            include: {
              status: true,
              assignee: { select: { id: true, name: true, image: true } },
            },
            orderBy: { createdAt: "asc" },
          },
          outgoingRelations: {
            include: {
              target: {
                select: {
                  id: true,
                  number: true,
                  title: true,
                  status: true,
                  project: { select: { key: true } },
                },
              },
            },
          },
          incomingRelations: {
            include: {
              source: {
                select: {
                  id: true,
                  number: true,
                  title: true,
                  status: true,
                  project: { select: { key: true } },
                },
              },
            },
          },
        },
      });

      if (!issue) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Issue not found" });
      }

      return issue;
    }),

  update: workspaceProcedure
    .input(
      updateIssueSchema.extend({
        workspaceSlug: z.string(),
        issueId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { workspaceSlug, issueId, ...data } = input;

      const existing = await ctx.db.issue.findUnique({
        where: { id: issueId },
        include: { status: true, assignee: true, sprint: true },
      });

      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const activities: {
        action: ActivityType;
        field: string;
        oldValue: string | null;
        newValue: string | null;
      }[] = [];

      if (data.statusId && data.statusId !== existing.statusId) {
        const newStatus = await ctx.db.status.findUnique({
          where: { id: data.statusId },
        });
        activities.push({
          action: ActivityType.STATUS_CHANGED,
          field: "status",
          oldValue: existing.status.name,
          newValue: newStatus?.name ?? null,
        });
      }

      if (data.priority && data.priority !== existing.priority) {
        activities.push({
          action: ActivityType.PRIORITY_CHANGED,
          field: "priority",
          oldValue: existing.priority,
          newValue: data.priority,
        });
      }

      if (data.assigneeId !== undefined && data.assigneeId !== existing.assigneeId) {
        if (data.assigneeId) {
          const newAssignee = await ctx.db.user.findUnique({
            where: { id: data.assigneeId },
          });
          activities.push({
            action: ActivityType.ASSIGNED,
            field: "assignee",
            oldValue: existing.assignee?.name ?? null,
            newValue: newAssignee?.name ?? null,
          });
        } else {
          activities.push({
            action: ActivityType.UNASSIGNED,
            field: "assignee",
            oldValue: existing.assignee?.name ?? null,
            newValue: null,
          });
        }
      }

      if (data.sprintId !== undefined && data.sprintId !== existing.sprintId) {
        activities.push({
          action: ActivityType.SPRINT_CHANGED,
          field: "sprint",
          oldValue: existing.sprint?.name ?? null,
          newValue: data.sprintId ?? null,
        });
      }

      const issue = await ctx.db.issue.update({
        where: { id: issueId },
        data,
        include: {
          status: true,
          assignee: { select: { id: true, name: true, image: true } },
          labels: { include: { label: true } },
          project: { select: { key: true } },
        },
      });

      if (activities.length > 0) {
        await ctx.db.activity.createMany({
          data: activities.map((a) => ({
            ...a,
            issueId,
            userId: ctx.userId,
          })),
        });
      }

      return issue;
    }),

  updateSortOrder: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        issueId: z.string().cuid(),
        statusId: z.string().cuid(),
        sortOrder: z.number(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.issue.findUnique({
        where: { id: input.issueId },
        include: { status: true },
      });

      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const activities: {
        action: ActivityType;
        field: string;
        oldValue: string | null;
        newValue: string | null;
      }[] = [];

      if (input.statusId !== existing.statusId) {
        const newStatus = await ctx.db.status.findUnique({
          where: { id: input.statusId },
        });
        activities.push({
          action: ActivityType.STATUS_CHANGED,
          field: "status",
          oldValue: existing.status.name,
          newValue: newStatus?.name ?? null,
        });
      }

      const issue = await ctx.db.issue.update({
        where: { id: input.issueId },
        data: {
          statusId: input.statusId,
          sortOrder: input.sortOrder,
        },
      });

      if (activities.length > 0) {
        await ctx.db.activity.createMany({
          data: activities.map((a) => ({
            ...a,
            issueId: input.issueId,
            userId: ctx.userId,
          })),
        });
      }

      return issue;
    }),

  delete: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        issueId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.issue.delete({ where: { id: input.issueId } });
      return { success: true };
    }),

  addLabel: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        issueId: z.string().cuid(),
        labelId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.issueLabel.create({
        data: { issueId: input.issueId, labelId: input.labelId },
      });

      const label = await ctx.db.label.findUnique({
        where: { id: input.labelId },
      });

      await ctx.db.activity.create({
        data: {
          action: ActivityType.LABEL_ADDED,
          field: "label",
          newValue: label?.name ?? null,
          issueId: input.issueId,
          userId: ctx.userId,
        },
      });

      return { success: true };
    }),

  removeLabel: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        issueId: z.string().cuid(),
        labelId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const label = await ctx.db.label.findUnique({
        where: { id: input.labelId },
      });

      await ctx.db.issueLabel.delete({
        where: {
          issueId_labelId: {
            issueId: input.issueId,
            labelId: input.labelId,
          },
        },
      });

      await ctx.db.activity.create({
        data: {
          action: ActivityType.LABEL_REMOVED,
          field: "label",
          oldValue: label?.name ?? null,
          issueId: input.issueId,
          userId: ctx.userId,
        },
      });

      return { success: true };
    }),

  addRelation: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        sourceId: z.string().cuid(),
        targetId: z.string().cuid(),
        type: z.enum(["BLOCKS", "IS_BLOCKED_BY", "RELATES_TO", "DUPLICATES"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const relation = await ctx.db.issueRelation.create({
        data: {
          sourceId: input.sourceId,
          targetId: input.targetId,
          type: input.type,
        },
      });

      await ctx.db.activity.create({
        data: {
          action: ActivityType.RELATION_ADDED,
          field: "relation",
          newValue: `${input.type}: ${input.targetId}`,
          issueId: input.sourceId,
          userId: ctx.userId,
        },
      });

      return relation;
    }),

  removeRelation: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        relationId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const relation = await ctx.db.issueRelation.findUnique({
        where: { id: input.relationId },
      });

      if (!relation) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      await ctx.db.issueRelation.delete({ where: { id: input.relationId } });

      await ctx.db.activity.create({
        data: {
          action: ActivityType.RELATION_REMOVED,
          field: "relation",
          oldValue: `${relation.type}: ${relation.targetId}`,
          issueId: relation.sourceId,
          userId: ctx.userId,
        },
      });

      return { success: true };
    }),
});
