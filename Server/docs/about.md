# Vistara ERP — About This App

Reference guide for the Vistara Salon & Wellness Center ERP: what it is, how it is built, every user flow, and the rules to follow when making changes.

> Companion docs: `SETUP_RUN_INSTRUCTIONS.txt` (first-time install, slightly outdated) and `Context.md` (running log of every bug fixed in this project — **read it before touching anything; the fixes below are the accumulated hard-won lessons**).

---

## 1. What the App Is

A salon/wellness management ERP ("Vistara Admin") with:

- **Customers** — directory with search, duplicate blocking by mobile/email.
- **Services** — salon menu with per-service category and multi-staff assignment.
- **Appointments** — 25 time slots (09:00–21:00, 30-min steps), staff/customer conflict detection, status workflow (scheduled → completed / cancelled / no-show).
- **Invoices / Payments** — retail billing with inventory auto-deduction, walk-in (guest) support, PDF download, invoice delete.
- **Memberships** — membership plans (fixed/unlimited sessions, validity duration), customer subscriptions, session auto-deduction tied to appointments, settings that drive business logic.
- **Enquiries** — lead capture and one-click conversion to customers.
- **Reports** — sales summary, monthly revenue, top services, staff performance, membership reports, attendance, utilization, retention.
- **Staff management** — employee accounts, role-based dashboards, attendance with admin approval flow.
- **Dashboard** — admin today/week summary with graceful fallback to the latest active date when today has no data.

---

## 2. Tech Stack

**Backend — `Server/`**
- Node.js ≥ 18, Express 4.19 (ES Modules — `"type": "module"`).
- Sequelize 6 + mysql2, database `erp_db` on MySQL 3306.
- JWT auth (access 8h / refresh 7d) + `bcryptjs`, `jsonwebtoken`.
- Joi validation, Winston logging (`logs/`), helmet, cors, compression, morgan, `express-rate-limit`, `xss` sanitization.
- Dev: nodemon, ESLint, Vitest (2 tests in `tests/health.test.js`).

**Frontend — `Client/`**
- React 19 + Vite 8, React Router 7, Bootstrap 5 + Tailwind 4, `lucide-react` icons.
- **Native `fetch`** via one central client (`src/apiService.js`). Axios is installed but **not used**.
- PDF generation with `jspdf` + `html2canvas` (no backend PDF).

---

## 3. How to Run

1. MySQL running; database `erp_db` exists.
2. `Server/`: copy `.env.example` → `.env`, set `DB_PASSWORD`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`. Then `npm install` → `npm run dev` (port 5000).
   - Tables are **auto-created** via `sequelize.sync()` on boot. New columns on existing DBs must be added in `config/sequelize.js` → `syncMissingColumns()` (see §8).
3. `Client/`: `npm install` → `npm run dev` (port 5173). `/api` is proxied to `http://localhost:5000` in `vite.config.js`.
4. Create an admin:
   - `POST http://localhost:5000/api/auth/register` with `{"name":"Admin","email":"admin@vistara.com","password":"password123","role":"admin"}`
5. Open `http://localhost:5173/` (the login form is rendered at `/`).

> After editing backend code you must **restart `npm run dev` in `Server/`** — the running dev server keeps serving the old code (a recurring source of "fixes don't work" confusion in this repo).

---

## 4. Repo Layout

```
├─ Server/
│  ├─ server.js            # Express app, middleware chain, mounts all /api routes
│  ├─ config/sequelize.js  # DB pool + syncMissingColumns() (schema drift repair)
│  ├─ models/              # 17 Sequelize models; index.js = association hub
│  ├─ controllers/         # 15 controllers (route handlers)
│  ├─ routes/              # 15 route files
│  ├─ middleware/          # auth, permission, validate, error, sanitize, rateLimiter
│  ├─ validators/          # 11 Joi schema files
│  ├─ utils/               # AppError, apiResponse, paginate, generateTokens, logger,
│  │                       #   dateUtils, membershipRules, customerUniqueness
│  ├─ tests/               # health.test.js (vitest)
│  └─ seeders/, migrations/, postman_collection.json
└─ Client/src/
   ├─ App.jsx              # ALL routing + ProtectedWrapper/AdminWrapper guards
   ├─ apiService.js        # THE only API client (wraps native fetch)
   ├─ Sidebar.jsx          # Role-based nav
   ├─ main.jsx, index.css, App.css
   └─ *.jsx                # 33 components (1 file per screen)
```

---

## 5. Frontend Architecture (know this cold)

### 5.1 Routing (`App.jsx`)
- `/` is the only public application URL; when unauthenticated it renders `Login`. `/login` is only a legacy inbound URL and is redirected to `/`.
- `/forgot-password` is the admin-only user-password reset screen; `/reset-password` is the protected self-service password-change screen.
- Everything else is inside `<ProtectedWrapper>` (validated by `AuthProvider`) + `LayoutContainer` (Sidebar + Header).
- Admin-only via `<AdminWrapper>`: `/dashboard`, `/employee-register`, `/admin/membership-plans*`, `/admin/membership-settings`.
- Key non-admin screens: `/customers`, `/customers/:id/memberships`, `/customers/:id/subscriptions/new`, `/customers/subscriptions/:id`, `/admin/enquiries`, `/admin/enquiries/new`, `/bookings/new`, `/appointments/:id/complete`, `/services`, `/appointments`, `/staff-dashboard`, `/generate-invoice`, `/payment-history`, `/reports-dashboard`.
- `/admin-approvals` is `ProtectedWrapper` only (not admin-only — admins use it, but the guard is not strict).
- There is **no inventory screen** on the frontend, even though the `/api/inventory` backend exists.

### 5.2 Auth & guards
- Login stores `access_token`, `refresh_token`, `user` in `sessionStorage` (`apiService.login` and `authState.js`).
- `AuthProvider` validates the stored session through `/api/auth/me`; the shared API client refreshes an expired access token when the refresh token is still valid.
- `ProtectedWrapper`: invalid/missing session → `/`; never `/login`.
- `AdminWrapper`: checks the validated user role; non-admin users are sent to `/staff-dashboard`.
- `Sidebar.jsx` role logic (important — this defines the UX):
  - Reads `role` from JWT payload (`tokenRole`).
  - Also calls `getStaff({limit:50})` and matches the current user by `userId`/`email` to a `Staff` record, reading that record's **`role` field** (`dbRole`) — because a user's *login* role is just `admin|staff`, but the *staff table* role is e.g. `Receptionist`.
  - **Pure staff** (JWT staff whose linked Staff.role is not Receptionist) see ONLY "My Dashboard".
  - **Admin / receptionist** see the full nav tree: Dashboard (admin only), Schedule Appointments, Generate Invoice, Payment History, Customer Enquiries, Membership Plans (admin), Business Reports (admin), Review Staff Approvals (admin), Customer Directory, SPA Menu Services, Add New Staff (admin).
  - Note: `ReportDashboard`, `PaymentHistory`, `InvoiceGenerator`, `EnquiryDirectory` are **rendered for any authenticated user** even though some contain admin-only actions — the backend enforces the real authorization.

### 5.3 The API client (`apiService.js`)
- **All** data access goes through this file. Every function maps 1:1 to a backend route (verified). 
- Helpers: `apiGet / apiPost / apiPatch / apiPut / apiDelete`. Auth header built from `sessionStorage` token.
- Most functions return the **unwrapped** payload, e.g. `getCustomers` returns `json.data.customers`, but a few return the **raw envelope**: `getSalesSummary`, `getTopServices`, `getStaffPerformanceReport`, `getMembershipReports`, `fetchDashboardData`. Components must read `res.data.summary`, `res.data.topServices`, `res.data.staff`, `res.data.paymentBreakdown` accordingly (a past bug was reading `res.summary` on the raw envelope).
- `fetchDashboardData` has a catch block that returns zeroed data (never hardcoded mock analytics).

---

## 6. Backend Architecture

### 6.1 Middleware chain (in `server.js`, order matters)
`helmet → cors (ALLOWED_ORIGINS) → compression → json/urlencoded (10kb) → sanitizeBody (XSS strip) → globalLimiter → morgan → routes → 404 → errorHandler`.

### 6.2 Request validation
- `validate(schema, source='body')` middleware: `abortEarly:false`, `stripUnknown:true`, `allowUnknown:false`. On failure → 422 with joined messages.
- **Pagination cap: every paginated query schema has `limit: Joi.number().integer().min(1).max(50)`, and `utils/paginate.js getPagination()` also clamps limit to 50, default 10.** The frontend standard is `{ limit: 50 }` on list calls.
- Controllers read `getPagination(req.query)` → `{ offset, limit, buildMeta }` and call `buildMeta(count)` for the `meta` block.

### 6.3 Auth & roles
- `protect`: verifies Bearer JWT (`JWT_ACCESS_SECRET`), loads user, checks `tokenVersion` (revocation).
- `authorize(...roles)`: checks `req.user.role` (from the `users` table — `admin` | `staff` only).
- `checkPermission(...perms)`: separate permission middleware (`middleware/permission.middleware.js`); admins always pass; otherwise checks `req.user.permissions` array (stored as JSON TEXT on `users.permissions`, default populated by `defaultPermissionsForRole` in `User.model.js`). Used only by `/api/permissions` currently.
- `req.user` is a full Sequelize `User` instance — `req.user.id`, `req.user.name`, `req.user.role`, `req.user.permissions` all available.

### 6.4 Response envelope
- Success: `{ success: true, message, data?, meta? }` via `sendSuccess(res, status, message, data, meta)`.
- Error: `{ success: false, message }` (+ `stack` in dev for 5xx) via `error.middleware.js`.
- Error mapping: SequelizeValidation → 422, Unique → 409, FK → 400, DatabaseError → 400 ("Invalid input format"), JWT errors → 401, `AppError` → its status, else 500.

### 6.5 Schema drift handling (`config/sequelize.js`)
- Boot uses `sequelize.sync()` (no `alter`). The `syncMissingColumns(queryInterface)` function adds columns/indexes/ENUM values that were introduced after the DB was first created, e.g. `users.permissions`, `services.category`, `invoices.guest_customer_name`, unique customer indexes, attendance `approval_status`.
- **Rule: when you add a model column/index that must exist on already-provisioned DBs, add a guarded `if (!col) addColumn(...)` block to `syncMissingColumns`** (wrapped in try/catch so a dirty DB logs a warning instead of crashing boot).

---

## 7. Data Model (current — 17 tables)

Core:
- **users** — `name, email(unique), phone, password, role('admin'|'staff'), permissions(JSON TEXT), refreshToken, tokenVersion, mustChangePassword, isActive`. Password excluded from default scope; `withSecrets` scope for auth.
- **customers** — `name, mobile(unique), email(unique), gender, address, membership('new'|'regular'|'premium'), notes, isActive`. Uniqueness is enforced in the controller via `utils/customerUniqueness.js` (mobile normalized for spaces/`+`/optional `91` country code; email case-insensitive) AND by DB unique indexes.
- **services** — `serviceName(unique), category(STRING 50), duration(min 5), price, createdBy`. Many-to-many to staff through **service_providers** (`ServiceStaff`). `providedById` legacy column still exists.
- **staff** — `name, email, phone, role(STRING e.g. 'Receptionist'), specialization(JSON TEXT), commission, totalServicesCompleted, totalRevenue, averageRating, totalAppointments, isActive, userId(→users)`.
- **appointments** — `customerId, serviceId(nullable), staffId, bookingDate(DATEONLY), slotTime(validated vs VALID_TIME_SLOTS), status('scheduled'|'completed'|'cancelled'|'no-show'), duration, notes`. Non-unique index on (staff, date, slot) — completed/cancelled appointments don't block rebooking.
- **invoices** — `customerId(NULLABLE for walk-in), guestCustomerName, guestCustomerMobile, bookingId, invoiceNumber(UNIQUE, auto `INV-YYYYMMDD-XXXXX`), amount, tax, totalAmount, discount(FLAT rupees, min 0), finalAmount, paymentMode('UPI'|'Cash'|'Card'|'NetBanking'|'Cheque'), paymentStatus('pending'|'paid'|'partial'), date(DATEONLY), notes, createdBy`.
- **invoice_service_items** — `invoiceId, name, price, quantity`.
- **payments** — `invoiceId, paymentMode, amount`.
- **inventory** — `productName(unique), quantity, unit, supplier, costPrice, lowStockThreshold, isActive` (soft delete).
- **staff_attendances** — `staffId, date, status('present'|'absent'|'half-day'|'leave'), checkIn(HH:MM), checkOut, notes, approvalStatus('pending'|'approved'|'rejected')`. Unique (staff, date).
- **customer_service_history** — junction (customerId, invoiceId).

Membership:
- **membership_plans** — `name, price, sessionRule('fixed'|'unlimited'), sessionsCount, validityRule('duration'|'no_expiry'), validityValue, validityUnit('Days'|'Weeks'|'Months'|'Years'), scopeRule('all'|'specific'), activities(TEXT JSON string `[{serviceId, weight}]`), status('Active'|'Draft'|'Archived'), isActive`.
- **customer_subscriptions** — `customerId, planId, planName(snapshot), startDate, endDate, amountPaid, paymentMethod, sessionsTotal(0=unlimited), sessionsUsed, status('Active'|'Expired'|'Exhausted'|'Cancelled'), isActive`.
- **subscription_usages** — `subscriptionId, appointmentId(nullable), serviceName, duration, consumedOn(DATEONLY), authorizedBy, isActive`.
- **enquiries** — `name, mobile, description, status('pending'|'converted'), convertedCustomerId, isActive`.
- **membership_settings** — single row: `deductOnNoShow(bool, true), deductTrigger('completion'|'booking', default 'completion'), blockNonCoveredActivities(bool, false), refundPolicyNote(TEXT)`.

---

## 8. Critical Business Rules & Gotchas

These were each a real bug. Do not "fix" them back to the naive version.

1. **`discount` is a FLAT rupee amount, not a percentage.** `finalAmount = totalAmount - discount` (clamped at 0). The old `%` math and `max(100)` validation were removed. Frontend inputs send rupees.
2. **Membership plan `activities` is a JSON string in the DB.** The backend controller `parseActivities` already `JSON.parse`s it, so the API returns an **array**. Frontend must do `Array.isArray(plan.activities) ? plan.activities : JSON.parse(...)` — never `JSON.parse` a value that may already be an array (it throws and empties the page).
3. **Dates are local-calendar dates, never UTC.** `new Date().toISOString().split('T')[0]` is a UTC date and shifts a day at IST (UTC+5:30). Always use `Server/utils/dateUtils.js` → `localTodayStr()` for "today", and `new Date(dateStr + 'T00:00:00')` when turning a date string into a Date. This fixed dashboard "0 appointments" and same-day booking rejection.
4. **`bookingDate` validator** uses `min(new Date(localTodayStr() + 'T00:00:00'))` so today is always bookable until local midnight.
5. **Walk-in invoices**: `customerId` is optional; a guest invoice requires `guestCustomerName`. Frontend uses `guestCustomerName`/`guestCustomerMobile` fallbacks because `customer` is null.
6. **Invoice creation** also: calculates total from line items, deducts inventory by exact (case-insensitive) product name match (best-effort, low-stock warnings logged), writes `customer_service_history`, and increments the staff member's `totalServicesCompleted`/`totalRevenue`.
7. **Invoice delete** (`DELETE /invoices/:id`, admin only) runs in a transaction and removes `invoice_service_items`, `payments`, and `customer_service_history` rows before destroying the invoice.
8. **Membership session deduction is idempotent** (`utils/membershipRules.js deductSession`): it skips if a `SubscriptionUsage` already exists for the `appointmentId` (returns `already_deducted` → 200), and auto-flips status to `Exhausted` when sessions run out. Auto-deduction is wired into `bookAppointment` (when `deductTrigger==='booking'`), `updateAppointment` (no-show with `deductOnNoShow`, completed with `deductTrigger==='completion'`), and returns a `membershipAction` field. `blockNonCoveredActivities` rejects booking a service no active subscription covers (409).
9. **Membership settings GET is open to all authenticated users** (the refund-policy note prints on receptionist invoices); only PUT is admin-only. Do not re-add `authorize('admin')` to the GET.
10. **Customers are unique** by normalized mobile/email. The check runs on create, update, and enquiry conversion (`utils/customerUniqueness.js`), plus DB unique indexes.
11. **Limit cap = 50** on every paginated list. `getAllAttendance({limit:100})` in `AdminApprovals.jsx` still exists but is harmless — `getPagination` clamps it to 50 server-side.
12. **Role isolation**: `users.role` is coarse (`admin`/`staff`); operational role lives on `staff.role` (e.g. `Receptionist`). Sidebar and StaffDashboard resolve it by cross-referencing the staff table. `StaffDashboard.jsx`: admin + receptionist see all appointments; everyone else sees only their own (server-filtered `staffId`).
13. **Dashboard fallback**: when today has zero data, the controller re-queries the most recent date with invoices/appointments so the admin dashboard isn't empty. `weeklyRevenue` is computed for Mon→Sun local week.
14. **Rate limiter**: auth endpoints are limited to 5 requests/15 min per IP (successes don't count). If testing login repeatedly and hitting 429, wait or use a different IP/`NODE_ENV` — it's a real gotcha.
15. **Reports cache headers**: dashboard 30s, sales 60s, staff perf 60s, top services 120s, monthly revenue 300s. Frontend won't instantly reflect changes if you test rapidly.
16. **Employee registration** = `POST /auth/register` (creates `User`, role `staff`) + `POST /staff` with `userId`. Deactivate = `PATCH /staff/:id { isActive: false }`.
17. **`getAppointments`** sorts `bookingDate ASC, slotTime ASC`; **attendance** sorts `date DESC`. Don't assume order in frontend ("latest record" bugs happened).

---

## 9. User Flows

### 9.1 Authentication / onboarding
1. `Login.jsx` → `POST /auth/login` → stores tokens + user in `sessionStorage`.
2. If `mustChangePassword` → route to `/reset-password` (`ResetPassword.jsx`); `POST /auth/reset-password` bumps `tokenVersion`, rotates both tokens, and clears `mustChangePassword`.
3. Admin registers staff via `/employee-register` (register user + staff profile). New staff must change password on first login.
4. Logout (`Header.jsx`) → `POST /auth/logout` → clears the auth session and routes to `/`.

### 9.2 Admin dashboard
- `GET /dashboard/` (admin only). Cards: today's appointments/occupancy (appts ÷ 40 × 100), today's revenue, weekly (Mon–Sun) revenue, new customers today. Tables: upcoming appointments, recent invoices, status/payment breakdown. Falls back to the latest active date when today is empty.

### 9.3 Customers
- `CustomerList.jsx`: list (limit 50), search, add modal → `POST /customers`. Duplicate mobile/email → 409 with a clear message.
- From a customer card → `/customers/:id/memberships` (subscriptions for that customer).

### 9.4 Services
- `ServiceList.jsx`: list + add modal with `serviceName`, `duration`, `price`, **`category`** (e.g. Hair, Skin, Nails, Massage), multi-staff assignment (`providedByIds`). Search includes category.

### 9.5 Appointments (schedule → complete)
- `AppointmentList.jsx` (admin/receptionist): pick customer (auto-lookup by phone/name), service (filters staff who provide it), staff (busy indicators), date + slot (09:00–21:00). Availability check calls `getAppointments({bookingDate})` and detects overlaps client-side; the backend enforces again (409). `findOrCreateCustomer` creates the customer from the form if not found.
- Actions: **Complete** (`PATCH /appointments/:id {status:'completed'}`) — triggers membership auto-deduct if `deductTrigger==='completion'`; **Cancel** (`PATCH /:id/cancel`).
- `NewBooking.jsx` (`/bookings/new`): newer booking screen that also lists the customer's active subscriptions/plans.
- `AppointmentComplete.jsx` (`/appointments/:id/complete`): checkout flow that completes the appointment and generates the invoice for it.

### 9.6 Staff Dashboard (staff only)
- `StaffDashboard.jsx`: staff see ONLY their own appointments + attendance. Admin/receptionist staff see all. Attendance via `getMyAttendance` (mark check-in/out → `POST /staff/:id/attendance`, records get `approval_status:'pending'`).

### 9.7 Invoices (generate + history)
- `InvoiceGenerator.jsx` (`/generate-invoice`): select customer OR fill guest name/mobile, pick services (line items), discount (flat ₹), payment mode (UI maps Google Pay/PhonePe/Paytm → UPI), payment receiver (staff, no role filter), date. `createInvoiceInBackend()` POSTs to `/api/invoices` FIRST, then generates the PDF via jsPDF+html2canvas from a hidden print canvas. Refund policy note (`membership_settings.refundPolicyNote`) printed on the PDF.
- `PaymentHistory.jsx` (`/payment-history`): invoice list with filters (mode/cashier/date). **Download** fetches the full invoice and renders a real PDF (line items, subtotal/tax/discount/net total, customer + collector). **Delete** (`API.deleteInvoice` → `DELETE /invoices/:id`, admin enforced server-side) — the old raw-fetch fallback at `PaymentHistory.jsx:99` is dead code but harmless.

### 9.8 Memberships
- `MembershipPlansList.jsx` (`/admin/membership-plans`): plans grid with subscriber counts; create/edit/duplicate/archive; detail page shows subscribers.
- `MembershipPlanForm.jsx`: name, price, session rule (fixed count / unlimited), validity (duration in Days/Weeks/Months/Years or no-expiry), scope (all activities or specific services → `activities` array), status.
- `SellMembership.jsx` (`/customers/:id/subscriptions/new`): pick customer + plan → subscription. **`endDate` must be sent as ISO `YYYY-MM-DD`** (the display input shows a human label; a separate `endDateDisplay` state keeps the label separate). `createSubscriptionSchema` requires `Joi.date().iso()`.
- `CustomerMembership.jsx` (`/customers/:id/memberships`): subscriptions for a customer; use session; no localStorage caching (history is backend-only).
- `SubscriptionDetail.jsx`: sessions used/left, usage history, use-session button, cancel.
- `MembershipReports.jsx`: active memberships, revenue this month, expiring in 30 days, exhausted-but-not-expired.

### 9.9 Enquiries
- `EnquiryDirectory.jsx` (`/admin/enquiries`): pending enquiries; search by name/mobile.
- `CustomerEnquiryForm.jsx` (`/admin/enquiries/new`): log lead → `POST /enquiries`.
- **Convert** (`POST /enquiries/:id/convert`): validates uniqueness, creates the customer from the enquiry, marks enquiry `converted`, links `convertedCustomerId`.

### 9.10 Reports
- `ReportsDashboard.jsx` (`/reports-dashboard`, admin): fetches real data in a registries effect + per-section effects. Sections: Daily Sales, Revenue by Service, Revenue by Staff, Collection (cashier breakdown), Appointments, Cancellations, Visits, Staff Performance (date bounds + category filter), Staff Attendance (date horizon; latest record = `records[0]` since API sorts DESC), Staff Utilization, Retention (inactivity uses `>=`, not `===`). Filter dropdowns align to backend ENUMs (`Cash|Card|UPI|NetBanking|Cheque`, `scheduled|completed|cancelled|no-show`; service dropdown uses `serviceName`).

### 9.11 Staff approvals
- `AdminApprovals.jsx`: reviews attendance records (`approvalStatus` pending → approved/rejected) via `getAllAttendance` + `updateAttendance`.

---

## 10. API Surface (all mounted under `/api`, `server.js`)

| Prefix | Routes | Notes |
|---|---|---|
| `/auth` | register, login, refresh, me, reset-password, logout | public login/register/refresh; others `protect` |
| `/customers` | GET/POST `/`, GET/PATCH/DELETE `/:id` | DELETE admin-only |
| `/appointments` | GET/POST `/`, GET/PATCH `/:id`, PATCH `/:id/cancel` | |
| `/invoices` | GET/POST `/`, GET/PATCH/DELETE `/:id` | PATCH & DELETE admin-only |
| `/inventory` | GET `/`, POST `/`, PATCH/DELETE `/:id` | writes admin-only |
| `/staff` | GET/POST `/`, GET/PATCH `/:id`, POST `/:id/attendance`, GET `/:id/performance` | POST/PATCH admin |
| `/services` | GET/POST `/`, GET/PATCH/DELETE `/:id` | POST admin|staff, PATCH/DELETE admin |
| `/dashboard` | GET `/` | admin only |
| `/reports` | GET `/sales`, `/revenue/monthly`, `/services/top`, `/staff/performance`, `/memberships` | admin only |
| `/attendance` | GET `/` (admin), GET `/me`, PATCH `/:id` | |
| `/permissions` | GET `/`, GET `/users`, PUT `/users/:id` | `/users*` needs `permissions:manage` |
| `/membership-plans` | GET/POST `/`, GET/PATCH `/:id`, POST `/:id/duplicate` | writes admin-only |
| `/subscriptions` | GET/POST `/`, GET `/:id`, POST `/:id/use`, PATCH `/:id/cancel` | |
| `/enquiries` | GET/POST `/`, POST `/:id/convert` | |
| `/membership-settings` | GET `/`, PUT `/` | GET open (authed), PUT admin |

---

## 11. Instructions While Making Changes

### Golden rules
1. **Never change the frontend's visual design** (CSS/layout/tailwind classes). You may wire components to APIs, fix logic, and adjust props/state, but the look stays as-is.
2. **Route all frontend data access through `apiService.js`.** No raw `fetch`, no mocks, no localStorage "databases". If a new endpoint is needed, add both the backend route/controller AND an apiService function (1:1).
3. **Read `CONTEXT.md` before starting** — it is the changelog of every bug and the "why" behind the current design.
4. **Match backend ENUMs exactly** when building UI filters/selects (payment modes, appointment statuses, subscription statuses, plan statuses/units).
5. **Respect the limit=50 pagination cap** — use `{ limit: 50 }` on list calls; never expect more than 50 rows per page.

### Backend changes
6. New columns → update the model AND add a guarded block in `config/sequelize.js` → `syncMissingColumns()` (existing DBs don't get `sync()`-created columns).
7. New/changed endpoints → update the route file, controller, and validator schema together. Wire the route in `server.js`.
8. Always use `localTodayStr()`/local date math for anything date-based. Never `.toISOString()` for "today".
9. Auth: keep `protect` on all business routes; `authorize('admin')` for destructive/financial writes. Admin-only for: invoice PATCH/DELETE, customer DELETE, plan writes, reports, dashboard, inventory/staff/service writes.
10. Wrap multi-table writes in a transaction (`sequelize.transaction()`), as invoice creation/delete and session deduction do.
11. Return `sendSuccess(res, status, message, data, meta)`; keep error messages user-readable (they are surfaced in alerts).
12. `discount` is rupees. Membership `activities` is a JSON string in DB but an array on the API.

### Frontend changes
13. New screens → add the route in `App.jsx` and a nav item in `Sidebar.jsx` following the existing role conditions; wrap admin screens in `AdminWrapper`.
14. When calling raw-envelope API functions (`getSalesSummary`, `getTopServices`, `getStaffPerformanceReport`, `getMembershipReports`), read `res.data.<key>`, not `res.<key>`.
15. Read `plan.activities` defensively (`Array.isArray(...) ? ... : JSON.parse(...)`).
16. Don't add client-side caching of server-persisted data (subscription usage history is backend-only).
17. If a delete feature is added, prefer `API.deleteX(id)` over inline `fetch`; mirror the existing `typeof API.deleteX === 'function'` guard pattern in `PaymentHistory.jsx`.

### Verification (always run before finishing)
```
# Backend (Server/)
npm run lint
npm test

# Frontend (Client/)
npm run build
```
Then **restart `npm run dev` in `Server/`** and re-test the affected flow against the live API on :5000.

---

## 12. Known Quirks (accept, don't "fix" without reason)
- `AdminApprovals.jsx` calls `getAllAttendance({limit:100})` — server clamps to 50; harmless.
- `/admin-approvals` uses `ProtectedWrapper` not `AdminWrapper` (works, but the client guard is loose; server authorizes the GET as admin).
- Axios is installed but unused; keep using native fetch via `apiService.js`.
- Inventory has a full backend but no frontend screen yet.
- `Home.jsx` is a static landing page (no backend).
- The dashboard's `occupancy` is `min(100, appts/40*100)` — a heuristic, not real capacity data.
