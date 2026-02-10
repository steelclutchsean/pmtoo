"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { MemberRole } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/trpc/client";

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InviteMemberDialog({ open, onOpenChange }: InviteMemberDialogProps) {
  const params = useParams<{ workspaceSlug: string }>();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>(MemberRole.MEMBER);

  const utils = trpc.useUtils();
  const inviteMember = trpc.member.invite.useMutation({
    onSuccess: () => {
      utils.member.list.invalidate();
      onOpenChange(false);
      setEmail("");
      setRole(MemberRole.MEMBER);
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={() => onOpenChange(false)} />
      <div className="relative z-50 w-full max-w-md rounded-lg border bg-background p-6 shadow-lg">
        <h2 className="text-lg font-semibold">Invite Member</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            inviteMember.mutate({
              workspaceSlug: params.workspaceSlug,
              email,
              role,
            });
          }}
          className="mt-4 space-y-4"
        >
          <div>
            <label className="text-sm font-medium">Email</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@company.com"
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as MemberRole)}
              className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
            >
              <option value={MemberRole.ADMIN}>Admin</option>
              <option value={MemberRole.MEMBER}>Member</option>
              <option value={MemberRole.VIEWER}>Viewer</option>
            </select>
          </div>
          {inviteMember.error && (
            <p className="text-sm text-destructive">{inviteMember.error.message}</p>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={inviteMember.isPending}>
              {inviteMember.isPending ? "Sending..." : "Send Invite"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
