"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import {
  Search, SlidersHorizontal, Stethoscope,
  Users, Star, Clock, RefreshCw, X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { useDoctors } from "@/hooks/use-doctors";

// ── Skeleton card ─────────────────────────────────────────────────────────────
function DoctorCardSkeleton({ index }: { index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-sm"
    >
      <div className="h-24 animate-pulse bg-gradient-to-r from-muted via-muted/40 to-muted" />
      <div className="px-5 pb-5 pt-3">
        <div className="-mt-10 mb-3 h-20 w-20 animate-pulse rounded-2xl bg-muted" />
        <div className="h-4 w-36 animate-pulse rounded-lg bg-muted" />
        <div className="mt-2 h-5 w-24 animate-pulse rounded-full bg-muted" />
        <div className="mt-3 flex gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-3.5 w-3.5 animate-pulse rounded bg-muted" />
          ))}
          <div className="ml-2 h-3.5 w-16 animate-pulse rounded bg-muted" />
        </div>
        <div className="mt-3 space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-muted" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
          <div className="h-3 w-3/5 animate-pulse rounded bg-muted" />
        </div>
        <div className="my-4 h-px bg-border/40" />
        <div className="h-10 w-full animate-pulse rounded-2xl bg-muted" />
      </div>
    </motion.div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="relative mb-6">
        <div className="flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-blue-50 to-violet-50 dark:from-blue-950/40 dark:to-violet-950/40">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-violet-100 dark:from-blue-900/50 dark:to-violet-900/50">
            <Stethoscope className="h-10 w-10 text-blue-400 dark:text-blue-500" />
          </div>
        </div>
        {[
          { top: "0", right: "8px", delay: 0 },
          { bottom: "8px", left: "0", delay: 0.3 },
          { top: "50%", right: "-8px", delay: 0.6 },
        ].map((style, i) => (
          <motion.div
            key={i}
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2, delay: style.delay, repeat: Infinity }}
            className="absolute h-3 w-3 rounded-full bg-gradient-to-br from-blue-400 to-violet-500"
            style={{ top: style.top, right: style.right, bottom: style.bottom, left: style.left }}
          />
        ))}
      </div>
      <h3 className="text-xl font-bold">No doctors found</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        We couldn&apos;t find any doctors matching your search. Try different keywords or clear your filters.
      </p>
      <Button variant="gradient" className="mt-6 gap-2" onClick={onClear}>
        <X className="h-4 w-4" />
        Clear all filters
      </Button>
    </div>
  );
}

// ── Error state ───────────────────────────────────────────────────────────────
function ErrorState({ onRetry, error }: { onRetry: () => void; error: unknown }) {
  const axiosError = error as any;
  const status = axiosError?.response?.status;
  const isOffline = !axiosError?.response;

  const title = isOffline
    ? "Backend server is offline"
    : status === 401
    ? "Please log in to view doctors"
    : "Failed to load doctors";

  const message = isOffline
    ? "Make sure the Django backend is running on http://localhost:8000 and try again."
    : status === 401
    ? "You need to be logged in to view the doctors list."
    : "Something went wrong. Please check your connection and try again.";

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40">
          <RefreshCw className="h-8 w-8 text-red-400" />
        </div>
      </div>
      <h3 className="mt-5 text-xl font-bold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{message}</p>
      <div className="mt-6 flex gap-3">
        {status === 401 ? (
          <Button variant="gradient" asChild>
            <a href="/login">Go to Login</a>
          </Button>
        ) : (
          <Button variant="outline" className="gap-2" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

// ── Specialization chips ──────────────────────────────────────────────────────
const SPECIALIZATIONS = [
  { label: "All", emoji: "🏥" },
  { label: "Cardiology", emoji: "❤️" },
  { label: "Dermatology", emoji: "🧴" },
  { label: "Neurology", emoji: "🧠" },
  { label: "Orthopedics", emoji: "🦴" },
  { label: "Pediatrics", emoji: "👶" },
  { label: "General", emoji: "🩺" },
];

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DoctorsPage() {
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("All");

  const params: Record<string, string> = {};
  if (search) params.search = search;
  if (specialization !== "All") params.specialization = specialization;

  const { data, isLoading, isError, error, refetch } = useDoctors(params);
  const doctors = data?.results ?? [];

  const clearFilters = () => {
    setSearch("");
    setSpecialization("All");
  };

  // Determine which state to show — single key drives AnimatePresence correctly
  const gridState = isLoading
    ? "loading"
    : isError
    ? "error"
    : doctors.length === 0
    ? "empty"
    : "cards";

  return (
    <div className="min-h-screen bg-background">

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-violet-700 px-4 py-20 text-white sm:px-6">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-violet-400/10 blur-3xl" />
          <div className="absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 rounded-full bg-blue-400/10 blur-3xl" />
        </div>

        {[
          { icon: "💊", top: "15%", left: "8%", delay: 0 },
          { icon: "🩺", top: "20%", right: "10%", delay: 0.5 },
          { icon: "🏥", bottom: "20%", left: "12%", delay: 1 },
          { icon: "💉", bottom: "15%", right: "8%", delay: 1.5 },
        ].map((item, i) => (
          <motion.div
            key={i}
            className="pointer-events-none absolute hidden text-2xl opacity-20 lg:block"
            style={{ top: item.top, left: item.left, right: item.right, bottom: item.bottom }}
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 3, delay: item.delay, repeat: Infinity, ease: "easeInOut" }}
          >
            {item.icon}
          </motion.div>
        ))}

        <div className="relative mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-medium backdrop-blur-sm"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Trusted by 10,000+ patients worldwide
            </motion.div>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Find Your{" "}
              <span className="relative">
                <span className="relative z-10">Perfect Doctor</span>
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.6, duration: 0.5 }}
                  className="absolute bottom-1 left-0 right-0 z-0 h-3 origin-left rounded-full bg-white/20"
                />
              </span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-blue-100">
              Book appointments with top-rated specialists instantly.
              <br className="hidden sm:block" />
              No waiting rooms. No hassle.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            className="mt-10 flex flex-wrap justify-center gap-6"
          >
            {[
              { icon: Users, value: "500+", label: "Doctors" },
              { icon: Star, value: "4.9", label: "Avg Rating" },
              { icon: Clock, value: "Same-day", label: "Slots" },
            ].map(({ icon: Icon, value, label }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur-sm"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <p className="text-base font-bold leading-none">{value}</p>
                  <p className="mt-0.5 text-xs text-blue-200">{label}</p>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* ── Sticky search + filter bar ────────────────────────────────── */}
      <div className="sticky top-16 z-30 border-b border-border/50 bg-background/90 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="mx-auto max-w-7xl space-y-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by doctor name or specialization..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 rounded-2xl pl-11 pr-10 text-sm"
            />
            <AnimatePresence>
              {search && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-muted-foreground" />
            {SPECIALIZATIONS.map((s) => {
              const active = specialization === s.label;
              return (
                <motion.button
                  key={s.label}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setSpecialization(s.label)}
                  className={`shrink-0 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    active
                      ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-500/25"
                      : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  <span>{s.emoji}</span>
                  {s.label}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Doctor grid ───────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">

        {/* Result count */}
        {gridState === "cards" && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 text-sm text-muted-foreground"
          >
            Showing{" "}
            <span className="font-semibold text-foreground">{doctors.length}</span>{" "}
            doctor{doctors.length !== 1 ? "s" : ""}
            {specialization !== "All" && (
              <> in <span className="font-semibold text-foreground">{specialization}</span></>
            )}
          </motion.p>
        )}

        {/*
          Single AnimatePresence child keyed by gridState.
          This eliminates the "multiple children in wait mode" warning —
          only one <motion.div> exists at a time.
        */}
        <AnimatePresence mode="wait">
          {gridState === "loading" && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <DoctorCardSkeleton key={i} index={i} />
              ))}
            </motion.div>
          )}

          {gridState === "error" && (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <ErrorState onRetry={() => refetch()} error={error} />
            </motion.div>
          )}

          {gridState === "empty" && (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <EmptyState onClear={clearFilters} />
            </motion.div>
          )}

          {gridState === "cards" && (
            <motion.div
              key="cards"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {doctors.map((doctor, i) => (
                <DoctorCard key={doctor.id} doctor={doctor} index={i} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
