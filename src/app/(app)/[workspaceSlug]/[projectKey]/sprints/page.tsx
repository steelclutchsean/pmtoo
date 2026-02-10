"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { toast } from "@/components/ui/use-toast";
import { SprintStatus } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import { Plus, Calendar, GitBranch } from "lucide-react";

const SPRINT_STATUS_COLORS: Record<string, string> = {
  [SprintStatus.PLANNED]: "bg-gray-100 text-gray-700 border-gray-200",
  [SprintStatus.ACTIVE]: "bg-blue-100 text-blue-700 border-blue-200",
  [SprintStatus.COMPLETED]: "bg-green-100 text-green-700 border-green-200",
};

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "--";
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function SprintsPage() {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const router = useRouter();
  const utils = trpc.useUtils();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: sprints, isLoading } = trpc.sprint.list.useQuery({
    workspaceSlug: params.workspaceSlug,
    projectKey: params.projectKey,
  });

  const createMutation = trpc.sprint.create.useMutation({
    onSuccess: () => {
      toast({ title: "Sprint created" });
      utils.sprint.list.invalidate();
      setCreateOpen(false);
      setName("");
      setStartDate("");
      setEndDate("");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMutation.mutate({
      workspaceSlug: params.workspaceSlug,
      projectKey: params.projectKey,
      name: name.trim(),
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-9 w-36" />
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h1 className="text-lg font-semibold">Sprints</h1>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Create Sprint
        </Button>
      </div>

      {/* Sprint List */}
      <div className="flex-1 overflow-auto p-4 space-y-3">
        {!sprints || sprints.length === 0 ? (
          <EmptyState
            icon={<GitBranch className="h-12 w-12" />}
            title="No sprints yet"
            description="Create a sprint to organize your work into time-boxed iterations."
            action={
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" />
                Create Sprint
              </Button>
            }
          />
        ) : (
          sprints.map((sprint) => (
            <div
              key={sprint.id}
              className="rounded-lg border border-border p-4 hover:border-foreground/20 transition-colors cursor-pointer"
              onClick={() =>
                router.push(
                  `/${params.workspaceSlug}/${params.projectKey}/sprints/${sprint.id}`
                )
              }
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium">{sprint.name}</h3>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        SPRINT_STATUS_COLORS[sprint.status]
                      )}
                    >
                      {sprint.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}
                    </span>
                    <span>
                      {sprint.progress.total} issue{sprint.progress.total !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              {sprint.progress.total > 0 && (
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-muted-foreground">
                      {sprint.progress.percentage}% complete
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {sprint.progress.completed}/{sprint.progress.total}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div className="flex h-full">
                      <div
                        className="bg-green-500 transition-all"
                        style={{
                          width: `${sprint.progress.percentage}%`,
                        }}
                      />
                      {sprint.progress.inProgress > 0 && (
                        <div
                          className="bg-blue-500 transition-all"
                          style={{
                            width: `${Math.round(
                              (sprint.progress.inProgress /
                                sprint.progress.total) *
                                100
                            )}%`,
                          }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Create Sprint Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Sprint</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Name</label>
              <Input
                placeholder="Sprint 1"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  End Date
                </label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!name.trim() || createMutation.isPending}
              >
                {createMutation.isPending ? "Creating..." : "Create Sprint"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
