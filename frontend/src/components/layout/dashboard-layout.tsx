"use client";
import { Navbar } from "./navbar";
import { Sidebar } from "./sidebar";
import { LucideIcon } from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
  sidebarItems: { href: string; label: string; icon: LucideIcon }[];
  sidebarTitle: string;
  sidebarSubtitle?: string;
}

export function DashboardLayout({
  children,
  sidebarItems,
  sidebarTitle,
  sidebarSubtitle,
}: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        <Sidebar
          items={sidebarItems}
          title={sidebarTitle}
          subtitle={sidebarSubtitle}
        />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
