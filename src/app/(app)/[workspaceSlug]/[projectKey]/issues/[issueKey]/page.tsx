"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { IssueStatusSelect } from "@/components/issues/issue-status-select";
import { IssuePrioritySelect } from "@/components/issues/issue-priority-select";
import { ActivityFeed } from "@/components/activity/activity-feed";
import { PriorityIcon } from "@/components/shared/priority-icon";
import { formatRelativeDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Calendar,
  User,
  Tag,
  GitBranch,
  Hash,
  Link2,
  ChevronRight,
} from "lucide-react";

export default function IssueDetailPage() {
  const params = useParams<{
    workspaceSlug: string;
    projectKey: string;
    issueKey: string;
  }>();
  const router = useRouter();

  // Parse issue key: "ENG-42" => projectKey "ENG", number 42
  const parts = params.issueKey.split("-");
  const issueNumber = parseInt(parts[parts.length - 1], 10);
  const projectKeyFromUrl = parts.slice(0, -1).join("-");

  const { data: issue, isLoading } = trpc.issue.getByKey.useQuery({
    workspaceSlug: params.workspaceSlug,
    projectKey: projectKeyFromUrl || params.projectKey,
    issueNumber,
  });

  const { data: project } = trpc.project.getByKey.useQuery({
    workspaceSlug: params.workspaceSlug,
    projectKey: params.projectKey,
  });

  const { data: members } = trpc.member.list.useQuery({
    workspaceSlug: params.workspaceSlug,
  });

  const { data: labels } = trpc.label.list.useQuery({
    workspaceSlug: params.workspaceSlug,
    projectKey: params.projectKey,
  });

  const { data: sprints } = trpc.sprint.list.useQuery({
    workspaceSlug: params.workspaceSlug,
    projectKey: params.projectKey,
  });

  const utils = trpc.useUtils();

  const updateMutation = trpc.issue.update.useMutation({
    onSuccess: () => {
      utils.issue.getByKey.invalidate();
      utils.issue.list.invalidate();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addLabelMutation = trpc.issue.addLabel.useMutation({
    onSuccess: () => utils.issue.getByKey.invalidate(),
  });

  const removeLabelMutation = trpc.issue.removeLabel.useMutation({
    onSuccess: () => utils.issue.getByKey.invalidate(),
  });

  // Inline edit states
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [editingDescription, setEditingDescription] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState("");

  useEffect(() => {
    if (issue) {
      setTitleDraft(issue.title);
      setDescriptionDraft(issue.description ?? "");
    }
  }, [issue]);

  const saveTitle = () => {
    if (!issue || titleDraft.trim() === issue.title) {
      setEditingTitle(false);
      return;
    }
    updateMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId: issue.id,
      title: titleDraft.trim(),
    });
    setEditingTitle(false);
  };

  const saveDescription = () => {
    if (!issue) return;
    updateMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId: issue.id,
      description: descriptionDraft.trim() || null,
    });
    setEditingDescription(false);
  };

  const handleAssigneeChange = (userId: string) => {
    if (!issue) return;
    updateMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId: issue.id,
      assigneeId: userId || null,
    });
  };

  const handleSprintChange = (sprintId: string) => {
    if (!issue) return;
    updateMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId: issue.id,
      sprintId: sprintId || null,
    });
  };

  const handleDueDateChange = (dateStr: string) => {
    if (!issue) return;
    updateMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId: issue.id,
      dueDate: dateStr ? new Date(dateStr) : null,
    });
  };

  const handleStoryPointsChange = (value: string) => {
    if (!issue) return;
    const points = value ? parseInt(value, 10) : null;
    updateMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      issueId: issue.id,
      storyPoints: points,
    });
  };

  const toggleLabel = (labelId: string) => {
    if (!issue) return;
    const hasLabel = issue.labels.some((l) => l.label.id === labelId);
    if (hasLabel) {
      removeLabelMutation.mutate({
        workspaceSlug: params.workspaceSlug,
        issueId: issue.id,
        labelId,
      });
    } else {
      addLabelMutation.mutate({
        workspaceSlug: params.workspaceSlug,
        issueId: issue.id,
        labelId,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="flex gap-6">
          <div className="flex-1 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
          <div className="w-80 space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-lg font-medium">Issue not found</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => router.back()}
        >
          Go Back
        </Button>
      </div>
    );
  }

  const issueKey = `${issue.project.key}-${issue.number}`;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium text-muted-foreground">
          {issueKey}
        </span>
        {issue.parent && (
          <>
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
            <button
              className="text-sm text-muted-foreground hover:text-foreground"
              onClick={() =>
                router.push(
                  `/${params.workspaceSlug}/${params.projectKey}/issues/${issue.parent!.project.key}-${issue.parent!.number}`
                )
              }
            >
              {issue.parent.project.key}-{issue.parent.number}
            </button>
          </>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto">
        <div className="flex flex-col lg:flex-row">
          {/* Main Content (left 65%) */}
          <div className="flex-1 lg:w-[65%] p-6 space-y-6">
            {/* Title */}
            {editingTitle ? (
              <Input
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveTitle();
                  if (e.key === "Escape") {
                    setTitleDraft(issue.title);
                    setEditingTitle(false);
                  }
                }}
                autoFocus
                className="text-xl font-semibold border-none shadow-none px-0 focus-visible:ring-0"
              />
            ) : (
              <h1
                className="text-xl font-semibold cursor-pointer hover:bg-accent/50 rounded px-1 -mx-1 py-0.5"
                onClick={() => setEditingTitle(true)}
              >
                {issue.title}
              </h1>
            )}

            {/* Description */}
            {editingDescription ? (
              <div className="space-y-2">
                <Textarea
                  value={descriptionDraft}
                  onChange={(e) => setDescriptionDraft(e.target.value)}
                  rows={6}
                  autoFocus
                  placeholder="Add a description..."
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={saveDescription}>
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setDescriptionDraft(issue.description ?? "");
                      setEditingDescription(false);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div
                className="min-h-[80px] cursor-pointer rounded border border-transparent p-2 -mx-2 text-sm text-muted-foreground hover:border-border hover:bg-accent/30"
                onClick={() => setEditingDescription(true)}
              >
                {issue.description ? (
                  <p className="text-foreground whitespace-pre-wrap">
                    {issue.description}
                  </p>
                ) : (
                  <p>Add a description...</p>
                )}
              </div>
            )}

            {/* Sub-issues */}
            {issue.subIssues && issue.subIssues.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-medium">
                  Sub-issues ({issue.subIssues.length})
                </h3>
                <div className="rounded-md border border-border">
                  {issue.subIssues.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center gap-3 border-b last:border-b-0 border-border px-3 py-2 cursor-pointer hover:bg-accent/50"
                      onClick={() =>
                        router.push(
                          `/${params.workspaceSlug}/${params.projectKey}/issues/${issue.project.key}-${sub.number}`
                        )
                      }
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: sub.status.color }}
                      />
                      <span className="text-xs text-muted-foreground shrink-0">
                        {issue.project.key}-{sub.number}
                      </span>
                      <span className="text-sm truncate flex-1">
                        {sub.title}
                      </span>
                      {sub.assignee && (
                        <Avatar className="h-5 w-5">
                          <AvatarImage src={sub.assignee.image ?? undefined} />
                          <AvatarFallback className="text-[9px]">
                            {sub.assignee.name?.charAt(0)?.toUpperCase() ?? "?"}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Relations */}
            {(issue.outgoingRelations.length > 0 ||
              issue.incomingRelations.length > 0) && (
              <div>
                <h3 className="mb-2 text-sm font-medium flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  Relations
                </h3>
                <div className="space-y-1">
                  {issue.outgoingRelations.map((rel) => (
                    <div
                      key={rel.id}
                      className="flex items-center gap-2 text-sm cursor-pointer hover:bg-accent/50 rounded px-2 py-1"
                      onClick={() =>
                        router.push(
                          `/${params.workspaceSlug}/${params.projectKey}/issues/${rel.target.project.key}-${rel.target.number}`
                        )
                      }
                    >
                      <span className="text-xs text-muted-foreground lowercase">
                        {rel.type.replace(/_/g, " ")}
                      </span>
                      <span className="text-xs font-medium">
                        {rel.target.project.key}-{rel.target.number}
                      </span>
                      <span className="text-sm truncate">{rel.target.title}</span>
                    </div>
                  ))}
                  {issue.incomingRelations.map((rel) => (
                    <div
                      key={rel.id}
                      className="flex items-center gap-2 text-sm cursor-pointer hover:bg-accent/50 rounded px-2 py-1"
                      onClick={() =>
                        router.push(
                          `/${params.workspaceSlug}/${params.projectKey}/issues/${rel.source.project.key}-${rel.source.number}`
                        )
                      }
                    >
                      <span className="text-xs text-muted-foreground lowercase">
                        {rel.type === "BLOCKS"
                          ? "blocked by"
                          : rel.type === "IS_BLOCKED_BY"
                            ? "blocks"
                            : rel.type.replace(/_/g, " ")}
                      </span>
                      <span className="text-xs font-medium">
                        {rel.source.project.key}-{rel.source.number}
                      </span>
                      <span className="text-sm truncate">{rel.source.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            {/* Activity / Comments Feed */}
            <ActivityFeed issueId={issue.id} />
          </div>

          {/* Sidebar (right 35%) */}
          <div className="w-full lg:w-[35%] border-t lg:border-t-0 lg:border-l border-border p-6 space-y-5">
            {/* Status */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Status
              </label>
              {project?.statuses && (
                <IssueStatusSelect
                  issueId={issue.id}
                  currentStatusId={issue.status.id}
                  statuses={project.statuses}
                />
              )}
            </div>

            {/* Priority */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Priority
              </label>
              <IssuePrioritySelect
                issueId={issue.id}
                currentPriority={issue.priority}
              />
            </div>

            {/* Assignee */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Assignee
              </label>
              <Select
                value={issue.assignee?.id ?? ""}
                onValueChange={handleAssigneeChange}
              >
                <SelectTrigger className="w-[180px]">
                  <span className="flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="Unassigned" />
                  </span>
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

            {/* Labels */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Labels
              </label>
              <div className="flex flex-wrap gap-1.5">
                {issue.labels.map(({ label }) => (
                  <Badge
                    key={label.id}
                    variant="outline"
                    className="cursor-pointer text-xs"
                    style={{ borderColor: label.color, color: label.color }}
                    onClick={() => toggleLabel(label.id)}
                  >
                    {label.name} x
                  </Badge>
                ))}
                {labels && labels.length > 0 && (
                  <Select value="" onValueChange={toggleLabel}>
                    <SelectTrigger className="h-6 w-auto border-dashed px-2 text-xs">
                      <Tag className="h-3 w-3" />
                    </SelectTrigger>
                    <SelectContent>
                      {labels
                        .filter(
                          (l) => !issue.labels.some((il) => il.label.id === l.id)
                        )
                        .map((label) => (
                          <SelectItem key={label.id} value={label.id}>
                            <span className="flex items-center gap-2">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: label.color }}
                              />
                              {label.name}
                            </span>
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {/* Sprint */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Sprint
              </label>
              <Select
                value={issue.sprint?.id ?? ""}
                onValueChange={handleSprintChange}
              >
                <SelectTrigger className="w-[180px]">
                  <span className="flex items-center gap-2">
                    <GitBranch className="h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="No sprint" />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No sprint</SelectItem>
                  {sprints?.map((sprint) => (
                    <SelectItem key={sprint.id} value={sprint.id}>
                      {sprint.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Due Date */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Due Date
              </label>
              <Input
                type="date"
                className="w-[180px]"
                value={
                  issue.dueDate
                    ? new Date(issue.dueDate).toISOString().split("T")[0]
                    : ""
                }
                onChange={(e) => handleDueDateChange(e.target.value)}
              />
            </div>

            {/* Story Points */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Story Points
              </label>
              <Select
                value={issue.storyPoints?.toString() ?? ""}
                onValueChange={handleStoryPointsChange}
              >
                <SelectTrigger className="w-[180px]">
                  <span className="flex items-center gap-2">
                    <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="No estimate" />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No estimate</SelectItem>
                  {[1, 2, 3, 5, 8, 13, 21].map((p) => (
                    <SelectItem key={p} value={p.toString()}>
                      {p} point{p !== 1 ? "s" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* Metadata */}
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Created by</span>
                <span className="font-medium text-foreground">
                  {issue.creator?.name ?? "Unknown"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Created</span>
                <span>{formatRelativeDate(new Date(issue.createdAt))}</span>
              </div>
              <div className="flex justify-between">
                <span>Updated</span>
                <span>{formatRelativeDate(new Date(issue.updatedAt))}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
