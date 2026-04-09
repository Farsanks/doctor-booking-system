"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Pencil, Trash2, UserCheck, UserX } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDoctors } from "@/hooks/use-doctors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { doctorService } from "@/services/doctor.service";
import { DoctorProfile } from "@/types";
import { getWorkingDayLabels } from "@/lib/utils";
import toast from "react-hot-toast";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const DEFAULT_FORM = {
  email: "", full_name: "", password: "",
  specialization: "", bio: "",
  working_days: [0, 1, 2, 3, 4],
  start_time: "09:00", end_time: "17:00",
  slot_duration: 30, max_consultations_per_day: 20,
};

export default function AdminDoctorsPage() {
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState<DoctorProfile | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);

  const queryClient = useQueryClient();
  const params: Record<string, string> = {};
  if (search) params.search = search;

  const { data, isLoading } = useAdminDoctors(params);
  const doctors = data?.results ?? [];

  const createMutation = useMutation({
    mutationFn: doctorService.adminCreate,
    onSuccess: () => {
      toast.success("Doctor created successfully.");
      queryClient.invalidateQueries({ queryKey: ["admin-doctors"] });
      setCreateOpen(false);
      setForm(DEFAULT_FORM);
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? "Failed to create doctor."),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) =>
      doctorService.adminUpdate(id, payload),
    onSuccess: () => {
      toast.success("Doctor updated.");
      queryClient.invalidateQueries({ queryKey: ["admin-doctors"] });
      setEditDoctor(null);
    },
    onError: () => toast.error("Failed to update doctor."),
  });

  const deleteMutation = useMutation({
    mutationFn: doctorService.adminDelete,
    onSuccess: () => {
      toast.success("Doctor deactivated.");
      queryClient.invalidateQueries({ queryKey: ["admin-doctors"] });
    },
    onError: () => toast.error("Failed to deactivate doctor."),
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(form as Record<string, unknown>);
  };

  const handleEdit = (doctor: DoctorProfile) => {
    setEditDoctor(doctor);
    setForm({
      email: doctor.user.email,
      full_name: doctor.user.full_name,
      password: "",
      specialization: doctor.specialization,
      bio: doctor.bio,
      working_days: doctor.working_days,
      start_time: doctor.start_time,
      end_time: doctor.end_time,
      slot_duration: doctor.slot_duration,
      max_consultations_per_day: doctor.max_consultations_per_day,
    });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDoctor) return;
    const { email, full_name, password, ...rest } = form;
    updateMutation.mutate({ id: editDoctor.id, payload: rest });
  };

  const toggleDay = (day: number) => {
    setForm((f) => ({
      ...f,
      working_days: f.working_days.includes(day)
        ? f.working_days.filter((d) => d !== day)
        : [...f.working_days, day].sort(),
    }));
  };

  const DoctorForm = ({ onSubmit, loading }: { onSubmit: (e: React.FormEvent) => void; loading: boolean }) => (
    <form onSubmit={onSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
      {!editDoctor && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Full Name</label>
            <Input value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} required />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Email</label>
            <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
          </div>
          <div className="col-span-2 space-y-1.5">
            <label className="text-sm font-medium">Password</label>
            <Input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required minLength={8} />
          </div>
        </div>
      )}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Specialization</label>
        <Input value={form.specialization} onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))} required />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Bio</label>
        <textarea
          value={form.bio}
          onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
          rows={2}
          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Working Days</label>
        <div className="flex gap-2 flex-wrap">
          {DAYS.map((day, i) => (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(i)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                form.working_days.includes(i)
                  ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                  : "bg-muted text-muted-foreground hover:bg-accent"
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Start Time</label>
          <Input type="time" value={form.start_time} onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))} required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">End Time</label>
          <Input type="time" value={form.end_time} onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))} required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Slot Duration (min)</label>
          <Input type="number" value={form.slot_duration} onChange={(e) => setForm((f) => ({ ...f, slot_duration: Number(e.target.value) }))} min={5} max={240} required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Max Slots/Day</label>
          <Input type="number" value={form.max_consultations_per_day} onChange={(e) => setForm((f) => ({ ...f, max_consultations_per_day: Number(e.target.value) }))} min={1} max={100} required />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" className="flex-1" onClick={() => { setCreateOpen(false); setEditDoctor(null); }}>
          Cancel
        </Button>
        <Button type="submit" variant="gradient" className="flex-1" loading={loading}>
          {editDoctor ? "Save Changes" : "Create Doctor"}
        </Button>
      </div>
    </form>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Manage Doctors</h1>
          <p className="mt-1 text-sm text-muted-foreground">{data?.count ?? 0} doctors registered</p>
        </div>
        <Button variant="gradient" onClick={() => { setForm(DEFAULT_FORM); setCreateOpen(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Add Doctor
        </Button>
      </motion.div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search doctors..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Doctor</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Specialization</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Schedule</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><Skeleton className="h-9 w-9 rounded-xl" /><Skeleton className="h-4 w-32" /></div></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-16 rounded-full" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-8 w-20 ml-auto rounded-lg" /></td>
                  </tr>
                ))
              ) : doctors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">No doctors found.</td>
                </tr>
              ) : (
                doctors.map((doctor, i) => (
                  <motion.tr
                    key={doctor.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-9 w-9 overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-violet-100 shrink-0">
                          <Image src={`https://api.dicebear.com/8.x/personas/svg?seed=${doctor.user.email}`} alt={doctor.user.full_name} fill className="object-cover" />
                        </div>
                        <div>
                          <p className="font-medium">Dr. {doctor.user.full_name}</p>
                          <p className="text-xs text-muted-foreground">{doctor.user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="info">{doctor.specialization}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      <p>{doctor.start_time} – {doctor.end_time}</p>
                      <p>{getWorkingDayLabels(doctor.working_days)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={doctor.is_active ? "success" : "destructive"}>
                        {doctor.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => handleEdit(doctor)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/10"
                          onClick={() => deleteMutation.mutate(doctor.id)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Add New Doctor</DialogTitle></DialogHeader>
          <DoctorForm onSubmit={handleCreate} loading={createMutation.isPending} />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editDoctor} onOpenChange={(o) => !o && setEditDoctor(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit Doctor</DialogTitle></DialogHeader>
          <DoctorForm onSubmit={handleUpdate} loading={updateMutation.isPending} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
