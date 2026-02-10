"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { useWorkspace } from "@/hooks/use-workspace";
import { MemberRole } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/components/ui/avatar";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

const ROLES = [MemberRole.ADMIN, MemberRole.MEMBER, MemberRole.VIEWER] as const;

function getRoleBadgeVariant(role: MemberRole) {
  switch (role) {
    case MemberRole.ADMIN:
      return "default" as const;
    case MemberRole.MEMBER:
      return "secondary" as const;
    case MemberRole.VIEWER:
      return "outline" as const;
    default:
      return "outline" as const;
  }
}

export default function WorkspaceMembersPage() {
  const params = useParams<{ workspaceSlug: string }>();
  const slug = params.workspaceSlug;
  const { workspace } = useWorkspace();
  const utils = trpc.useUtils();

  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>(MemberRole.MEMBER);
  const [inviteError, setInviteError] = useState("");

  const [removeMemberId, setRemoveMemberId] = useState<string | null>(null);

  const { data: members, isLoading } = trpc.member.list.useQuery({
    workspaceSlug: slug,
  });

  const inviteMember = trpc.member.invite.useMutation({
    onSuccess: () => {
      setInviteEmail("");
      setInviteRole(MemberRole.MEMBER);
      setShowInviteForm(false);
      setInviteError("");
    },
    onError: (err) => {
      setInviteError(err.message);
    },
  });

  const updateRole = trpc.member.updateRole.useMutation({
    onSuccess: () => {
      utils.member.list.invalidate({ workspaceSlug: slug });
    },
  });

  const removeMember = trpc.member.remove.useMutation({
    onSuccess: () => {
      utils.member.list.invalidate({ workspaceSlug: slug });
      setRemoveMemberId(null);
    },
  });

  const isAdmin = workspace?.role === MemberRole.ADMIN;

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError("");

    if (!inviteEmail.trim()) {
      setInviteError("Email is required");
      return;
    }

    inviteMember.mutate({
      workspaceSlug: slug,
      email: inviteEmail.trim(),
      role: inviteRole,
    });
  };

  const handleRoleChange = (memberId: string, newRole: string) => {
    updateRole.mutate({
      workspaceSlug: slug,
      memberId,
      role: newRole as MemberRole,
    });
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Members</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage who has access to this workspace.
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setShowInviteForm(!showInviteForm)}>
            Invite member
          </Button>
        )}
      </div>

      {showInviteForm && (
        <div className="rounded-lg border border-border p-4 space-y-4">
          <h3 className="text-sm font-semibold">Invite a new member</h3>
          <form onSubmit={handleInvite} className="space-y-3">
            {inviteError && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {inviteError}
              </div>
            )}
            <div className="flex gap-3">
              <Input
                placeholder="email@example.com"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="flex-1"
              />
              <Select
                value={inviteRole}
                onValueChange={(value) => setInviteRole(value as MemberRole)}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role.charAt(0) + role.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowInviteForm(false);
                  setInviteError("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={inviteMember.isPending}
              >
                {inviteMember.isPending ? "Sending..." : "Send invite"}
              </Button>
            </div>
          </form>
        </div>
      )}

      <Separator />

      <div className="space-y-2">
        {members?.map((member) => (
          <div
            key={member.id}
            className="flex items-center gap-4 rounded-lg border border-border p-4"
          >
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={member.user.image ?? undefined}
                alt={member.user.name ?? ""}
              />
              <AvatarFallback>
                {(member.user.name ?? member.user.email ?? "?")
                  .charAt(0)
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {member.user.name ?? "Unnamed"}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {member.user.email}
              </p>
            </div>

            {isAdmin ? (
              <Select
                value={member.role}
                onValueChange={(value) =>
                  handleRoleChange(member.id, value)
                }
              >
                <SelectTrigger className="w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role.charAt(0) + role.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Badge variant={getRoleBadgeVariant(member.role)}>
                {member.role.charAt(0) + member.role.slice(1).toLowerCase()}
              </Badge>
            )}

            {isAdmin && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setRemoveMemberId(member.id)}
                title="Remove member"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </Button>
            )}
          </div>
        ))}
      </div>

      <Dialog
        open={!!removeMemberId}
        onOpenChange={(open) => {
          if (!open) setRemoveMemberId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove member</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this member from the workspace?
              They will lose access to all projects and data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRemoveMemberId(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={removeMember.isPending}
              onClick={() => {
                if (removeMemberId) {
                  removeMember.mutate({
                    workspaceSlug: slug,
                    memberId: removeMemberId,
                  });
                }
              }}
            >
              {removeMember.isPending ? "Removing..." : "Remove member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
