# Finnley Architecture Documentation

Finnley is a full-stack web application for discovering and connecting with local mobile vendors, food trucks, farmers' markets, and pop-up makers.

## Table of Contents

1. [System Context & High-Level Architecture](#system-context--high-level-architecture)
2. [Deployment Topologies](#deployment-topologies)
3. [Database Schema (ER Diagram)](#database-schema-er-diagram)
4. [Authentication & Role-Based Routing](#authentication--role-based-routing)
5. [Recommendation & Live Location Data Flow](#recommendation--live-location-data-flow)
6. [Backend API Reference](#backend-api-reference)

---

## System Context & High-Level Architecture

The application is split into a React single-page application (`app/`) and an Express REST API (`api/`) backed by PostgreSQL via Prisma 8 (`@prisma/orm-postgres`). External geospatial capabilities are provided by Google Maps Platform APIs.

```mermaid
flowchart TB
    User["User Browser (Customer / Business / Guest)"]

    subgraph Frontend["Frontend SPA (app/)"]
        Router["React Router (App.jsx)"]
        AuthHook["useAuth Hook (JWT & Role State)"]
        Pages["Pages: Home/Map, Recommended, VendorInfo, Profile, Login, ResetPassword"]
        MapComp["MapView (@vis.gl/react-google-maps + MarkerClusterer)"]
        ApiClient["API Client (app/src/lib/api.js)"]
    end

    subgraph Backend["Backend API (api/index.js - Express 5)"]
        AuthRoutes["/api/auth & /api/forgot-password"]
        UserRoutes["/api/user, /api/profile, /api/favorites"]
        VendorRoutes["/api/vendors"]
        RecRoutes["/api/recommendations"]
        MapsRoutes["/api/maps"]
        RecService["recommendations.service.js"]
        MapsService["google-maps.service.js"]
        ErrorMW["error.middleware.js"]
    end

    subgraph Data["Data & External Services"]
        PG[("PostgreSQL Database")]
        Prisma["Prisma 8 ORM (api/prisma/db.ts)"]
        GMaps["Google Maps APIs (Geocoding, Places, Maps JS)"]
    end

    User -->|HTTPS| Router
    Router --> AuthHook
    Router --> Pages
    Pages --> MapComp
    Pages --> ApiClient
    MapComp -->|Maps JS & Places| GMaps
    ApiClient -->|REST JSON + Bearer JWT| Backend

    AuthRoutes --> Prisma
    UserRoutes --> Prisma
    UserRoutes --> MapsService
    VendorRoutes --> Prisma
    VendorRoutes --> MapsService
    VendorRoutes --> RecService
    RecRoutes --> Prisma
    RecRoutes --> RecService
    MapsRoutes --> MapsService
    MapsService -->|REST| GMaps
    Prisma --> PG
```

### Technology Stack

| Layer | Technology | Location |
| --- | --- | --- |
| **Frontend UI** | React 19, React Router 7, Bootstrap 5, Vite | `app/` |
| **Interactive Maps** | `@vis.gl/react-google-maps`, `@googlemaps/markerclusterer` | `app/src/components/MapView.jsx` |
| **Backend API** | Node.js (>=18), Express 5 | `api/index.js` |
| **ORM & Migrations** | Prisma 8 (`@prisma/orm-postgres`), `contract.prisma` | `api/prisma/` |
| **Database** | PostgreSQL 16 | `docker/docker-compose.yml` |
| **Auth & Security** | `jsonwebtoken` (4h JWT), `bcrypt` | `api/routes/auth.js`, `api/routes/user.js` |
| **Testing** | Vitest + Coverage (`@vitest/coverage-v8`) | `api/tests/` |

---

## Deployment Topologies

Finnley supports three runtime modes: local development, Docker Compose, and Vercel multi-service deployment.

```mermaid
flowchart LR
    subgraph Local["Local Development"]
        ViteDev["Vite Dev Server (:5173)"] -->|"/api proxy"| ExpressDev["Express API (:3000)"]
        ExpressDev --> LocalPG[("Local PostgreSQL (:5432)")]
    end

    subgraph Docker["Docker Compose (docker/docker-compose.yml)"]
        Nginx["frontend container (Nginx :8080 -> :80)"] -->|"/api/* proxy"| ApiContainer["api container (Node :8080 -> :3000)"]
        ApiContainer --> DbContainer[("db container (postgres:16-alpine :5432)")]
    end

    subgraph Vercel["Vercel (vercel.json)"]
        Edge["Vercel Edge Rewrites"] -->|"/api/* & /health"| ApiSvc["api service (Express)"]
        Edge -->|"/*"| AppSvc["app service (Vite static)"]
    end
```

In production standalone mode (`api/index.js`), if `app/dist` exists, Express also serves the compiled frontend static bundle directly and falls back to `index.html` for client-side routes.

---

## Database Schema (ER Diagram)

Defined in `api/prisma/contract.prisma` (Prisma 8 contract with Row-Level Security `@@rls` enabled on models):

```mermaid
erDiagram
    User ||--o{ Favorite : "saves"
    User ||--o{ logs : "generates"
    Vendor ||--o| Location : "has active"
    Vendor ||--o{ Favorite : "favorited by"

    User {
        Int id PK
        String email UK
        String password
        String name
        String type "customer | business | vendor"
        String city
        Decimal latitude
        Decimal longitude
        TimestamptzString createdAt
        DateTime updatedAt
    }

    Vendor {
        Int id PK
        String name
        String type "food truck | farmer's market | crafter | etc."
        String city
        String email
        String phone
        String website
    }

    Location {
        Int id PK
        Int vendorId FK,UK
        Decimal latitude
        Decimal longitude
        String address
        String hours
        TimestamptzString startTime
        TimestamptzString expiresAt
    }

    Favorite {
        Int id PK
        Int userId FK
        Int vendorId FK
        TimestamptzString createdAt
    }

    logs {
        Int id PK
        Int userId FK
        LogType type "USER_LOGIN_FAILURE | USER_LOGIN_LOCAL | USER_PASSWORD_CHANGE"
        String message
        DateTime createdAt
    }
```

> **Note:** Vendor branding assets (`logo`, `banner`) and custom `vendorType` overrides are also cached in-memory on the API server (`vendorBrandingStore`, `userBrandingStore`, `vendorTypeStore`) and synchronized with `localStorage` (`businessLocationHours`, `businessCoords`) on the client.

---

## Authentication & Role-Based Routing

Finnley uses stateless JWT Bearer tokens (4-hour expiration) issued on login or registration. Role resolution (`resolveUserRole` in `api/util/role-navigation.js` and `useAuth` in `app/src/hooks/useAuth.jsx`) determines navigation and route access.

```mermaid
sequenceDiagram
    actor U as User
    participant UI as React App (LoginPage / useAuth)
    participant API as Express API (/api/auth)
    participant DB as PostgreSQL (Prisma 8)

    U->>UI: Submit email, password, accountType
    alt Sign Up (POST /api/auth/register)
        UI->>API: POST /api/auth/register
        API->>DB: Hash password (bcrypt) & create User
        opt accountType === "business"
            API->>DB: Create linked Vendor record
        end
        API->>DB: Log USER_LOGIN_LOCAL
        API-->>UI: 201 { token (JWT), user }
    else Sign In (POST /api/auth/login)
        UI->>API: POST /api/auth/login
        API->>DB: Lookup User & verify bcrypt hash
        API->>DB: Log USER_LOGIN_LOCAL (or USER_LOGIN_FAILURE)
        API-->>UI: 200 { token (JWT), user }
    end

    UI->>UI: Store JWT & accountType, dispatch authChange
    alt Customer Role
        UI->>U: BottomNav: Explore (/map), For you (/recommended), Account (/profile)
    else Business / Vendor Role
        UI->>U: BottomNav: Explore (/map), Business (/vendor/my-business), Account (/profile)
    end
```

### Route Guards

- **Unauthenticated (Guest):** Visiting `/` renders `LoginPage`. Visiting `/vendor/my-business` redirects to `/`.
- **Customer (`type: "customer"`):** Visiting `/vendor/my-business` redirects to `/recommended`.
- **Business / Vendor (`type: "business"` or `"vendor"`):** Visiting `/recommended` redirects to `/vendor/my-business`.

---

## Recommendation & Live Location Data Flow

### Personalized Recommendations

1. `RecommendedPage` (or `GET /api/recommendations`) gathers the customer's coordinates (`user.latitude`/`longitude` or query params) and saved `Favorite` vendors.
2. `recommendations.service.js` maps each vendor into 20 master `KEYWORD_CATEGORIES` (e.g., `coffee_cafe`, `mexican_latin`, `fiber_crochet`, `jewelry_accessories`, `farm_produce`).
3. Vendors are scored by matching the customer's liked keyword categories (derived from favorites and optional query keywords) combined with proximity in miles (Haversine distance via `google-maps.service.js`).
4. Up to 6 top-ranked recommendations are returned (excluding already-favorited vendors where appropriate or highlighting matching categories).

### Vendor Live Location & Expiration Lifecycle

1. A Business user schedules an address and start/finish date-time on `/profile`.
2. The frontend/backend geocodes the address via `/api/maps/geocode` and saves `Location` (`latitude`, `longitude`, `address`, `hours`, `startTime`, `expiresAt`) via `PUT /api/user/profile`.
3. Both the frontend (`MapPage`, `ProfilePage`) and backend (`fetchVendorsWithLocations` in `api/routes/vendors.js` and `handleProfile` in `api/routes/user.js`) check `isLocationExpired(location)`.
4. Once `expiresAt <= now`, the `Location` record is deleted from PostgreSQL, the vendor's pin is removed from the live map, and `formatVendor` falls back to city center coordinates if needed.

---

## Backend API Reference

| Prefix | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| **Health** | `GET /health` | No | Service health check (`{ status: "ok" }`) |
| **Auth** | `POST /api/auth/login` (or `/api/auth`) | No | Authenticate user and return 4h JWT |
| | `POST /api/auth/register` | No | Create `customer` or `business` account (auto-creates `Vendor` for business) |
| | `PUT /api/auth/password` | No | Update password by `userId` |
| | `POST /api/auth/forgot-password` | No | Generate 1h password reset token & link |
| | `POST /api/auth/reset-password` | No | Reset password using `reset_tok` / `token` |
| **User / Profile** | `GET /api/user/profile` (also `/api/profile`) | Yes | Get current user profile, favorites, and business location |
| | `PUT` / `PATCH /api/user/profile` | Yes | Update city/coords, business location/hours, branding, or account details (password required for core details) |
| **Favorites** | `GET /api/user/favorites` (also `/api/favorites`) | Yes | List user's favorited vendors |
| | `POST /api/user/favorites` | Yes | Add a vendor to favorites |
| | `POST /api/user/favorites/toggle` | Yes | Toggle favorite status for a vendor |
| | `DELETE /api/user/favorites/:vendorId` | Yes | Remove a vendor from favorites |
| **Vendors** | `GET /api/vendors` | No | List all vendors (supports `?lat=&lng=` for distance sorting) |
| | `GET /api/vendors/:id` | No | Get single vendor details |
| | `GET` / `PUT /api/vendors/:id/branding` | No | Get or update vendor logo and banner |
| **Recommendations** | `GET /api/recommendations` | Optional | Get category- and distance-ranked vendor recommendations |
| **Maps** | `GET /api/maps/geocode` | No | Geocode address to coordinates |
| | `GET /api/maps/reverse-geocode` | No | Reverse geocode `lat`/`lng` to address |
| | `GET` / `POST /api/maps/places/autocomplete` | No | Address/city autocomplete suggestions |
| | `POST /api/maps/places/search` | No | Search places via Google Maps |
