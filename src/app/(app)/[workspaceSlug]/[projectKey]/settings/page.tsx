"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { useProject } from "@/hooks/use-project";
import { useWorkspace } from "@/hooks/use-workspace";
import { STATUS_CATEGORY_CONFIG } from "@/lib/constants";
import { StatusCategory } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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

const PRESET_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#6b7280",
];

const STATUS_CATEGORIES = Object.values(StatusCategory);

interface StatusItem {
  id: string;
  name: string;
  color: string;
  category: StatusCategory;
  position: number;
}

export default function ProjectSettingsPage() {
  const router = useRouter();
  const { project, isLoading, projectKey } = useProject();
  const { slug } = useWorkspace();
  const utils = trpc.useUtils();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(PRESET_COLORS[4]);
  const [icon, setIcon] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const [statuses, setStatuses] = useState<StatusItem[]>([]);
  const [editingStatusId, setEditingStatusId] = useState<string | null>(null);
  const [editingStatusName, setEditingStatusName] = useState("");
  const [editingStatusColor, setEditingStatusColor] = useState("");
  const [editingStatusCategory, setEditingStatusCategory] =
    useState<StatusCategory>(StatusCategory.BACKLOG);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description ?? "");
      setColor(project.color ?? PRESET_COLORS[4]);
      setIcon(project.icon ?? "");
      setStatuses(
        project.statuses.map((s) => ({
          id: s.id,
          name: s.name,
          color: s.color,
          category: s.category,
          position: s.position,
        }))
      );
    }
  }, [project]);

  const updateProject = trpc.project.update.useMutation({
    onSuccess: () => {
      utils.project.getByKey.invalidate({
        workspaceSlug: slug,
        projectKey,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const deleteProject = trpc.project.delete.useMutation({
    onSuccess: () => {
      router.push(`/${slug}`);
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Project name is required");
      return;
    }

    updateProject.mutate({
      workspaceSlug: slug,
      projectKey,
      name: name.trim(),
      description: description.trim() || null,
      color,
      icon: icon.trim() || undefined,
    });
  };

  const handleDelete = () => {
    if (deleteConfirm !== project?.name) return;
    deleteProject.mutate({
      workspaceSlug: slug,
      projectKey,
    });
  };

  const startEditStatus = (status: StatusItem) => {
    setEditingStatusId(status.id);
    setEditingStatusName(status.name);
    setEditingStatusColor(status.color);
    setEditingStatusCategory(status.category);
  };

  const cancelEditStatus = () => {
    setEditingStatusId(null);
    setEditingStatusName("");
    setEditingStatusColor("");
  };

  const moveStatus = (index: number, direction: "up" | "down") => {
    const newStatuses = [...statuses];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newStatuses.length) return;

    const temp = newStatuses[index];
    newStatuses[index] = newStatuses[targetIndex];
    newStatuses[targetIndex] = temp;

    newStatuses.forEach((s, i) => {
      s.position = i;
    });

    setStatuses(newStatuses);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Project Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure project details and workflows.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium">
            Project name
          </label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your project..."
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="icon" className="text-sm font-medium">
            Icon
          </label>
          <Input
            id="icon"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="e.g. rocket, briefcase"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Color</label>
          <div className="flex flex-wrap gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className="h-8 w-8 rounded-full border-2 transition-transform hover:scale-110"
                style={{
                  backgroundColor: c,
                  borderColor: color === c ? "white" : "transparent",
                  boxShadow: color === c ? `0 0 0 2px ${c}` : "none",
                }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </div>

        <Button type="submit" disabled={updateProject.isPending}>
          {updateProject.isPending
            ? "Saving..."
            : saved
              ? "Saved"
              : "Save changes"}
        </Button>
      </form>

      <Separator />

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Statuses</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the workflow statuses for issues in this project.
          </p>
        </div>

        <div className="space-y-2">
          {statuses.map((status, index) => (
            <div
              key={status.id}
              className="flex items-center gap-3 rounded-lg border border-border p-3"
            >
              {editingStatusId === status.id ? (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div
                    className="h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: editingStatusColor }}
                  />
                  <Input
                    value={editingStatusName}
                    onChange={(e) => setEditingStatusName(e.target.value)}
                    className="h-8 flex-1 min-w-[120px]"
                  />
                  <Select
                    value={editingStatusCategory}
                    onValueChange={(value) =>
                      setEditingStatusCategory(value as StatusCategory)
                    }
                  >
                    <SelectTrigger className="h-8 w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {STATUS_CATEGORY_CONFIG[cat].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="color"
                    value={editingStatusColor}
                    onChange={(e) => setEditingStatusColor(e.target.value)}
                    className="h-8 w-12 cursor-pointer p-0.5"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setStatuses((prev) =>
                        prev.map((s) =>
                          s.id === status.id
                            ? {
                                ...s,
                                name: editingStatusName,
                                color: editingStatusColor,
                                category: editingStatusCategory,
                              }
                            : s
                        )
                      );
                      cancelEditStatus();
                    }}
                  >
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={cancelEditStatus}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === 0}
                      onClick={() => moveStatus(index, "up")}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m18 15-6-6-6 6" />
                      </svg>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === statuses.length - 1}
                      onClick={() => moveStatus(index, "down")}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </Button>
                  </div>
                  <div
                    className="h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: status.color }}
                  />
                  <span className="flex-1 text-sm font-medium">
                    {status.name}
                  </span>
                  <Badge variant="secondary" className="text-xs">
                    {STATUS_CATEGORY_CONFIG[status.category]?.label ??
                      status.category}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => startEditStatus(status)}
                  >
                    Edit
                  </Button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <Separator />

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-destructive">
            Danger zone
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Permanently delete this project and all of its issues. This action
            cannot be undone.
          </p>
        </div>
        <Button
          variant="destructive"
          onClick={() => setShowDeleteDialog(true)}
        >
          Delete project
        </Button>
      </div>

      <Dialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete project</DialogTitle>
            <DialogDescription>
              This action is permanent. All issues, sprints, and settings will
              be lost.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <label className="text-sm font-medium">
              Type <span className="font-bold">{project?.name}</span> to
              confirm
            </label>
            <Input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder={project?.name}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteDialog(false);
                setDeleteConfirm("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={
                deleteConfirm !== project?.name ||
                deleteProject.isPending
              }
              onClick={handleDelete}
            >
              {deleteProject.isPending
                ? "Deleting..."
                : "Delete project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
