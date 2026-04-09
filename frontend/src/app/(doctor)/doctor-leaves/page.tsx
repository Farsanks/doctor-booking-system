"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { Plus, Calendar, Clock, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyLeaves, useCreateLeave } from "@/hooks/use-leaves";
import { LeaveRequest } from "@/types";
import { cn, getStatusColor, formatShortDate } from "@/lib/utils";

const STATUS_ICON: Record<string, React.ReactNode> = {
  pending: <AlertCircle className="h-4 w-4 text-amber-500" />,
  approved: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
  rejected: <XCircle className="h-4 w-4 text-red-500" />,
};

export default function DoctorLeavesPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ start_date: "", end_date: "", reason: "" });

  const { data, isLoading } = useMyLeaves();
  const createLeave = useCreateLeave();
  const leaves: LeaveRequest[] = data?.data ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createLeave.mutate(form, { onSuccess: () => { setOpen(false); setForm({ start_date: "", end_date: "", reason: "" }); } });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold">Leave Requests</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage your time off</p>
        </div>
        <Button variant="gradient" onClick={() => setOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Request Leave
        </Button>
      </motion.div>

      {/* Leave list */}
      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
        ) : leaves.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
            <Calendar className="mb-3 h-12 w-12 text-muted-foreground/30" />
            <p className="font-medium text-muted-foreground">No leave requests yet</p>
            <p className="mt-1 text-sm text-muted-foreground/70">Submit a request to take time off.</p>
          </div>
        ) : (
          leaves.map((leave, i) => (
            <motion.div
              key={leave.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {STATUS_ICON[leave.status]}
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", getStatusColor(leave.status))}>
                      {leave.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatShortDate(leave.start_date)} → {formatShortDate(leave.end_date)}
                  </div>
                  <p className="text-sm text-muted-foreground">{leave.reason}</p>
                  {leave.admin_note && (
                    <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                      <span className="font-medium">Admin note:</span> {leave.admin_note}
                    </div>
                  )}
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>Submitted</p>
                  <p className="font-medium">{formatShortDate(leave.created_at)}</p>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Create leave dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Leave</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Start Date</label>
                <Input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                  min={format(new Date(), "yyyy-MM-dd")}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">End Date</label>
                <Input
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                  min={form.start_date || format(new Date(), "yyyy-MM-dd")}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Reason</label>
              <textarea
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="Describe the reason for your leave..."
                rows={4}
                required
                minLength={10}
                className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gradient" className="flex-1" loading={createLeave.isPending}>
                Submit Request
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
