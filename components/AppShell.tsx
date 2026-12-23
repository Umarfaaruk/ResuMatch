"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileEdit,
  KanbanSquare,
  MessageSquareText,
  Briefcase,
  GraduationCap,
  Library,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { DemoBanner, DemoProvider } from "@/components/DemoMode";
import { UserMenu } from "@/components/UserMenu";
import { ReportIssueDialog } from "@/components/ReportIssueDialog";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Browse Jobs", icon: Briefcase },
  { href: "/internships", label: "Internships", icon: GraduationCap },
  { href: "/resume", label: "My Resume", icon: FileEdit },
  { href: "/applications", label: "Applications", icon: KanbanSquare },
  { href: "/interview", label: "Interview Prep", icon: MessageSquareText },
  { href: "/resources", label: "Resources", icon: Library },
];

interface AppShellProps {
  email: string;
  fullName: string | null;
  isAdmin?: boolean;
  /** Sample data, no account. */
  demo?: boolean;
  children: React.ReactNode;
}

export function AppShell({
  email,
  fullName,
  isAdmin = false,
  demo = false,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Close the mobile drawer whenever the route changes.
  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const items = React.useMemo(
    () =>
      isAdmin
        ? [...NAV, { href: "/admin", label: "Admin", icon: ShieldCheck }]
        : NAV,
    [isAdmin],
  );

  const NavLinks = () => (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <DemoProvider demo={demo}>
      <div className="min-h-screen bg-background">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
          <div className="flex h-16 items-center border-b px-6 pt-1">
            <Logo className="ml-2 text-xl" />
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <NavLinks />
          </div>
          <div className="space-y-2 border-t p-4">
            <ReportIssueDialog />
            <UserMenu email={email} fullName={fullName} />
          </div>
        </aside>

        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-card px-4 lg:hidden">
          <Link href="/dashboard" className="flex items-center pt-1">
            <Logo className="ml-2 text-xl" />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </header>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-foreground/40"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-card shadow-xl">
              <div className="flex h-16 items-center justify-between border-b px-6 pt-1">
                <Logo className="ml-2 text-xl" />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <NavLinks />
              </div>
              <div className="space-y-2 border-t p-4">
                <ReportIssueDialog />
                <UserMenu email={email} fullName={fullName} />
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <main className="lg:pl-64">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <DemoBanner />
            {children}
          </div>
        </main>
      </div>
    </DemoProvider>
  );
}
