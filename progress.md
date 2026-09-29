# GDG TIU Recruitment Portal - Progress Tracker

## Phase 1 — Foundation (Completed)
- [x] Next.js App Router setup
- [x] TypeScript & Tailwind CSS
- [x] MongoDB models (User, Domain, Membership, Application, ApplicationVersion, Submission, ReviewEvent, AuditLog)
- [x] Redis client integration (ioredis)
- [x] Environment configuration & types

## Phase 2 — Authentication (Completed)
- [x] `/login` UI
- [x] Superadmin login via password
- [x] OTP Generation & Hashing via Redis
- [x] Resend email integration
- [x] 7-day JWT Session management (jose)
- [x] RBAC Guards (`requireAuth`, `requireSuperadmin`, `requireOnboarding`)

## Phase 3 — Onboarding (Completed)
- [x] `/onboarding` UI
- [x] Server-side onboarding enforcement
- [x] Profile updates (Name, Passout Year)

## Phase 4 — Domains (Completed)
- [x] Domain & Membership Models
- [x] Domain Service (CRUD operations, Lead assignment)
- [x] `/admin/domains` UI (Superadmin domain management)

## Phase 5 — Applications (Completed)
- [x] Application & ApplicationVersion Models
- [x] Application Service (Dynamic active state calculation)
- [x] `/admin/applications` dashboard API and basic UI
- [x] `/admin/applications/new` Application Builder UI (Dynamic Fields Configuration)

## Phase 6 — Student Submission (Completed)
- [x] Public active applications list API & UI (`/`)
- [x] Submission Service (Validation, Autofill, Duplicate protection)
- [x] `/applications/[id]` Dynamic Submission UI
- [x] `/my-applications` UI

## Phase 7 — Review (Completed)
- [x] Review Service (Atomic status updates, optimistic concurrency)
- [x] `/admin/applications/[id]/review` Reviewer Dashboard (Earliest/Latest sorting, Applicant modal)

## Phase 8 — Reports (Completed)
- [x] Base Report Service (CSV/XLSX export scaffolding)
- [x] `/admin/reports` UI (Filters, Export buttons)

## Phase 9 — Hardening (Completed)
- [x] Enhanced Rate Limiting (Login, Submission, Reviews, Exports)
- [x] Comprehensive Audit Logging (Domains, Applications, Submissions, Reviews, Exports)
- [x] Security & Accessibility refinements
