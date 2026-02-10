import { MemberRole } from "@/generated/prisma/enums";
import { ROLE_PERMISSIONS } from "./constants";

export function canManageWorkspace(role: MemberRole): boolean {
  return ROLE_PERMISSIONS[role].canManageWorkspace;
}

export function canManageMembers(role: MemberRole): boolean {
  return ROLE_PERMISSIONS[role].canManageMembers;
}

export function canManageProjects(role: MemberRole): boolean {
  return ROLE_PERMISSIONS[role].canManageProjects;
}

export function canEditIssues(role: MemberRole): boolean {
  return ROLE_PERMISSIONS[role].canEditIssues;
}

export function canComment(role: MemberRole): boolean {
  return ROLE_PERMISSIONS[role].canComment;
}

export function canViewIssues(role: MemberRole): boolean {
  return ROLE_PERMISSIONS[role].canViewIssues;
}

export function isAdmin(role: MemberRole): boolean {
  return role === MemberRole.ADMIN;
}
