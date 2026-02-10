import { create } from "zustand";
import { Priority } from "@/generated/prisma/enums";

interface FilterState {
  statuses: string[];
  priorities: Priority[];
  assigneeIds: string[];
  labelIds: string[];
  sprintIds: string[];
  search: string;
  setStatuses: (statuses: string[]) => void;
  setPriorities: (priorities: Priority[]) => void;
  setAssigneeIds: (ids: string[]) => void;
  setLabelIds: (ids: string[]) => void;
  setSprintIds: (ids: string[]) => void;
  setSearch: (search: string) => void;
  clearAll: () => void;
  hasActiveFilters: () => boolean;
}

export const useFilterStore = create<FilterState>((set, get) => ({
  statuses: [],
  priorities: [],
  assigneeIds: [],
  labelIds: [],
  sprintIds: [],
  search: "",
  setStatuses: (statuses) => set({ statuses }),
  setPriorities: (priorities) => set({ priorities }),
  setAssigneeIds: (ids) => set({ assigneeIds: ids }),
  setLabelIds: (ids) => set({ labelIds: ids }),
  setSprintIds: (ids) => set({ sprintIds: ids }),
  setSearch: (search) => set({ search }),
  clearAll: () =>
    set({
      statuses: [],
      priorities: [],
      assigneeIds: [],
      labelIds: [],
      sprintIds: [],
      search: "",
    }),
  hasActiveFilters: () => {
    const s = get();
    return (
      s.statuses.length > 0 ||
      s.priorities.length > 0 ||
      s.assigneeIds.length > 0 ||
      s.labelIds.length > 0 ||
      s.sprintIds.length > 0 ||
      s.search.length > 0
    );
  },
}));
