# GDG TIU Core Member Recruitment Portal — Requirements & Architecture

## 1. Project Overview

**Project:** GDG on Campus TIU (GDG TIU) Core Member Recruitment Portal

**Primary goal:** Build a secure, modular recruitment platform for GDG on Campus TIU where:

1. Students authenticate through email OTP.
2. Every newly authenticated non-superadmin user completes onboarding with their name and passout year.
3. Students can view and submit currently active recruitment applications.
4. Superadmin manages domains, domain members/leads, applications, dynamic forms, and global permissions.
5. Domain members and domain leads can access `/admin/applications`, but only see applications belonging to domains they are assigned to.
6. Domain members/leads can review applications belonging to their permitted domains.
7. Users with `report_admin` permission can review all domains and access global reports.
8. Applications use dynamic, versioned form schemas.
9. Reports can be exported as CSV/XLSX by authorized users.
10. Application availability is calculated at request time; no cron job or scheduler is required.

---

# 2. Technology Stack

## Required

- **Framework:** Next.js with App Router
- **Language:** TypeScript
- **Database:** MongoDB
- **Cache / OTP / Rate limiting:** Redis
- **Email:** Resend API
- **Sender:** `no-reply@gdgtiu.tech`
- **Validation:** Zod or equivalent
- **Session/auth crypto:** `jose` or equivalent
- **Exports:** XLSX + CSV
- **Styling:** Tailwind CSS
- **UI:** Simple custom UI or shadcn/ui

---

# 3. Core Architecture Principles

The application must be:

- Modular
- Type-safe
- Server-authoritative
- RBAC-driven
- Secure
- Easy to maintain
- Easy to extend
- Resistant to duplicate submissions
- Resistant to concurrent review conflicts
- Independent of cron jobs for application activation/expiration

### Important decisions

1. **Application active state is calculated at request time.**
2. **Application form versions are immutable.**
3. **Every submission stores the form version used.**
4. **Reviewer access is checked against domain membership server-side.**
5. **Review updates use optimistic concurrency/atomic updates.**
6. **OTP values are never stored in plaintext.**
7. **Sensitive configuration is stored only in environment variables/secrets.**
8. **All important mutations create audit events.**
9. **Onboarding is required after first normal-user login.**
10. **Domain members and leads have access to `/admin/applications`, but their data scope is restricted to their assigned domains.**

---

# 4. User Types & Roles

There are two concepts:

1. **Global permissions**
2. **Domain-specific membership/lead status**

This distinction is important.

---

## 4.1 SUPERADMIN

The superadmin is configured through environment variables.

```env
SUPERADMIN_EMAIL=admin@gdgtiu.tech
SUPERADMIN_PASSWORD=...
```

The superadmin does not need a MongoDB user record.

### Permissions

- Access `/admin`
- Access `/admin/domains`
- Manage domains
- Manage domain members
- Manage domain leads
- Assign/unassign `report_admin`
- Access `/admin/applications`
- Create applications
- Edit applications
- Publish/archive applications
- Configure application start/end time
- Configure dynamic fields
- View all applications
- Review all applications
- View all reports
- Export all reports
- View audit logs

---

# 5. DOMAIN_MEMBER

A normal GDG TIU member assigned to one or more domains.

### Permissions

- Login using OTP
- Complete onboarding
- Access `/admin/applications`
- View applications belonging to their assigned domains
- View ongoing applications for their domains
- View expired applications for their domains
- Open application details
- Review applications belonging to their assigned domains
- Accept/shortlist
- Reject
- Mark for review later

They do **not** get global application visibility.

They do **not** automatically get global reports/export access.

---

# 6. DOMAIN_LEAD

A domain membership with:

```text
isLead = true
```

A user can be:

```text
Web Development → Lead
Cloud → Member
AI/ML → Lead
```

at the same time.

### Permissions

Everything a domain member has, plus any domain-lead-specific functionality added later.

For the first version:

- Access `/admin/applications`
- View assigned-domain applications
- View ongoing applications
- View expired applications
- Review assigned-domain applications
- Review application submissions
- Access domain-level review information

---

# 7. REPORT_ADMIN

`report_admin` is a global permission.

It is independent of `isLead`.

A report admin can:

- Access `/admin/applications`
- See applications across all domains
- Review applications across all domains
- Access `/admin/reports`
- Access `/admin/applications/[id]/reports`
- Export CSV
- Export XLSX

A report admin may also be a domain lead/member.

---

# 8. APPLICANT

Any normal student using the recruitment portal.

A student:

- Logs in through OTP
- Completes onboarding
- Can view active applications
- Can submit applications
- Can view their own application submissions/status
- Cannot access reviewer/admin functionality unless separately assigned a domain membership or report-admin permission

---

# 9. RBAC Matrix

| Feature | Superadmin | Report Admin | Domain Lead | Domain Member | Applicant |
|---|---:|---:|---:|---:|---:|
| `/login` | Yes | Yes | Yes | Yes | Yes |
| `/onboarding` | No/Optional | Yes | Yes | Yes | Yes |
| `/admin` | Yes | No | No | No | No |
| `/admin/domains` | Yes | No | No | No | No |
| `/admin/applications` | Yes | Yes | Yes | Yes | No |
| See all applications | Yes | Yes | No | No | No |
| See assigned-domain applications | Yes | Yes | Yes | Yes | No |
| See ongoing assigned applications | Yes | Yes | Yes | Yes | No |
| See expired assigned applications | Yes | Yes | Yes | Yes | No |
| Create applications | Yes | No | No | No | No |
| Edit applications | Yes | No | No | No | No |
| Review assigned applications | Yes | Yes | Yes | Yes | No |
| Review all applications | Yes | Yes | No | No | No |
| Global reports | Yes | Yes | No | No | No |
| Export reports | Yes | Yes | No* | No* | No |
| Submit applications | Optional | Optional | Yes | Yes | Yes |

`*` Initial version does not grant export permission to ordinary domain members/leads unless the global `report_admin` permission is enabled.

---

# 10. Authentication Flow

The login page is shared by everyone.

Route:

```text
/login
```

The page contains:

```text
Email
[ Continue ]
```

The backend determines the authentication path.

---

# 11. Superadmin Login

If:

```text
normalizedEmail === SUPERADMIN_EMAIL
```

redirect to:

```text
/login/admin
```

The page asks for:

```text
Password
[ Login ]
```

Server compares against:

```env
SUPERADMIN_PASSWORD
```

On successful authentication:

```text
Create 7-day session
→ redirect /admin
```

The superadmin does not go through normal-user onboarding.

---

# 12. Normal User Login

If the email is not the superadmin email:

```text
Email
↓
Send OTP
↓
/login/verify
↓
Enter OTP
↓
Verify OTP
↓
Create session
↓
Check onboarding status
```

If onboarding is incomplete:

```text
/onboarding
```

If onboarding is complete:

```text
redirect based on role
```

Recommended default:

```text
Applicant → /
Domain Member/Lead → /admin/applications
Report Admin → /admin/applications
```

---

# 13. OTP Architecture

Generate a cryptographically secure 6-digit OTP.

Example:

```text
483921
```

Do not store:

```text
483921
```

directly in Redis.

Instead:

```text
hash(OTP)
```

Store:

```text
otp:login:<normalizedEmail>
```

with a TTL of approximately:

```text
5 minutes
```

---

# 14. OTP Rate Limiting

Recommended initial limits:

```text
OTP send:
3 requests / 15 minutes / email

OTP verification:
5 attempts / OTP

Login initiation:
10 requests / 15 minutes / IP
```

These should be configurable.

Successful OTP verification should invalidate the OTP.

---

# 15. 7-Day Session

All authenticated users, including superadmin, receive a 7-day session.

Cookie:

```text
gdgtiu_session
```

Recommended:

```text
HttpOnly
Secure
SameSite=Lax
Path=/
Max-Age=604800
```

The cookie should contain only a signed/encrypted session token or session identifier.

Do not put sensitive applicant data in the cookie.

---

# 16. Normal User Onboarding

After the first successful OTP authentication, every normal user must pass through:

```text
/onboarding
```

before accessing the main application.

The onboarding form contains:

```text
Name
Passout Year

[Continue]
```

---

# 17. Onboarding Fields

## Name

Datatype:

```text
STRING
```

Requirements:

- Required
- Trim whitespace
- Must not be empty
- Store as the user's profile name

Example:

```text
Rahul Sharma
```

---

## Passout Year

Datatype:

```text
INTEGER
```

Requirements:

- Required
- Must be an integer
- Should have reasonable validation limits
- Store as the user's profile `passoutYear`

Example:

```text
2027
```

The exact allowed year range should be configurable.

---

# 18. User Profile Schema

Normal users should have:

```ts
User {
  _id: ObjectId

  email: string
  emailNormalized: string

  name?: string
  passoutYear?: number

  onboardingCompleted: boolean

  reportAdmin: boolean

  createdAt: Date
  updatedAt: Date
}
```

Unique index:

```text
emailNormalized: UNIQUE
```

---

# 19. Onboarding Enforcement

The server should enforce onboarding.

A user with:

```text
onboardingCompleted = false
```

must not be able to access normal authenticated application features.

Recommended behavior:

```text
Authenticated
    ↓
onboardingCompleted?
    ├── NO → /onboarding
    └── YES → normal application
```

The user should not be able to bypass this simply by typing another URL.

---

# 20. Onboarding Autofill Behavior

The user's onboarding data should be used for smart form autofill.

When an application contains:

```text
Email
```

the email field should automatically contain:

```text
currentUser.email
```

When an application contains:

```text
Name
```

the name field should automatically contain:

```text
currentUser.name
```

When an application contains:

```text
Passout Year
```

the field should automatically contain:

```text
currentUser.passoutYear
```

---

# 21. Autofill Must Remain Editable

Autofilled values must **not** be permanently locked unless an administrator explicitly introduces a future read-only field type.

For version 1:

```text
Name → autofilled + editable
Email → autofilled + editable
Passout Year → autofilled + editable
```

This means the student can correct the value for a particular application without modifying their main profile.

Example:

```text
Profile name:
Rahul Sharma

Application name:
Rahul Kumar Sharma
```

The application submission should store the actual submitted value.

---

# 22. Recommended Field Metadata for Autofill

Dynamic fields should support an optional semantic key.

Example:

```ts
{
  id: "field_123",
  key: "name",
  label: "Full Name",
  type: "STRING",
  required: true,
  autofill: "NAME"
}
```

Supported autofill values:

```text
NONE
NAME
EMAIL
PASSOUT_YEAR
```

This is preferable to relying only on the visible label.

For example, the admin can create:

```text
Label: Full Name
Key: candidate_name
Autofill: NAME
```

or:

```text
Label: Email Address
Key: contact_email
Autofill: EMAIL
```

---

# 23. Dynamic Field Datatypes

The admin gets a datatype dropdown while creating/editing a field.

For version 1, only these four datatype options exist:

```text
STRING
INTEGER
PHONE
EMAIL
```

UI:

```text
Datatype
┌────────────────────┐
│ String          ▼  │
└────────────────────┘
```

Options:

```text
String
Integer
Phone Number
Email
```

Do not expose other types in version 1.

---

# 24. Dynamic Field Schema

Recommended:

```ts
type ApplicationFieldType =
  | "STRING"
  | "INTEGER"
  | "PHONE"
  | "EMAIL";

type AutofillSource =
  | "NONE"
  | "NAME"
  | "EMAIL"
  | "PASSOUT_YEAR";

interface ApplicationField {
  id: string;
  key: string;
  label: string;
  type: ApplicationFieldType;
  required: boolean;
  order: number;

  description?: string;
  placeholder?: string;

  autofill: AutofillSource;
}
```

---

# 25. Autofill Validation

Autofill is only a UX convenience.

It must not bypass validation.

Example:

```text
Field:
Email
Autofill:
currentUser.email
```

The server still validates:

```text
valid email
```

Similarly:

```text
Passout Year
```

must still be validated as an integer.

---

# 26. Domain Management

Route:

```text
/admin/domains
```

Only superadmin can manage domains.

Features:

- Create domain
- Edit domain
- Archive domain
- Add user to domain
- Remove user from domain
- Set/unset lead
- Set/unset report admin

Example:

```text
Web Development
Cloud
AI/ML
App Development
Cyber Security
Design
Management
```

---

# 27. Domain Membership Model

A user can belong to multiple domains.

Do not store only:

```text
user.domainId
```

Instead use a separate membership collection.

```ts
DomainMembership {
  _id: ObjectId

  userId: ObjectId
  domainId: ObjectId

  isLead: boolean

  createdAt: Date
  updatedAt: Date
}
```

Unique compound index:

```text
{ userId: 1, domainId: 1 }
```

---

# 28. Lead Logic

`isLead` is domain-specific.

Example:

```text
User: A

Web Development → isLead = true
Cloud → isLead = false
```

The user is therefore:

```text
Web Development Lead
Cloud Member
```

There is no global `isLead` flag.

---

# 29. Report Admin Logic

`reportAdmin` is global.

Store on user:

```ts
reportAdmin: boolean
```

Example:

```text
User A
reportAdmin = true
```

This user can access global reports regardless of their domain memberships.

---

# 30. `/admin/applications` Access

This is a key requirement.

The following users can access:

```text
/admin/applications
```

- Superadmin
- Report admin
- Domain lead
- Domain member

Applicants without reviewer/admin permissions cannot access it.

---

# 31. `/admin/applications` Visibility Rules

## Superadmin

Sees:

```text
All applications
```

## Report admin

Sees:

```text
All applications
```

## Domain lead/member

Sees:

```text
Applications whose domainId
belongs to one of their DomainMembership records
```

They can see:

```text
Ongoing applications
Expired applications
Future/draft applications only if explicitly permitted
```

For version 1, domain members/leads should see:

```text
PUBLISHED applications
```

whether currently active or expired.

Draft applications should remain superadmin-only.

---

# 32. Application Listing for Domain Reviewers

Example:

```text
/admin/applications
```

Table:

```text
Application
Domain
Status
Start
End
Submissions
Pending Reviews
Actions
```

Domain member:

```text
Web Development → visible
Cloud → hidden
AI/ML → visible
```

if the reviewer is assigned to Web Development and AI/ML.

---

# 33. Application Status

Application lifecycle:

```text
DRAFT
PUBLISHED
ARCHIVED
```

Active state is calculated separately.

---

# 34. Application Active State

An application is active only when:

```text
status === PUBLISHED
AND
startAt <= now
AND
now <= endAt
```

Example:

```ts
function isApplicationActive(
  application: Application,
  now = new Date()
) {
  return (
    application.status === "PUBLISHED" &&
    application.startAt <= now &&
    application.endAt >= now
  );
}
```

---

# 35. No Cron / Scheduler

Do not use:

```text
cron
scheduler
background timer
```

to change application availability.

The backend evaluates the time whenever it receives a request.

This means:

```text
10:00 PM deadline
```

automatically becomes closed after the deadline because:

```text
now > endAt
```

No scheduled database update is needed.

---

# 36. Public Application Visibility

Students should only receive:

```text
active applications
```

from the public application endpoint.

Backend filter:

```text
status = PUBLISHED
startAt <= now
endAt >= now
```

Do not return inactive applications to normal public users.

---

# 37. Admin Application Visibility

Admins/reviewers are different.

They need to see ongoing and expired applications.

Therefore `/admin/applications` uses authorization-based visibility rather than public active-state filtering.

Example:

```text
Student:
active only

Domain member:
assigned-domain published applications,
including expired

Report admin:
all published applications

Superadmin:
all applications including draft/archive
```

---

# 38. Application Management

Route:

```text
/admin/applications
```

Superadmin sees:

```text
+ New Application
```

Table:

```text
Name
Domain
Status
Start
End
Submissions
Created
Actions
```

Actions:

```text
Edit
View
Review
Reports
Archive
```

---

# 39. Create Application

Route:

```text
/admin/applications/new
```

Fields:

```text
Title
Description
Domain
Start date/time
End date/time
Status
Dynamic fields
```

---

# 40. Application Builder

Simple first version.

Example:

```text
Application Details

Title
Description
Domain
Start
End

Fields

--------------------------------
Full Name
String
Autofill: Name
Required
[Edit] [Delete]
--------------------------------

Email
Email
Autofill: Email
Required
[Edit] [Delete]
--------------------------------

Passout Year
Integer
Autofill: Passout Year
Required
[Edit] [Delete]
--------------------------------

[+ Add Field]
```

---

# 41. Field Creation UI

Admin chooses:

```text
Label
Key
Datatype
Required
Autofill
Placeholder
Description
```

Datatype dropdown:

```text
String
Integer
Phone Number
Email
```

Autofill dropdown:

```text
None
Name
Email
Passout Year
```

---

# 42. Autofill Compatibility Rules

The UI should prevent nonsensical configurations.

Recommended rules:

| Autofill | Allowed datatype |
|---|---|
| None | Any |
| Name | STRING |
| Email | EMAIL |
| Passout Year | INTEGER |

Example:

```text
Autofill = Email
Datatype = Integer
```

should be rejected.

The backend must enforce this as well.

---

# 43. Application Form Versioning

This is mandatory.

Admin may edit an application at any time.

However, existing submissions must remain understandable.

Use immutable form versions.

```ts
Application {
  currentVersion: number
}
```

and:

```ts
ApplicationVersion {
  applicationId: ObjectId
  version: number
  fields: ApplicationField[]
  createdBy: ObjectId
  createdAt: Date
}
```

---

# 44. Versioning Example

Version 1:

```text
Name
Email
Phone
```

Students submit.

Later admin changes to:

```text
Name
Email
Phone
GitHub
```

Create:

```text
Version 2
```

Do not mutate Version 1.

Old submissions continue referencing:

```text
applicationVersion = 1
```

New submissions reference:

```text
applicationVersion = 2
```

---

# 45. Submission Schema

```ts
Submission {
  _id: ObjectId

  applicationId: ObjectId
  applicationVersion: number

  applicantId: ObjectId

  applicantSnapshot: {
    name: string
    email: string
    passoutYear: number
  }

  fieldSnapshot: ApplicationField[]

  answers: Record<string, unknown>

  status:
    | "PENDING"
    | "SHORTLISTED"
    | "REJECTED"
    | "REVIEW_LATER"

  reviewedBy?: ObjectId
  reviewedAt?: Date

  reviewVersion: number

  submittedAt: Date
  updatedAt: Date
}
```

---

# 46. Applicant Snapshot

At submission time store:

```text
Name
Email
Passout Year
```

in:

```text
applicantSnapshot
```

This is important because the user's profile may change later.

Example:

```text
Profile today:
Rahul Sharma

Submission:
Rahul Kumar Sharma
```

The submission should preserve the actual submitted application data.

---

# 47. Duplicate Submission Protection

A student should submit only once per application.

MongoDB unique index:

```text
{ applicationId: 1, applicantId: 1 }
```

If two requests arrive simultaneously, the unique index guarantees only one submission survives.

Return:

```text
409 ALREADY_SUBMITTED
```

with a user-friendly message.

---

# 48. Dynamic Form Validation

Client-side validation is for UX.

Server-side validation is mandatory.

## STRING

```text
typeof value === "string"
```

## INTEGER

```text
Number.isInteger(Number(value))
```

## PHONE

Validate using a phone-number validation strategy.

## EMAIL

Validate using an email validation library.

---

# 49. Required Fields

If:

```text
required = true
```

then:

```text
value must exist
AND
value must not be empty
```

---

# 50. Unknown Fields

If the client submits an answer for a field not present in the application version:

```text
reject the submission
```

This prevents hidden/unauthorized fields from being injected into submissions.

---

# 51. Application Submission Flow

```text
Student
  ↓
Login
  ↓
OTP
  ↓
Onboarding
  ↓
Active Applications
  ↓
Select Application
  ↓
Load ApplicationVersion
  ↓
Autofill known fields
  ↓
Student edits values if needed
  ↓
Submit
  ↓
Server re-checks active window
  ↓
Validate against version
  ↓
Create Submission
  ↓
Success
```

---

# 52. Submission Race Condition

The frontend may show an application as active while it expires before the user clicks submit.

Therefore the backend must always re-check:

```text
startAt <= now <= endAt
```

immediately before creating the submission.

If expired:

```text
410 APPLICATION_CLOSED
```

---

# 53. Review System

Reviewers access review through:

```text
/admin/applications/[applicationId]/review
```

Reviewers are:

```text
Domain Member
Domain Lead
Report Admin
Superadmin
```

subject to domain authorization.

---

# 54. Review Queue Ordering

The reviewer should choose:

```text
Start from:

( ) Latest
( ) Earliest
```

### Latest

Sort:

```text
submittedAt DESC
```

### Earliest

Sort:

```text
submittedAt ASC
```

This allows two reviewers to work independently:

```text
Reviewer A → Latest → works backwards
Reviewer B → Earliest → works forwards
```

---

# 55. Review Queue Pagination

Use cursor-based pagination.

Example:

```text
GET /api/applications/:id/reviews
  ?direction=latest
  &cursor=...
```

Do not use huge offset-based pagination for potentially large application sets.

---

# 56. Review UI

The reviewer sees:

```text
----------------------------------------------------
| Filters | Applicant Review                       |
----------------------------------------------------
| Status  | Applicant                              |
| Search  |                                        |
| Domain  | Full Name: Rahul Sharma               |
|         | Email: student@example.com             |
|         | Passout Year: 2027                     |
|         |                                        |
|         | Application Answers                    |
|         | ------------------------------------   |
|         | Why do you want to join?               |
|         | ...                                    |
|         |                                        |
|         | [Reject] [Review Later] [Shortlist]  |
----------------------------------------------------
```

A modal/drawer may be used.

---

# 57. Review Status

Use:

```text
PENDING
SHORTLISTED
REJECTED
REVIEW_LATER
```

`SHORTLISTED` means selected for the interview stage.

---

# 58. Review Action

Example:

```text
Accept
```

sets:

```text
status = SHORTLISTED
```

Reject:

```text
status = REJECTED
```

Review later:

```text
status = REVIEW_LATER
```

Every mutation records:

```text
reviewer
timestamp
previous status
new status
```

---

# 59. Concurrent Reviewer Protection

Two reviewers may open the same submission simultaneously.

Use optimistic concurrency.

Submission:

```ts
reviewVersion: number
```

Example:

```text
Initial reviewVersion = 0
```

Reviewer A reads:

```text
reviewVersion = 0
```

Reviewer B reads:

```text
reviewVersion = 0
```

Reviewer A updates:

```text
0 → 1
```

Reviewer B tries:

```text
WHERE reviewVersion = 0
```

The update fails.

Return:

```text
409 REVIEW_CONFLICT
```

UI:

```text
This application was reviewed by another member. Refreshing...
```

---

# 60. Review History

Every review action creates an immutable event.

```ts
ReviewEvent {
  _id: ObjectId

  submissionId: ObjectId
  applicationId: ObjectId

  reviewerId: ObjectId

  previousStatus: ReviewStatus
  newStatus: ReviewStatus

  createdAt: Date
}
```

This allows auditability.

---

# 61. Re-review

A reviewer may change a previous decision if they have permission.

Example:

```text
REVIEW_LATER
→ SHORTLISTED
```

The system records another `ReviewEvent`.

Never delete review history.

---

# 62. Domain Reviewer Authorization

When a domain member/lead opens:

```text
/admin/applications/[applicationId]
```

the server must:

1. Authenticate the reviewer.
2. Load application.
3. Load application's `domainId`.
4. Check reviewer membership.
5. Allow only if membership exists.

Do not trust:

```text
domainId
```

sent by the client.

---

# 63. Report Admin Authorization

If:

```text
user.reportAdmin === true
```

the user may review applications from any domain.

They can access:

```text
/admin/reports
```

and:

```text
/admin/applications/[applicationId]/reports
```

---

# 64. Superadmin Authorization

Superadmin bypasses domain membership restrictions.

They can:

```text
see everything
review everything
export everything
manage everything
```

---

# 65. Reports

Global report route:

```text
/admin/reports
```

Application-specific:

```text
/admin/applications/[applicationId]/reports
```

---

# 66. Report Filters

Support:

```text
Application
Domain
Status
Reviewer
Submitted date
```

Status:

```text
All
Pending
Shortlisted
Rejected
Review Later
```

---

# 67. Application Report

For a particular application:

```text
Overview
All
Pending
Shortlisted
Rejected
Review Later
```

If the report user has global access, domain filters can also be provided.

---

# 68. Report Export

Supported formats:

```text
CSV
XLSX
```

Example columns:

```text
Applicant ID
Name
Email
Passout Year
Domain
Application
Status
Submitted At
Reviewed By
Reviewed At
<Dynamic Field 1>
<Dynamic Field 2>
...
```

---

# 69. Export Permission

Global export:

```text
SUPERADMIN
REPORT_ADMIN
```

Domain members/leads without `reportAdmin`:

```text
NO
```

unless a future explicit domain-export permission is introduced.

---

# 70. Export Security

Before generating a report:

```text
Authenticate
↓
Check role/permission
↓
Check domain access
↓
Validate filters
↓
Query authorized data
↓
Generate file
```

Never accept arbitrary MongoDB filters from the browser.

---

# 71. Export Naming

Example:

```text
gdg-tiu-core-team-webdev-shortlisted-20261010-231500.xlsx
```

Recommended:

```text
gdg-tiu_<application>_<status>_<timestamp>.xlsx
```

and:

```text
gdg-tiu_<application>_<status>_<timestamp>.csv
```

---

# 72. Large Export Handling

Do not load an unbounded report into memory.

For CSV:

```text
prefer streaming
```

For XLSX:

```text
use a streaming/chunked workbook approach where required
```

For initial expected GDG TIU recruitment volume, synchronous generation is acceptable.

---

# 73. Admin Dashboard

Route:

```text
/admin
```

Only superadmin.

Simple cards:

```text
Active Applications
Total Applications
Total Submissions
Pending Reviews
Shortlisted
Rejected
```

---

# 74. `/admin/applications` Dashboard for Reviewers

This route is not only for superadmin.

### Superadmin

```text
All applications
```

### Report admin

```text
All applications
```

### Domain lead/member

```text
Applications for assigned domains
```

The page should show both:

```text
Ongoing
Expired
```

for authorized domains.

Suggested tabs:

```text
All
Ongoing
Expired
```

Superadmin may additionally see:

```text
Draft
Archived
```

---

# 75. Application Listing Example

```text
Applications

[All] [Ongoing] [Expired]

------------------------------------------------------------
Application              Domain        Status       Actions
------------------------------------------------------------
Core Team 2026            Web Dev      Ongoing      Review
Core Team 2026            Cloud        Expired      Review
Core Team 2026            AI/ML        Ongoing      Review
------------------------------------------------------------
```

A domain member only sees rows from their domains.

---

# 76. Domain Management UI

Route:

```text
/admin/domains
```

Example:

```text
Domains

Web Development
Members: 8
Leads: 2

Cloud
Members: 5
Leads: 1

[+ New Domain]
```

Domain details:

```text
Domain Name
Description

Members
--------------------------------
Name             Email             Lead
Rahul Sharma     rahul@...         Yes
Priya Das        priya@...         No
--------------------------------

[Add Member]
```

---

# 77. Adding Domain Members

Superadmin enters:

```text
Name
Email
is_lead
```

The system:

1. Normalizes email.
2. Finds existing user or creates/updates user record.
3. Creates domain membership.
4. Stores `isLead`.

A user can then belong to multiple domains.

---

# 78. Report Admin Toggle

In domain/member management UI, provide:

```text
Report Admin
[ ON / OFF ]
```

This is a global user property.

If the same user appears in multiple domains, changing report admin should affect the user globally.

---

# 79. Email Architecture

Use a dedicated service:

```text
src/lib/email/
├── resend.ts
└── templates/
    └── login-otp.tsx
```

Sender:

```text
GDG TIU <no-reply@gdgtiu.tech>
```

Example:

```ts
await resend.emails.send({
  from: "GDG TIU <no-reply@gdgtiu.tech>",
  to: email,
  subject: "Your GDG TIU Login OTP",
  react: LoginOtpEmail({ otp })
});
```

The Resend domain must be properly verified.

---

# 80. Environment Variables

`.env.local`

```env
# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development

# Superadmin
SUPERADMIN_EMAIL=admin@gdgtiu.tech
SUPERADMIN_PASSWORD=change-me

# MongoDB
MONGODB_URI=mongodb://localhost:27017/gdgtiu

# Redis
REDIS_URL=redis://localhost:6379

# Resend
RESEND_API_KEY=re_xxxxxxxxx
RESEND_FROM_EMAIL=no-reply@gdgtiu.tech

# Authentication
SESSION_SECRET=replace-with-a-long-random-secret
```

Production secrets must be stored in the hosting provider's secret manager/environment configuration.

Never commit `.env.local`.

---

# 81. MongoDB Collections

Recommended collections:

```text
users
domains
domain_memberships
applications
application_versions
submissions
review_events
audit_logs
```

---

# 82. User Schema

```ts
User {
  _id: ObjectId

  email: string
  emailNormalized: string

  name?: string
  passoutYear?: number

  onboardingCompleted: boolean

  reportAdmin: boolean

  createdAt: Date
  updatedAt: Date
}
```

Indexes:

```text
emailNormalized UNIQUE
```

---

# 83. Domain Schema

```ts
Domain {
  _id: ObjectId

  name: string
  slug: string
  description?: string

  archived: boolean

  createdAt: Date
  updatedAt: Date
}
```

Indexes:

```text
slug UNIQUE
archived
```

---

# 84. Domain Membership Schema

```ts
DomainMembership {
  _id: ObjectId

  userId: ObjectId
  domainId: ObjectId

  isLead: boolean

  createdAt: Date
  updatedAt: Date
}
```

Unique index:

```text
{ userId: 1, domainId: 1 }
```

---

# 85. Application Schema

```ts
Application {
  _id: ObjectId

  title: string
  slug: string
  description?: string

  domainId: ObjectId

  status:
    | "DRAFT"
    | "PUBLISHED"
    | "ARCHIVED"

  currentVersion: number

  startAt: Date
  endAt: Date

  createdBy: ObjectId

  createdAt: Date
  updatedAt: Date
}
```

Indexes:

```text
status
domainId
startAt
endAt
```

---

# 86. Application Version Schema

```ts
ApplicationVersion {
  _id: ObjectId

  applicationId: ObjectId
  version: number

  fields: ApplicationField[]

  createdBy: ObjectId
  createdAt: Date
}
```

Unique index:

```text
{ applicationId: 1, version: 1 }
```

---

# 87. Submission Schema

```ts
Submission {
  _id: ObjectId

  applicationId: ObjectId
  applicationVersion: number

  applicantId: ObjectId

  applicantSnapshot: {
    name: string
    email: string
    passoutYear: number
  }

  fieldSnapshot: ApplicationField[]

  answers: Record<string, unknown>

  status:
    | "PENDING"
    | "SHORTLISTED"
    | "REJECTED"
    | "REVIEW_LATER"

  reviewedBy?: ObjectId
  reviewedAt?: Date

  reviewVersion: number

  submittedAt: Date
  updatedAt: Date
}
```

Critical unique index:

```text
{ applicationId: 1, applicantId: 1 }
```

---

# 88. Review Event Schema

```ts
ReviewEvent {
  _id: ObjectId

  submissionId: ObjectId
  applicationId: ObjectId

  reviewerId: ObjectId

  previousStatus: ReviewStatus
  newStatus: ReviewStatus

  createdAt: Date
}
```

Indexes:

```text
{ submissionId: 1, createdAt: -1 }
{ applicationId: 1, createdAt: -1 }
{ reviewerId: 1, createdAt: -1 }
```

---

# 89. Audit Log Schema

```ts
AuditLog {
  _id: ObjectId

  actorId?: ObjectId

  action: string
  entityType: string
  entityId?: ObjectId

  metadata?: Record<string, unknown>

  ip?: string
  userAgent?: string

  createdAt: Date
}
```

Examples:

```text
DOMAIN_CREATED
DOMAIN_UPDATED
DOMAIN_MEMBER_ADDED
DOMAIN_MEMBER_REMOVED
DOMAIN_LEAD_CHANGED
REPORT_ADMIN_CHANGED

APPLICATION_CREATED
APPLICATION_UPDATED
APPLICATION_PUBLISHED
APPLICATION_ARCHIVED
FORM_VERSION_CREATED

APPLICATION_SUBMITTED

REVIEW_STATUS_CHANGED
REPORT_EXPORTED
```

Never log:

```text
password
OTP
session token
```

---

# 90. MongoDB Index Plan

## Users

```text
emailNormalized UNIQUE
```

## Domains

```text
slug UNIQUE
archived
```

## Domain Memberships

```text
{ userId: 1, domainId: 1 } UNIQUE
{ domainId: 1, isLead: 1 }
```

## Applications

```text
{ status: 1, startAt: 1, endAt: 1 }
{ domainId: 1, status: 1 }
```

## Application Versions

```text
{ applicationId: 1, version: 1 } UNIQUE
```

## Submissions

```text
{ applicationId: 1, applicantId: 1 } UNIQUE
{ applicationId: 1, status: 1 }
{ applicationId: 1, submittedAt: 1 }
{ applicantId: 1, submittedAt: -1 }
```

## Review Events

```text
{ submissionId: 1, createdAt: -1 }
{ applicationId: 1, createdAt: -1 }
{ reviewerId: 1, createdAt: -1 }
```

---

# 91. Redis Architecture

Redis handles:

```text
OTP storage
OTP expiration
OTP attempt limits
OTP send rate limiting
Login rate limiting
Submission abuse protection
```

Example keys:

```text
otp:login:<email>
otp:attempts:<email>
ratelimit:otp:<email>
ratelimit:login:<ip>
ratelimit:submit:<userId>:<applicationId>
```

Every temporary key must have an expiration.

---

# 92. Authentication Utilities

Recommended:

```text
src/lib/auth/
├── session.ts
├── password.ts
├── otp.ts
├── guards.ts
└── permissions.ts
```

Functions:

```ts
getSession()
requireAuth()
requireSuperadmin()
requireReportAdmin()
requireReviewer()
requireDomainAccess()
requireOnboarding()
```

---

# 93. Application Service Layer

Recommended:

```text
src/services/
├── auth.service.ts
├── onboarding.service.ts
├── domain.service.ts
├── application.service.ts
├── submission.service.ts
├── review.service.ts
└── report.service.ts
```

Business logic must live here rather than inside UI components.

---

# 94. Repository Layer

Recommended:

```text
src/repositories/
├── user.repository.ts
├── domain.repository.ts
├── membership.repository.ts
├── application.repository.ts
├── application-version.repository.ts
├── submission.repository.ts
├── review-event.repository.ts
└── audit.repository.ts
```

Repository layer handles MongoDB access.

Service layer handles business rules.

UI layer handles presentation.

---

# 95. Recommended Project Structure

```text
gdg-tiu/
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx
│   │   │   ├── applications/
│   │   │   └── my-applications/
│   │   │
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       ├── page.tsx
│   │   │       ├── admin/
│   │   │       └── verify/
│   │   │
│   │   ├── onboarding/
│   │   │   └── page.tsx
│   │   │
│   │   ├── admin/
│   │   │   ├── page.tsx
│   │   │   ├── domains/
│   │   │   ├── applications/
│   │   │   └── reports/
│   │   │
│   │   └── api/
│   │       ├── auth/
│   │       ├── onboarding/
│   │       ├── applications/
│   │       ├── submissions/
│   │       └── admin/
│   │
│   ├── actions/
│   │   ├── auth/
│   │   ├── onboarding/
│   │   ├── domains/
│   │   ├── applications/
│   │   ├── submissions/
│   │   ├── reviews/
│   │   └── reports/
│   │
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── onboarding.service.ts
│   │   ├── domain.service.ts
│   │   ├── application.service.ts
│   │   ├── submission.service.ts
│   │   ├── review.service.ts
│   │   └── report.service.ts
│   │
│   ├── repositories/
│   │   ├── user.repository.ts
│   │   ├── domain.repository.ts
│   │   ├── membership.repository.ts
│   │   ├── application.repository.ts
│   │   ├── application-version.repository.ts
│   │   ├── submission.repository.ts
│   │   ├── review-event.repository.ts
│   │   └── audit.repository.ts
│   │
│   ├── models/
│   │   ├── User.ts
│   │   ├── Domain.ts
│   │   ├── DomainMembership.ts
│   │   ├── Application.ts
│   │   ├── ApplicationVersion.ts
│   │   ├── Submission.ts
│   │   ├── ReviewEvent.ts
│   │   └── AuditLog.ts
│   │
│   ├── validators/
│   │   ├── auth.ts
│   │   ├── onboarding.ts
│   │   ├── domain.ts
│   │   ├── application.ts
│   │   ├── submission.ts
│   │   ├── review.ts
│   │   └── report.ts
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── auth/
│   │   ├── onboarding/
│   │   ├── applications/
│   │   ├── review/
│   │   ├── reports/
│   │   └── admin/
│   │
│   ├── lib/
│   │   ├── auth/
│   │   ├── db/
│   │   ├── redis/
│   │   ├── email/
│   │   ├── rate-limit/
│   │   ├── permissions/
│   │   ├── exports/
│   │   └── errors/
│   │
│   ├── types/
│   │   └── ...
│   │
│   └── constants/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── public/
├── scripts/
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
└── requirement.md
```

---

# 96. Next.js Route Structure

```text
src/app/
├── (public)/
│   ├── page.tsx
│   ├── applications/
│   │   └── [applicationId]/
│   │       └── page.tsx
│   └── my-applications/
│
├── (auth)/
│   └── login/
│       ├── page.tsx
│       ├── admin/
│       │   └── page.tsx
│       └── verify/
│           └── page.tsx
│
├── onboarding/
│   └── page.tsx
│
└── admin/
    ├── page.tsx
    ├── domains/
    │   ├── page.tsx
    │   └── [domainId]/
    │
    ├── applications/
    │   ├── page.tsx
    │   ├── new/
    │   └── [applicationId]/
    │       ├── page.tsx
    │       ├── edit/
    │       ├── review/
    │       └── reports/
    │
    └── reports/
        └── page.tsx
```

---

# 97. `/admin/applications` UX

The page should adapt based on the user's role.

### Superadmin

```text
Applications
[+ New Application]

All | Ongoing | Expired | Draft | Archived
```

### Report Admin

```text
Applications

All | Ongoing | Expired
```

### Domain Member / Lead

```text
My Domain Applications

All | Ongoing | Expired
```

The reviewer should not see applications from unauthorized domains.

---

# 98. Application Detail Access

Domain members/leads can open:

```text
/admin/applications/[applicationId]
```

for applications in their permitted domains.

They can see:

```text
Application details
Domain
Start/end
Current state
Submission count
Review progress
Review button
```

They cannot edit application structure.

---

# 99. Applicant Application UX

Application page:

```text
GDG TIU Core Team Recruitment

Domain:
Web Development

Application closes:
10 October 2026, 11:59 PM IST

----------------------------------

Full Name
[ Rahul Sharma ]

Email
[ student@example.com ]

Passout Year
[ 2027 ]

Phone Number
[ +91 ... ]

Why do you want to join?
[ ... ]

[ Submit Application ]
```

Autofilled values should visually behave like normal editable fields.

---

# 100. Applicant Submission Confirmation

After successful submission:

```text
Application submitted successfully.

Application:
GDG TIU Core Team Recruitment

Submitted:
10 October 2026, 8:32 PM IST
```

Optional:

```text
View My Applications
```

---

# 101. My Applications

Recommended route:

```text
/my-applications
```

Student sees:

```text
Application
Domain
Submitted At
Status
```

Example:

```text
GDG TIU Core Team
Web Development
10 Oct 2026
Under Review
```

Statuses shown to applicants can initially be:

```text
Submitted
Shortlisted
Rejected
Under Review
```

The internal reviewer status `REVIEW_LATER` should not necessarily be exposed directly to applicants.

---

# 102. Applicant Data Privacy

Applicants should only be able to access their own data.

They cannot:

```text
view other submissions
view reviewer notes
view review history
view reviewer identities
view other applicant emails
```

---

# 103. Reviewer Data Privacy

Domain reviewers can see:

```text
application answers
applicant name
applicant email
passout year
```

only for submissions in domains they are authorized to review.

---

# 104. Report Privacy

Exports may contain personal information.

Therefore:

- Require authentication
- Require report permission
- Log exports
- Do not expose public export URLs
- Do not store generated files permanently unless required
- Prefer immediate download/streaming
- Do not include unnecessary sensitive fields

---

# 105. API Contract

## Auth

```text
POST /api/auth/login
POST /api/auth/admin/login
POST /api/auth/otp/send
POST /api/auth/otp/verify
POST /api/auth/logout
GET  /api/auth/me
```

## Onboarding

```text
GET  /api/onboarding
POST /api/onboarding
```

## Public applications

```text
GET /api/applications/active
GET /api/applications/:id
POST /api/applications/:id/submit
```

## Domains

```text
GET    /api/admin/domains
POST   /api/admin/domains
PATCH  /api/admin/domains/:id
DELETE /api/admin/domains/:id
```

## Domain memberships

```text
GET   /api/admin/domains/:id/members
POST  /api/admin/domains/:id/members
PATCH /api/admin/domains/:id/members/:membershipId
DELETE /api/admin/domains/:id/members/:membershipId
```

## Applications

```text
GET   /api/admin/applications
POST  /api/admin/applications
GET   /api/admin/applications/:id
PATCH /api/admin/applications/:id
POST  /api/admin/applications/:id/publish
POST  /api/admin/applications/:id/archive
```

## Reviews

```text
GET   /api/applications/:id/reviews
PATCH /api/submissions/:id/review
```

## Reports

```text
GET /api/admin/reports
GET /api/admin/applications/:id/reports
GET /api/admin/reports/export
GET /api/admin/applications/:id/reports/export
```

---

# 106. HTTP Response Expectations

Example:

```text
200 OK
201 Created
400 Bad Request
401 Unauthenticated
403 Forbidden
404 Not Found
409 Conflict
410 Gone
422 Validation Error
429 Too Many Requests
500 Internal Server Error
```

Important application errors:

```text
APPLICATION_NOT_FOUND
APPLICATION_CLOSED
APPLICATION_NOT_STARTED
APPLICATION_ARCHIVED
ALREADY_SUBMITTED
REVIEW_CONFLICT
UNAUTHORIZED_DOMAIN
ONBOARDING_REQUIRED
INVALID_OTP
OTP_EXPIRED
OTP_RATE_LIMITED
```

---

# 107. Server-Side Authorization Utilities

Recommended API:

```ts
requireAuth()

requireOnboarding()

requireSuperadmin()

requireReportAdmin()

requireReviewer()

requireApplicationAccess(applicationId)

requireDomainAccess(domainId)
```

Example:

```ts
const user = await requireReviewer();

await requireApplicationAccess({
  user,
  applicationId
});
```

---

# 108. Middleware Strategy

Next.js middleware should provide coarse route protection.

Examples:

```text
/admin/*
    authenticated reviewer/admin

/admin/domains/*
    superadmin

/admin/applications/*
    superadmin OR report admin OR domain member/lead

/admin/reports/*
    superadmin OR report admin

/onboarding
    authenticated normal user
```

But middleware is not the final security boundary.

Every server mutation/query must perform its own authorization.

---

# 109. Security Requirements

## Authentication

- Password never sent to client unnecessarily
- OTP stored hashed
- OTP expires
- OTP invalidated after successful use
- OTP attempts limited
- Login rate limited
- Session expires after 7 days
- Cookie HTTP-only
- Secure in production

## Authorization

- Server-side RBAC
- Server-side domain authorization
- Never trust role/domain/user IDs from client
- Never rely solely on frontend route hiding

## Validation

Use Zod or equivalent for:

```text
authentication
onboarding
applications
dynamic fields
submissions
reviews
reports
query parameters
IDs
```

---

# 110. CSRF / Request Security

For cookie-authenticated state-changing operations:

- Use same-origin protections.
- Use Server Actions where appropriate.
- For custom API mutations, validate request origin where appropriate.
- Never use GET for state-changing operations.

Mutations should use:

```text
POST
PATCH
PUT
DELETE
```

---

# 111. Rate Limiting

Recommended:

| Action | Limit |
|---|---|
| OTP send | 3 / 15 min / email |
| OTP verification | 5 / OTP |
| Login initiation | 10 / 15 min / IP |
| Submission | 5 / 15 min / user |
| Review mutation | 60 / min / reviewer |
| Export | 10 / 10 min / user |

Make these configurable.

---

# 112. Error Handling

Return safe structured errors.

Example:

```json
{
  "code": "APPLICATION_CLOSED",
  "message": "This application is no longer accepting submissions."
}
```

Never expose:

```text
MongoDB errors
Redis connection details
stack traces
Resend internals
environment variables
password comparisons
```

---

# 113. Logging

Log:

```text
authentication success/failure
OTP delivery failures
onboarding completion
application creation/update
application publishing
application submissions
review actions
report exports
admin changes
unexpected errors
```

Never log:

```text
OTP
password
session token
full applicant answers
```

---

# 114. Accessibility

Minimum requirements:

- Keyboard navigation
- Input labels
- Visible focus state
- Good contrast
- Accessible dialogs
- Accessible tables
- Screen-reader-friendly errors
- Do not rely on color alone for status
- Responsive mobile UI

---

# 115. Testing Strategy

## Unit tests

Test:

```text
isApplicationActive()
field validation
autofill compatibility
RBAC
domain authorization
onboarding enforcement
review transitions
review concurrency logic
```

## Integration tests

Test:

```text
OTP authentication
onboarding
domain membership
application creation
application versioning
submission
duplicate submission
review authorization
review conflict
reports
exports
```

## E2E tests

At minimum:

```text
Student:
login
→ OTP
→ onboarding
→ view application
→ autofilled form
→ submit

Superadmin:
login
→ create domain
→ create members/leads
→ create application
→ configure fields
→ publish

Domain member:
login
→ onboarding
→ /admin/applications
→ see assigned-domain applications
→ see ongoing/expired
→ review submission

Report admin:
login
→ /admin/applications
→ see all domains
→ /admin/reports
→ export XLSX/CSV
```

---

# 116. Critical Test Cases

## Authentication

- Superadmin email goes to password page.
- Wrong superadmin password rejected.
- Normal email gets OTP.
- Expired OTP rejected.
- Invalid OTP rejected.
- OTP cannot be reused.
- OTP rate limit works.
- Session lasts 7 days.

## Onboarding

- New normal user is redirected to `/onboarding`.
- User cannot bypass onboarding by opening another protected route.
- Name required.
- Passout year required.
- Passout year must be integer.
- Completed onboarding does not show again.
- Existing user can update profile later if such functionality is provided.

## Autofill

- Email field autofills current user email.
- Name field autofills current user name.
- Passout year field autofills current user's passout year.
- Autofilled values remain editable.
- Incorrect autofill/datatype combination is rejected.
- Server does not trust autofilled client data.

## Application

- Draft is not public.
- Future published application is not public.
- Active application is public.
- Expired application is not public.
- Expired application remains visible to authorized reviewers in `/admin/applications`.
- Domain member cannot see another domain.
- Report admin can see all domains.
- Superadmin can see everything.
- Submission after deadline is rejected.
- Duplicate submission is rejected.

## Form versioning

- Version 1 submission remains valid after Version 2.
- New applicant sees Version 2.
- Old submission exports use old field snapshot.
- Editing a field does not mutate historical submissions.

## Reviews

- Reviewer can shortlist.
- Reviewer can reject.
- Reviewer can review later.
- Review event is recorded.
- Concurrent review is detected.
- Unauthorized reviewer gets 403.
- Earliest queue sorts ascending.
- Latest queue sorts descending.

## Reports

- Correct statuses exported.
- Correct domain filter applied.
- CSV works.
- XLSX works.
- Unauthorized export rejected.
- Export action logged.

---

# 117. Development Phases

## Phase 1 — Foundation

- Next.js
- TypeScript
- Tailwind
- MongoDB
- Redis
- Environment configuration
- Error handling
- Logging

## Phase 2 — Authentication

- `/login`
- Superadmin login
- OTP
- Redis OTP
- Resend
- Sessions
- RBAC

## Phase 3 — Onboarding

- `/onboarding`
- Name
- Passout year
- onboarding enforcement
- user profile
- application autofill source

## Phase 4 — Domains

- Domain CRUD
- Domain membership
- Lead assignment
- Report admin permission

## Phase 5 — Applications

- Application CRUD
- Dynamic field builder
- Datatype dropdown
- Autofill configuration
- Form versioning
- Start/end dates
- Publish/archive

## Phase 6 — Student Submission

- Active applications
- Dynamic form renderer
- Autofill
- Editable autofilled values
- Server validation
- Duplicate protection
- Submission confirmation
- My applications

## Phase 7 — Review

- `/admin/applications` reviewer view
- Ongoing/expired filters
- Domain filtering
- Applicant review modal
- Earliest/latest
- Review actions
- Concurrency
- Review history

## Phase 8 — Reports

- Global reports
- Application reports
- Filters
- CSV
- XLSX
- Permission enforcement

## Phase 9 — Hardening

- Rate limiting
- Audit logs
- Security testing
- Accessibility
- Performance
- Production deployment

---

# 118. Definition of Done

## Authentication

- [ ] Shared `/login` exists.
- [ ] Superadmin email routes to password login.
- [ ] Superadmin credentials come from environment variables.
- [ ] Normal users authenticate using OTP.
- [ ] OTP uses Redis.
- [ ] OTP is hashed.
- [ ] OTP expires.
- [ ] OTP rate limiting exists.
- [ ] 7-day session exists.

## Onboarding

- [ ] `/onboarding` exists.
- [ ] New normal users must complete onboarding.
- [ ] Name is required.
- [ ] Passout year is required.
- [ ] Name stored as string.
- [ ] Passout year stored as integer.
- [ ] Onboarding cannot be bypassed.
- [ ] User profile is available to form autofill.

## Domains

- [ ] Superadmin can create domains.
- [ ] Superadmin can edit/archive domains.
- [ ] Superadmin can add members.
- [ ] Superadmin can remove members.
- [ ] Multiple leads per domain are supported.
- [ ] Users can belong to multiple domains.
- [ ] `report_admin` is independent from `is_lead`.

## Applications

- [ ] Domain members/leads can access `/admin/applications`.
- [ ] Domain members/leads only see authorized-domain applications.
- [ ] Authorized reviewers can see ongoing applications.
- [ ] Authorized reviewers can see expired applications.
- [ ] Superadmin can create applications.
- [ ] Dynamic fields exist.
- [ ] Datatype dropdown contains only String, Integer, Phone Number, Email.
- [ ] Autofill options exist.
- [ ] Name autofills.
- [ ] Email autofills.
- [ ] Passout year autofills.
- [ ] Autofilled values remain editable.
- [ ] Application start/end timestamps exist.
- [ ] Active state is calculated at request time.
- [ ] No cron job is required.
- [ ] Application forms are versioned.

## Submission

- [ ] Students only see active applications.
- [ ] Server rechecks active status at submission.
- [ ] Dynamic answers are validated.
- [ ] Duplicate submission is prevented.
- [ ] Submission stores application version.
- [ ] Submission stores field snapshot.
- [ ] Submission stores applicant snapshot.

## Review

- [ ] Domain members can review assigned-domain applications.
- [ ] Domain leads can review assigned-domain applications.
- [ ] Report admins can review all applications.
- [ ] Superadmin can review all applications.
- [ ] Latest/earliest review mode exists.
- [ ] Shortlist exists.
- [ ] Reject exists.
- [ ] Review later exists.
- [ ] Review history exists.
- [ ] Concurrent review conflict is handled.

## Reports

- [ ] `/admin/reports` exists.
- [ ] Application-specific reports exist.
- [ ] Status filters exist.
- [ ] Domain filters exist where authorized.
- [ ] CSV export works.
- [ ] XLSX export works.
- [ ] Only authorized users can export.
- [ ] Export actions are logged.

---

# 119. Non-Goals for Version 1

Do not add unnecessary complexity initially.

Avoid:

- Cron-based application state
- Microservices
- Kubernetes
- WebSockets
- AI candidate scoring
- Automatic candidate ranking
- Automated interview decisions
- Complex multi-stage recruitment workflows
- Complex analytics dashboards
- Drag-and-drop form builder
- Background job infrastructure unless export volume requires it

Focus on:

```text
Authentication
Onboarding
RBAC
Domains
Dynamic forms
Form versioning
Application submission
Manual review
Concurrency protection
Reports
Exports
Security
Maintainability
```

---

# 120. Final Architecture

```text
                           ┌──────────────────────┐
                           │       Browser        │
                           └──────────┬───────────┘
                                      │
                                      ▼
                           ┌──────────────────────┐
                           │      Next.js         │
                           │ App Router + Server  │
                           │ Actions / Route API  │
                           └──────────┬───────────┘
                                      │
          ┌───────────────────────────┼───────────────────────────┐
          │                           │                           │
          ▼                           ▼                           ▼
 ┌─────────────────┐        ┌──────────────────┐        ┌──────────────────┐
 │ Authentication  │        │ Application      │        │ Review / Reports │
 │ + Onboarding    │        │ + Submission     │        │ Service          │
 └────────┬────────┘        └─────────┬────────┘        └─────────┬────────┘
          │                           │                           │
          └───────────────────────────┼───────────────────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    │                 │                 │
                    ▼                 ▼                 ▼
             ┌────────────┐   ┌────────────┐   ┌────────────┐
             │   Redis    │   │  MongoDB   │   │   Resend   │
             │ OTP / Rate │   │ Persistent │   │   Email    │
             │ Limiting   │   │    Data    │   │            │
             └────────────┘   └────────────┘   └────────────┘
```

---

# 121. Key Request Flows

## Student

```text
/login
  ↓
OTP
  ↓
Session
  ↓
/onboarding
  ↓
Name + Passout Year
  ↓
/
  ↓
Active Applications
  ↓
Application
  ↓
Autofill:
  Email
  Name
  Passout Year
  ↓
Student can edit
  ↓
Submit
  ↓
Server checks active window
  ↓
Validate
  ↓
Create submission
```

## Domain Reviewer

```text
/login
  ↓
OTP
  ↓
Session
  ↓
/onboarding if required
  ↓
/admin/applications
  ↓
Only assigned-domain applications
  ↓
Ongoing / Expired
  ↓
Select application
  ↓
Review
  ↓
Earliest / Latest
  ↓
Applicant modal
  ↓
Shortlist / Reject / Review Later
```

## Report Admin

```text
/login
  ↓
OTP
  ↓
/admin/applications
  ↓
All domains
  ↓
Review any application
  ↓
/admin/reports
  ↓
Filter
  ↓
CSV / XLSX export
```

## Superadmin

```text
/login
  ↓
Superadmin email
  ↓
Password
  ↓
/admin
  ↓
Domains
Applications
Reports
```

---

# 122. Most Important Invariants

The implementation must preserve these invariants:

1. A normal authenticated user cannot bypass onboarding.
2. A domain reviewer cannot access an unauthorized domain by manipulating URLs or request bodies.
3. A student cannot submit an inactive application.
4. A student cannot submit the same application twice.
5. Editing a form cannot alter historical submissions.
6. Two reviewers cannot silently overwrite each other's decisions.
7. Report exports cannot bypass RBAC.
8. OTP/password/session secrets are never exposed.
9. Application active/inactive state never depends on a cron job.
10. Autofilled values are UX defaults, not trusted server values.
11. `isLead` is domain-specific.
12. `reportAdmin` is global.
13. Domain members/leads have access to `/admin/applications`.
14. Domain members/leads can see ongoing and expired applications for their authorized domains.
15. Applicants only receive active public applications.

---

# 123. Implementation Recommendation

Build the first version as a modular monolith.

Use:

```text
Next.js
├── UI
├── Server Actions / Route Handlers
├── Service layer
├── Repository layer
└── Validation/auth utilities
```

with:

```text
MongoDB
Redis
Resend
```

Do not split into microservices at this stage.

The expected workflow is primarily CRUD + authentication + review + reporting, which fits a well-structured Next.js application very well.

The most important engineering concerns are not scale architecture; they are:

```text
RBAC correctness
submission integrity
form versioning
review concurrency
authentication security
report authorization
```

Those should be implemented and tested before adding visual complexity.