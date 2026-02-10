"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { trpc } from "@/trpc/client";
import { useUIStore } from "@/stores/ui.store";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";
import {
  ListChecks,
  Columns3,
  Plus,
  Search,
  FileText,
} from "lucide-react";

export function CommandPalette() {
  const router = useRouter();
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const { commandPaletteOpen, setCommandPaletteOpen, setCreateIssueOpen } =
    useUIStore();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Debounce search query by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Cmd+K shortcut to open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  // Focus input when opened
  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery("");
      setDebouncedQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [commandPaletteOpen]);

  // Search results
  const { data: searchResults, isLoading: isSearching } =
    trpc.search.quickSearch.useQuery(
      {
        workspaceSlug: params.workspaceSlug ?? "",
        query: debouncedQuery,
        projectKey: params.projectKey,
      },
      {
        enabled: commandPaletteOpen && debouncedQuery.length > 0,
      }
    );

  // Build flat list of all items for keyboard navigation
  type ActionItem = {
    id: string;
    type: "action" | "result";
    label: string;
    onSelect: () => void;
  };

  const actions: ActionItem[] = [];

  if (params.workspaceSlug && params.projectKey) {
    actions.push({
      id: "create-issue",
      type: "action",
      label: "Create Issue",
      onSelect: () => {
        setCommandPaletteOpen(false);
        setCreateIssueOpen(true);
      },
    });
    actions.push({
      id: "go-issues",
      type: "action",
      label: "Go to Issues",
      onSelect: () => {
        setCommandPaletteOpen(false);
        router.push(
          `/${params.workspaceSlug}/${params.projectKey}/issues`
        );
      },
    });
    actions.push({
      id: "go-board",
      type: "action",
      label: "Go to Board",
      onSelect: () => {
        setCommandPaletteOpen(false);
        router.push(
          `/${params.workspaceSlug}/${params.projectKey}/board`
        );
      },
    });
    actions.push({
      id: "go-sprints",
      type: "action",
      label: "Go to Sprints",
      onSelect: () => {
        setCommandPaletteOpen(false);
        router.push(
          `/${params.workspaceSlug}/${params.projectKey}/sprints`
        );
      },
    });
  }

  const resultItems: ActionItem[] =
    searchResults?.map((issue) => ({
      id: issue.id,
      type: "result" as const,
      label: `${issue.project.key}-${issue.number} ${issue.title}`,
      onSelect: () => {
        setCommandPaletteOpen(false);
        const wsSlug = params.workspaceSlug ?? "";
        const pKey = issue.project.key;
        router.push(
          `/${wsSlug}/${pKey}/issues/${issue.project.key}-${issue.number}`
        );
      },
    })) ?? [];

  const allItems = [...actions, ...resultItems];

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < allItems.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev > 0 ? prev - 1 : allItems.length - 1
        );
      } else if (e.key === "Enter") {
        e.preventDefault();
        const selected = allItems[selectedIndex];
        if (selected) selected.onSelect();
      } else if (e.key === "Escape") {
        e.preventDefault();
        setCommandPaletteOpen(false);
      }
    },
    [allItems, selectedIndex, setCommandPaletteOpen]
  );

  if (!commandPaletteOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={() => setCommandPaletteOpen(false)}
      />

      {/* Command Dialog */}
      <div className="fixed left-1/2 top-[20%] z-50 w-full max-w-lg -translate-x-1/2">
        <div
          className="rounded-lg border border-border bg-popover shadow-2xl"
          onKeyDown={handleKeyDown}
        >
          {/* Search Input */}
          <div className="flex items-center border-b border-border px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              placeholder="Search issues or type a command..."
              className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          {/* Results */}
          <div className="max-h-[300px] overflow-y-auto p-1" ref={listRef}>
            {/* Actions */}
            {!query && (
              <div className="p-1">
                <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                  Actions
                </div>
                {actions.map((action, idx) => (
                  <div
                    key={action.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm",
                      selectedIndex === idx
                        ? "bg-accent text-accent-foreground"
                        : "hover:bg-accent hover:text-accent-foreground"
                    )}
                    onClick={action.onSelect}
                    onMouseEnter={() => setSelectedIndex(idx)}
                  >
                    {action.id === "create-issue" && (
                      <Plus className="h-4 w-4" />
                    )}
                    {action.id === "go-issues" && (
                      <ListChecks className="h-4 w-4" />
                    )}
                    {action.id === "go-board" && (
                      <Columns3 className="h-4 w-4" />
                    )}
                    {action.id === "go-sprints" && (
                      <FileText className="h-4 w-4" />
                    )}
                    {action.label}
                  </div>
                ))}
              </div>
            )}

            {/* Search Results */}
            {query && debouncedQuery && (
              <div className="p-1">
                <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                  {isSearching ? "Searching..." : "Search Results"}
                </div>
                {!isSearching && resultItems.length === 0 && (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    No results found
                  </div>
                )}
                {resultItems.map((item, idx) => {
                  const globalIdx = actions.length + idx;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm",
                        selectedIndex === globalIdx
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-accent hover:text-accent-foreground"
                      )}
                      onClick={item.onSelect}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                    >
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer hint */}
          <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
            <span className="mr-3">
              <kbd className="rounded border border-border px-1 py-0.5 text-[10px]">
                ↑↓
              </kbd>{" "}
              Navigate
            </span>
            <span className="mr-3">
              <kbd className="rounded border border-border px-1 py-0.5 text-[10px]">
                Enter
              </kbd>{" "}
              Select
            </span>
            <span>
              <kbd className="rounded border border-border px-1 py-0.5 text-[10px]">
                Esc
              </kbd>{" "}
              Close
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
