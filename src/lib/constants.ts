import { Priority, StatusCategory, MemberRole } from "@/generated/prisma/enums";

export const PRIORITY_CONFIG = {
  [Priority.URGENT]: { label: "Urgent", color: "#ef4444", icon: "AlertTriangle" },
  [Priority.HIGH]: { label: "High", color: "#f97316", icon: "ArrowUp" },
  [Priority.MEDIUM]: { label: "Medium", color: "#eab308", icon: "Minus" },
  [Priority.LOW]: { label: "Low", color: "#3b82f6", icon: "ArrowDown" },
  [Priority.NONE]: { label: "No priority", color: "#94a3b8", icon: "Minus" },
} as const;

export const STATUS_CATEGORY_CONFIG = {
  [StatusCategory.BACKLOG]: { label: "Backlog", color: "#94a3b8" },
  [StatusCategory.UNSTARTED]: { label: "Unstarted", color: "#6b7280" },
  [StatusCategory.STARTED]: { label: "Started", color: "#3b82f6" },
  [StatusCategory.COMPLETED]: { label: "Completed", color: "#22c55e" },
  [StatusCategory.CANCELLED]: { label: "Cancelled", color: "#ef4444" },
} as const;

export const DEFAULT_STATUSES = [
  { name: "Backlog", category: StatusCategory.BACKLOG, color: "#94a3b8", position: 0 },
  { name: "Todo", category: StatusCategory.UNSTARTED, color: "#6b7280", position: 1 },
  { name: "In Progress", category: StatusCategory.STARTED, color: "#3b82f6", position: 2 },
  { name: "In Review", category: StatusCategory.STARTED, color: "#8b5cf6", position: 3 },
  { name: "Done", category: StatusCategory.COMPLETED, color: "#22c55e", position: 4 },
  { name: "Cancelled", category: StatusCategory.CANCELLED, color: "#ef4444", position: 5 },
] as const;

export const ROLE_PERMISSIONS = {
  [MemberRole.ADMIN]: {
    canManageWorkspace: true,
    canManageMembers: true,
    canManageProjects: true,
    canEditIssues: true,
    canComment: true,
    canViewIssues: true,
  },
  [MemberRole.MEMBER]: {
    canManageWorkspace: false,
    canManageMembers: false,
    canManageProjects: false,
    canEditIssues: true,
    canComment: true,
    canViewIssues: true,
  },
  [MemberRole.VIEWER]: {
    canManageWorkspace: false,
    canManageMembers: false,
    canManageProjects: false,
    canEditIssues: false,
    canComment: false,
    canViewIssues: true,
  },
} as const;

export const PRIORITY_ORDER = [
  Priority.URGENT,
  Priority.HIGH,
  Priority.MEDIUM,
  Priority.LOW,
  Priority.NONE,
];
