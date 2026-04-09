"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Clock, CheckCircle2 } from "lucide-react";
import { Slot } from "@/types";
import { formatTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface SlotGridProps {
  slots: Slot[];
  selectedSlot: string | null;
  onSelect: (startTime: string) => void;
  isLoading?: boolean;
}

export function SlotGrid({ slots, selectedSlot, onSelect, isLoading }: SlotGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-12 text-center">
        <Clock className="mb-3 h-10 w-10 text-muted-foreground/40" />
        <p className="font-medium text-muted-foreground">No slots available</p>
        <p className="mt-1 text-sm text-muted-foreground/70">
          The doctor is not available on this date.
        </p>
      </div>
    );
  }

  const available = slots.filter((s) => s.is_available);
  const booked = slots.filter((s) => !s.is_available);

  return (
    <div className="space-y-4">
      {available.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Available ({available.length})
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            <AnimatePresence>
              {available.map((slot, i) => {
                const isSelected = selectedSlot === slot.start_time;
                return (
                  <motion.button
                    key={slot.start_time}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.04 }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onSelect(slot.start_time)}
                    className={cn(
                      "relative flex flex-col items-center justify-center rounded-xl border-2 p-3 text-sm font-medium transition-all duration-200",
                      isSelected
                        ? "border-blue-500 bg-gradient-to-br from-blue-500 to-violet-500 text-white shadow-lg shadow-blue-500/30"
                        : "border-border bg-card hover:border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                    )}
                  >
                    {isSelected && (
                      <CheckCircle2 className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-white/80" />
                    )}
                    <span className="text-xs font-bold">{formatTime(slot.start_time)}</span>
                    <span className={cn("text-[10px]", isSelected ? "text-white/70" : "text-muted-foreground")}>
                      {formatTime(slot.end_time)}
                    </span>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}

      {booked.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Booked ({booked.length})
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {booked.map((slot) => (
              <div
                key={slot.start_time}
                className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border/50 bg-muted/30 p-3 opacity-50"
              >
                <span className="text-xs font-bold line-through text-muted-foreground">
                  {formatTime(slot.start_time)}
                </span>
                <span className="text-[10px] text-muted-foreground">Booked</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
