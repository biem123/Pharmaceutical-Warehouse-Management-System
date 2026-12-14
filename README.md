# Pharmaceutical Warehouse Management System

Full-stack web application for managing pharmaceutical warehouse operations, including medicine batches, storage locations, import/export orders, inventory stocktaking, disposal vouchers, and revenue analytics.

## Author & Ownership

- **Role:** Full-Stack Developer (End-to-End Ownership)
- **Project Evolution:** Originally started in freshman year and continuously redesigned, refactored, and migrated across multiple programming languages and tech stacks into the current full-stack React + TypeScript + Node.js/Express + MySQL + Redis architecture.
- **Scope Implemented:**
  - Relational database design, inventory batch/stock transactions, and MySQL query optimization
  - RESTful API architecture with Express 5, JWT authentication, role-based access control (Admin / Warehouse / Sales), and Redis caching with cache invalidation
  - Responsive SPA frontend with React 19, TypeScript, Tailwind CSS v4, Zustand state management, ApexCharts analytics dashboards, barcode/QR scanning, invoice printing, and VietQR integration

## Tech Stack

- **Frontend (`khoThuocFE`):** React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, React Router v7, Axios, ApexCharts, `html5-qrcode`
- **Backend (`khoThuocBE`):** Node.js, Express 5, MySQL (`mysql2`), Redis (`redis`), JWT (`jsonwebtoken`), `bcrypt`

## Key Features

- **Medicine & Batch/Lot Management:** Track medicines, units of measurement (`donvitinh`), batch numbers, expiration dates, and available vs. actual stock quantities.
- **Warehouse Location Management:** Organize and assign storage locations (`vitrikho`) within the warehouse.
- **Partner Management:** Manage suppliers and pharmacy/customer partners (`doitac`).
- **Import & Export Orders:** Create, approve, and track import/export orders (`phieunhap`, `phieuxuat`, `duyetdonhang`), with invoice printing, 3PL barcode rendering, and optional VietQR payment integration.
- **Public Order Tracking:** Track export order status and remaining payment balance (`tracuudonhang`).
- **Inventory Stocktaking (`kiemke`):** Create and reconcile stocktake vouchers against system inventory.
- **Disposal Vouchers (`tieuhuy`):** Manage expired or damaged batch disposals with available/actual stock updates.
- **Role-Based Access Control (RBAC):** Separate permissions and dashboards for Admin, Warehouse, and Sales roles (e.g., Sales accounts do not have access to approval, revenue, or cost-price views).
- **Analytics & Caching:** Revenue and inventory reporting (`thongke`) backed by MySQL queries and Redis response caching.

## Project Structure

```text
Pharmaceutical Warehouse Management System/
├── khoThuocBE/          # Node.js + Express + MySQL + Redis REST API
│   ├── src/
│   │   ├── configs/     # MySQL pool & Redis client setup
│   │   ├── controllers/ # Route handlers & Redis cache invalidation
│   │   ├── middlewares/ # JWT auth & error handling
│   │   ├── models/      # MySQL queries & transactions
│   │   ├── routes/      # API route definitions
│   │   └── utils/       # Cache & response helpers
│   └── .env.example
├── khoThuocFE/          # React + TypeScript + Vite frontend
│   ├── public/
│   ├── src/
│   │   ├── components/  # Reusable UI & layout components
│   │   ├── context/     # Zustand auth store
│   │   ├── routes/      # App routing & role guards
│   │   ├── services/    # Axios API client
│   │   ├── utils/       # Helper & notification utilities
│   │   └── views/       # Feature pages & dashboards
│   └── .env.example
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MySQL Server
- Redis Server

### 1. Database Setup

1. Open MySQL (phpMyAdmin, MySQL Workbench, or CLI).
2. Create a database (default name: `quanlykhothuoc`).
3. Import your schema/seed `.sql` file into the created database.

### 2. Backend Setup (`khoThuocBE`)

```bash
cd khoThuocBE
npm install
```

Create a `.env` file from `.env.example` and update it with your local credentials:

```env
PORT=5000

# MySQL Configuration
DB_HOST=localhost
DB_USER=root
DB_PASS=your_mysql_password
DB_NAME=quanlykhothuoc

# JWT Configuration
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=1d

# Redis Configuration
REDIS_URL=redis://127.0.0.1:6379
REDIS_EXPIRES_IN=3600
```

Make sure MySQL and Redis are running, then start the backend server:

```bash
npm run dev
# or
npm start
```

The API server runs at `http://localhost:5000`.

### 3. Frontend Setup (`khoThuocFE`)

Open a new terminal:

```bash
cd khoThuocFE
npm install
```

Create a `.env` file from `.env.example`:

```env
VITE_BACKEND_API=http://localhost:5000/api
VITE_VIETQR=https://img.vietqr.io/image/BANK_ID-ACCOUNT_NO-compact.jpg?accountName=YOUR_ACCOUNT_NAME
```

Start the frontend development server:

```bash
npm run dev
```

The web app runs at `http://localhost:5173`.
