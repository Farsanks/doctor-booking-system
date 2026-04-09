// ── Users & Auth ─────────────────────────────────────────────────────────────
export type Role = "superadmin" | "doctor" | "customer";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse extends AuthTokens {
  user: User;
}

// ── Doctors ───────────────────────────────────────────────────────────────────
export interface DoctorProfile {
  id: number;
  user: User;
  specialization: string;
  bio: string;
  working_days: number[];
  start_time: string;
  end_time: string;
  slot_duration: number;
  max_consultations_per_day: number;
  is_active: boolean;
  created_at: string;
}

// ── Slots ─────────────────────────────────────────────────────────────────────
export interface Slot {
  start_time: string;
  end_time: string;
  is_available: boolean;
}

// ── Appointments ──────────────────────────────────────────────────────────────
export type AppointmentStatus = "pending" | "confirmed" | "cancelled" | "completed";

export interface Appointment {
  id: number;
  customer: User;
  doctor: DoctorProfile;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  notes: string;
  created_at: string;
}

// ── Leaves ────────────────────────────────────────────────────────────────────
export type LeaveStatus = "pending" | "approved" | "rejected";

export interface LeaveRequest {
  id: number;
  doctor: DoctorProfile;
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveStatus;
  admin_note: string;
  reviewed_by: User | null;
  reviewed_at: string | null;
  created_at: string;
}

// ── API Envelope ──────────────────────────────────────────────────────────────
export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  errors: Record<string, string[]> | null;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
