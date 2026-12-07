<div align="center">

# TH World — Workforce Management System (WFM)

**Real-time workforce scheduling & operations platform built with Microservices, Timefold Solver, Reactive gRPC, and Server-Sent Events (SSE).**

<p>
  <strong>🇬🇧 English</strong>  |  <a href="./README.vi.md">🇻🇳 Tiếng Việt</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 21" />
  <img src="https://img.shields.io/badge/Spring_Boot-3.x_%2F_4.x-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/Spring_Cloud-Gateway_%26_Eureka-6DB33F?style=for-the-badge&logo=spring&logoColor=white" alt="Spring Cloud" />
  <img src="https://img.shields.io/badge/Timefold_Solver-1.33-2E64FE?style=for-the-badge" alt="Timefold Solver" />
  <img src="https://img.shields.io/badge/gRPC-Protobuf_%2B_Reactor-244C5A?style=for-the-badge&logo=grpc&logoColor=white" alt="gRPC" />
</p>
<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL 17" />
  <img src="https://img.shields.io/badge/Redis-8.2-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis 8" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/License-Apache_2.0-blue?style=for-the-badge" alt="Apache 2.0 License" />
</p>

</div>

---

## Table of Contents

- [Overview](#overview)
- [System Architecture](#system-architecture)
- [Engineering Highlights](#engineering-highlights)
- [Core Features by Role](#core-features-by-role)
- [Tech Stack](#tech-stack)
- [Service Directory & Ports](#service-directory--ports)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Author & License](#author--license)

---

## Overview

**TH World Workforce Management (TH World WFM)** is a full-stack, microservices-based workforce scheduling platform designed for large multi-branch entertainment complexes (theme parks / amusement centers) with complex staffing requirements across branches, operational zones, positions, skills, and labor contracts.

Instead of manual spreadsheet rostering, managers define staffing requirements per zone and shift, while the system's **Constraint-Satisfaction Optimization Engine (Timefold Solver)** automatically generates conflict-free, fair work schedules and streams solver progress and operational notifications to users in real time via **Server-Sent Events (SSE)**.

> **Demo Preview:** *(Add screenshots or a short GIF of the Auto-Scheduling calendar & real-time notification UI here — e.g. `docs/images/demo-schedule.gif`)*

---

## System Architecture

The platform follows a **Database-per-Service Microservices Architecture** behind a reactive **Spring Cloud Gateway**, using **Netflix Eureka** for service discovery, **Reactive gRPC** for low-latency internal communication, and **Redis** for distributed rate limiting, L2 caching, and SSE Pub/Sub fan-out.

```mermaid
flowchart TB
    Client["Web Browser / SPA Client"]

    subgraph Edge["Edge & Presentation Layer"]
        FE["Frontend SPA<br/>React 19 + TypeScript + Vite<br/>Nginx :3000"]
        GW["API Gateway<br/>Spring Cloud Gateway WebFlux<br/>Port :8080"]
    end

    subgraph Discovery["Service Registry"]
        EUREKA["Discovery Server<br/>Netflix Eureka :8761"]
    end

    subgraph Services["Core Microservices (Java 21 / Spring Boot)"]
        AUTH["auth-service<br/>HTTP :8083 | gRPC :50083<br/>JWT, Dynamic RBAC, Device Tracking"]
        COMMON["common-service<br/>HTTP :8082 | gRPC :50082<br/>Master Data, Notifications, SSE"]
        SCHED["scheduling-service<br/>HTTP :8081 | gRPC :50081<br/>Timefold Solver, Requests, SSE"]
    end

    subgraph Data["Data, Cache & Messaging Infrastructure"]
        REDIS["Redis 8.2 (ACL)<br/>Rate Limiting | L2 Cache | Pub/Sub"]
        subgraph PG["PostgreSQL 17 (Database-per-Service)"]
            DB_AUTH[("thworld-auth-db")]
            DB_COMMON[("thworld-common-db")]
            DB_SCHED[("thworld-scheduling-db")]
        end
    end

    Client -->|"HTTPS / HTTP"| FE
    FE -->|"REST API & SSE Streams"| GW

    GW -->|"Load-Balanced Routing"| AUTH
    GW -->|"Load-Balanced Routing + SSE"| COMMON
    GW -->|"Load-Balanced Routing + SSE"| SCHED
    GW -.->|"Token-Bucket Rate Limit"| REDIS

    AUTH -.->|"Register / Discover"| EUREKA
    COMMON -.->|"Register / Discover"| EUREKA
    SCHED -.->|"Register / Discover"| EUREKA
    GW -.->|"Service Discovery"| EUREKA

    SCHED -->|"Reactive gRPC + CircuitBreaker"| COMMON
    SCHED -->|"Reactive gRPC"| AUTH
    COMMON <-->|"Reactive gRPC"| AUTH

    AUTH --> DB_AUTH
    COMMON --> DB_COMMON
    SCHED --> DB_SCHED

    AUTH -->|"Caffeine L1 + Redis L2"| REDIS
    COMMON -->|"L2 Cache & SSE Pub/Sub"| REDIS
    SCHED -->|"L2 Cache & Solver Quota"| REDIS
```

### Auto-Scheduling & Real-Time SSE Flow

```mermaid
sequenceDiagram
    actor Manager
    participant UI as Frontend (React 19)
    participant GW as API Gateway (:8080)
    participant SCHED as Scheduling Service (:8081)
    participant COMMON as Common Service (:8082)
    participant REDIS as Redis 8

    Manager->>UI: Trigger Auto-Schedule for period
    UI->>GW: POST /api/v1/schedules/auto-generate (Bearer JWT)
    GW->>REDIS: Check Token-Bucket Rate Limit (user key)
    GW->>SCHED: Forward Request
    SCHED->>REDIS: Validate Pending Job Limit & Daily User Quota
    SCHED->>COMMON: Fetch Staff, Contracts, Skills & Shifts (Reactive gRPC + CircuitBreaker)
    COMMON-->>SCHED: Master Data Snapshot (Protobuf)
    SCHED-->>UI: 202 Accepted (Job ID)

    par Async Constraint Solving
        SCHED->>SCHED: Timefold Solver (Hard/Medium/Soft Constraints)
    and Real-Time Progress Stream
        UI->>GW: GET /api/v1/schedules/sse/... (Long-lived SSE)
        GW->>SCHED: Proxy SSE (response-timeout disabled)
        SCHED-->>UI: Stream solver status & completion events
    end

    SCHED->>REDIS: Publish notification event (Pub/Sub)
    REDIS-->>COMMON: Deliver to SseRedisSubscriber
    COMMON-->>UI: Push scoped real-time notification via SSE
```

---

## Engineering Highlights

### 1. Constraint-Based Automated Scheduling (`Timefold Solver`)

- Models workforce rostering as a constraint optimization problem using **`HardMediumSoftScore`** in `SchedulingConstraintProvider`:
  - **Hard Constraints:** No overlapping shifts, single zone per shift, no duplicate zone assignments, mandatory position & skill matching, respect staff unavailability/approved leave, enforce maximum weekly contract hours.
  - **Medium Constraints:** Minimize unassigned shift slots across all operational requirements.
  - **Soft Constraints:** Meet minimum weekly contract hours, reward staff preferred/desired shifts, and balance workload fairness across staff via `ConstraintCollectors.loadBalance`.
- **Resource & Cost Protection:** Configurable parallel solver concurrency (`TIMEFOLD_PARALLEL_SOLVER_COUNT`), bounded pending job queue (`SCHEDULING_MAX_PENDING_JOBS`), per-user daily solver quota (`SCHEDULING_DAILY_QUOTA_PER_USER`), and time/score termination limits.

### 2. High-Performance Inter-Service Communication (`Reactive gRPC`)

- Internal service-to-service calls use **Protocol Buffers + Reactor gRPC** instead of blocking REST templates, reducing serialization overhead and enforcing strict RPC deadlines (`3000ms`) with HTTP/2 keep-alive.

### 3. Resilience & Traffic Protection

- **Tiered Distributed Rate Limiting** at the reactive API Gateway using Redis Token Bucket (`RateLimitConfig`):
  - *Public Auth Endpoints* (`/api/v1/auth/**`): Strict IP-based limiter (`~10 req/min/IP`, burst 10) with configurable `trusted-proxy-count` to prevent header spoofing.
  - *SSE Handshakes* (`/api/v1/sse/**`, `/api/v1/schedules/sse/**`): User-based connection limiter (`burst 5`, `~30/min/user`) with gateway response timeout disabled (`-1`) for persistent streams.
  - *Standard Business APIs*: Verified JWT `sub`-based limiter (`20 req/s`, burst 40) with automatic IP fallback.
- **Fault Tolerance (`Resilience4j`)** in `scheduling-service`:
  - **Circuit Breaker (`commonGrpc`)**: Opens for `10s` if failure rate reaches `>= 50%` over a 20-call sliding window, preventing cascading failures.
  - **Bulkhead (`scoreAnalysis`)**: Caps CPU-intensive score analysis to `2` concurrent calls with `0s` wait time (fast-fail with `HTTP 429` + `Retry-After`).

### 4. Real-Time Delivery & Scalable Caching

- **Server-Sent Events (SSE) + Redis Pub/Sub:** Real-time scoped notifications and scheduling job updates are fanned out via Redis Pub/Sub (`SseRedisSubscriber`) to reactive SSE registries, enabling horizontal scaling across service replicas.
- **Two-Level Caching:** Combines local in-memory **Caffeine (L1)** with **Redis 8 (L2)** secured by Redis ACL roles (`superadmin` and `readonly`).
- **Database Versioning:** Isolated PostgreSQL 17 databases per microservice with automated schema migrations via **Liquibase**.

### 5. Security & Session Auditing

- Stateless **JWT** authentication with refresh-token lifecycle and first-login password change flow.
- **Dynamic RBAC:** Fine-grained authorization managed dynamically through Portals, Groups, View Functions, and API Connections.
- **Device & Login Tracking:** Parses client User-Agent (`uap-java`) and forwarded IP context (`DeviceContextFilter`) to record and manage active user devices/sessions.
- **Hardened Frontend Serving:** Served via Nginx with dedicated HTTP security headers (`security-headers.conf`).

---

## Core Features by Role

| Role              | Key Capabilities                                                                                                                                                                                                                     |
|:----------------- |:------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Administrator** | Manage users, dynamic RBAC (Groups, Portals, View Functions, API Connections), organizational hierarchy (Locations, Branches, Zones, Positions, Skills, Shifts), staff profiles & contracts, and notification templates/permissions. |
| **Manager**       | Define shift staffing requirements per branch/zone, launch & monitor **Auto-Scheduling** jobs with live score analysis, manually adjust assignments, and approve/reject staff leave & shift-swap requests.                           |
| **Staff**         | View personal schedules, submit desired shifts, file leave & shift-swap requests, manage logged-in devices/sessions, receive real-time scoped notifications, and switch UI languages (**English / Vietnamese**).                     |

---

## Tech Stack

| Layer                         | Technologies                                                                                                                                                                          |
|:----------------------------- |:------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend**                   | Java 21, Spring Boot 3.5 / 4.0, Spring Cloud (Gateway WebFlux, Netflix Eureka), Spring Security (JWT), Spring Data JPA, Reactor, Resilience4j, Liquibase, SpringDoc OpenAPI (Swagger) |
| **Optimization**              | Timefold Solver 1.33 (`HardMediumSoftScore`, Constraint Streams)                                                                                                                      |
| **Inter-Service & Real-Time** | gRPC (`net.devh` + `reactor-grpc`), Protocol Buffers v3, Server-Sent Events (SSE), Redis Pub/Sub                                                                                      |
| **Frontend**                  | React 19, TypeScript 6, Vite 8, TanStack React Query v5, Zustand v5, React Router v7, Bootstrap 5 / SCSS, `eventsource-client`, `i18next` (`en` / `vi`), Axios                        |
| **Data & Infrastructure**     | PostgreSQL 17, Redis 8.2 (ACL), Caffeine Cache, Nginx, Docker & Docker Compose, PgAdmin, Redis Insight                                                                                |

---

## Service Directory & Ports

| Service                | Container Name           | HTTP Port | gRPC Port | Database / Storage                   |
|:---------------------- |:------------------------ |:---------:|:---------:|:------------------------------------ |
| **Frontend (Nginx)**   | `thw-frontend`           | `3000`    | —         | —                                    |
| **API Gateway**        | `thw-gateway`            | `8080`    | —         | Redis (Rate Limit)                   |
| **Discovery Server**   | `thw-discovery-server`   | `8761`    | —         | —                                    |
| **Auth Service**       | `thw-auth-service`       | `8083`    | `50083`   | `thworld-auth-db` (PostgreSQL)       |
| **Common Service**     | `thw-common-service`     | `8082`    | `50082`   | `thworld-common-db` (PostgreSQL)     |
| **Scheduling Service** | `thw-scheduling-service` | `8081`    | `50081`   | `thworld-scheduling-db` (PostgreSQL) |
| **PostgreSQL 17**      | `thw-main-db`            | `5432`    | —         | Persistent Volume                    |
| **Redis 8.2**          | `thw-redis-server`       | `6379`    | —         | Persistent Volume                    |
| **PgAdmin 4**          | `thw-pgadmin`            | `5050`    | —         | Dev DB Management UI                 |
| **Redis Insight**      | `redis-insight`          | `5540`    | —         | Dev Redis Monitoring UI              |

---

## Getting Started

### Prerequisites

- **Docker** & **Docker Compose** (v2+)
- *(Optional for local non-Docker development)* **JDK 21** and **Node.js 20+**

### Quick Start with Docker Compose

1. **Clone the repository**
   
   ```bash
   git clone https://github.com/Aresky-T/thworld-workforce-management.git
   cd thworld-workforce-management
   ```

2. **Create the external PostgreSQL volume** *(required by `docker-compose.yaml`)*
   
   ```bash
   docker volume create backend_thworld-db-data
   ```

3. **Configure environment variables** *(recommended for production/public deployments)*
   
   - Review `docker-compose.yaml` and override default secrets (`JWT_SECRET`, database credentials, Redis passwords) via environment variables or a local `.env` file before deploying outside localhost.

4. **Build and start all services**
   
   ```bash
   docker compose up --build -d
   ```

5. **Verify services are running**
   
   - **Web Application:** `http://localhost:3000`
   - **API Gateway:** `http://localhost:8080`
   - **Eureka Dashboard:** `http://localhost:8761`
   - **PgAdmin:** `http://localhost:5050` | **Redis Insight:** `http://localhost:5540`

### Local Development (Frontend Only)

```bash
cd frontend
npm install
npm run dev
```

---

## Project Structure

```text
thworld-wfm/
├── backend/
│   ├── discovery-server/      # Netflix Eureka Service Registry
│   ├── gateway-service/       # Reactive API Gateway & Redis Rate Limiter
│   ├── auth-service/          # Authentication, Dynamic RBAC, Device Tracking
│   ├── common-service/        # Master Data, Staff/Contracts, Notifications & SSE
│   ├── scheduling-service/    # Timefold Solver Engine, Shift Requests & SSE
│   └── database/              # SQL scripts & database backups
├── frontend/                  # React 19 + TypeScript + Vite SPA
│   ├── src/
│   │   ├── apis/              # Typed REST API clients
│   │   ├── features/          # Role-based modules (admin, auth, manager, notification, staff)
│   │   ├── locales/           # i18next translations (en.json, vi.json)
│   │   ├── sse/               # Real-time SSE connection manager
│   │   └── store/             # Zustand state stores
│   ├── nginx.conf             # Production Nginx routing
│   └── security-headers.conf  # HTTP security headers
├── docker-compose.yaml        # Full-stack containerized orchestration
├── LICENSE                    # Apache 2.0 License
├── README.md                  # Documentation (English)
└── README.vi.md               # Documentation (Vietnamese)
```

---

## API Documentation

Each core microservice exposes interactive **Swagger UI (OpenAPI 3)** documentation when running in development mode:

| Service                | Swagger UI URL                          |
|:---------------------- |:--------------------------------------- |
| **Auth Service**       | `http://localhost:8083/swagger-ui.html` |
| **Common Service**     | `http://localhost:8082/swagger-ui.html` |
| **Scheduling Service** | `http://localhost:8081/swagger-ui.html` |

---

## Author & License

- **Author:** Aresky-T *(Update with your full name, role, LinkedIn, and Portfolio links)*
- **License:** Distributed under the **Apache License 2.0**. See [`LICENSE`](./LICENSE) for more information.
