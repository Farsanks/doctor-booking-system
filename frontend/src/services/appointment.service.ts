import api from "@/lib/axios";
import { ApiSuccess, Appointment, PaginatedResponse } from "@/types";

export const appointmentService = {
  book: async (payload: {
    doctor_id: number;
    appointment_date: string;
    start_time: string;
    notes?: string;
  }): Promise<ApiSuccess<Appointment>> => {
    const { data } = await api.post<ApiSuccess<Appointment>>("/appointments/book/", payload);
    return data;
  },

  myAppointments: async (): Promise<PaginatedResponse<Appointment>> => {
    const { data } = await api.get<PaginatedResponse<Appointment>>("/appointments/my/");
    return data;
  },

  cancel: async (id: number): Promise<ApiSuccess<Appointment>> => {
    const { data } = await api.post<ApiSuccess<Appointment>>(`/appointments/${id}/cancel/`);
    return data;
  },

  doctorAppointments: async (): Promise<PaginatedResponse<Appointment>> => {
    const { data } = await api.get<PaginatedResponse<Appointment>>("/appointments/doctor/");
    return data;
  },

  adminAppointments: async (): Promise<PaginatedResponse<Appointment>> => {
    const { data } = await api.get<PaginatedResponse<Appointment>>("/appointments/admin/");
    return data;
  },
};
