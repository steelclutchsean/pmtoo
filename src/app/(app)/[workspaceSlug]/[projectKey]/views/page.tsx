"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { toast } from "@/components/ui/use-toast";
import { ViewType } from "@/generated/prisma/enums";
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
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import { formatRelativeDate } from "@/lib/utils";
import { Plus, Eye, ListChecks, Columns3, Table } from "lucide-react";

const VIEW_TYPE_ICONS: Record<string, React.ElementType> = {
  [ViewType.LIST]: ListChecks,
  [ViewType.BOARD]: Columns3,
  [ViewType.TABLE]: Table,
};

export default function ViewsPage() {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const router = useRouter();
  const utils = trpc.useUtils();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [viewType, setViewType] = useState<string>(ViewType.LIST);

  const { data: views, isLoading } = trpc.view.list.useQuery({
    workspaceSlug: params.workspaceSlug,
    projectKey: params.projectKey,
  });

  const createMutation = trpc.view.create.useMutation({
    onSuccess: () => {
      toast({ title: "View created" });
      utils.view.list.invalidate();
      setCreateOpen(false);
      setName("");
      setViewType(ViewType.LIST);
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
      viewType: viewType as ViewType,
      filters: {},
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
          <Skeleton key={i} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h1 className="text-lg font-semibold">Views</h1>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Create View
        </Button>
      </div>

      {/* View List */}
      <div className="flex-1 overflow-auto p-4 space-y-2">
        {!views || views.length === 0 ? (
          <EmptyState
            icon={<Eye className="h-12 w-12" />}
            title="No saved views"
            description="Create a custom view to save your filters and preferences."
            action={
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" />
                Create View
              </Button>
            }
          />
        ) : (
          views.map((view) => {
            const Icon = VIEW_TYPE_ICONS[view.viewType] ?? Eye;
            return (
              <div
                key={view.id}
                className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-foreground/20 transition-colors cursor-pointer"
                onClick={() =>
                  router.push(
                    `/${params.workspaceSlug}/${params.projectKey}/views/${view.id}`
                  )
                }
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">
                      {view.name}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {view.viewType}
                    </Badge>
                    {view.isShared && (
                      <Badge variant="secondary" className="text-[10px]">
                        Shared
                      </Badge>
                    )}
                  </div>
                  {view.description && (
                    <p className="text-xs text-muted-foreground truncate">
                      {view.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Avatar className="h-5 w-5">
                    <AvatarImage src={view.creator.image ?? undefined} />
                    <AvatarFallback className="text-[9px]">
                      {view.creator.name?.charAt(0)?.toUpperCase() ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs text-muted-foreground">
                    {formatRelativeDate(new Date(view.createdAt))}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create View Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create View</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Name</label>
              <Input
                placeholder="My View"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Type</label>
              <Select value={viewType} onValueChange={setViewType}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="View Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ViewType.LIST}>
                    <span className="flex items-center gap-2">
                      <ListChecks className="h-4 w-4" />
                      List
                    </span>
                  </SelectItem>
                  <SelectItem value={ViewType.BOARD}>
                    <span className="flex items-center gap-2">
                      <Columns3 className="h-4 w-4" />
                      Board
                    </span>
                  </SelectItem>
                  <SelectItem value={ViewType.TABLE}>
                    <span className="flex items-center gap-2">
                      <Table className="h-4 w-4" />
                      Table
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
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
                {createMutation.isPending ? "Creating..." : "Create View"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
