import api from "@/lib/axios";
import { ApiSuccess, DoctorProfile, PaginatedResponse, Slot } from "@/types";

export const doctorService = {
  // Public / customer
  list: async (params?: Record<string, string>): Promise<PaginatedResponse<DoctorProfile>> => {
    const { data } = await api.get<PaginatedResponse<DoctorProfile>>("/doctors/", { params });
    return data;
  },

  getSlots: async (doctorId: number, date: string): Promise<ApiSuccess<Slot[]>> => {
    const { data } = await api.get<ApiSuccess<Slot[]>>(`/doctors/${doctorId}/slots/`, {
      params: { date },
    });
    return data;
  },

  // Doctor self-service
  getMyAvailability: async (): Promise<ApiSuccess<DoctorProfile>> => {
    const { data } = await api.get<ApiSuccess<DoctorProfile>>("/doctors/availability/");
    return data;
  },

  updateAvailability: async (payload: Partial<DoctorProfile>): Promise<ApiSuccess<DoctorProfile>> => {
    const { data } = await api.patch<ApiSuccess<DoctorProfile>>("/doctors/availability/", payload);
    return data;
  },

  // Admin
  adminList: async (params?: Record<string, string>): Promise<PaginatedResponse<DoctorProfile>> => {
    const { data } = await api.get<PaginatedResponse<DoctorProfile>>("/doctors/admin/", { params });
    return data;
  },

  adminCreate: async (payload: Record<string, unknown>): Promise<ApiSuccess<DoctorProfile>> => {
    const { data } = await api.post<ApiSuccess<DoctorProfile>>("/doctors/admin/", payload);
    return data;
  },

  adminUpdate: async (id: number, payload: Record<string, unknown>): Promise<ApiSuccess<DoctorProfile>> => {
    const { data } = await api.patch<ApiSuccess<DoctorProfile>>(`/doctors/admin/${id}/`, payload);
    return data;
  },

  adminDelete: async (id: number): Promise<void> => {
    await api.delete(`/doctors/admin/${id}/`);
  },
};
