"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { generateProjectKey } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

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

export default function NewProjectPage() {
  const router = useRouter();
  const params = useParams<{ workspaceSlug: string }>();
  const slug = params.workspaceSlug;

  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyTouched, setKeyTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(PRESET_COLORS[4]);
  const [error, setError] = useState("");

  const createProject = trpc.project.create.useMutation({
    onSuccess: (project) => {
      router.push(`/${slug}/${project.key}`);
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  useEffect(() => {
    if (!keyTouched && name) {
      setKey(generateProjectKey(name));
    }
  }, [name, keyTouched]);

  const handleKeyChange = (value: string) => {
    setKeyTouched(true);
    const cleaned = value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);
    setKey(cleaned);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Project name is required");
      return;
    }

    if (key.length < 2 || key.length > 5) {
      setError("Project key must be 2-5 characters");
      return;
    }

    createProject.mutate({
      workspaceSlug: slug,
      name: name.trim(),
      key,
      description: description.trim() || undefined,
      color,
    });
  };

  return (
    <div className="mx-auto max-w-xl p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Create a new project</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Projects contain issues, sprints, and settings for your team.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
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
            placeholder="My Project"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="key" className="text-sm font-medium">
            Project key
          </label>
          <Input
            id="key"
            placeholder="PRJ"
            value={key}
            onChange={(e) => handleKeyChange(e.target.value)}
            maxLength={5}
          />
          <p className="text-xs text-muted-foreground">
            Used as a prefix for issue identifiers (e.g. {key || "PRJ"}-1).
            Must be 2-5 uppercase letters.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>
          <Textarea
            id="description"
            placeholder="What is this project about?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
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
                  boxShadow:
                    color === c
                      ? `0 0 0 2px ${c}`
                      : "none",
                }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={createProject.isPending}>
            {createProject.isPending ? "Creating..." : "Create project"}
          </Button>
        </div>
      </form>
    </div>
  );
}
