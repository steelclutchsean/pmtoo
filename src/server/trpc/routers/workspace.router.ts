import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { MemberRole } from "@/generated/prisma/client";
import {
  createTRPCRouter,
  protectedProcedure,
  workspaceProcedure,
} from "../init";
import { createWorkspaceSchema } from "@/lib/validators";

export const workspaceRouter = createTRPCRouter({
  create: protectedProcedure
    .input(createWorkspaceSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.workspace.findUnique({
        where: { slug: input.slug },
      });

      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Workspace slug already taken",
        });
      }

      const workspace = await ctx.db.workspace.create({
        data: {
          name: input.name,
          slug: input.slug,
          description: input.description,
          members: {
            create: {
              userId: ctx.userId,
              role: MemberRole.ADMIN,
            },
          },
        },
      });

      return workspace;
    }),

  list: protectedProcedure.query(async ({ ctx }) => {
    const memberships = await ctx.db.workspaceMember.findMany({
      where: { userId: ctx.userId },
      include: {
        workspace: {
          include: {
            _count: { select: { members: true, projects: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
      memberCount: m.workspace._count.members,
      projectCount: m.workspace._count.projects,
    }));
  }),

  getBySlug: workspaceProcedure
    .input(z.object({ workspaceSlug: z.string() }))
    .query(async ({ ctx }) => {
      const workspace = await ctx.db.workspace.findUnique({
        where: { id: ctx.workspace.id },
        include: {
          _count: { select: { members: true, projects: true } },
        },
      });
      return { ...workspace!, role: ctx.membership.role };
    }),

  update: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        name: z.string().min(1).max(50).optional(),
        description: z.string().max(500).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.membership.role !== MemberRole.ADMIN) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      return ctx.db.workspace.update({
        where: { id: ctx.workspace.id },
        data: {
          ...(input.name && { name: input.name }),
          ...(input.description !== undefined && {
            description: input.description,
          }),
        },
      });
    }),

  delete: workspaceProcedure
    .input(z.object({ workspaceSlug: z.string() }))
    .mutation(async ({ ctx }) => {
      if (ctx.membership.role !== MemberRole.ADMIN) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      await ctx.db.workspace.delete({ where: { id: ctx.workspace.id } });
      return { success: true };
    }),
});
