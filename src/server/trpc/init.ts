import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

export const createTRPCContext = async () => {
  const session = await auth();
  return { db, session };
};

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;

export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session?.user?.id) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
      userId: ctx.session.user.id,
    },
  });
});

export const workspaceProcedure = protectedProcedure
  .input((val: unknown) => {
    const parsed = val as { workspaceSlug?: string; workspaceId?: string };
    if (!parsed.workspaceSlug && !parsed.workspaceId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "workspaceSlug or workspaceId is required",
      });
    }
    return parsed;
  })
  .use(async ({ ctx, input, next }) => {
    const workspace = await ctx.db.workspace.findFirst({
      where: input.workspaceSlug
        ? { slug: input.workspaceSlug }
        : { id: input.workspaceId },
    });

    if (!workspace) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Workspace not found" });
    }

    const membership = await ctx.db.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: ctx.userId,
          workspaceId: workspace.id,
        },
      },
    });

    if (!membership) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Not a workspace member" });
    }

    return next({
      ctx: {
        ...ctx,
        workspace,
        membership,
      },
    });
  });
