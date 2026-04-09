"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays } from "lucide-react";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDoctorAppointments } from "@/hooks/use-doctors";
import { Appointment } from "@/types";

type Filter = "all" | "confirmed" | "pending" | "completed" | "cancelled";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Pending", value: "pending" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

export default function DoctorAppointmentsPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const { data, isLoading } = useDoctorAppointments();
  const all: Appointment[] = data?.results ?? [];
  const filtered = filter === "all" ? all : all.filter((a) => a.status === filter);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold">Appointments</h1>
        <p className="mt-1 text-sm text-muted-foreground">All patient appointments</p>
      </motion.div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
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
            {f.value !== "all" && !isLoading && (
              <span className="ml-1.5 opacity-70">
                ({all.filter((a) => a.status === f.value).length})
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
            <CalendarDays className="mb-3 h-12 w-12 text-muted-foreground/30" />
            <p className="font-medium text-muted-foreground">No appointments found</p>
          </div>
        ) : (
          filtered.map((appt, i) => (
            <AppointmentCard key={appt.id} appointment={appt} showCustomer showDoctor={false} index={i} />
          ))
        )}
      </div>
    </div>
  );
}
