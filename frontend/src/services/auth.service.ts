import api from "@/lib/axios";
import { ApiSuccess, LoginResponse, User } from "@/types";

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await api.post<LoginResponse>("/auth/login/", { email, password });
    return data;
  },

  register: async (payload: {
    email: string;
    full_name: string;
    password: string;
    role: "customer" | "doctor";
  }): Promise<ApiSuccess<User>> => {
    const { data } = await api.post<ApiSuccess<User>>("/auth/register/", payload);
    return data;
  },

  logout: async (refresh: string): Promise<void> => {
    await api.post("/auth/logout/", { refresh });
  },

  me: async (): Promise<ApiSuccess<User>> => {
    const { data } = await api.get<ApiSuccess<User>>("/auth/me/");
    return data;
  },
};
