"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

const PRESET_LABEL_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#6b7280",
  "#1e293b",
];

export default function LabelsPage() {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const slug = params.workspaceSlug;
  const projectKey = params.projectKey;
  const utils = trpc.useUtils();

  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(PRESET_LABEL_COLORS[5]);
  const [createError, setCreateError] = useState("");

  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");

  const { data: labels, isLoading } = trpc.label.list.useQuery({
    workspaceSlug: slug,
    projectKey,
  });

  const createLabel = trpc.label.create.useMutation({
    onSuccess: () => {
      utils.label.list.invalidate({ workspaceSlug: slug, projectKey });
      setNewName("");
      setNewColor(PRESET_LABEL_COLORS[5]);
      setCreateError("");
    },
    onError: (err) => {
      setCreateError(err.message);
    },
  });

  const updateLabel = trpc.label.update.useMutation({
    onSuccess: () => {
      utils.label.list.invalidate({ workspaceSlug: slug, projectKey });
      setEditId(null);
    },
  });

  const deleteLabel = trpc.label.delete.useMutation({
    onSuccess: () => {
      utils.label.list.invalidate({ workspaceSlug: slug, projectKey });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");

    if (!newName.trim()) {
      setCreateError("Label name is required");
      return;
    }

    createLabel.mutate({
      workspaceSlug: slug,
      projectKey,
      name: newName.trim(),
      color: newColor,
    });
  };

  const handleUpdate = (labelId: string) => {
    if (!editName.trim()) return;

    updateLabel.mutate({
      workspaceSlug: slug,
      labelId,
      name: editName.trim(),
      color: editColor,
    });
  };

  const startEdit = (label: { id: string; name: string; color: string }) => {
    setEditId(label.id);
    setEditName(label.name);
    setEditColor(label.color);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Labels</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create and manage labels to categorize issues.
        </p>
      </div>

      <div className="rounded-lg border border-border p-4 space-y-4">
        <h3 className="text-sm font-semibold">Create label</h3>
        <form onSubmit={handleCreate} className="space-y-3">
          {createError && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {createError}
            </div>
          )}
          <div className="flex items-center gap-3">
            <div className="flex flex-wrap gap-1.5">
              {PRESET_LABEL_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
                  style={{
                    backgroundColor: c,
                    borderColor: newColor === c ? "white" : "transparent",
                    boxShadow: newColor === c ? `0 0 0 2px ${c}` : "none",
                  }}
                  onClick={() => setNewColor(c)}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Label name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" size="sm" disabled={createLabel.isPending}>
              {createLabel.isPending ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      </div>

      <Separator />

      {!labels || labels.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12">
          <h3 className="text-sm font-semibold">No labels yet</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Create a label above to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {labels.map((label) => (
            <div
              key={label.id}
              className="flex items-center gap-3 rounded-lg border border-border p-3"
            >
              {editId === label.id ? (
                <div className="flex flex-1 items-center gap-2">
                  <Input
                    type="color"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    className="h-8 w-10 cursor-pointer p-0.5"
                  />
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-8 flex-1"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={updateLabel.isPending}
                    onClick={() => handleUpdate(label.id)}
                  >
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditId(null)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <>
                  <div
                    className="h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: label.color }}
                  />
                  <span className="flex-1 text-sm font-medium">
                    {label.name}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => startEdit(label)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={deleteLabel.isPending}
                    onClick={() =>
                      deleteLabel.mutate({
                        workspaceSlug: slug,
                        labelId: label.id,
                      })
                    }
                    className="text-destructive hover:text-destructive"
                  >
                    Delete
                  </Button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
