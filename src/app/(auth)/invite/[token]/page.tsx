"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function InvitePage() {
  const router = useRouter();
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);

  const acceptInvite = trpc.member.acceptInvite.useMutation({
    onSuccess: (data) => {
      setAccepted(true);
      setTimeout(() => {
        router.push(`/${data.workspace.slug}`);
      }, 1500);
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const handleAccept = () => {
    setError("");
    acceptInvite.mutate({ token });
  };

  if (accepted) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-green-600"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold">Invite accepted!</h1>
          <p className="text-sm text-muted-foreground">
            Redirecting to your workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-sm space-y-6 px-4 text-center">
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <span className="text-lg font-bold text-primary-foreground">P</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold">Workspace Invite</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You have been invited to join a workspace. Click below to accept.
          </p>
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <Button
          className="w-full"
          onClick={handleAccept}
          disabled={acceptInvite.isPending}
        >
          {acceptInvite.isPending ? "Accepting..." : "Accept invite"}
        </Button>
      </div>
    </div>
  );
}
