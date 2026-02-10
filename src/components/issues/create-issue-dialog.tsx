"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { toast } from "@/components/ui/use-toast";
import { Priority } from "@/generated/prisma/enums";
import { PRIORITY_CONFIG, PRIORITY_ORDER } from "@/lib/constants";
import { PriorityIcon } from "@/components/shared/priority-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

interface CreateIssueDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultStatusId?: string;
}

export function CreateIssueDialog({
  open,
  onOpenChange,
  defaultStatusId,
}: CreateIssueDialogProps) {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const utils = trpc.useUtils();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>(Priority.NONE);
  const [statusId, setStatusId] = useState(defaultStatusId ?? "");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);

  const { data: project } = trpc.project.getByKey.useQuery(
    {
      workspaceSlug: params.workspaceSlug,
      projectKey: params.projectKey,
    },
    { enabled: open }
  );

  const { data: members } = trpc.member.list.useQuery(
    { workspaceSlug: params.workspaceSlug },
    { enabled: open }
  );

  const { data: labels } = trpc.label.list.useQuery(
    {
      workspaceSlug: params.workspaceSlug,
      projectKey: params.projectKey,
    },
    { enabled: open }
  );

  const createMutation = trpc.issue.create.useMutation({
    onSuccess: () => {
      toast({ title: "Issue created", description: "Your issue has been created successfully." });
      utils.issue.invalidate();
      resetForm();
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Auto-select first status when project loads
  const effectiveStatusId =
    statusId || project?.statuses?.[0]?.id || "";

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPriority(Priority.NONE);
    setStatusId(defaultStatusId ?? "");
    setAssigneeId("");
    setSelectedLabelIds([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !effectiveStatusId) return;

    createMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      projectKey: params.projectKey,
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      statusId: effectiveStatusId,
      assigneeId: assigneeId || null,
      labelIds: selectedLabelIds,
    });
  };

  const toggleLabel = (labelId: string) => {
    setSelectedLabelIds((prev) =>
      prev.includes(labelId)
        ? prev.filter((id) => id !== labelId)
        : [...prev, labelId]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Issue</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <Input
              placeholder="Issue title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          {/* Description */}
          <div>
            <Textarea
              placeholder="Add a description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          {/* Selects Row */}
          <div className="flex flex-wrap gap-2">
            {/* Status */}
            <Select
              value={effectiveStatusId}
              onValueChange={setStatusId}
            >
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <span className="flex items-center gap-2">
                  {project?.statuses?.find((s) => s.id === effectiveStatusId) && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: project.statuses.find(
                          (s) => s.id === effectiveStatusId
                        )?.color,
                      }}
                    />
                  )}
                  <SelectValue placeholder="Status" />
                </span>
              </SelectTrigger>
              <SelectContent>
                {project?.statuses?.map((status) => (
                  <SelectItem key={status.id} value={status.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: status.color }}
                      />
                      {status.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Priority */}
            <Select
              value={priority}
              onValueChange={(v) => setPriority(v as Priority)}
            >
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <span className="flex items-center gap-2">
                  <PriorityIcon priority={priority} />
                  <SelectValue placeholder="Priority" />
                </span>
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_ORDER.map((p) => (
                  <SelectItem key={p} value={p}>
                    <span className="flex items-center gap-2">
                      <PriorityIcon priority={p} />
                      {PRIORITY_CONFIG[p].label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Assignee */}
            <Select
              value={assigneeId}
              onValueChange={setAssigneeId}
            >
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue placeholder="Assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Unassigned</SelectItem>
                {members?.map((member) => (
                  <SelectItem key={member.user.id} value={member.user.id}>
                    {member.user.name ?? member.user.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Labels multi-select */}
          {labels && labels.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Labels</p>
              <div className="flex flex-wrap gap-1.5">
                {labels.map((label) => {
                  const isSelected = selectedLabelIds.includes(label.id);
                  return (
                    <button
                      key={label.id}
                      type="button"
                      onClick={() => toggleLabel(label.id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                        isSelected
                          ? "border-transparent text-white"
                          : "border-border text-muted-foreground hover:text-foreground"
                      }`}
                      style={
                        isSelected
                          ? { backgroundColor: label.color }
                          : { borderColor: label.color, color: label.color }
                      }
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: label.color }}
                      />
                      {label.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!title.trim() || createMutation.isPending}
            >
              {createMutation.isPending ? "Creating..." : "Create Issue"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
