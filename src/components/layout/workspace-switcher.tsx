"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Check, ChevronsUpDown } from "lucide-react";
import { trpc } from "@/trpc/client";
import { cn } from "@/lib/utils";

export function WorkspaceSwitcher() {
  const router = useRouter();
  const params = useParams<{ workspaceSlug: string }>();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { data: workspaces } = trpc.workspace.list.useQuery();
  const current = workspaces?.find((w) => w.slug === params?.workspaceSlug);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent transition-colors"
      >
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground">
          {current?.name?.[0]?.toUpperCase() ?? "W"}
        </div>
        <span className="max-w-[120px] truncate font-medium">
          {current?.name ?? "Workspace"}
        </span>
        <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-md border bg-popover p-1 shadow-md">
          {workspaces?.map((ws) => (
            <button
              key={ws.id}
              className={cn(
                "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                ws.slug === params?.workspaceSlug && "bg-accent"
              )}
              onClick={() => {
                router.push(`/${ws.slug}`);
                setOpen(false);
              }}
            >
              <div className="flex h-5 w-5 items-center justify-center rounded bg-primary text-[9px] font-bold text-primary-foreground">
                {ws.name[0].toUpperCase()}
              </div>
              <span className="flex-1 truncate">{ws.name}</span>
              {ws.slug === params?.workspaceSlug && (
                <Check className="h-3.5 w-3.5" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
