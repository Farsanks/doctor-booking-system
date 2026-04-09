"use client";
export const dynamic = "force-dynamic";

import { motion } from "framer-motion";
import { CalendarDays, Clock, CheckCircle2, XCircle, TrendingUp, User } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDoctorAppointments } from "@/hooks/use-doctors";
import { useAuthStore } from "@/store/auth.store";
import { Appointment } from "@/types";

export default function DoctorDashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useDoctorAppointments();
  const appointments: Appointment[] = data?.results ?? [];

  const today = new Date().toISOString().split("T")[0];
  const todayAppts = appointments.filter((a) => a.appointment_date === today);
  const upcoming = appointments.filter(
    (a) => a.appointment_date >= today && a.status === "confirmed"
  );
  const completed = appointments.filter((a) => a.status === "completed");
  const cancelled = appointments.filter((a) => a.status === "cancelled");

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold">
          Good {new Date().getHours() < 12 ? "morning" : "afternoon"},{" "}
          Dr. {user?.full_name.split(" ")[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Here&apos;s your practice overview for today.
        </p>
      </motion.div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Today's Patients" value={isLoading ? "—" : todayAppts.length} icon={User} color="blue" index={0} />
        <StatCard title="Upcoming" value={isLoading ? "—" : upcoming.length} icon={CalendarDays} color="violet" index={1} />
        <StatCard title="Completed" value={isLoading ? "—" : completed.length} icon={CheckCircle2} color="emerald" index={2} />
        <StatCard title="Cancelled" value={isLoading ? "—" : cancelled.length} icon={XCircle} color="amber" index={3} />
      </div>

      {/* Today's appointments */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Today&apos;s Schedule</h2>
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        ) : todayAppts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <CalendarDays className="mb-2 h-10 w-10 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">No appointments scheduled for today.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayAppts.map((appt, i) => (
              <AppointmentCard key={appt.id} appointment={appt} showCustomer showDoctor={false} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* Recent appointments */}
      {!isLoading && appointments.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="mb-4 font-semibold">Recent Appointments</h2>
          <div className="space-y-3">
            {appointments.slice(0, 5).map((appt, i) => (
              <AppointmentCard key={appt.id} appointment={appt} showCustomer showDoctor={false} index={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
