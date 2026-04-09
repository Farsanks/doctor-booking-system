"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/store/auth.store";

export function useLogin() {
  const { setAuth } = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authService.login(email, password),
    onSuccess: (data) => {
      setAuth(data.user, data.access, data.refresh);
      toast.success(`Welcome back, ${data.user.full_name.split(" ")[0]}!`);
      // Role-based redirect
      const redirectMap: Record<string, string> = {
        superadmin: "/admin-dashboard",
        doctor: "/doctor-dashboard",
        customer: "/doctors",
      };
      router.push(redirectMap[data.user.role] ?? "/");
    },
    onError: () => {
      toast.error("Invalid email or password.");
    },
  });
}

export function useLogout() {
  const { clearAuth } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      const refresh = Cookies.get("refresh_token") ?? "";
      return authService.logout(refresh);
    },
    onSettled: () => {
      clearAuth();
      queryClient.clear();
      router.push("/login");
    },
  });
}

export function useRegister() {
  const router = useRouter();

  return useMutation({
    mutationFn: authService.register,
    onSuccess: () => {
      toast.success("Account created! Please log in.");
      router.push("/login");
    },
    onError: () => {
      toast.error("Registration failed. Please try again.");
    },
  });
}
