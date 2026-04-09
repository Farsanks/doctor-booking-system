"use client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { LayoutDashboard, CalendarDays, FileText } from "lucide-react";

const SIDEBAR_ITEMS = [
  { href: "/doctor-dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/doctor-appointments", label: "Appointments", icon: CalendarDays },
  { href: "/doctor-leaves", label: "Leave Requests", icon: FileText },
];

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayout
      sidebarItems={SIDEBAR_ITEMS}
      sidebarTitle="Doctor Portal"
      sidebarSubtitle="My Workspace"
    >
      {children}
    </DashboardLayout>
  );
}
