"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface CommentFormProps {
  issueId: string;
  parentId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function CommentForm({
  issueId,
  parentId,
  onSuccess,
  onCancel,
  placeholder = "Write a comment...",
  autoFocus = false,
}: CommentFormProps) {
  const params = useParams<{ workspaceSlug: string }>();
  const utils = trpc.useUtils();
  const [body, setBody] = useState("");

  const createMutation = trpc.comment.create.useMutation({
    onSuccess: () => {
      setBody("");
      utils.comment.list.invalidate({ issueId });
      utils.activity.listForIssue.invalidate({ issueId });
      onSuccess?.();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;

    createMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId,
      body: body.trim(),
      parentId: parentId ?? null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <Textarea
        placeholder={placeholder}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        autoFocus={autoFocus}
      />
      <div className="flex items-center gap-2 justify-end">
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          size="sm"
          disabled={!body.trim() || createMutation.isPending}
        >
          {createMutation.isPending ? "Posting..." : "Comment"}
        </Button>
      </div>
    </form>
  );
}
