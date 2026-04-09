"use client";

import { motion } from "framer-motion";
import { Calendar, Clock, User, X } from "lucide-react";
import { Appointment } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatShortDate, formatTime, getStatusColor } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface AppointmentCardProps {
  appointment: Appointment;
  onCancel?: (id: number) => void;
  cancelling?: boolean;
  showDoctor?: boolean;
  showCustomer?: boolean;
  index?: number;
}

export function AppointmentCard({
  appointment,
  onCancel,
  cancelling,
  showDoctor = true,
  showCustomer = false,
  index = 0,
}: AppointmentCardProps) {
  const canCancel = ["confirmed", "pending"].includes(appointment.status);

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06 }}
      className="rounded-2xl border border-border bg-card p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-3">
          {/* Name */}
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500">
              <User className="h-4 w-4 text-white" />
            </div>
            <div>
              {showDoctor && (
                <p className="text-sm font-semibold">
                  Dr. {appointment.doctor.user.full_name}
                </p>
              )}
              {showCustomer && (
                <p className="text-sm font-semibold">{appointment.customer.full_name}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {showDoctor ? appointment.doctor.specialization : appointment.customer.email}
              </p>
            </div>
          </div>

          {/* Date & time */}
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              {formatShortDate(appointment.appointment_date)}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              {formatTime(appointment.start_time)} – {formatTime(appointment.end_time)}
            </div>
          </div>

          {appointment.notes && (
            <p className="text-xs text-muted-foreground italic">"{appointment.notes}"</p>
          )}
        </div>

        {/* Status + cancel */}
        <div className="flex flex-col items-end gap-2">
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", getStatusColor(appointment.status))}>
            {appointment.status}
          </span>
          {canCancel && onCancel && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 gap-1 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onCancel(appointment.id)}
              loading={cancelling}
            >
              <X className="h-3 w-3" /> Cancel
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
