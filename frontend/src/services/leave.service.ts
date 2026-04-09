import api from "@/lib/axios";
import { ApiSuccess, LeaveRequest, PaginatedResponse } from "@/types";

export const leaveService = {
  // Doctor — returns ApiSuccess envelope { success, data: [...] }
  myLeaves: async (): Promise<ApiSuccess<LeaveRequest[]>> => {
    const { data } = await api.get<ApiSuccess<LeaveRequest[]>>("/leaves/");
    return data;
  },

  createLeave: async (payload: {
    start_date: string;
    end_date: string;
    reason: string;
  }): Promise<ApiSuccess<LeaveRequest>> => {
    const { data } = await api.post<ApiSuccess<LeaveRequest>>("/leaves/", payload);
    return data;
  },

  // Admin — returns paginated { count, results: [...] }
  adminLeaves: async (status?: string): Promise<PaginatedResponse<LeaveRequest>> => {
    const { data } = await api.get<PaginatedResponse<LeaveRequest>>("/leaves/admin/", {
      params: status ? { status } : undefined,
    });
    return data;
  },

  reviewLeave: async (
    id: number,
    action: "approve" | "reject",
    admin_note?: string
  ): Promise<ApiSuccess<LeaveRequest>> => {
    const { data } = await api.post<ApiSuccess<LeaveRequest>>(`/leaves/admin/${id}/review/`, {
      action,
      admin_note: admin_note ?? "",
    });
    return data;
  },
};
