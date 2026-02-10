import { PrismaClient, MemberRole, StatusCategory, Priority, SprintStatus } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // Create demo user
  const passwordHash = await bcrypt.hash("password123", 12);
  const user = await prisma.user.upsert({
    where: { email: "demo@pmtoo.dev" },
    update: {},
    create: {
      name: "Demo User",
      email: "demo@pmtoo.dev",
      passwordHash,
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: "alice@pmtoo.dev" },
    update: {},
    create: {
      name: "Alice Chen",
      email: "alice@pmtoo.dev",
      passwordHash,
    },
  });

  const user3 = await prisma.user.upsert({
    where: { email: "bob@pmtoo.dev" },
    update: {},
    create: {
      name: "Bob Smith",
      email: "bob@pmtoo.dev",
      passwordHash,
    },
  });

  // Create workspace
  const workspace = await prisma.workspace.upsert({
    where: { slug: "acme-corp" },
    update: {},
    create: {
      name: "Acme Corp",
      slug: "acme-corp",
      description: "Demo workspace for PMToo",
      members: {
        createMany: {
          data: [
            { userId: user.id, role: MemberRole.ADMIN },
            { userId: user2.id, role: MemberRole.MEMBER },
            { userId: user3.id, role: MemberRole.MEMBER },
          ],
        },
      },
    },
  });

  // Create project with statuses
  const project = await prisma.project.upsert({
    where: { workspaceId_key: { workspaceId: workspace.id, key: "ENG" } },
    update: {},
    create: {
      name: "Engineering",
      key: "ENG",
      description: "Engineering team project",
      color: "#6366f1",
      workspaceId: workspace.id,
      issueCounter: 12,
      statuses: {
        createMany: {
          data: [
            { name: "Backlog", category: StatusCategory.BACKLOG, color: "#94a3b8", position: 0 },
            { name: "Todo", category: StatusCategory.UNSTARTED, color: "#6b7280", position: 1 },
            { name: "In Progress", category: StatusCategory.STARTED, color: "#3b82f6", position: 2 },
            { name: "In Review", category: StatusCategory.STARTED, color: "#8b5cf6", position: 3 },
            { name: "Done", category: StatusCategory.COMPLETED, color: "#22c55e", position: 4 },
            { name: "Cancelled", category: StatusCategory.CANCELLED, color: "#ef4444", position: 5 },
          ],
        },
      },
      members: {
        createMany: {
          data: [
            { userId: user.id, role: MemberRole.ADMIN },
            { userId: user2.id, role: MemberRole.MEMBER },
            { userId: user3.id, role: MemberRole.MEMBER },
          ],
        },
      },
    },
  });

  // Get statuses
  const statuses = await prisma.status.findMany({
    where: { projectId: project.id },
    orderBy: { position: "asc" },
  });

  const backlog = statuses.find((s) => s.name === "Backlog")!;
  const todo = statuses.find((s) => s.name === "Todo")!;
  const inProgress = statuses.find((s) => s.name === "In Progress")!;
  const inReview = statuses.find((s) => s.name === "In Review")!;
  const done = statuses.find((s) => s.name === "Done")!;

  // Create labels
  const labels = await Promise.all([
    prisma.label.create({ data: { name: "Bug", color: "#ef4444", projectId: project.id } }),
    prisma.label.create({ data: { name: "Feature", color: "#3b82f6", projectId: project.id } }),
    prisma.label.create({ data: { name: "Improvement", color: "#8b5cf6", projectId: project.id } }),
    prisma.label.create({ data: { name: "Documentation", color: "#f59e0b", projectId: project.id } }),
  ]);

  // Create sprint
  const sprint = await prisma.sprint.create({
    data: {
      name: "Sprint 1",
      description: "First sprint",
      status: SprintStatus.ACTIVE,
      startDate: new Date("2026-02-03"),
      endDate: new Date("2026-02-17"),
      projectId: project.id,
    },
  });

  // Create issues
  const issueData = [
    { number: 1, title: "Set up CI/CD pipeline", priority: Priority.HIGH, status: done, assignee: user, sortOrder: 1000, sprint: true },
    { number: 2, title: "Design database schema", priority: Priority.HIGH, status: done, assignee: user2, sortOrder: 1000, sprint: true },
    { number: 3, title: "Implement user authentication", priority: Priority.URGENT, status: inReview, assignee: user, sortOrder: 1000, sprint: true },
    { number: 4, title: "Create REST API endpoints", priority: Priority.HIGH, status: inProgress, assignee: user2, sortOrder: 1000, sprint: true },
    { number: 5, title: "Build dashboard UI", priority: Priority.MEDIUM, status: inProgress, assignee: user3, sortOrder: 2000, sprint: true },
    { number: 6, title: "Add search functionality", priority: Priority.MEDIUM, status: todo, assignee: user, sortOrder: 1000, sprint: true },
    { number: 7, title: "Write unit tests for API", priority: Priority.HIGH, status: todo, assignee: user2, sortOrder: 2000, sprint: true },
    { number: 8, title: "Fix login redirect bug", priority: Priority.URGENT, status: inProgress, assignee: user, sortOrder: 3000, sprint: true, labels: [labels[0]] },
    { number: 9, title: "Add dark mode support", priority: Priority.LOW, status: backlog, assignee: null, sortOrder: 1000 },
    { number: 10, title: "Performance optimization", priority: Priority.MEDIUM, status: backlog, assignee: null, sortOrder: 2000 },
    { number: 11, title: "Mobile responsive layout", priority: Priority.MEDIUM, status: backlog, assignee: user3, sortOrder: 3000 },
    { number: 12, title: "API documentation", priority: Priority.LOW, status: backlog, assignee: null, sortOrder: 4000, labels: [labels[3]] },
  ];

  for (const data of issueData) {
    await prisma.issue.create({
      data: {
        number: data.number,
        title: data.title,
        priority: data.priority,
        statusId: data.status.id,
        projectId: project.id,
        creatorId: user.id,
        assigneeId: data.assignee?.id ?? null,
        sortOrder: data.sortOrder,
        sprintId: data.sprint ? sprint.id : null,
        labels: data.labels
          ? { createMany: { data: data.labels.map((l) => ({ labelId: l.id })) } }
          : undefined,
      },
    });
  }

  // Create a second project
  await prisma.project.upsert({
    where: { workspaceId_key: { workspaceId: workspace.id, key: "DES" } },
    update: {},
    create: {
      name: "Design",
      key: "DES",
      description: "Design team project",
      color: "#ec4899",
      workspaceId: workspace.id,
      statuses: {
        createMany: {
          data: [
            { name: "Backlog", category: StatusCategory.BACKLOG, color: "#94a3b8", position: 0 },
            { name: "Todo", category: StatusCategory.UNSTARTED, color: "#6b7280", position: 1 },
            { name: "In Progress", category: StatusCategory.STARTED, color: "#3b82f6", position: 2 },
            { name: "Done", category: StatusCategory.COMPLETED, color: "#22c55e", position: 3 },
          ],
        },
      },
    },
  });

  console.log("Seed complete!");
  console.log("Login with: demo@pmtoo.dev / password123");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
