"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/trpc/client";
import { slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState("");

  const createWorkspace = trpc.workspace.create.useMutation({
    onSuccess: (workspace) => {
      router.push(`/${workspace.slug}`);
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  useEffect(() => {
    if (!slugTouched) {
      setSlug(slugify(name));
    }
  }, [name, slugTouched]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Workspace name is required");
      return;
    }

    if (!slug.trim()) {
      setError("Slug is required");
      return;
    }

    createWorkspace.mutate({ name: name.trim(), slug: slug.trim() });
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-md space-y-8 px-4">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <span className="text-lg font-bold text-primary-foreground">P</span>
          </div>
          <h1 className="text-2xl font-bold">Create your workspace</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Workspaces are shared environments where teams can work on projects
            together.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Workspace name
            </label>
            <Input
              id="name"
              placeholder="My Workspace"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="slug" className="text-sm font-medium">
              Workspace URL
            </label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                app.pmtoo.com/
              </span>
              <Input
                id="slug"
                placeholder="my-workspace"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={createWorkspace.isPending}
          >
            {createWorkspace.isPending ? "Creating..." : "Create workspace"}
          </Button>
        </form>
      </div>
    </div>
  );
}
