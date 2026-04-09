"use client";
export const dynamic = "force-dynamic";

import { motion } from "framer-motion";
import { Calendar, Clock, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyAppointments, useCancelAppointment } from "@/hooks/use-doctors";
import { useState } from "react";
import { Appointment } from "@/types";

type Filter = "all" | "confirmed" | "pending" | "cancelled" | "completed";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Pending", value: "pending" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

export default function MyAppointmentsPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const { data, isLoading } = useMyAppointments();
  const cancelMutation = useCancelAppointment();

  // Backend returns paginated: { count, next, previous, results }
  const all: Appointment[] = data?.results ?? [];
  const filtered = filter === "all" ? all : all.filter((a) => a.status === filter);

  const stats = {
    confirmed: all.filter((a) => a.status === "confirmed").length,
    completed: all.filter((a) => a.status === "completed").length,
    cancelled: all.filter((a) => a.status === "cancelled").length,
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold">My Appointments</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track and manage all your bookings
        </p>
      </motion.div>

      {/* Stats row */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mt-6 grid grid-cols-3 gap-3"
      >
        {[
          { label: "Upcoming", value: stats.confirmed, icon: Calendar, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/30" },
          { label: "Completed", value: stats.completed, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30" },
          { label: "Cancelled", value: stats.cancelled, icon: XCircle, color: "text-red-500 bg-red-50 dark:bg-red-950/30" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className={`rounded-2xl p-4 ${color}`}>
            <Icon className="h-5 w-5 mb-1" />
            <p className="text-2xl font-bold">{isLoading ? "—" : value}</p>
            <p className="text-xs font-medium opacity-80">{label}</p>
          </div>
        ))}
      </motion.div>

      {/* Filter tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
              filter === f.value
                ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md"
                : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="mt-6 space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex gap-3">
                <Skeleton className="h-8 w-8 rounded-xl" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-3 w-48" />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
            <Calendar className="mb-3 h-12 w-12 text-muted-foreground/30" />
            <p className="font-medium text-muted-foreground">No appointments found</p>
            <p className="mt-1 text-sm text-muted-foreground/70">
              {filter === "all" ? "Book your first appointment!" : `No ${filter} appointments.`}
            </p>
          </div>
        ) : (
          filtered.map((appt, i) => (
            <AppointmentCard
              key={appt.id}
              appointment={appt}
              onCancel={(id) => cancelMutation.mutate(id)}
              cancelling={cancelMutation.isPending}
              index={i}
            />
          ))
        )}
      </div>
    </div>
  );
}
