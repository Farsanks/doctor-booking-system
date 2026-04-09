"use client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { LayoutDashboard, Users, FileText } from "lucide-react";

const SIDEBAR_ITEMS = [
  { href: "/admin-dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin-doctors", label: "Manage Doctors", icon: Users },
  { href: "/admin-leaves", label: "Leave Requests", icon: FileText },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayout
      sidebarItems={SIDEBAR_ITEMS}
      sidebarTitle="Admin Panel"
      sidebarSubtitle="Superadmin"
    >
      {children}
    </DashboardLayout>
  );
}
