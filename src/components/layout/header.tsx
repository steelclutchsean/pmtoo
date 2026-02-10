"use client";

import { useParams, usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { Search, Sun, Moon, LogOut, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUIStore } from "@/stores/ui.store";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";

export function Header() {
  const params = useParams<{ workspaceSlug: string; projectKey: string }>();
  const pathname = usePathname();
  const { setCommandPaletteOpen } = useUIStore();
  const { user } = useCurrentUser();
  const { theme, setTheme } = useTheme();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const breadcrumbs = buildBreadcrumbs(pathname, params);

  return (
    <header className="flex h-12 items-center justify-between border-b px-4">
      <nav className="flex items-center gap-1 text-sm">
        {breadcrumbs.map((crumb, i) => (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && (
              <span className="text-muted-foreground mx-1">/</span>
            )}
            {crumb.href ? (
              <Link
                href={crumb.href}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {crumb.label}
              </Link>
            ) : (
              <span className="font-medium">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 text-muted-foreground"
          onClick={() => setCommandPaletteOpen(true)}
        >
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline text-xs">Search</span>
          <kbd className="hidden sm:inline pointer-events-none rounded border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>

        <div ref={menuRef} className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground hover:opacity-90 transition-opacity"
          >
            {user?.name?.[0]?.toUpperCase() ?? "U"}
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-md border bg-popover p-1 shadow-md">
              <div className="px-2 py-1.5 text-sm">
                <p className="font-medium">{user?.name}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
              <div className="my-1 h-px bg-border" />
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                onClick={() => setUserMenuOpen(false)}
              >
                <UserIcon className="h-4 w-4" />
                Profile
              </Link>
              <button
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent text-destructive"
                onClick={() => signOut({ callbackUrl: "/login" })}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function buildBreadcrumbs(
  pathname: string,
  params: { workspaceSlug?: string; projectKey?: string } | null
) {
  const crumbs: { label: string; href?: string }[] = [];
  if (!params?.workspaceSlug) return crumbs;

  const slug = params.workspaceSlug;

  const segments = pathname.split("/").filter(Boolean);

  if (segments.length > 1 && segments[0] === slug) {
    crumbs.push({ label: slug, href: `/${slug}` });

    if (params.projectKey) {
      crumbs.push({
        label: params.projectKey,
        href: `/${slug}/${params.projectKey}/issues`,
      });

      const after = segments.slice(2);
      if (after.length > 0) {
        const pageName = after[0];
        if (pageName !== params.projectKey) {
          crumbs.push({
            label: pageName.charAt(0).toUpperCase() + pageName.slice(1),
          });
        }
      }
    } else {
      const pageName = segments[segments.length - 1];
      if (pageName !== slug) {
        crumbs.push({
          label: pageName.charAt(0).toUpperCase() + pageName.slice(1),
        });
      }
    }
  }

  return crumbs;
}
