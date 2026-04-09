"use client";
export const dynamic = "force-dynamic";

import { motion } from "framer-motion";
import { Users, CalendarDays, CheckCircle2, Clock } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDoctors } from "@/hooks/use-doctors";
import { useAdminLeaves } from "@/hooks/use-leaves";
import { useAuthStore } from "@/store/auth.store";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import { useQuery } from "@tanstack/react-query";
import { appointmentService } from "@/services/appointment.service";
import { Appointment } from "@/types";

export default function AdminDashboardPage() {
  const { user } = useAuthStore();
  const { data: doctorsData, isLoading: doctorsLoading } = useAdminDoctors();
  const { data: leavesData, isLoading: leavesLoading } = useAdminLeaves();
  const { data: apptsData, isLoading: apptsLoading } = useQuery({
    queryKey: ["admin-appointments"],
    queryFn: appointmentService.adminAppointments,
  });

  const totalDoctors = doctorsData?.count ?? 0;
  const activeDoctors = doctorsData?.results?.filter((d) => d.is_active).length ?? 0;
  const pendingLeaves = leavesData?.results?.filter((l) => l.status === "pending").length ?? 0;
  const totalAppts = apptsData?.count ?? 0;
  const recentAppts: Appointment[] = (apptsData?.results ?? []).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome back, {user?.full_name}. Here&apos;s the system overview.
        </p>
      </motion.div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Doctors" value={doctorsLoading ? "—" : totalDoctors} icon={Users} color="blue" index={0} />
        <StatCard title="Active Doctors" value={doctorsLoading ? "—" : activeDoctors} icon={CheckCircle2} color="emerald" index={1} />
        <StatCard title="Pending Leaves" value={leavesLoading ? "—" : pendingLeaves} icon={Clock} color="amber" index={2} />
        <StatCard title="Total Appointments" value={apptsLoading ? "—" : totalAppts} icon={CalendarDays} color="violet" index={3} />
      </div>

      {/* Recent appointments */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h2 className="mb-4 font-semibold">Recent Appointments</h2>
        {apptsLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        ) : recentAppts.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No appointments yet.</p>
        ) : (
          <div className="space-y-3">
            {recentAppts.map((appt, i) => (
              <AppointmentCard key={appt.id} appointment={appt} showCustomer showDoctor index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
