"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { doctorService } from "@/services/doctor.service";
import { appointmentService } from "@/services/appointment.service";

export function useDoctors(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["doctors", params],
    queryFn: () => doctorService.list(params),
  });
}

export function useSlots(doctorId: number | null, date: string | null) {
  return useQuery({
    queryKey: ["slots", doctorId, date],
    queryFn: () => doctorService.getSlots(doctorId!, date!),
    enabled: !!doctorId && !!date,
  });
}

export function useBookAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: appointmentService.book,
    onSuccess: () => {
      toast.success("Appointment booked successfully!");
      // refetch immediately so /appointments page shows data right away
      queryClient.refetchQueries({ queryKey: ["my-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["slots"] });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message ?? "Booking failed. Please try again.";
      toast.error(msg);
    },
  });
}

export function useMyAppointments() {
  return useQuery({
    queryKey: ["my-appointments"],
    queryFn: appointmentService.myAppointments,
    // Always refetch when this query is invalidated — no stale cache
    staleTime: 0,
  });
}

export function useCancelAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => appointmentService.cancel(id),
    onSuccess: () => {
      toast.success("Appointment cancelled.");
      // Force immediate refetch, not just invalidate
      queryClient.refetchQueries({ queryKey: ["my-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-appointments"] });
    },
    onError: () => toast.error("Failed to cancel appointment."),
  });
}

export function useDoctorAppointments() {
  return useQuery({
    queryKey: ["doctor-appointments"],
    queryFn: appointmentService.doctorAppointments,
    staleTime: 0,
  });
}

export function useAdminDoctors(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["admin-doctors", params],
    queryFn: () => doctorService.adminList(params),
  });
}
