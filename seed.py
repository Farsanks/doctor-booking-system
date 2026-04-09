"""
Seed script — creates superadmin, doctors, and a customer account.
Run: python seed.py
"""
import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from apps.accounts.models import User
from apps.doctors.models import DoctorProfile

# ── Superadmin ────────────────────────────────────────────────────────────────
admin, created = User.objects.get_or_create(email="admin@medibook.com")
if created:
    admin.full_name = "Super Admin"
    admin.role = "superadmin"
    admin.is_staff = True
    admin.is_superuser = True
    admin.set_password("admin123")
    admin.save()
    print("[OK] Superadmin created  ->  admin@medibook.com / admin123")
else:
    print("[--] Superadmin already exists")

# ── Customer ──────────────────────────────────────────────────────────────────
customer, created = User.objects.get_or_create(email="customer@medibook.com")
if created:
    customer.full_name = "John Patient"
    customer.role = "customer"
    customer.set_password("customer123")
    customer.save()
    print("[OK] Customer created    ->  customer@medibook.com / customer123")
else:
    print("[--] Customer already exists")

# ── Doctors ───────────────────────────────────────────────────────────────────
DOCTORS = [
    {
        "email": "dr.sarah@medibook.com",
        "full_name": "Sarah Johnson",
        "password": "doctor123",
        "specialization": "Cardiology",
        "bio": "Board-certified cardiologist with 12 years of experience in interventional cardiology.",
        "working_days": [0, 1, 2, 3, 4],
        "start_time": "09:00",
        "end_time": "17:00",
        "slot_duration": 30,
        "max_consultations_per_day": 16,
    },
    {
        "email": "dr.michael@medibook.com",
        "full_name": "Michael Chen",
        "password": "doctor123",
        "specialization": "Neurology",
        "bio": "Specialist in neurological disorders with expertise in stroke management and epilepsy.",
        "working_days": [0, 1, 3, 4],
        "start_time": "10:00",
        "end_time": "18:00",
        "slot_duration": 45,
        "max_consultations_per_day": 10,
    },
    {
        "email": "dr.emily@medibook.com",
        "full_name": "Emily Rodriguez",
        "password": "doctor123",
        "specialization": "Dermatology",
        "bio": "Expert in skin conditions, cosmetic dermatology, and laser treatments.",
        "working_days": [1, 2, 3, 4, 5],
        "start_time": "08:00",
        "end_time": "16:00",
        "slot_duration": 20,
        "max_consultations_per_day": 20,
    },
    {
        "email": "dr.james@medibook.com",
        "full_name": "James Williams",
        "password": "doctor123",
        "specialization": "Orthopedics",
        "bio": "Orthopedic surgeon specializing in sports injuries, joint replacement, and spine surgery.",
        "working_days": [0, 2, 4],
        "start_time": "09:00",
        "end_time": "15:00",
        "slot_duration": 60,
        "max_consultations_per_day": 6,
    },
    {
        "email": "dr.priya@medibook.com",
        "full_name": "Priya Patel",
        "password": "doctor123",
        "specialization": "Pediatrics",
        "bio": "Dedicated pediatrician with 8 years of experience in child healthcare and development.",
        "working_days": [0, 1, 2, 3, 4],
        "start_time": "09:00",
        "end_time": "17:00",
        "slot_duration": 30,
        "max_consultations_per_day": 16,
    },
    {
        "email": "dr.omar@medibook.com",
        "full_name": "Omar Hassan",
        "password": "doctor123",
        "specialization": "General",
        "bio": "General practitioner providing comprehensive primary care for patients of all ages.",
        "working_days": [0, 1, 2, 3, 4, 5],
        "start_time": "08:00",
        "end_time": "20:00",
        "slot_duration": 15,
        "max_consultations_per_day": 30,
    },
]

for d in DOCTORS:
    user, created = User.objects.get_or_create(email=d["email"])
    if created:
        user.full_name = d["full_name"]
        user.role = "doctor"
        user.set_password(d["password"])
        user.save()

        DoctorProfile.objects.create(
            user=user,
            specialization=d["specialization"],
            bio=d["bio"],
            working_days=d["working_days"],
            start_time=d["start_time"],
            end_time=d["end_time"],
            slot_duration=d["slot_duration"],
            max_consultations_per_day=d["max_consultations_per_day"],
        )
        print(f"[OK] Doctor created      ->  {d['email']} / {d['password']}")
    else:
        print(f"[--] Doctor already exists: {d['email']}")

print("\nSeed complete!")
print("\n-- Login credentials --")
print("  Admin    : admin@medibook.com     / admin123")
print("  Customer : customer@medibook.com  / customer123")
print("  Doctor   : dr.sarah@medibook.com  / doctor123")
