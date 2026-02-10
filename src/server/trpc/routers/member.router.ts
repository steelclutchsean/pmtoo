import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { MemberRole, InviteStatus } from "@/generated/prisma/client";
import { createTRPCRouter, protectedProcedure, workspaceProcedure } from "../init";

export const memberRouter = createTRPCRouter({
  list: workspaceProcedure
    .input(z.object({ workspaceSlug: z.string() }))
    .query(async ({ ctx }) => {
      const members = await ctx.db.workspaceMember.findMany({
        where: { workspaceId: ctx.workspace.id },
        include: {
          user: {
            select: { id: true, name: true, email: true, image: true },
          },
        },
        orderBy: { createdAt: "asc" },
      });
      return members;
    }),

  invite: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        email: z.string().email(),
        role: z.nativeEnum(MemberRole).default(MemberRole.MEMBER),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.membership.role !== MemberRole.ADMIN) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const existingMember = await ctx.db.user.findUnique({
        where: { email: input.email },
        include: {
          workspaceMemberships: {
            where: { workspaceId: ctx.workspace.id },
          },
        },
      });

      if (existingMember?.workspaceMemberships.length) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "User is already a member",
        });
      }

      const invite = await ctx.db.invite.create({
        data: {
          email: input.email,
          role: input.role,
          workspaceId: ctx.workspace.id,
          invitedById: ctx.userId,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      return invite;
    }),

  acceptInvite: protectedProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const invite = await ctx.db.invite.findUnique({
        where: { token: input.token },
        include: { workspace: true },
      });

      if (!invite) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invite not found" });
      }

      if (invite.status !== InviteStatus.PENDING) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invite already used" });
      }

      if (invite.expiresAt < new Date()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invite expired" });
      }

      await ctx.db.$transaction([
        ctx.db.workspaceMember.create({
          data: {
            userId: ctx.userId,
            workspaceId: invite.workspaceId,
            role: invite.role,
          },
        }),
        ctx.db.invite.update({
          where: { id: invite.id },
          data: { status: InviteStatus.ACCEPTED },
        }),
      ]);

      return { workspace: invite.workspace };
    }),

  updateRole: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        memberId: z.string().cuid(),
        role: z.nativeEnum(MemberRole),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.membership.role !== MemberRole.ADMIN) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      return ctx.db.workspaceMember.update({
        where: { id: input.memberId },
        data: { role: input.role },
      });
    }),

  remove: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        memberId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.membership.role !== MemberRole.ADMIN) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const member = await ctx.db.workspaceMember.findUnique({
        where: { id: input.memberId },
      });

      if (member?.userId === ctx.userId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot remove yourself",
        });
      }

      await ctx.db.workspaceMember.delete({ where: { id: input.memberId } });
      return { success: true };
    }),

  leave: workspaceProcedure
    .input(z.object({ workspaceSlug: z.string() }))
    .mutation(async ({ ctx }) => {
      const adminCount = await ctx.db.workspaceMember.count({
        where: {
          workspaceId: ctx.workspace.id,
          role: MemberRole.ADMIN,
        },
      });

      if (ctx.membership.role === MemberRole.ADMIN && adminCount <= 1) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot leave as last admin. Transfer ownership first.",
        });
      }

      await ctx.db.workspaceMember.delete({
        where: { id: ctx.membership.id },
      });

      return { success: true };
    }),
});
