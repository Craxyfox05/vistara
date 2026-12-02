# ERP Backend API

Production-grade ERP backend built with **Node.js**, **Express.js**, and **MySQL (Sequelize ORM)**.

---

## Features

| Module | Features |
|--------|---------|
| **Auth** | JWT access + refresh tokens, bcrypt hashing, RBAC |
| **Customers** | CRUD, pagination, search, membership tiers |
| **Appointments** | Booking, double-booking prevention, status management |
| **Invoices** | Auto-calculated totals, inventory deduction, invoice number generation |
| **Inventory** | Stock management, low-stock alerts |
| **Staff** | Attendance tracking, performance stats, commission |
| **Reports** | Sales, monthly revenue, top services, staff performance (with date filters) |

### Mobile-Friendly API Design
- GZIP compression on all responses
- Default page size of 10 (configurable up to 50)
- Field selection via `?select=name,phone`
- Cursor-based pagination via `?cursor=<lastId>`
- `Cache-Control` headers on GET endpoints
- MySQL indexes on all frequently queried fields

---

## Quick Start

### Prerequisites
- Node.js >= 18.0.0
- MySQL 8.0+ (local or remote)

### 1. Clone & Install

```bash
cd "e:\My_Projects\ERP Backend\Server"
npm install
```

### 2. Configure Environment

```bash
# Copy the sample .env file
copy .env.example .env
```

Open `.env` and fill in your values:

```env
NODE_ENV=development
PORT=5000

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=erp_db
DB_USER=root
DB_PASSWORD=

# Generate strong secrets with:
# node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_ACCESS_SECRET=your_64_char_secret_here
JWT_REFRESH_SECRET=your_other_64_char_secret_here

ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

### 3. Run Database Migrations

```bash
npx sequelize-cli db:migrate
```

### 4. Run the Development Server

```bash
npm run dev
```

You should see:
```
MySQL Connected: 127.0.0.1:3306/erp_db
Server running in development mode on port 5000
```

### 5. Health Check

```
GET http://localhost:5000/health
```

---

## Project Structure

```
Server/
├── server.js              # Entry point
├── config/
│   ├── sequelize.js       # Sequelize connection
│   └── config.json        # Sequelize CLI config
├── controllers/           # Business logic
│   ├── auth.controller.js
│   ├── customer.controller.js
│   ├── appointment.controller.js
│   ├── invoice.controller.js
│   ├── inventory.controller.js
│   ├── staff.controller.js
│   └── reports.controller.js
├── models/                # Sequelize models
│   ├── index.js           # Model associations
│   ├── User.model.js
│   ├── Customer.model.js
│   ├── Appointment.model.js
│   ├── Invoice.model.js
│   ├── InvoiceServiceItem.model.js
│   ├── Inventory.model.js
│   ├── Staff.model.js
│   ├── StaffAttendance.model.js
│   └── CustomerServiceHistory.model.js
├── routes/                # Express routers
│   ├── auth.routes.js
│   ├── customer.routes.js
│   ├── appointment.routes.js
│   ├── invoice.routes.js
│   ├── inventory.routes.js
│   ├── staff.routes.js
│   └── reports.routes.js
├── middleware/
│   ├── auth.middleware.js       # JWT protect + RBAC
│   ├── error.middleware.js      # Central error handler
│   ├── validate.middleware.js   # Joi validation wrapper
│   ├── rateLimiter.middleware.js
│   └── sanitize.middleware.js   # Input sanitization
├── validators/            # Joi schemas
│   ├── auth.validator.js
│   ├── customer.validator.js
│   ├── appointment.validator.js
│   ├── invoice.validator.js
│   ├── inventory.validator.js
│   └── staff.validator.js
├── utils/
│   ├── AppError.js        # Custom error class
│   ├── apiResponse.js     # Consistent response builder
│   ├── paginate.js        # Pagination helper
│   ├── generateTokens.js  # JWT helpers
│   └── logger.js          # Winston logger
├── migrations/            # Database migrations
├── tests/                 # Test suite
├── logs/                  # Auto-created at runtime
│   ├── error.log
│   └── combined.log
└── postman_collection.json
```

---

## API Reference

All responses follow this shape:
```json
{
  "success": true,
  "message": "Human readable message",
  "data": {},
  "meta": { "page": 1, "limit": 10, "total": 100, "totalPages": 10 }
}
```

### Auth (`/api/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | Public | Register new user |
| POST | `/login` | Public | Login, get tokens |
| POST | `/refresh` | Public | Rotate access token |
| GET | `/me` | Bearer | Get current user |

### Customers (`/api/customers`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | Bearer | Create customer |
| GET | `/` | Bearer | List customers (paginated) |
| GET | `/:id` | Bearer | Get single customer |
| PATCH | `/:id` | Bearer | Update customer |
| DELETE | `/:id` | Admin | Soft delete customer |

**Query params for GET /:** `page`, `limit`, `search`, `membership`, `cursor`, `select`

### Appointments (`/api/appointments`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | Bearer | Book appointment |
| GET | `/` | Bearer | List appointments |
| GET | `/:id` | Bearer | Get single appointment |
| PATCH | `/:id` | Bearer | Update appointment |
| PATCH | `/:id/cancel` | Bearer | Cancel appointment |

**Query params for GET /:** `page`, `limit`, `date`, `startDate`, `endDate`, `staffId`, `status`, `select`

### Invoices (`/api/invoices`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | Bearer | Create invoice (auto-calc totals) |
| GET | `/` | Bearer | List invoices |
| GET | `/:id` | Bearer | Get single invoice |
| PATCH | `/:id` | Admin | Update invoice (non-financial fields) |

**Query params for GET /:** `page`, `limit`, `customerId`, `startDate`, `endDate`, `paymentMode`, `select`

### Inventory (`/api/inventory`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | Admin | Add product |
| GET | `/` | Bearer | Get inventory |
| PATCH | `/:id` | Admin | Update product |
| DELETE | `/:id` | Admin | Remove product |

**Query params for GET /:** `page`, `limit`, `search`, `lowStock=true`, `select`

### Staff (`/api/staff`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | Admin | Add staff member |
| GET | `/` | Bearer | List staff |
| GET | `/:id` | Bearer | Get staff member |
| PATCH | `/:id` | Admin | Update staff member |
| POST | `/:id/attendance` | Bearer | Mark attendance |
| GET | `/:id/performance` | Bearer | Get performance stats |

### Reports (`/api/reports`) — Admin only

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/sales` | Total sales summary |
| GET | `/revenue/monthly` | Monthly revenue (use `?year=2025`) |
| GET | `/services/top` | Top services by revenue |
| GET | `/staff/performance` | Staff performance ranking |

**Common query params:** `startDate`, `endDate` (ISO format: `2025-01-01`)

---

## Security

- **Helmet** — secure HTTP headers
- **Rate limiting** — 100/15min global; 5/15min on auth routes
- **Bcrypt** — password hashing with salt rounds 12
- **JWT Rotation** — refresh tokens rotated on every use
- **Input sanitization** — strips HTML/script from request bodies
- **XSS** — `xss` package sanitizes inputs
- **CORS** — whitelist-based origin control
- **Joi validation** — `stripUnknown: true` prevents field injection

---

## Testing

```bash
npm test
```

Import `postman_collection.json` from this directory into Postman.

Set the Postman environment variables:
- `base_url` → `http://localhost:5000`
- `access_token` → (populated automatically after login)
- `refresh_token` → (populated automatically after login)

---

## Scripts

```bash
npm run dev       # Start with nodemon (hot reload)
npm start         # Start production server
npm test          # Run test suite
npm run lint      # Lint code with ESLint
npm run migrate   # Run database migrations
```
