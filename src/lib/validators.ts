import { z } from "zod";
import { Priority } from "@/generated/prisma/enums";

export const createWorkspaceSchema = z.object({
  name: z.string().min(1, "Name is required").max(50),
  slug: z
    .string()
    .min(1)
    .max(48)
    .regex(/^[a-z0-9-]+$/, "Only lowercase letters, numbers, and hyphens"),
  description: z.string().max(500).optional(),
});

export const createProjectSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  key: z
    .string()
    .min(2)
    .max(5)
    .regex(/^[A-Z]+$/, "Only uppercase letters")
    .transform((v) => v.toUpperCase()),
  description: z.string().max(1000).optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
});

export const createIssueSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  description: z.string().optional(),
  priority: z.nativeEnum(Priority).default(Priority.NONE),
  statusId: z.string().cuid(),
  assigneeId: z.string().cuid().optional().nullable(),
  labelIds: z.array(z.string().cuid()).default([]),
  sprintId: z.string().cuid().optional().nullable(),
  parentId: z.string().cuid().optional().nullable(),
  dueDate: z.coerce.date().optional().nullable(),
  storyPoints: z.number().int().min(0).max(100).optional().nullable(),
});

export const updateIssueSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().optional().nullable(),
  priority: z.nativeEnum(Priority).optional(),
  statusId: z.string().cuid().optional(),
  assigneeId: z.string().cuid().optional().nullable(),
  sprintId: z.string().cuid().optional().nullable(),
  parentId: z.string().cuid().optional().nullable(),
  dueDate: z.coerce.date().optional().nullable(),
  storyPoints: z.number().int().min(0).max(100).optional().nullable(),
  sortOrder: z.number().optional(),
});

export const issueFilterSchema = z.object({
  statuses: z.array(z.string()).optional(),
  priorities: z.array(z.nativeEnum(Priority)).optional(),
  assigneeIds: z.array(z.string()).optional(),
  labelIds: z.array(z.string()).optional(),
  sprintIds: z.array(z.string()).optional(),
  search: z.string().optional(),
  parentId: z.string().optional().nullable(),
});

export const createCommentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty"),
  parentId: z.string().cuid().optional().nullable(),
});

export const createSprintSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(1000).optional(),
  startDate: z.coerce.date().optional().nullable(),
  endDate: z.coerce.date().optional().nullable(),
});

export const createLabelSchema = z.object({
  name: z.string().min(1, "Name is required").max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid hex color"),
});

export const registerSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});
