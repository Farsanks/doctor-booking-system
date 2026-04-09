import { redirect } from "next/navigation";

// Admin doctor detail — redirect to list for now
export default function AdminDoctorDetailPage() {
  redirect("/admin-doctors");
}
