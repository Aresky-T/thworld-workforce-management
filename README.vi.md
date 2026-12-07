<div align="center">

# TH World — Hệ thống Quản lý Lịch làm việc (WFM)

**Nền tảng quản lý nhân sự và tự động xếp lịch làm việc thời gian thực theo kiến trúc Microservices, kết hợp Timefold Solver, Reactive gRPC và Server-Sent Events (SSE).**

<p>
  <a href="./README.md">🇬🇧 English</a>  |  <strong>🇻🇳 Tiếng Việt</strong>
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

## Mục lục

- [Tổng quan](#tổng-quan)
- [Kiến trúc hệ thống](#kiến-trúc-hệ-thống)
- [Điểm nhấn kỹ thuật](#điểm-nhấn-kỹ-thuật)
- [Tính năng chính theo vai trò](#tính-năng-chính-theo-vai-trò)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Danh sách Service & Cổng kết nối](#danh-sách-service--cổng-kết-nối)
- [Hướng dẫn cài đặt & khởi chạy](#hướng-dẫn-cài-đặt--khởi-chạy)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Tài liệu API](#tài-liệu-api)
- [Tác giả & Giấy phép](#tác-giả--giấy-phép)

---

## Tổng quan

**TH World Workforce Management (TH World WFM)** là hệ thống quản lý lực lượng lao động và xếp lịch làm việc toàn diện (full-stack) được thiết kế cho các tổ hợp khu vui chơi giải trí nhiều chi nhánh — nơi nhu cầu nhân sự phức tạp theo từng phân khu (zone), vị trí công việc, kỹ năng chuyên môn và hợp đồng lao động.

Thay vì xếp ca thủ công bằng bảng tính, quản lý chỉ cần khai báo nhu cầu nhân sự theo từng ca/phân khu; **bộ giải tối ưu ràng buộc (Timefold Solver)** sẽ tự động sinh lịch làm việc công bằng, không xung đột và truyền trực tiếp tiến trình giải cũng như thông báo vận hành tới người dùng theo thời gian thực qua **Server-Sent Events (SSE)**.

> **Ảnh/Video Demo:** *(Bổ sung ảnh chụp giao diện lịch làm việc hoặc ảnh GIF luồng tự động xếp lịch nhận kết quả real-time tại đây — ví dụ: `docs/images/demo-schedule.gif`)*

---

## Kiến trúc hệ thống

Hệ thống áp dụng kiến trúc **Microservices với mô hình Database-per-Service** đứng sau **Spring Cloud Gateway (WebFlux)**, sử dụng **Netflix Eureka** cho Service Discovery, **Reactive gRPC** cho giao tiếp nội bộ hiệu năng cao và **Redis** cho giới hạn lưu lượng phân tán (Rate Limiting), cache tầng 2 và Pub/Sub phân phối sự kiện SSE.

```mermaid
flowchart TB
    Client["Trình duyệt Web / Client"]

    subgraph Edge["Tầng Biên & Giao diện"]
        FE["Frontend SPA<br/>React 19 + TypeScript + Vite<br/>Nginx :3000"]
        GW["API Gateway<br/>Spring Cloud Gateway WebFlux<br/>Port :8080"]
    end

    subgraph Discovery["Quản lý Định danh Service"]
        EUREKA["Discovery Server<br/>Netflix Eureka :8761"]
    end

    subgraph Services["Các Microservices lõi (Java 21 / Spring Boot)"]
        AUTH["auth-service<br/>HTTP :8083 | gRPC :50083<br/>JWT, RBAC động, Theo dõi thiết bị"]
        COMMON["common-service<br/>HTTP :8082 | gRPC :50082<br/>Dữ liệu nền, Thông báo, SSE"]
        SCHED["scheduling-service<br/>HTTP :8081 | gRPC :50081<br/>Timefold Solver, Đơn từ, SSE"]
    end

    subgraph Data["Hạ tầng Dữ liệu, Cache & Pub/Sub"]
        REDIS["Redis 8.2 (ACL)<br/>Rate Limiting | Cache L2 | Pub/Sub"]
        subgraph PG["PostgreSQL 17 (Database-per-Service)"]
            DB_AUTH[("thworld-auth-db")]
            DB_COMMON[("thworld-common-db")]
            DB_SCHED[("thworld-scheduling-db")]
        end
    end

    Client -->|"HTTPS / HTTP"| FE
    FE -->|"REST API & Luồng SSE"| GW

    GW -->|"Định tuyến cân bằng tải"| AUTH
    GW -->|"Định tuyến + SSE"| COMMON
    GW -->|"Định tuyến + SSE"| SCHED
    GW -.->|"Token-Bucket Rate Limit"| REDIS

    AUTH -.->|"Đăng ký / Tra cứu"| EUREKA
    COMMON -.->|"Đăng ký / Tra cứu"| EUREKA
    SCHED -.->|"Đăng ký / Tra cứu"| EUREKA
    GW -.->|"Service Discovery"| EUREKA

    SCHED -->|"Reactive gRPC + CircuitBreaker"| COMMON
    SCHED -->|"Reactive gRPC"| AUTH
    COMMON <-->|"Reactive gRPC"| AUTH

    AUTH --> DB_AUTH
    COMMON --> DB_COMMON
    SCHED --> DB_SCHED

    AUTH -->|"Caffeine L1 + Redis L2"| REDIS
    COMMON -->|"Cache L2 & SSE Pub/Sub"| REDIS
    SCHED -->|"Cache L2 & Quota Solver"| REDIS
```

### Luồng Tự động Xếp lịch & Cập nhật Thời gian thực (SSE)

```mermaid
sequenceDiagram
    actor Manager as Quản lý
    participant UI as Frontend (React 19)
    participant GW as API Gateway (:8080)
    participant SCHED as Scheduling Service (:8081)
    participant COMMON as Common Service (:8082)
    participant REDIS as Redis 8

    Manager->>UI: Kích hoạt tự động xếp lịch
    UI->>GW: POST /api/v1/schedules/auto-generate (Bearer JWT)
    GW->>REDIS: Kiểm tra Token-Bucket Rate Limit (theo User)
    GW->>SCHED: Chuyển tiếp yêu cầu
    SCHED->>REDIS: Kiểm tra giới hạn hàng đợi & quota/ngày
    SCHED->>COMMON: Lấy dữ liệu nhân sự, hợp đồng, kỹ năng & ca (Reactive gRPC + CircuitBreaker)
    COMMON-->>SCHED: Dữ liệu nền (Protobuf)
    SCHED-->>UI: 202 Accepted (Job ID)

    par Tối ưu lịch bất đồng bộ
        SCHED->>SCHED: Timefold Solver (Ràng buộc Hard/Medium/Soft)
    and Luồng cập nhật tiến trình Real-time
        UI->>GW: GET /api/v1/schedules/sse/... (Kết nối SSE dài hạn)
        GW->>SCHED: Proxy SSE (tắt response-timeout toàn cục)
        SCHED-->>UI: Đẩy trạng thái & kết quả xếp lịch theo thời gian thực
    end

    SCHED->>REDIS: Phát sự kiện thông báo (Pub/Sub)
    REDIS-->>COMMON: SseRedisSubscriber nhận sự kiện
    COMMON-->>UI: Đẩy thông báo phân phạm vi qua SSE
```

---

## Điểm nhấn kỹ thuật

### 1. Tự động tối ưu xếp lịch với `Timefold Solver`

- Mô hình hóa bài toán xếp lịch làm việc theo điểm số 3 cấp **`HardMediumSoftScore`** (`SchedulingConstraintProvider`):
  - **Ràng buộc cứng (Hard):** Không xếp trùng ca, mỗi ca chỉ trực tại 1 phân khu, không gán trùng phân khu trong cùng ca, khớp vị trí/kỹ năng bắt buộc, không gán nhân sự đã báo bận/nghỉ phép, không vượt quá giờ làm tối đa theo hợp đồng tuần.
  - **Ràng buộc trung bình (Medium):** Tối thiểu hóa số vị trí ca bị bỏ trống so với nhu cầu vận hành.
  - **Ràng buộc mềm (Soft):** Đảm bảo giờ làm tối thiểu theo hợp đồng, ưu tiên ca mong muốn của nhân viên và cân bằng tải số ca giữa các nhân sự bằng `ConstraintCollectors.loadBalance`.
- **Kiểm soát tài nguyên Solver:** Giới hạn số solver chạy song song (`TIMEFOLD_PARALLEL_SOLVER_COUNT`), giới hạn hàng đợi job (`SCHEDULING_MAX_PENDING_JOBS`), hạn mức số lần chạy mỗi người/ngày (`SCHEDULING_DAILY_QUOTA_PER_USER`) và điều kiện dừng theo thời gian/điểm tối ưu.

### 2. Giao tiếp nội bộ tốc độ cao với `Reactive gRPC`

- Toàn bộ truy vấn dữ liệu nền giữa `scheduling-service`, `common-service` và `auth-service` sử dụng **Protocol Buffers + Reactor gRPC** với HTTP/2 keep-alive và deadline rõ ràng (`3000ms`), giảm tối đa độ trễ tuần tự hóa so với REST truyền thống.

### 3. Bảo vệ hệ thống & Chịu lỗi (Traffic Protection & Resilience)

- **Distributed Rate Limiting phân tầng** tại API Gateway dựa trên thuật toán Redis Token Bucket (`RateLimitConfig`):
  - *Endpoint xác thực công khai* (`/api/v1/auth/**`): Giới hạn chặt theo IP (`~10 req/phút/IP`, burst 10), cấu hình `trusted-proxy-count` chống giả mạo header `X-Forwarded-For`.
  - *Bắt tay kết nối SSE* (`/api/v1/sse/**`, `/api/v1/schedules/sse/**`): Giới hạn theo User (`burst 5`, `~30 lượt/phút/user`) đồng thời tắt `response-timeout` (`-1`) để duy trì kết nối stream dài hạn.
  - *API nghiệp vụ thông thường*: Giới hạn theo `sub` trích xuất từ JWT đã xác thực chữ ký (`20 req/s`, burst 40), tự động fallback sang IP khi token không hợp lệ.
- **Chống sụp đổ dây chuyền (`Resilience4j`)** trong `scheduling-service`:
  - **Circuit Breaker (`commonGrpc`)**: Tự động ngắt mạch `10s` khi tỷ lệ lỗi gRPC đạt `>= 50%` trong 20 lời gọi gần nhất.
  - **Bulkhead (`scoreAnalysis`)**: Giới hạn tối đa `2` tác vụ phân tích điểm nặng CPU chạy đồng thời, từ chối nhanh (`0s` chờ) với mã `HTTP 429` + `Retry-After`.

### 4. Thời gian thực & Caching đa tầng

- **SSE kết hợp Redis Pub/Sub:** Thông báo phân phạm vi và tiến trình xếp lịch được phân phối qua Redis Pub/Sub (`SseRedisSubscriber`) tới các SSE emitter registry, hỗ trợ mở rộng ngang (horizontal scaling) nhiều replica.
- **Caching 2 tầng (L1 + L2):** Kết hợp **Caffeine** (in-memory) và **Redis 8** bảo mật bằng phân quyền **ACL** (`superadmin`, `readonly`).
- **Quản lý Schema tự động:** Mỗi service sở hữu một cơ sở dữ liệu PostgreSQL 17 độc lập và chuẩn hóa migration bằng **Liquibase**.

### 5. Bảo mật & Kiểm soát phiên đăng nhập

- Xác thực **JWT** phi trạng thái kết hợp refresh token và luồng bắt buộc đổi mật khẩu lần đầu.
- **Phân quyền động (Dynamic RBAC):** Quản trị quyền truy cập chi tiết theo Portal, Nhóm quyền (Group), Chức năng giao diện (View Function) và API Connection.
- **Theo dõi thiết bị đăng nhập:** Phân tích User-Agent (`uap-java`) và ngữ cảnh IP (`DeviceContextFilter`) để lưu lịch sử và quản lý phiên thiết bị người dùng.
- **Tăng cường bảo mật Frontend:** Phục vụ qua Nginx với bộ security headers riêng biệt (`security-headers.conf`).

---

## Tính năng chính theo vai trò

| Vai trò                   | Chức năng tiêu biểu                                                                                                                                                                                                                                       |
|:------------------------- |:--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Quản trị viên (Admin)** | Quản lý tài khoản, phân quyền động RBAC (Nhóm quyền, Portal, View Function, API Connection), cấu hình cơ cấu tổ chức (Địa điểm, Chi nhánh, Phân khu, Vị trí, Kỹ năng, Ca làm việc), hồ sơ & hợp đồng nhân sự, mẫu thông báo và phân quyền nhận thông báo. |
| **Quản lý (Manager)**     | Khai báo nhu cầu nhân sự theo chi nhánh/phân khu/ca, kích hoạt & giám sát **Tự động xếp lịch** kèm phân tích điểm ràng buộc, điều chỉnh lịch trực quan và duyệt đơn xin nghỉ phép / đổi ca.                                                               |
| **Nhân viên (Staff)**     | Xem lịch làm việc cá nhân, đăng ký ca mong muốn, gửi yêu cầu nghỉ phép / đổi ca, quản lý thiết bị đăng nhập, nhận thông báo thời gian thực và chuyển đổi ngôn ngữ giao diện (**Tiếng Việt / Tiếng Anh**).                                                 |

---

## Công nghệ sử dụng

| Tầng                      | Công nghệ                                                                                                                                                                             |
|:------------------------- |:------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend**               | Java 21, Spring Boot 3.5 / 4.0, Spring Cloud (Gateway WebFlux, Netflix Eureka), Spring Security (JWT), Spring Data JPA, Reactor, Resilience4j, Liquibase, SpringDoc OpenAPI (Swagger) |
| **Tối ưu lịch**           | Timefold Solver 1.33 (`HardMediumSoftScore`, Constraint Streams)                                                                                                                      |
| **Giao tiếp & Real-time** | gRPC (`net.devh` + `reactor-grpc`), Protocol Buffers v3, Server-Sent Events (SSE), Redis Pub/Sub                                                                                      |
| **Frontend**              | React 19, TypeScript 6, Vite 8, TanStack React Query v5, Zustand v5, React Router v7, Bootstrap 5 / SCSS, `eventsource-client`, `i18next` (`vi` / `en`), Axios                        |
| **Dữ liệu & Hạ tầng**     | PostgreSQL 17, Redis 8.2 (ACL), Caffeine Cache, Nginx, Docker & Docker Compose, PgAdmin, Redis Insight                                                                                |

---

## Danh sách Service & Cổng kết nối

| Service                | Tên Container            | Cổng HTTP | Cổng gRPC | Cơ sở dữ liệu / Lưu trữ              |
|:---------------------- |:------------------------ |:---------:|:---------:|:------------------------------------ |
| **Frontend (Nginx)**   | `thw-frontend`           | `3000`    | —         | —                                    |
| **API Gateway**        | `thw-gateway`            | `8080`    | —         | Redis (Rate Limit)                   |
| **Discovery Server**   | `thw-discovery-server`   | `8761`    | —         | —                                    |
| **Auth Service**       | `thw-auth-service`       | `8083`    | `50083`   | `thworld-auth-db` (PostgreSQL)       |
| **Common Service**     | `thw-common-service`     | `8082`    | `50082`   | `thworld-common-db` (PostgreSQL)     |
| **Scheduling Service** | `thw-scheduling-service` | `8081`    | `50081`   | `thworld-scheduling-db` (PostgreSQL) |
| **PostgreSQL 17**      | `thw-main-db`            | `5432`    | —         | Persistent Volume                    |
| **Redis 8.2**          | `thw-redis-server`       | `6379`    | —         | Persistent Volume                    |
| **PgAdmin 4**          | `thw-pgadmin`            | `5050`    | —         | Giao diện quản trị DB (Dev)          |
| **Redis Insight**      | `redis-insight`          | `5540`    | —         | Giao diện theo dõi Redis (Dev)       |

---

## Hướng dẫn cài đặt & khởi chạy

### Yêu cầu môi trường

- **Docker** & **Docker Compose** (v2+)
- *(Tùy chọn nếu chạy phát triển cục bộ không qua Docker)* **JDK 21** và **Node.js 20+**

### Khởi chạy nhanh với Docker Compose

1. **Clone mã nguồn**
   
   ```bash
   git clone https://github.com/Aresky-T/thworld-workforce-management.git
   cd thworld-workforce-management
   ```

2. **Tạo volume PostgreSQL** *(được khai báo `external: true` trong `docker-compose.yaml`)*
   
   ```bash
   docker volume create backend_thworld-db-data
   ```

3. **Cấu hình biến môi trường** *(khuyến nghị khi triển khai thực tế / public)*
   
   - Kiểm tra `docker-compose.yaml` và thay thế các giá trị mặc định (`JWT_SECRET`, mật khẩu PostgreSQL/Redis) thông qua biến môi trường hoặc file `.env` cục bộ trước khi đưa lên môi trường ngoài localhost.

4. **Build và khởi chạy toàn bộ hệ thống**
   
   ```bash
   docker compose up --build -d
   ```

5. **Kiểm tra truy cập**
   
   - **Ứng dụng Web:** `http://localhost:3000`
   - **API Gateway:** `http://localhost:8080`
   - **Eureka Dashboard:** `http://localhost:8761`
   - **PgAdmin:** `http://localhost:5050` | **Redis Insight:** `http://localhost:5540`

### Chạy phát triển riêng Frontend (Local)

```bash
cd frontend
npm install
npm run dev
```

---

## Cấu trúc thư mục

```text
thworld-wfm/
├── backend/
│   ├── discovery-server/      # Netflix Eureka Service Registry
│   ├── gateway-service/       # Reactive API Gateway & Redis Rate Limiter
│   ├── auth-service/          # Xác thực, RBAC động, Theo dõi thiết bị
│   ├── common-service/        # Dữ liệu nền, Nhân sự/Hợp đồng, Thông báo & SSE
│   ├── scheduling-service/    # Động cơ Timefold Solver, Yêu cầu ca & SSE
│   └── database/              # Script SQL & bản sao lưu dữ liệu
├── frontend/                  # Ứng dụng SPA React 19 + TypeScript + Vite
│   ├── src/
│   │   ├── apis/              # REST API client định kiểu TypeScript
│   │   ├── features/          # Module theo vai trò (admin, auth, manager, notification, staff)
│   │   ├── locales/           # Tài nguyên đa ngôn ngữ i18next (en.json, vi.json)
│   │   ├── sse/               # Quản lý kết nối SSE thời gian thực
│   │   └── store/             # Quản lý trạng thái với Zustand
│   ├── nginx.conf             # Cấu hình định tuyến Nginx production
│   └── security-headers.conf  # Bộ HTTP security headers
├── docker-compose.yaml        # Điều phối container toàn hệ thống
├── LICENSE                    # Giấy phép Apache 2.0
├── README.md                  # Tài liệu chính (Tiếng Anh)
└── README.vi.md               # Tài liệu đầy đủ (Tiếng Việt)
```

---

## Tài liệu API

Mỗi microservice nghiệp vụ đều tích hợp **Swagger UI (OpenAPI 3)** khi chạy ở môi trường phát triển:

| Service                | Đường dẫn Swagger UI                    |
|:---------------------- |:--------------------------------------- |
| **Auth Service**       | `http://localhost:8083/swagger-ui.html` |
| **Common Service**     | `http://localhost:8082/swagger-ui.html` |
| **Scheduling Service** | `http://localhost:8081/swagger-ui.html` |

---

## Tác giả & Giấy phép

- **Tác giả:** Aresky-T *(Cập nhật thêm họ tên đầy đủ, vai trò, LinkedIn và Portfolio)*
- **Giấy phép:** Phân phối theo giấy phép **Apache License 2.0**. Xem chi tiết tại [`LICENSE`](./LICENSE).
