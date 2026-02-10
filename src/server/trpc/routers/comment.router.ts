import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { ActivityType } from "@/generated/prisma/client";
import { createTRPCRouter, workspaceProcedure } from "../init";
import { createCommentSchema } from "@/lib/validators";

export const commentRouter = createTRPCRouter({
  create: workspaceProcedure
    .input(
      createCommentSchema.extend({
        workspaceSlug: z.string(),
        issueId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const comment = await ctx.db.comment.create({
        data: {
          body: input.body,
          issueId: input.issueId,
          authorId: ctx.userId,
          parentId: input.parentId,
        },
        include: {
          author: { select: { id: true, name: true, email: true, image: true } },
        },
      });

      await ctx.db.activity.create({
        data: {
          action: ActivityType.COMMENT_ADDED,
          issueId: input.issueId,
          userId: ctx.userId,
        },
      });

      return comment;
    }),

  list: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        issueId: z.string().cuid(),
      })
    )
    .query(async ({ ctx, input }) => {
      const comments = await ctx.db.comment.findMany({
        where: { issueId: input.issueId, parentId: null },
        include: {
          author: { select: { id: true, name: true, email: true, image: true } },
          replies: {
            include: {
              author: {
                select: { id: true, name: true, email: true, image: true },
              },
              replies: {
                include: {
                  author: {
                    select: { id: true, name: true, email: true, image: true },
                  },
                },
                orderBy: { createdAt: "asc" },
              },
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "asc" },
      });

      return comments;
    }),

  update: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        commentId: z.string().cuid(),
        body: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const comment = await ctx.db.comment.findUnique({
        where: { id: input.commentId },
      });

      if (!comment || comment.authorId !== ctx.userId) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      return ctx.db.comment.update({
        where: { id: input.commentId },
        data: { body: input.body },
        include: {
          author: { select: { id: true, name: true, email: true, image: true } },
        },
      });
    }),

  delete: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        commentId: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const comment = await ctx.db.comment.findUnique({
        where: { id: input.commentId },
      });

      if (!comment || comment.authorId !== ctx.userId) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      await ctx.db.comment.delete({ where: { id: input.commentId } });
      return { success: true };
    }),
});
