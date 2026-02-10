import { z } from "zod";
import { createTRPCRouter, workspaceProcedure } from "../init";

export const activityRouter = createTRPCRouter({
  listForIssue: workspaceProcedure
    .input(
      z.object({
        workspaceSlug: z.string(),
        issueId: z.string().cuid(),
        cursor: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const activities = await ctx.db.activity.findMany({
        where: { issueId: input.issueId },
        take: input.limit + 1,
        ...(input.cursor && { cursor: { id: input.cursor }, skip: 1 }),
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
        },
      });

      let nextCursor: string | undefined;
      if (activities.length > input.limit) {
        const nextItem = activities.pop();
        nextCursor = nextItem!.id;
      }

      return { activities, nextCursor };
    }),
});
