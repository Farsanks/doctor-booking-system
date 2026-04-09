# Doctor Booking System

A production-grade REST API for booking doctor appointments, built with Django and Django REST Framework.

---

## Architecture Overview

```
doctor-booking-system/
├── config/                  # Django project config (settings, urls, wsgi)
├── apps/
│   ├── accounts/            # Custom user model, JWT auth
│   ├── doctors/             # Doctor profiles, slot generation engine
│   ├── appointments/        # Booking logic, concurrency-safe service
│   ├── leaves/              # Leave requests, approval workflow
│   └── common/              # Shared: permissions, responses, pagination, exceptions
├── tests/
│   ├── unit/                # Slot generation & booking logic tests
│   └── integration/         # Concurrency tests (requires PostgreSQL)
├── manage.py
├── requirements.txt
└── .env.example
```

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Service layer | Business logic lives in `services.py`, not views. Views only handle HTTP concerns. |
| Dynamic slot generation | Slots are never stored in the DB. `generate_slots()` computes them on demand, keeping the DB lean and avoiding stale data. |
| `select_for_update()` | Acquires a row-level lock on all active appointments for a doctor+date before inserting. Prevents double-booking under concurrent requests. |
| DB UniqueConstraint | Acts as a final safety net after the application-level lock, catching any edge cases the lock misses. |
| Custom exception handler | All errors return `{ success, message, errors }` — consistent contract for API consumers. |
| Soft delete for doctors | Deactivating a doctor (`is_active=False`) preserves historical appointment data. |

---

## Setup

### 1. Clone & create virtual environment

```bash
git clone <repo-url>
cd doctor-booking-system
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials and a strong SECRET_KEY
```

### 4. Create the database

```bash
# In psql:
CREATE DATABASE doctor_booking;
```

### 5. Run migrations

```bash
python manage.py makemigrations accounts doctors appointments leaves
python manage.py migrate
```

### 6. Create a superadmin

```bash
python manage.py createsuperuser
# Then update the user's role to 'superadmin' in the DB or via shell:
python manage.py shell -c "
from apps.accounts.models import User
u = User.objects.get(email='admin@example.com')
u.role = 'superadmin'
u.is_staff = True
u.save()
"
```

### 7. Run the development server

```bash
python manage.py runserver
```

### 8. View API docs

- Swagger UI: http://localhost:8000/api/docs/
- ReDoc:       http://localhost:8000/api/redoc/

---

## API Reference

### Auth

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register/` | Public | Register as customer or doctor |
| POST | `/api/auth/login/` | Public | Get JWT access + refresh tokens |
| POST | `/api/auth/logout/` | Auth | Blacklist refresh token |
| POST | `/api/auth/token/refresh/` | Public | Refresh access token |
| GET  | `/api/auth/me/` | Auth | Get current user info |

### Doctors

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET/POST | `/api/doctors/admin/` | Superadmin | List all / create doctor |
| GET/PUT/PATCH/DELETE | `/api/doctors/admin/<id>/` | Superadmin | Doctor CRUD |
| GET/PATCH | `/api/doctors/availability/` | Doctor | View/update own availability |
| GET | `/api/doctors/` | Auth | List active doctors |
| GET | `/api/doctors/<id>/slots/?date=YYYY-MM-DD` | Auth | Get available slots |

### Appointments

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/appointments/book/` | Customer | Book an appointment |
| GET  | `/api/appointments/my/` | Customer | List own appointments |
| POST | `/api/appointments/<id>/cancel/` | Customer/Admin | Cancel appointment |
| GET  | `/api/appointments/doctor/` | Doctor | View own appointments |
| GET  | `/api/appointments/admin/` | Superadmin | View all appointments |

### Leaves

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET/POST | `/api/leaves/` | Doctor | List own / submit leave request |
| GET | `/api/leaves/admin/` | Superadmin | List all leave requests |
| POST | `/api/leaves/admin/<id>/review/` | Superadmin | Approve or reject leave |

---

## Slot Generation Engine

`apps/doctors/services.py → generate_slots(doctor_profile, target_date)`

```
Input:  DoctorProfile instance + target date
Output: List of { start_time, end_time, is_available }

Steps:
  1. Check target_date.weekday() is in doctor.working_days
  2. Check no approved LeaveRequest covers target_date
  3. Generate time slots from start_time to end_time in slot_duration increments
  4. Slice to max_consultations_per_day
  5. Mark slots as unavailable if start_time exists in confirmed/pending appointments
```

---

## Concurrency-Safe Booking

`apps/appointments/services.py → book_appointment()`

```
1. Validate doctor exists and is active
2. Validate time format
3. BEGIN TRANSACTION
4.   SELECT ... FOR UPDATE on all active appointments for doctor+date
        → blocks any concurrent transaction from reading/writing these rows
5.   Re-run generate_slots() inside the lock (fresh read)
6.   Validate slot exists and is available
7.   Check for time overlap (belt-and-suspenders)
8.   INSERT appointment
        → DB UniqueConstraint fires if two transactions somehow both reach here
9. COMMIT
```

---

## Running Tests

```bash
# Unit tests (no DB required for slot tests, mocked)
pytest tests/unit/ -v

# All tests
pytest -v

# Concurrency tests (requires PostgreSQL — set skipif=False in test file)
pytest tests/integration/ -v
```

---

## Response Format

All API responses follow a consistent envelope:

```json
// Success
{ "success": true, "message": "...", "data": { ... } }

// Error
{ "success": false, "message": "...", "errors": { ... } }
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `SECRET_KEY` | — | Django secret key (required in production) |
| `DEBUG` | `True` | Set to `False` in production |
| `ALLOWED_HOSTS` | `localhost` | Comma-separated allowed hosts |
| `DB_NAME` | `doctor_booking` | PostgreSQL database name |
| `DB_USER` | `postgres` | PostgreSQL user |
| `DB_PASSWORD` | `postgres` | PostgreSQL password |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `ACCESS_TOKEN_LIFETIME_MINUTES` | `60` | JWT access token TTL |
| `REFRESH_TOKEN_LIFETIME_DAYS` | `7` | JWT refresh token TTL |
