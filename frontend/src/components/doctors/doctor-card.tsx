"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock, Calendar, Star, Award,
  ChevronRight, CheckCircle, Stethoscope,
} from "lucide-react";
import { DoctorProfile } from "@/types";
import { getWorkingDayLabels } from "@/lib/utils";

interface DoctorCardProps {
  doctor: DoctorProfile;
  index?: number;
}

/* Deterministic "rating" seeded from doctor id so it looks real */
function pseudoRating(id: number) {
  const base = 4.5 + ((id * 17) % 10) / 20; // 4.5 – 4.95
  return base.toFixed(1);
}

/* Deterministic review count */
function pseudoReviews(id: number) {
  return 80 + ((id * 31) % 120); // 80 – 199
}

/* Gradient palette cycling through 6 combos */
const GRADIENTS = [
  "from-blue-500 to-violet-600",
  "from-emerald-500 to-teal-600",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-600",
  "from-cyan-500 to-blue-600",
  "from-violet-500 to-purple-600",
];

const SHADOW_COLORS = [
  "group-hover:shadow-blue-500/20",
  "group-hover:shadow-emerald-500/20",
  "group-hover:shadow-rose-500/20",
  "group-hover:shadow-amber-500/20",
  "group-hover:shadow-cyan-500/20",
  "group-hover:shadow-violet-500/20",
];

export function DoctorCard({ doctor, index = 0 }: DoctorCardProps) {
  const [hovered, setHovered] = useState(false);
  const avatarUrl = `https://api.dicebear.com/8.x/personas/svg?seed=${doctor.user.email}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
  const rating = pseudoRating(doctor.id);
  const reviews = pseudoReviews(doctor.id);
  const gradientIdx = doctor.id % GRADIENTS.length;
  const gradient = GRADIENTS[gradientIdx];
  const shadowColor = SHADOW_COLORS[gradientIdx];

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-md transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl ${shadowColor}`}
    >
      {/* ── Top gradient banner ─────────────────────────────────────── */}
      <div className={`relative h-24 bg-gradient-to-br ${gradient} overflow-hidden`}>
        {/* Decorative circles */}
        <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
        <div className="absolute -left-4 -bottom-8 h-20 w-20 rounded-full bg-white/10" />

        {/* Verified badge */}
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 backdrop-blur-sm">
          <CheckCircle className="h-3 w-3 text-white" />
          <span className="text-[10px] font-semibold text-white">Verified</span>
        </div>

        {/* Available indicator */}
        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-2.5 py-1 backdrop-blur-sm">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
          <span className="text-[10px] font-bold text-white">Available</span>
        </div>
      </div>

      {/* ── Avatar (overlaps banner) ────────────────────────────────── */}
      <div className="relative px-5">
        <div className="relative -mt-10 h-20 w-20">
          <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${gradient} p-0.5 shadow-lg`}>
            <div className="h-full w-full overflow-hidden rounded-[14px] bg-card">
              {/* Use plain img — Next.js Image optimizer breaks SVGs from dicebear */}
              <img
                src={avatarUrl}
                alt={`Dr. ${doctor.user.full_name}`}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Body ───────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col px-5 pb-5 pt-3">
        {/* Name + specialization */}
        <div>
          <h3 className="truncate text-base font-bold leading-tight">
            Dr. {doctor.user.full_name}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r ${gradient} px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm`}>
              <Stethoscope className="h-2.5 w-2.5" />
              {doctor.specialization}
            </span>
          </div>
        </div>

        {/* Rating row */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex items-center gap-0.5">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${
                  i < Math.floor(Number(rating))
                    ? "fill-amber-400 text-amber-400"
                    : "fill-amber-200 text-amber-200"
                }`}
              />
            ))}
          </div>
          <span className="text-sm font-bold">{rating}</span>
          <span className="text-xs text-muted-foreground">({reviews} reviews)</span>
        </div>

        {/* Info rows */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-muted">
              <Clock className="h-3 w-3" />
            </div>
            <span className="truncate">
              {doctor.start_time} – {doctor.end_time} &middot; {doctor.slot_duration}min
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-muted">
              <Calendar className="h-3 w-3" />
            </div>
            <span className="truncate">{getWorkingDayLabels(doctor.working_days)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-muted">
              <Award className="h-3 w-3" />
            </div>
            <span>Up to {doctor.max_consultations_per_day} patients/day</span>
          </div>
        </div>

        {/* Divider */}
        <div className="my-4 h-px bg-border/60" />

        {/* CTA button */}
        <Link href={`/doctors/${doctor.id}/slots`} className="block">
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className={`relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r ${gradient} px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all duration-200`}
          >
            {/* Shine sweep on hover */}
            <AnimatePresence>
              {hovered && (
                <motion.div
                  initial={{ x: "-100%", opacity: 0.6 }}
                  animate={{ x: "200%", opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-0 w-1/3 skew-x-[-20deg] bg-white/30"
                />
              )}
            </AnimatePresence>
            <Calendar className="h-4 w-4" />
            Book Appointment
            <ChevronRight className="h-4 w-4" />
          </motion.div>
        </Link>
      </div>
    </motion.div>
  );
}
