"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ListTodo,
  FolderKanban,
  Settings,
  Plus,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";
import { trpc } from "@/trpc/client";
import { useUIStore } from "@/stores/ui.store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { WorkspaceSwitcher } from "./workspace-switcher";

export function AppSidebar() {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const slug = params?.workspaceSlug ?? "";

  const { data: projects } = trpc.project.list.useQuery(
    { workspaceSlug: slug },
    { enabled: !!slug }
  );

  if (sidebarCollapsed) {
    return (
      <div className="flex h-screen w-12 flex-col items-center border-r bg-sidebar py-3">
        <Button variant="ghost" size="icon-sm" onClick={toggleSidebar}>
          <PanelLeft className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-60 flex-col border-r bg-sidebar">
      <div className="flex h-14 items-center justify-between px-3">
        <WorkspaceSwitcher />
        <Button variant="ghost" size="icon-sm" onClick={toggleSidebar}>
          <PanelLeftClose className="h-4 w-4" />
        </Button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-2">
        <SidebarLink
          href={`/${slug}`}
          icon={<LayoutDashboard className="h-4 w-4" />}
          label="Home"
          active={pathname === `/${slug}`}
        />
        <SidebarLink
          href={`/${slug}/my-issues`}
          icon={<ListTodo className="h-4 w-4" />}
          label="My Issues"
          active={pathname === `/${slug}/my-issues`}
        />

        <div className="py-2">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Projects
            </span>
            <Link href={`/${slug}/projects/new`}>
              <Plus className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
            </Link>
          </div>

          {projects?.map((project) => (
            <ProjectNavItem
              key={project.id}
              project={project}
              slug={slug}
              activeKey={params?.projectKey}
              pathname={pathname}
            />
          ))}
        </div>
      </nav>

      <div className="border-t p-2">
        <SidebarLink
          href={`/${slug}/settings`}
          icon={<Settings className="h-4 w-4" />}
          label="Settings"
          active={pathname.startsWith(`/${slug}/settings`)}
        />
      </div>
    </div>
  );
}

function SidebarLink({
  href,
  icon,
  label,
  active,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      {icon}
      {label}
    </Link>
  );
}

function ProjectNavItem({
  project,
  slug,
  activeKey,
  pathname,
}: {
  project: { key: string; name: string; color: string | null; icon: string | null };
  slug: string;
  activeKey?: string;
  pathname: string;
}) {
  const isActive = activeKey === project.key;
  const basePath = `/${slug}/${project.key}`;

  return (
    <div>
      <Link
        href={`${basePath}/issues`}
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
          isActive
            ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
      >
        <div
          className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-semibold text-white"
          style={{ backgroundColor: project.color ?? "#6366f1" }}
        >
          {project.key.slice(0, 2)}
        </div>
        <span className="flex-1 truncate">{project.name}</span>
        <ChevronRight
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground transition-transform",
            isActive && "rotate-90"
          )}
        />
      </Link>

      {isActive && (
        <div className="ml-4 space-y-0.5 border-l pl-3 pt-1">
          <SubNavLink
            href={`${basePath}/issues`}
            label="Issues"
            active={pathname.includes("/issues")}
          />
          <SubNavLink
            href={`${basePath}/board`}
            label="Board"
            active={pathname.includes("/board")}
          />
          <SubNavLink
            href={`${basePath}/sprints`}
            label="Sprints"
            active={pathname.includes("/sprints")}
          />
          <SubNavLink
            href={`${basePath}/views`}
            label="Views"
            active={pathname.includes("/views")}
          />
          <SubNavLink
            href={`${basePath}/settings`}
            label="Settings"
            active={pathname === `${basePath}/settings`}
          />
        </div>
      )}
    </div>
  );
}

function SubNavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "block rounded-md px-2 py-1 text-xs transition-colors",
        active
          ? "text-sidebar-accent-foreground font-medium"
          : "text-muted-foreground hover:text-sidebar-accent-foreground"
      )}
    >
      {label}
    </Link>
  );
}
