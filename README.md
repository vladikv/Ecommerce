<a id="top"></a>

# 🛒 E-Commerce Platform

> Full-stack online shop · Spring Boot 3 + React · 2026

[![CI](https://github.com/vladikv/Ecommerce/actions/workflows/ci.yml/badge.svg)](https://github.com/vladikv/Ecommerce/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot 3](https://img.shields.io/badge/Spring_Boot-3-6DB33F?logo=spring&logoColor=white)
![React + TypeScript](https://img.shields.io/badge/React-TypeScript-007ACC?logo=react&logoColor=61DAFB)
![MariaDB 11.4](https://img.shields.io/badge/MariaDB-11.4-003545?logo=mariadb&logoColor=white)
![Docker Compose](https://img.shields.io/badge/run_with-docker_compose-2496ED?logo=docker&logoColor=white)

A shop built from scratch as a learning project. Customers browse a catalog, fill a cart and place orders;
admins manage categories, products (with automatic image resizing) and order statuses.
The REST API uses short-lived JWTs with refresh tokens in an HttpOnly cookie and role-based access;
the React frontend keeps the session alive without the user noticing.

**Contents:**
[Features](#features) ·
[Quick start](#quick-start) ·
[Architecture](#architecture) ·
[How it works](#how-it-works) ·
[API](#api) ·
[Try the API](#try-the-api) ·
[Configuration](#configuration) ·
[Tests](#tests) ·
[Project structure](#project-structure) ·
[Tech stack](#tech-stack)

---

## Features

| | For customers | For admins |
|---|---|---|
| 🛍️ **Catalog** | Search, category filter, sorting and pages, all kept in the URL (`/products?category=2&q=phone&sort=price_asc&page=2`); product page with a photo gallery; no login needed | Create, edit and delete categories and products; drag-and-drop image upload |
| 🛒 **Cart** | Kept on the server, so it follows you between devices; quantities, remove, clear; item count in the header | |
| 📦 **Orders** | Checkout with delivery details (pay on delivery), "My orders", cancel while still new | All orders with a status filter; move them New → Shipped → Delivered, or Cancelled |
| 🔐 **Accounts** | Sign up, log in, log out; stays signed in across reloads and tabs | `/admin/*` pages and API guarded by role |

Under the hood:

- 🔑 **Sessions done properly**: a 15-minute access token in memory only (never in `localStorage`), a 30-day refresh token in an HttpOnly cookie, rotation on every use and theft detection ([how](#sessions-and-refresh-tokens))
- 💸 **Price snapshot**: prices are copied into the order at checkout, so editing a product never changes past orders
- 🖼️ **Image pipeline**: every upload is resized to 5 sizes (32 px → 1200 px) and saved as WebP with Thumbnailator
- 🗃️ **Flyway migrations**: Hibernate only validates the schema; the backend refuses to start if entities and tables disagree
- 🧩 **Own UI kit** on Tailwind (buttons, fields, image dropzone, confirm dialog, toasts) with Formik + Yup validation
- 🧪 **Three test layers**, including end-to-end API tests on a real MariaDB in Docker ([details](#tests))
- 🐳 **One command** starts the database, backend and frontend

<p align="right"><a href="#top">↑ back to top</a></p>

## Quick start

Only Docker is needed: no local Java, Node.js or MariaDB.

```bash
cp .env.example .env      # set DB_PASSWORD and JWT_SECRET (openssl rand -base64 32)
docker compose up --build
```

| What | Where |
|---|---|
| 🛍️ Shop | http://localhost:3000 |
| ⚙️ API | http://localhost:8081 |
| 📖 Swagger UI | http://localhost:8081/swagger-ui/index.html |

> [!TIP]
> **The admin account** is created on the first start from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
> If the password is empty, a generated one is printed once in the backend log: `docker compose logs backend | grep ADMIN`.

The database and uploaded images live in Docker volumes; `docker compose down -v` wipes them.

<details>
<summary><b>Run without Docker</b> (Java 21, Node.js 18+, MariaDB 10+, Maven)</summary>

**Backend**

```bash
cd _2.WebApp
cp .env.example .env      # set DB_PASSWORD and JWT_SECRET; the backend reads this file on start
mvn clean package
java -jar target/spu123.jar
```

**Frontend**

```bash
cd my-app
cp .env.example .env      # VITE_BASE_URL=http://localhost:8081
npm install
npm run dev               # http://localhost:5173
```

</details>

<p align="right"><a href="#top">↑ back to top</a></p>

## Architecture

```mermaid
flowchart LR
    user(["👤 Browser"])

    subgraph frontend ["Frontend · React + Vite (nginx in Docker)"]
        ui["Pages & UI kit"]
        redux["Redux store<br/>user, cart"]
        axios["axios<br/>+ refresh interceptor"]
    end

    subgraph backend ["Backend · Spring Boot 3"]
        sec["Spring Security<br/>JWT filter, roles, CORS"]
        ctrl["REST controllers"]
        svc["Services"]
        store["Image storage<br/>resize to 5 sizes"]
    end

    db[("MariaDB 11.4<br/>Flyway migrations")]
    files[("uploading/<br/>volume")]

    user --> ui
    ui <--> redux
    ui --> axios
    axios -- "Bearer access token<br/>+ refresh cookie" --> sec
    sec --> ctrl --> svc
    svc --> db
    svc --> store --> files
```

<p align="right"><a href="#top">↑ back to top</a></p>

## How it works

### Sessions and refresh tokens

The access token (JWT, 15 min) is kept **only in memory**, so a script injected into the page cannot carry the session away.
The refresh token (30 days) lives in an **HttpOnly cookie** sent only to `/api/account`; the database stores just its SHA-256 hash.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant A as API
    participant D as MariaDB

    B->>A: POST /api/account/login
    A->>D: save hash of new refresh token
    A-->>B: access token (body) + refresh cookie (HttpOnly)

    Note over B: 15 minutes later
    B->>A: GET /api/cart with expired token
    A-->>B: 401
    B->>A: POST /api/account/refresh (cookie)
    A->>D: mark old token used, save new one
    A-->>B: new access token + new cookie
    B->>A: GET /api/cart again (retried automatically)
    A-->>B: 200

    Note over B: page reload
    B->>A: POST /api/account/refresh (cookie)
    A-->>B: signed in again, no login form
```

<details>
<summary><b>What happens when a refresh token is stolen?</b></summary>

Every refresh **rotates** the token: the old one is marked as used and a new one is issued.

- If a used token comes back **more than 30 seconds** later, someone has a copy. The server revokes **every** session of that user and both the thief and the owner must log in again.
- Within those 30 seconds it is two tabs refreshing at the same moment with the same cookie, so both are let in.
- A token that comes back **after logout** is treated as stolen too.
- On the frontend, requests that fail together share **one** refresh call, so normal use never looks like theft.

All of this is covered by [`AuthFlowIntegrationTest`](_2.WebApp/src/test/java/org/example/integration/AuthFlowIntegrationTest.java).

</details>

### Order lifecycle

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NEW: checkout
    NEW --> SHIPPED: admin
    NEW --> CANCELLED: admin or customer
    SHIPPED --> DELIVERED: admin
    SHIPPED --> CANCELLED: admin
    DELIVERED --> [*]
    CANCELLED --> [*]
```

Any other change gets `409 Conflict`. Checkout empties the cart and copies each product's name, image and price into the order.

<details>
<summary><b>Data model</b> (Flyway migrations in <code>_2.WebApp/src/main/resources/db/migration</code>)</summary>

```mermaid
erDiagram
    tbl_users ||--o{ tbl_user_roles : has
    tbl_roles ||--o{ tbl_user_roles : grants
    tbl_users ||--o{ tbl_refresh_tokens : "signed in with"
    tbl_users ||--o{ tbl_cart_items : "keeps in cart"
    tbl_users ||--o{ tbl_orders : places
    tbl_categories ||--o{ tbl_products : contains
    tbl_products ||--o{ tbl_product_images : "shown with"
    tbl_products ||--o{ tbl_cart_items : "added as"
    tbl_orders ||--|{ tbl_order_items : contains
    tbl_products |o--o{ tbl_order_items : "bought as"

    tbl_users {
        int id PK
        string email
        string first_name
        string last_name
        string phone
        string password "BCrypt"
    }
    tbl_refresh_tokens {
        int id PK
        int user_id FK
        string token_hash UK "SHA-256"
        datetime expires_at
        datetime rotated_at
        datetime revoked_at
    }
    tbl_products {
        int id PK
        int category_id FK
        string name
        decimal price
    }
    tbl_orders {
        int id PK
        int user_id FK
        enum status
        decimal total
        datetime created_at
    }
    tbl_order_items {
        int id PK
        int order_id FK
        int product_id FK
        string product_name "snapshot"
        decimal price "snapshot"
        int quantity
    }
```

To change the schema, add `V<next number>__what_changes.sql` (never edit one that has already run) and update the entity.
A database created before Flyway (by `ddl-auto=update`) is recognised and marked as version 1.

</details>

<p align="right"><a href="#top">↑ back to top</a></p>

## API

Full, clickable documentation: **Swagger UI** at http://localhost:8081/swagger-ui/index.html.
Auth column: **–** anyone · **User** any signed-in user (`Authorization: Bearer <token>`) · **Admin** the ADMIN role.

<details>
<summary><b>👤 Account</b>: sign up, log in, refresh, log out</summary>

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/account/register` | Create an account (role USER) and sign in: `201`, access token + refresh cookie | – |
| POST | `/api/account/login` | Access token in the body, refresh token in the cookie | – |
| POST | `/api/account/refresh` | New access token and new cookie for the refresh cookie; `401` + cleared cookie when the session is over | Cookie |
| POST | `/api/account/logout` | Revokes this session and clears the cookie; always `204` | Cookie |
| GET | `/api/account/me` | Email, name and phone | User |

</details>

<details>
<summary><b>🛍️ Catalog</b>: categories and products</summary>

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/categories` | All categories | – |
| GET | `/api/categories/{id}` | One category | – |
| POST | `/api/categories` | Create (multipart: `name`, `description`, `image`) | Admin |
| PUT | `/api/categories/{id}` | Update | Admin |
| DELETE | `/api/categories/{id}` | Delete (`409` if it still has products) | Admin |
| GET | `/api/products` | One page of products, see the parameters below | – |
| GET | `/api/products/{id}` | One product | – |
| POST | `/api/products` | Create (multipart: `name`, `description`, `price`, `categoryId`, `images`…); price > 0, at most 2 decimals | Admin |
| PUT | `/api/products/{id}` | Update (same fields); keeps current images except `removeImageIds`, adds new `images` | Admin |
| DELETE | `/api/products/{id}` | Delete | Admin |

**`GET /api/products` parameters**

| Parameter | Default | Meaning |
|-----------|---------|---------|
| `q` | – | Text in the name or description, case-insensitive |
| `categoryId` | – | Only this category (`404` if it does not exist) |
| `sort` | `newest` | `newest`, `price_asc`, `price_desc` or `name` |
| `page` | `0` | Page number, 0-based |
| `size` | `12` | Products per page, 1–48 |

```json
{ "items": [ { "id": 7, "name": "Pixel 8", "price": 699.00, "...": "..." } ],
  "page": 0, "size": 12, "totalItems": 31, "totalPages": 3 }
```

</details>

<details>
<summary><b>🛒 Cart</b>: every call returns the whole cart</summary>

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/cart` | The cart | User |
| POST | `/api/cart/items` | Add `{productId, quantity}` (default 1, at most 99 of one product; `409` for a product without a price) | User |
| PUT | `/api/cart/items/{productId}` | Set `{quantity}` (1–99) | User |
| DELETE | `/api/cart/items/{productId}` | Remove one product | User |
| DELETE | `/api/cart` | Empty the cart | User |

```json
{ "items": [ { "productId": 7, "name": "Pixel 8", "categoryName": "Phones", "image": "…webp",
               "price": 699.00, "quantity": 2, "lineTotal": 1398.00 } ],
  "totalQuantity": 2, "totalPrice": 1398.00 }
```

</details>

<details>
<summary><b>📦 Orders</b>: checkout, my orders, admin order list</summary>

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/orders` | Order the cart `{fullName, phone, address, comment?}`; empties it (`409` if it is empty) | User |
| GET | `/api/orders` | Own orders, newest first | User |
| GET | `/api/orders/{id}` | One own order (`404` for someone else's) | User |
| POST | `/api/orders/{id}/cancel` | Cancel an own order while it is `NEW` (`409` otherwise) | User |
| GET | `/api/admin/orders` | All orders, newest first; `?status=NEW`, `page`, `size` | Admin |
| GET | `/api/admin/orders/{id}` | Any order | Admin |
| PUT | `/api/admin/orders/{id}/status` | `{status}`, following the [order lifecycle](#order-lifecycle) | Admin |

</details>

<details>
<summary><b>⚠️ Errors</b>: one JSON format for all of them</summary>

```json
{ "status": 400, "error": "Bad Request", "message": "Validation failed",
  "errors": { "email": "Email is not valid", "password": "Password must be 6-100 characters" } }
```

| Status | When |
|---|---|
| `400` | Validation failed (`errors` lists each field) |
| `401` | Not signed in, access token expired (the frontend refreshes it), wrong email or password, session over |
| `403` | Signed in, but the role does not allow it |
| `404` | Not found, or someone else's order |
| `409` | Email already registered, category still has products, empty cart, status change not allowed |
| `413` | Uploaded file too large |

</details>

<p align="right"><a href="#top">↑ back to top</a></p>

## Try the API

With the stack running (`docker compose up`), paste these one by one. `curl` keeps the refresh cookie in `cookies.txt`, like a browser would.

<details open>
<summary><b>1. Sign up</b>: get an access token and a refresh cookie</summary>

```bash
curl -s -c cookies.txt http://localhost:8081/api/account/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"me@example.com","firstName":"Me","lastName":"Test","phone":"+380671234567","password":"secret123"}'
# {"token":"eyJhbGciOiJIUzI1NiJ9..."}

TOKEN=paste-the-token-here
```

</details>

<details>
<summary><b>2. Browse the catalog</b>: no token needed</summary>

```bash
curl -s 'http://localhost:8081/api/products?q=phone&sort=price_asc&size=5'
```

</details>

<details>
<summary><b>3. Fill the cart and check out</b></summary>

```bash
curl -s http://localhost:8081/api/cart/items -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"productId":1,"quantity":2}'

curl -s http://localhost:8081/api/orders -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"fullName":"Me Test","phone":"+380671234567","address":"Kyiv"}'
```

</details>

<details>
<summary><b>4. Refresh the session</b>: what the frontend does when the token expires</summary>

```bash
curl -s -b cookies.txt -c cookies.txt -X POST http://localhost:8081/api/account/refresh
# {"token":"eyJ..."}   ← a new access token; cookies.txt now holds a new refresh token
```

Run it with an **old** copy of `cookies.txt` more than 30 s later and every session of the account ends: that is theft detection.

</details>

<details>
<summary><b>5. Log out</b></summary>

```bash
curl -s -b cookies.txt -c cookies.txt -X POST http://localhost:8081/api/account/logout -i | head -1
# HTTP/1.1 204
```

</details>

<p align="right"><a href="#top">↑ back to top</a></p>

## Configuration

Secrets are never stored in the repository. Docker Compose reads them from `.env` (copy `.env.example`);
the backend run without Docker reads `_2.WebApp/.env` or the environment.

| Variable | Default | Meaning |
|----------|---------|---------|
| `DB_PASSWORD` | **required** | Database password |
| `JWT_SECRET` | **required** | Base64 key of at least 256 bits: `openssl rand -base64 32` |
| `DB_URL` | `jdbc:mariadb://localhost:3306/spu123?…` | Set by Docker Compose |
| `DB_USERNAME` | `root` (`ecommerce` in Docker) | |
| `SERVER_PORT` | `8081` | |
| `ADMIN_EMAIL` | `admin@gmail.com` | First admin, created on an empty database |
| `ADMIN_PASSWORD` | generated, printed in the log once | |
| `STORE_LOCATION` | `uploading` (next to where the backend runs) | Folder for uploaded images; they are served from it at `/images/**` |
| `ACCESS_TOKEN_MINUTES` | `15` | Access token lifetime |
| `REFRESH_TOKEN_DAYS` | `30` | How long you stay signed in without using the site |
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Frontend addresses allowed to call the API with cookies, comma-separated (no `*`) |
| `COOKIE_SECURE` | `false` | `true` when served over HTTPS |
| `COOKIE_SAME_SITE` | `Lax` | `None` when the frontend and the API are on different domains (needs `COOKIE_SECURE=true`) |

The frontend reads `VITE_BASE_URL` (the API address) from `my-app/.env`.

> [!IMPORTANT]
> **Deploying on two domains** (e.g. `shop.example.com` and `api.example.com`): use HTTPS, set
> `ALLOWED_ORIGINS=https://shop.example.com`, `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=None`,
> otherwise the browser will not send the refresh cookie and users are logged out on every reload.

<p align="right"><a href="#top">↑ back to top</a></p>

## Tests

```bash
cd _2.WebApp && mvn test   # backend: needs Docker running for the MariaDB tests
cd my-app && npm test      # frontend
```

| Layer | Tools | What it checks |
|---|---|---|
| **Unit & slice** | JUnit 5, Mockito, `@WebMvcTest`, H2 | Services, controllers, security rules, validation, error format |
| **Database** | Testcontainers, MariaDB 11.4 | Flyway migrations match the entities; search escaping, sorting and checkout on the real database |
| **End to end** | Testcontainers, `@SpringBootTest` on a random port, real HTTP | Sign-up and refresh token rotation, theft detection, logout, CORS; admin creates a product with images → customer finds it, buys it → admin ships it; who gets 401 / 403 / 404 |
| **Frontend** | Vitest, Testing Library | Pages, forms, route guards, session restore, token refresh and retry |

> [!NOTE]
> Without a running Docker the MariaDB and end-to-end tests are **skipped**, not failed. CI always runs them,
> on every pull request, together with lint, the frontend build and the Docker image build.

<details>
<summary><b>Where the end-to-end tests live</b></summary>

- [`support/ApiIntegrationTest.java`](_2.WebApp/src/test/java/org/example/support/ApiIntegrationTest.java): starts one MariaDB container and the whole app once for all tests, with helpers for sessions, multipart uploads and cookies
- [`integration/AuthFlowIntegrationTest.java`](_2.WebApp/src/test/java/org/example/integration/AuthFlowIntegrationTest.java): accounts and sessions
- [`integration/ShopFlowIntegrationTest.java`](_2.WebApp/src/test/java/org/example/integration/ShopFlowIntegrationTest.java): catalog, cart, orders, access rules

</details>

<p align="right"><a href="#top">↑ back to top</a></p>

## Project structure

<details>
<summary><b>Show the tree</b></summary>

```
Ecommerce/
├── .github/workflows/      # CI: backend tests, frontend lint/test/build, Docker images
├── docker-compose.yml      # MariaDB + backend + frontend
├── _2.WebApp/              # Spring Boot backend
│   ├── src/main/java/org/example/
│   │   ├── auth/           # Refresh tokens: rotation, theft detection, cookie
│   │   ├── configuration/  # CORS, static files, clock, JWT & Spring Security
│   │   ├── controllers/    # REST controllers
│   │   ├── dto/            # Request/response DTOs
│   │   ├── entities/       # JPA entities
│   │   ├── exception/      # Exceptions and the uniform JSON error handler
│   │   ├── mappers/        # MapStruct mappers
│   │   ├── repositories/   # Spring Data repositories and search specifications
│   │   ├── services/       # Business logic: account, catalog, cart, orders, seeding
│   │   └── storage/        # Image upload & resizing
│   ├── src/main/resources/db/migration/   # Flyway SQL migrations
│   ├── src/test/java/org/example/
│   │   ├── integration/    # End-to-end API tests on MariaDB
│   │   ├── migrations/     # Migrations and SQL on MariaDB
│   │   └── support/        # Test base classes
│   └── Dockerfile          # multi-stage: Maven build → JRE
│
└── my-app/                 # React frontend
    ├── src/
    │   ├── auth/           # Session, token refresh interceptor, route guards
    │   ├── cart/           # Cart API and hooks
    │   ├── components/     # Pages (admin, auth, catalog, cart, checkout, orders) and layout
    │   │   └── ui/         # UI kit: Button, TextField, ImageDropzone, ConfirmDialog, Toast, …
    │   ├── entities/       # TypeScript types
    │   ├── hooks/          # Shared hooks
    │   ├── store/          # Redux store
    │   └── utils/          # Image URLs, API error parsing
    ├── Dockerfile          # Vite build → nginx
    └── package.json
```

</details>

## Tech stack

**Backend**
![Java](https://img.shields.io/badge/Java_21-ED8B00?style=flat&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot_3-6DB33F?style=flat&logo=spring&logoColor=white)
![Spring Security](https://img.shields.io/badge/Spring_Security-6DB33F?style=flat&logo=springsecurity&logoColor=white)
![Hibernate](https://img.shields.io/badge/Hibernate-59666C?style=flat&logo=hibernate&logoColor=white)
![Flyway](https://img.shields.io/badge/Flyway-CC0200?style=flat&logo=flyway&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB-003545?style=flat&logo=mariadb&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=flat&logo=jsonwebtokens&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=flat&logo=swagger&logoColor=black)
![Maven](https://img.shields.io/badge/Maven-C71A36?style=flat&logo=apachemaven&logoColor=white)

**Frontend**
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Redux](https://img.shields.io/badge/Redux-593D88?style=flat&logo=redux&logoColor=white)
![Axios](https://img.shields.io/badge/Axios-5A29E4?style=flat&logo=axios&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)

**Testing & tools**
![JUnit 5](https://img.shields.io/badge/JUnit_5-25A162?style=flat&logo=junit5&logoColor=white)
![Testcontainers](https://img.shields.io/badge/Testcontainers-291A3F?style=flat&logo=testcontainers&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat&logo=vitest&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat&logo=githubactions&logoColor=white)

<p align="right"><a href="#top">↑ back to top</a></p>
