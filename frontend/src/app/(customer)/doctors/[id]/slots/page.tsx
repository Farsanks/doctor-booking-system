"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { format, addDays, startOfToday } from "date-fns";
import { ChevronLeft, Calendar, Clock, User, FileText, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlotGrid } from "@/components/appointments/slot-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { useSlots, useBookAppointment, useDoctors } from "@/hooks/use-doctors";
import { formatTime, getWorkingDayLabels } from "@/lib/utils";

export default function DoctorSlotsPage() {
  const params = useParams();
  const router = useRouter();
  const doctorId = Number(params.id);

  const today = startOfToday();
  const [selectedDate, setSelectedDate] = useState(addDays(today, 1));
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [step, setStep] = useState<"pick" | "confirm" | "done">("pick");

  const dateStr = format(selectedDate, "yyyy-MM-dd");

  const { data: doctorsData } = useDoctors();
  const doctor = doctorsData?.results?.find((d) => d.id === doctorId);

  const { data: slotsData, isLoading: slotsLoading } = useSlots(doctorId, dateStr);
  // Backend returns { success, data: [...slots] }
  const slots = slotsData?.data ?? [];

  const bookMutation = useBookAppointment();
  const dateStrip = Array.from({ length: 14 }, (_, i) => addDays(today, i + 1));

  const handleBook = () => {
    if (!selectedSlot) return;
    // Send start_time exactly as returned by backend e.g. "09:00:00"
    bookMutation.mutate(
      {
        doctor_id: doctorId,
        appointment_date: dateStr,
        start_time: selectedSlot,
        notes: notes || undefined,
      },
      { onSuccess: () => setStep("done") }
    );
  };

  // ── Success screen ──────────────────────────────────────────────────────────
  if (step === "done") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="w-full max-w-md rounded-3xl border border-border bg-card p-10 text-center shadow-2xl"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 260, damping: 20 }}
            className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-xl shadow-emerald-500/30"
          >
            <CheckCircle2 className="h-12 w-12 text-white" />
          </motion.div>
          <h2 className="mt-6 text-2xl font-bold">Appointment Booked!</h2>
          <p className="mt-3 text-muted-foreground">
            Your appointment with{" "}
            <span className="font-semibold text-foreground">Dr. {doctor?.user.full_name}</span> on{" "}
            <span className="font-semibold text-foreground">
              {format(selectedDate, "MMMM d, yyyy")}
            </span>{" "}
            at{" "}
            <span className="font-semibold text-foreground">
              {selectedSlot ? formatTime(selectedSlot) : ""}
            </span>{" "}
            is confirmed.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <Button variant="gradient" size="lg" onClick={() => router.push("/appointments")}>
              View My Appointments
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setStep("pick");
                setSelectedSlot(null);
                setNotes("");
              }}
            >
              Book Another Slot
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">

      {/* Doctor header */}
      <div className="mb-8 flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-xl shrink-0">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        {doctor ? (
          <div className="flex items-center gap-4">
            {/* Plain img tag — avoids Next.js SVG optimization error */}
            <div className="relative h-14 w-14 overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 to-violet-100 shrink-0">
              <img
                src={`https://api.dicebear.com/8.x/personas/svg?seed=${doctor.user.email}`}
                alt={doctor.user.full_name}
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <h1 className="text-xl font-bold">Dr. {doctor.user.full_name}</h1>
              <p className="text-sm text-muted-foreground">
                {doctor.specialization} · {getWorkingDayLabels(doctor.working_days)}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <Skeleton className="h-14 w-14 rounded-2xl shrink-0" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-56" />
            </div>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">

        {/* ── Step 1: Pick date + slot ──────────────────────────────────── */}
        {step === "pick" && (
          <motion.div
            key="pick"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            {/* Date strip */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                <h2 className="font-semibold">Select Date</h2>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {dateStrip.map((date) => {
                  const isSelected = format(date, "yyyy-MM-dd") === dateStr;
                  return (
                    <motion.button
                      key={date.toISOString()}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => { setSelectedDate(date); setSelectedSlot(null); }}
                      className={`flex shrink-0 flex-col items-center rounded-xl px-3 py-2.5 text-center transition-all ${
                        isSelected
                          ? "bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md shadow-blue-500/25"
                          : "bg-muted hover:bg-accent"
                      }`}
                    >
                      <span className={`text-[10px] font-medium uppercase ${isSelected ? "text-white/70" : "text-muted-foreground"}`}>
                        {format(date, "EEE")}
                      </span>
                      <span className="text-lg font-bold leading-tight">{format(date, "d")}</span>
                      <span className={`text-[10px] ${isSelected ? "text-white/70" : "text-muted-foreground"}`}>
                        {format(date, "MMM")}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Slot grid */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <h2 className="font-semibold">
                  Available Slots — {format(selectedDate, "EEEE, MMMM d")}
                </h2>
              </div>
              <SlotGrid
                slots={slots}
                selectedSlot={selectedSlot}
                onSelect={setSelectedSlot}
                isLoading={slotsLoading}
              />
            </div>

            {/* Continue bar */}
            <AnimatePresence>
              {selectedSlot && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="flex items-center justify-between rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-md shadow-blue-500/30">
                      <Clock className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Selected: {formatTime(selectedSlot)}</p>
                      <p className="text-xs text-muted-foreground">{format(selectedDate, "MMMM d, yyyy")}</p>
                    </div>
                  </div>
                  <Button variant="gradient" onClick={() => setStep("confirm")}>
                    Continue →
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* ── Step 2: Confirm ───────────────────────────────────────────── */}
        {step === "confirm" && (
          <motion.div
            key="confirm"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h2 className="mb-6 text-lg font-semibold">Confirm Appointment</h2>

              {/* Summary card */}
              <div className="space-y-4 rounded-2xl bg-gradient-to-br from-blue-50 to-violet-50 p-5 dark:from-blue-950/20 dark:to-violet-950/20">
                {[
                  { icon: User, label: "Doctor", value: `Dr. ${doctor?.user.full_name ?? ""}` },
                  { icon: Calendar, label: "Date", value: format(selectedDate, "EEEE, MMMM d, yyyy") },
                  { icon: Clock, label: "Time", value: selectedSlot ? formatTime(selectedSlot) : "" },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-gray-800">
                      <Icon className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="text-sm font-semibold">{value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Notes */}
              <div className="mt-5 space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  Notes <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe your symptoms or reason for visit..."
                  rows={3}
                  className="w-full resize-none rounded-xl border border-input bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="mt-6 flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setStep("pick")}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Back
                </Button>
                <Button
                  variant="gradient"
                  className="flex-1"
                  onClick={handleBook}
                  loading={bookMutation.isPending}
                >
                  Confirm Booking
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
