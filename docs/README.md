# Finnley Documentation

Welcome to the documentation for **Finnley: A Mobile Vendor Finder**.

## Architecture

- [**System Architecture & Diagrams**](architecture.md) — High-level system architecture, deployment topologies (local, Docker Compose, Vercel), PostgreSQL/Prisma 8 ER diagram, authentication & role-based routing sequences, recommendation & live location lifecycles, and backend API reference.

## User Guides by Account Type

| User Type | Role Identifier | Guide |
| --- | --- | --- |
| **Customer** | `type: "customer"` | [Customer User Guide](user-guides/customer-guide.md) |
| **Business / Vendor** | `type: "business"` or `"vendor"` | [Business / Vendor User Guide](user-guides/business-vendor-guide.md) |
| **Guest (Unauthenticated)** | No JWT token | [Guest User Guide](user-guides/guest-guide.md) |
