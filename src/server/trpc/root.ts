import { createTRPCRouter, createCallerFactory } from "./init";
import { authRouter } from "./routers/auth.router";
import { workspaceRouter } from "./routers/workspace.router";
import { projectRouter } from "./routers/project.router";
import { issueRouter } from "./routers/issue.router";
import { commentRouter } from "./routers/comment.router";
import { sprintRouter } from "./routers/sprint.router";
import { labelRouter } from "./routers/label.router";
import { activityRouter } from "./routers/activity.router";
import { memberRouter } from "./routers/member.router";
import { viewRouter } from "./routers/view.router";
import { searchRouter } from "./routers/search.router";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  workspace: workspaceRouter,
  project: projectRouter,
  issue: issueRouter,
  comment: commentRouter,
  sprint: sprintRouter,
  label: labelRouter,
  activity: activityRouter,
  member: memberRouter,
  view: viewRouter,
  search: searchRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
