# 🛒 E-Commerce Management Platform

> Full-Stack Web Application · 2026

[![CI](https://github.com/vladikv/Ecommerce/actions/workflows/ci.yml/badge.svg)](https://github.com/vladikv/Ecommerce/actions/workflows/ci.yml)

## 📋 Description

A full-stack e-commerce admin platform built from scratch as a learning project. The system features a RESTful API backend with JWT-based authentication, role-based access control, and automated image processing — paired with a modern React frontend for managing products and categories.

---

## ✨ Key Features

- 🔐 **JWT authentication** with role-based access control (USER / ADMIN) using Spring Security
- 🛍️ **Public catalog**: product grid with prices, search, category filter, sorting and pages, all kept in the URL (`/products?category=2&q=phone&sort=price_asc&page=2`), and a product page with a photo gallery, no login needed
- 🛒 **Cart** kept on the server for signed-in users (it follows them between devices): add from the product page, change quantities, remove, clear; item count in the header
- 📦 **Orders**: checkout from the cart (delivery details, pay on delivery), "My orders" with cancel while new, and an admin order list with status changes (New → Shipped → Delivered, or Cancelled). Prices are copied at checkout, so later edits do not change past orders
- 🚪 **Sign up, log in, log out** on the frontend; `/admin/*` pages are guarded by role, expired sessions log out automatically
- 📦 **Full REST API** with CRUD operations for products, categories, users, and images — documented via Swagger UI
- 🖼️ **Automatic image resizing** on upload — generates 5 optimized sizes (150px → 1200px) using Thumbnailator
- 🗃️ **Redux** for global state management with persistent JWT token handling via localStorage
- 📝 **Own UI kit** on Tailwind (buttons, fields, drag-and-drop image upload, confirm dialog, toasts) with Formik + Yup validation
- 🐳 **Docker Compose** — database, backend and frontend start with one command
- ✅ **Unit tests** — JUnit 5 + Mockito on the backend, Vitest + Testing Library on the frontend

---

## 🚀 Getting Started

### Quick start with Docker (recommended)
Only Docker is needed: no local Java, Node.js or MariaDB.
```bash
cp .env.example .env      # then set DB_PASSWORD and JWT_SECRET (openssl rand -base64 32)
docker compose up --build
```
- Frontend: http://localhost:3000
- Backend API: http://localhost:8081 · Swagger UI: http://localhost:8081/swagger-ui/index.html
- Admin account: created on first start from `ADMIN_EMAIL` / `ADMIN_PASSWORD`; if the password is empty, a generated one is printed once in the backend log (`docker compose logs backend`)

The database and uploaded images are kept in Docker volumes; `docker compose down -v` wipes them. The tables are created by Flyway migrations on first start.

### Local setup without Docker

#### Prerequisites
- Java 21
- MariaDB 10+
- Node.js 18+
- Maven

#### Configuration
Secrets are not stored in the repository. The backend reads them from environment variables
(see `_2.WebApp/.env.example`):

| Variable | Required | Default |
|----------|----------|---------|
| `DB_PASSWORD` | yes | — |
| `JWT_SECRET` | yes | — (Base64 key, at least 256 bits: `openssl rand -base64 32`) |
| `DB_URL` | no | `jdbc:mariadb://localhost:3306/spu123?createDatabaseIfNotExist=true` |
| `DB_USERNAME` | no | `root` |
| `SERVER_PORT` | no | `8081` |
| `ADMIN_EMAIL` | no | `admin@gmail.com` (first admin, created on an empty database) |
| `ADMIN_PASSWORD` | no | generated and printed in the log once |

The frontend reads `VITE_BASE_URL` from `my-app/.env` (copy `my-app/.env.example`).

#### Backend
```bash
cd _2.WebApp
export DB_PASSWORD=... JWT_SECRET=...
mvn clean package
java -jar target/spu123.jar
```

#### Frontend
```bash
cd my-app
cp .env.example .env
npm install
npm run dev
```

### Tests
```bash
cd _2.WebApp && mvn test   # backend
cd my-app && npm test      # frontend
```
`MariaDbMigrationTest` runs the Flyway migrations and key queries on a real MariaDB 11.4 in Docker (Testcontainers).
Without a running Docker it is skipped; CI always runs it.

### Database schema
The schema is managed by **Flyway** (`_2.WebApp/src/main/resources/db/migration`); Hibernate only validates it at startup
(`ddl-auto=validate`) and the backend refuses to start if the entities and the tables disagree.
To change the schema, add a new file `V<next number>__what_changes.sql` (never edit one that has already run) and update the entity.

A database created by an older version (before Flyway, with `ddl-auto=update`) is recognised automatically:
Flyway marks it as version 1 and leaves the tables as they are.

After a local startup:
- Frontend: http://localhost:5173
- Backend API: http://localhost:8081
- Swagger UI: http://localhost:8081/swagger-ui/index.html

---

## Tech Stack

### Backend
![Java](https://img.shields.io/badge/Java_21-ED8B00?style=flat&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot_3-6DB33F?style=flat&logo=spring&logoColor=white)
![Spring Security](https://img.shields.io/badge/Spring_Security-6DB33F?style=flat&logo=springsecurity&logoColor=white)
![Hibernate](https://img.shields.io/badge/Hibernate-59666C?style=flat&logo=hibernate&logoColor=white)
![Flyway](https://img.shields.io/badge/Flyway-CC0200?style=flat&logo=flyway&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB-003545?style=flat&logo=mariadb&logoColor=white)
![Maven](https://img.shields.io/badge/Maven-C71A36?style=flat&logo=apachemaven&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=flat&logo=jsonwebtokens&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=flat&logo=swagger&logoColor=black)

### Frontend
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Redux](https://img.shields.io/badge/Redux-593D88?style=flat&logo=redux&logoColor=white)
![Axios](https://img.shields.io/badge/Axios-5A29E4?style=flat&logo=axios&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)

### Tools
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=flat&logo=git&logoColor=white)
![IntelliJ IDEA](https://img.shields.io/badge/IntelliJ_IDEA-000000?style=flat&logo=intellijidea&logoColor=white)

---

## Project Structure

```
Ecommerce/
├── .github/workflows/  # CI: tests, lint, build
├── docker-compose.yml  # MariaDB + backend + frontend
├── _2.WebApp/          # Spring Boot backend
│   ├── src/main/java/org/example/
│   │   ├── configuration/  # CORS, static files, JWT & Spring Security
│   │   ├── controllers/    # REST controllers
│   │   ├── dto/            # Request/response DTOs
│   │   ├── entities/       # JPA entities
│   │   ├── mappers/        # MapStruct mappers
│   │   ├── repositories/   # JPA repositories
│   │   ├── services/       # Business logic
│   │   └── storage/        # Image upload & resizing
│   ├── src/test/java/      # JUnit + Mockito tests
│   └── Dockerfile          # multi-stage: Maven build → JRE
│
└── my-app/             # React frontend
    ├── src/
    │   ├── components/ # Pages (admin, auth, catalog, home) and layout
    │   │   └── ui/     # Shared UI kit: Button, TextField, ImageDropzone, ConfirmDialog, Toast, ...
    │   ├── hooks/      # Shared data hooks (useCategories)
    │   ├── utils/      # Image URLs, API error parsing
    │   ├── store/      # Redux store
    │   ├── entities/   # TypeScript types
    │   └── env/        # Environment variables
    ├── Dockerfile      # Vite build → nginx
    └── package.json
```

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/account/register` | Register (role USER), returns JWT | No |
| POST | `/api/account/login` | Login, returns JWT | No |
| GET | `/api/categories` | Get all categories | No |
| GET | `/api/categories/{id}` | Get category by id | No |
| POST | `/api/categories` | Create category | Admin |
| PUT | `/api/categories/{id}` | Update category | Admin |
| DELETE | `/api/categories/{id}` | Delete category (409 if it still has products) | Admin |
| GET | `/api/products` | One page of products (see below) | No |
| GET | `/api/products/{id}` | Get product by id | No |
| POST | `/api/products` | Create product (multipart: `name`, `description`, `price`, `categoryId`, `images`...); `price` > 0, at most 2 decimals | Admin |
| PUT | `/api/products/{id}` | Update product (same fields as create); keeps current images except `removeImageIds`, adds new `images` | Admin |
| DELETE | `/api/products/{id}` | Delete product | Admin |
| GET | `/api/cart` | The signed-in user's cart | User |
| POST | `/api/cart/items` | Add `{productId, quantity}` (quantity defaults to 1; at most 99 of one product; 409 for a product without a price) | User |
| PUT | `/api/cart/items/{productId}` | Set `{quantity}` (1–99) | User |
| DELETE | `/api/cart/items/{productId}` | Remove one product | User |
| DELETE | `/api/cart` | Empty the cart | User |
| GET | `/api/account/me` | The signed-in user's email, name and phone | User |
| POST | `/api/orders` | Place an order from the cart `{fullName, phone, address, comment?}`; empties the cart (409 if it is empty) | User |
| GET | `/api/orders` | The user's own orders, newest first | User |
| GET | `/api/orders/{id}` | One of the user's own orders (404 for someone else's) | User |
| POST | `/api/orders/{id}/cancel` | Cancel an own order while it is `NEW` (409 otherwise) | User |
| GET | `/api/admin/orders` | All orders, newest first; `?status=NEW` filters, `page`/`size` page | Admin |
| GET | `/api/admin/orders/{id}` | Any order | Admin |
| PUT | `/api/admin/orders/{id}/status` | `{status}`: NEW → SHIPPED / CANCELLED, SHIPPED → DELIVERED / CANCELLED (409 otherwise) | Admin |

### Product search
`GET /api/products` takes optional query parameters and returns one page:

| Parameter | Default | Meaning |
|-----------|---------|---------|
| `q` | — | Text in the name or description, case-insensitive |
| `categoryId` | — | Only this category (404 if it does not exist) |
| `sort` | `newest` | `newest`, `price_asc`, `price_desc` or `name` |
| `page` | `0` | Page number, 0-based |
| `size` | `12` | Products per page, 1–48 |

```json
{ "items": [ { "id": 7, "name": "Pixel 8", "price": 699.00, "...": "..." } ],
  "page": 0, "size": 12, "totalItems": 31, "totalPages": 3 }
```

### Errors
All errors share one JSON format (`GlobalExceptionHandler`):
```json
{ "status": 400, "error": "Bad Request", "message": "Validation failed",
  "errors": { "email": "Email is not valid", "password": "Password must be 6-100 characters" } }
```
`400` validation · `401` bad credentials · `403` not allowed for your role · `404` not found · `409` email already registered / category has products · `413` file too large

> Cart endpoints return the whole cart after the change: `{items: [{productId, name, categoryName, image, price, quantity, lineTotal}], totalQuantity, totalPrice}`. They need any signed-in user (`Authorization: Bearer <token>`).
> Endpoints marked Admin require an `Authorization: Bearer <token>` header with the ADMIN role.
