"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { leaveService } from "@/services/leave.service";

export function useMyLeaves() {
  return useQuery({
    queryKey: ["my-leaves"],
    queryFn: leaveService.myLeaves,
  });
}

export function useCreateLeave() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: leaveService.createLeave,
    onSuccess: () => {
      toast.success("Leave request submitted.");
      queryClient.invalidateQueries({ queryKey: ["my-leaves"] });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message ?? "Failed to submit leave request.";
      toast.error(msg);
    },
  });
}

export function useAdminLeaves(status?: string) {
  return useQuery({
    queryKey: ["admin-leaves", status],
    queryFn: () => leaveService.adminLeaves(status),
  });
}

export function useReviewLeave() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      action,
      admin_note,
    }: {
      id: number;
      action: "approve" | "reject";
      admin_note?: string;
    }) => leaveService.reviewLeave(id, action, admin_note),
    onSuccess: (_, vars) => {
      toast.success(`Leave request ${vars.action}d.`);
      queryClient.invalidateQueries({ queryKey: ["admin-leaves"] });
    },
    onError: () => toast.error("Failed to review leave request."),
  });
}
