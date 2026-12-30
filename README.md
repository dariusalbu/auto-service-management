# Auto Service Management

Full-stack web application for managing an automotive parts marketplace, multi-branch workshop inventory, shopping cart, client orders, and role-based user accounts.

## Features

- **Role-Based Access Control**
  - **Visitor (Guest)**: Browse the parts catalog with photos, filter by category/brand/price/stock, view service locations, register a new account, or reset a forgotten password.
  - **Registered Client (`CLIENT`)**: Add parts from specific service branches to a persistent shopping cart (`+` / `-` / remove), place orders, and view order history with live status tracking.
  - **Employee (`STOCK_MANAGER`, `MECHANIC`, `RECEPTIONIST`, `MANAGER`)**: Manage multi-branch inventory (`POST/PUT/DELETE /api/inventory`) and process all client orders (`PENDING` → `PROCESSING` → `COMPLETED` / `CANCELLED`).
  - **Administrator (`ADMIN`)**: Full CRUD over the parts catalog, service locations, and user accounts/roles.
- **Storefront UI**: eMAG/Amazon-inspired parts shop with category cards, multi-filter sidebar, branch availability picker, quick-buy modal, and grid/table view toggle.
- **Multi-Language Support (i18n)**: Instant language switcher in the header supporting **English (`EN`)**, **Romanian (`RO`)**, and **French (`FR`)**.

## Tech Stack

- **Backend**: Java 17, Spring Boot 4, Spring Security (HTTP Session auth + BCrypt), Spring Data JPA / Hibernate, PostgreSQL
- **Frontend**: React 19, TypeScript, Vite, React Router, Lucide Icons

## Project Structure

```text
auto-service-management/
├── backend/                  # Spring Boot REST API (port 8080)
│   └── src/main/java/com/autoservice/backend/
│       ├── config/           # SecurityConfig, WebConfig, DataInitializer
│       ├── controller/       # Auth, Parts, Inventory, Locations, Cart, Orders, AdminUsers
│       ├── dto/              # Request & response DTOs
│       ├── enums/            # PartCategory, StockStatus, OrderStatus, Role
│       ├── exception/        # GlobalExceptionHandler
│       ├── model/            # JPA entities
│       ├── repository/       # Spring Data JPA repositories
│       └── service/          # Business logic
└── frontend/                 # React + TypeScript + Vite app (port 5173)
    ├── public/parts/         # Product photography assets
    └── src/
        ├── api/              # Typed REST client (credentials: include)
        ├── components/       # Layout, Modal, Pagination, StatusBadge, Toast
        ├── context/          # AuthContext, CartContext, I18nContext
        ├── i18n/             # EN / RO / FR translation dictionaries
        ├── pages/            # Home, Parts Shop, Inventory, Locations, Orders, Auth, Admin Users
        ├── types/            # TypeScript models
        └── utils/            # Image & price helpers
```

## Getting Started

### Prerequisites

- **Java 17+**
- **PostgreSQL** running locally on port `5432` with a database named `auto_service`
- **Node.js 20+** and **npm**

### 1. Configure & Run the Backend

Update database credentials in `backend/src/main/resources/application.properties` if needed (defaults: `postgres` / `postgres` on `jdbc:postgresql://localhost:5432/auto_service`), then start Spring Boot:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The backend runs on `http://localhost:8080` and automatically seeds default demo accounts, service locations, and sample inventory on startup if missing.

### 2. Run the Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` requests directly to `http://localhost:8080`.

### Production Build

```powershell
cd frontend
npm run build
```

## Default Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@autoservice.ro` | `admin123` |
| **Employee (`STOCK_MANAGER`)** | `angajat@autoservice.ro` | `angajat123` |
| **Client** | `client@autoservice.ro` | `client123` |

## API Endpoints Overview

| Area | Endpoints | Access |
| --- | --- | --- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password` | Public |
| **Parts** | `GET /api/parts`, `GET /api/parts/{id}` | Public |
| **Parts (Admin)** | `POST /api/parts`, `PUT /api/parts/{id}`, `DELETE /api/parts/{id}` | `ADMIN` |
| **Locations** | `GET /api/service-locations/search`, `GET /api/service-locations/{id}` | Public |
| **Locations (Admin)** | `POST / PUT / DELETE /api/service-locations/**` | `ADMIN` |
| **Inventory** | `GET /api/inventory/search`, `GET /api/inventory/{id}` | Public |
| **Inventory (Staff)** | `POST / PUT / DELETE /api/inventory/**` | Employee & `ADMIN` |
| **Cart** | `GET /api/cart`, `POST /api/cart/add`, `PUT /api/cart/update` | Authenticated |
| **Orders** | `GET /api/order`, `POST /api/order`, `DELETE /api/order/{id}` | Authenticated |
| **Orders (Staff)** | `GET /api/order/all`, `PUT /api/order/{id}/status?status=...` | Employee & `ADMIN` |
| **Users (Admin)** | `GET / POST / PUT / DELETE /api/admin/users/**` | `ADMIN` |
