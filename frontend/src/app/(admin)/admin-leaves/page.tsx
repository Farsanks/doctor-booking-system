"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Clock, Calendar, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminLeaves, useReviewLeave } from "@/hooks/use-leaves";
import { LeaveRequest } from "@/types";
import { cn, getStatusColor, formatShortDate } from "@/lib/utils";

type Filter = "all" | "pending" | "approved" | "rejected";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
];

export default function AdminLeavesPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [reviewTarget, setReviewTarget] = useState<LeaveRequest | null>(null);
  const [action, setAction] = useState<"approve" | "reject">("approve");
  const [adminNote, setAdminNote] = useState("");

  const { data, isLoading } = useAdminLeaves(filter === "all" ? undefined : filter);
  const reviewMutation = useReviewLeave();

  const leaves: LeaveRequest[] = data?.results ?? [];

  const handleReview = () => {
    if (!reviewTarget) return;
    reviewMutation.mutate(
      { id: reviewTarget.id, action, admin_note: adminNote },
      {
        onSuccess: () => {
          setReviewTarget(null);
          setAdminNote("");
        },
      }
    );
  };

  const openReview = (leave: LeaveRequest, act: "approve" | "reject") => {
    setReviewTarget(leave);
    setAction(act);
    setAdminNote("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold">Leave Requests</h1>
        <p className="mt-1 text-sm text-muted-foreground">Review and manage doctor leave requests</p>
      </motion.div>

      {/* Summary cards */}
      {!isLoading && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Pending", value: leaves.filter((l) => l.status === "pending").length, color: "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400", icon: Clock },
            { label: "Approved", value: leaves.filter((l) => l.status === "approved").length, color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400", icon: CheckCircle2 },
            { label: "Rejected", value: leaves.filter((l) => l.status === "rejected").length, color: "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400", icon: XCircle },
          ].map(({ label, value, color, icon: Icon }) => (
            <div key={label} className={`rounded-2xl p-4 ${color}`}>
              <Icon className="h-5 w-5 mb-1" />
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs font-medium opacity-80">{label}</p>
            </div>
          ))}
        </div>
      )}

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
          </button>
        ))}
      </div>

      {/* Leave cards */}
      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)
        ) : leaves.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
            <Calendar className="mb-3 h-12 w-12 text-muted-foreground/30" />
            <p className="font-medium text-muted-foreground">No leave requests found</p>
          </div>
        ) : (
          leaves.map((leave, i) => (
            <motion.div
              key={leave.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  {/* Doctor info */}
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500">
                      <span className="text-xs font-bold text-white">
                        {leave.doctor.user.full_name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Dr. {leave.doctor.user.full_name}</p>
                      <p className="text-xs text-muted-foreground">{leave.doctor.specialization}</p>
                    </div>
                    <span className={cn("ml-2 rounded-full px-2.5 py-0.5 text-xs font-semibold", getStatusColor(leave.status))}>
                      {leave.status}
                    </span>
                  </div>

                  {/* Dates */}
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{formatShortDate(leave.start_date)}</span>
                    <span className="text-muted-foreground">→</span>
                    <span className="font-medium">{formatShortDate(leave.end_date)}</span>
                  </div>

                  {/* Reason */}
                  <p className="text-sm text-muted-foreground">{leave.reason}</p>

                  {/* Admin note */}
                  {leave.admin_note && (
                    <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                      <span className="font-medium">Note:</span> {leave.admin_note}
                    </div>
                  )}
                </div>

                {/* Actions — only for pending */}
                {leave.status === "pending" && (
                  <div className="flex flex-col gap-2 shrink-0">
                    <Button
                      size="sm"
                      className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                      onClick={() => openReview(leave, "approve")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/30"
                      onClick={() => openReview(leave, "reject")}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Review confirmation dialog */}
      <Dialog open={!!reviewTarget} onOpenChange={(o) => !o && setReviewTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className={action === "approve" ? "text-emerald-600" : "text-red-600"}>
              {action === "approve" ? "✅ Approve Leave" : "❌ Reject Leave"}
            </DialogTitle>
            <DialogDescription>
              {action === "approve"
                ? "This will approve the leave and block the doctor's slots for those dates."
                : "This will reject the leave request."}
            </DialogDescription>
          </DialogHeader>

          {reviewTarget && (
            <div className="space-y-4">
              <div className="rounded-xl bg-muted/40 p-4 text-sm space-y-1">
                <p><span className="font-medium">Doctor:</span> Dr. {reviewTarget.doctor.user.full_name}</p>
                <p><span className="font-medium">Dates:</span> {formatShortDate(reviewTarget.start_date)} → {formatShortDate(reviewTarget.end_date)}</p>
                <p><span className="font-medium">Reason:</span> {reviewTarget.reason}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Admin Note (optional)</label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Add a note for the doctor..."
                  rows={3}
                  className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setReviewTarget(null)}>
                  Cancel
                </Button>
                <Button
                  className={`flex-1 ${action === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"} text-white`}
                  onClick={handleReview}
                  loading={reviewMutation.isPending}
                >
                  Confirm {action === "approve" ? "Approval" : "Rejection"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
