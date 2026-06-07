# Kế Hoạch Chuyển Đổi Frontend Sang ReactJS (Vite + TypeScript) - Phiên Bản Production-Ready

Tài liệu này trình bày kế hoạch chi tiết, chuyên nghiệp để chuyển đổi mã nguồn frontend thuần (HTML/CSS/JS) hiện tại của hệ thống Workforce Management (WFM) thành một dự án ReactJS hiện đại sử dụng công cụ build Vite.

---

## 1. Đề Xuất Lựa Chọn: TypeScript hay JavaScript?

**Khuyến nghị chính thức:** **TypeScript (TSX)**

### Lý do lựa chọn:
1. **Quản lý Dữ liệu Phức tạp:** Hệ thống quản lý nhân sự (WFM) này xử lý nhiều cấu trúc dữ liệu phức tạp (Lịch làm việc, Ca trực, Điểm số tối ưu - Hard/Soft constraints, Thiết lập quy tắc, Yêu cầu đổi ca, Phân quyền API, v.v.). Định nghĩa các **Interface** và **Type** bằng TypeScript giúp đảm bảo dữ liệu truyền nhận giữa các service luôn chính xác, giảm thiểu lỗi runtime do truy cập các thuộc tính không tồn tại (`undefined`).
2. **Khả năng Tự động Hoàn thành (Autocomplete) & Refactoring:** Khi dự án lớn lên, việc cấu trúc lại mã nguồn hoặc cập nhật các API RESTful của microservices Java backend sẽ dễ dàng hơn rất nhiều. IDE (như VS Code) sẽ lập tức cảnh báo nếu có lỗi về kiểu dữ liệu.
3. **Phát triển Tương thích Tốt với Backend:** Microservices của TH World WFM được viết bằng Spring Boot (Java) vốn là ngôn ngữ có kiểu tĩnh mạnh. Việc dùng TypeScript ở Frontend sẽ giúp ánh xạ 1:1 các DTO (Data Transfer Object) từ backend sang frontend.

---

## 2. Mô Hình Định Định Tuyến: SPA với Phân Quyền (RBAC)

**Khuyến nghị:** **SPA (Single Page Application)** sử dụng **React Router DOM**.

Dù dự án hiện tại chia thành 3 file HTML độc lập (`/index.html` cho quản lý chi nhánh, `/admin/index.html` cho quản trị hệ thống, `/staff/index.html` cho nhân viên), việc chuyển đổi sang SPA mang lại lợi ích lớn:
- **Tận dụng lại Component chung:** Login overlays, Glassmorphic cards, Table, Paginators, Toast notifications, v.v. được tái sử dụng dễ dàng.
- **Route Guards & Role-Based Access Control (RBAC):** Dễ dàng điều phối và kiểm soát quyền truy cập dựa trên JWT token (ví dụ: chỉ tài khoản có role `ADMIN` mới được vào route `/admin/*`, `MANAGER` vào `/manager/*`, `STAFF` vào `/staff/*`).
- **Code Splitting (Lazy Loading):** Vite hỗ trợ tách bundle tự động theo từng Route. Trình duyệt chỉ tải code của module Admin khi admin đăng nhập, giúp tối ưu tốc độ tải trang ban đầu.

---

## 3. Khởi Tạo Dự Án Tự Động (Automation Setup)

Để khởi tạo dự án nhanh chóng và đồng bộ cấu hình chuẩn, chúng ta sẽ thực hiện chuỗi lệnh sau trong thư mục root dự án:

```bash
# 1. Khởi tạo dự án React + TypeScript với Vite trong thư mục frontend_new (hoặc ghi đè frontend)
npx -y create-vite@latest frontend --template react-ts

# 2. Di chuyển vào thư mục frontend và cài đặt các dependencies cốt lõi
cd frontend
npm install

# 3. Cài đặt các thư viện bổ sung cần thiết cho dự án
npm install react-router-dom zustand @tanstack/react-query axios date-fns lucide-react clsx classnames

# 4. Cài đặt các dependencies cho phát triển (devDependencies) để chuẩn hóa Code Quality
npm install -D @types/react-router-dom prettier eslint-config-prettier eslint-plugin-prettier @types/node
```

---

## 4. Cấu Hình Chuẩn Bị Cho Môi Trường Production (Production-Ready Config)

Để dự án đạt tiêu chuẩn vận hành thực tế (Production-grade), cần cấu hình các file hệ thống sau:

### 4.1 Cấu hình Alias Path (`@/` thay thế cho `src/`)
Tránh các đường dẫn tương đối phức tạp như `../../components/ui/Button`.

* **`vite.config.ts`**:
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false, // Tắt sourcemap ở production để bảo mật và giảm dung lượng
    chunkSizeWarningLimit: 600, // Cảnh báo khi chunk vượt quá 600kb
    rollupOptions: {
      output: {
        // Tách nhỏ các thư viện lớn để tối ưu hóa caching của trình duyệt
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor-react';
            }
            if (id.includes('@tanstack/react-query')) {
              return 'vendor-query';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            return 'vendor-libs'; // Các node_modules còn lại
          }
        },
        // Định dạng tên file build để tránh xung đột cache
        entryFileNames: 'assets/js/[name].[hash].js',
        chunkFileNames: 'assets/js/[name].[hash].js',
        assetFileNames: 'assets/[ext]/[name].[hash].[ext]'
      }
    }
  },
  server: {
    port: 3000,
    proxy: {
      // Cấu hình Proxy chuyển tiếp API khi chạy ở môi trường Development
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      }
    }
  }
});
```

* **`tsconfig.json`** (Thêm paths mapping):
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  }
}
```

### 4.2 Cấu hình Format & Linter (`.eslintrc.cjs` & `.prettierrc`)
Giúp đồng bộ quy chuẩn viết code giữa các thành viên.

* **`.prettierrc`**:
```json
{
  "semi": true,
  "tabWidth": 2,
  "printWidth": 100,
  "singleQuote": true,
  "trailingComma": "es5",
  "bracketSpacing": true
}
```

---

## 5. Cấu Trúc Thư Mục Chi Tiết

Dưới đây là sơ đồ cấu trúc thư mục được thiết kế theo hướng **Feature-based** (chia theo tính năng/mô-đun nghiệp vụ), giúp dự án dễ mở rộng:

```
frontend/
├── .env.example                # File cấu hình môi trường mẫu
├── .env.local                  # File cấu hình môi trường local (không git commit)
├── Dockerfile                  # Cấu hình container hóa ứng dụng
├── nginx.conf                  # File cấu hình Nginx phục vụ SPA trong container
├── package.json
├── tsconfig.json
├── vite.config.ts
├── index.html                  # File entry HTML duy nhất của Vite SPA
├── public/                     # Tài nguyên tĩnh không cần build (favicon, logo, config.js nếu cần)
└── src/
    ├── main.tsx                # File khởi chạy ứng dụng
    ├── App.tsx                 # Component gốc, chứa Router và Providers (QueryClient, Auth, Theme)
    ├── vite-env.d.ts           # Khai báo kiểu dữ liệu môi trường cho Vite
    │
    ├── apis/                   # Cấu hình HTTP Client & các hàm gọi API chung
    │   ├── axiosClient.ts      # Axios instance có sẵn Request/Response Interceptors
    │   ├── auth.api.ts         # Gọi endpoint liên quan auth-service
    │   ├── user.api.ts         # Gọi endpoint quản trị user
    │   ├── common.api.ts       # Gọi endpoint chung (chi nhánh, vị trí, khu vực)
    │   └── schedule.api.ts     # Gọi endpoint lập lịch (scheduling-service)
    │
    ├── assets/                 # Hình ảnh, font chữ nội bộ
    │
    ├── components/             # Components UI dùng chung cho toàn bộ dự án
    │   ├── ui/
    │   │   ├── Button.tsx
    │   │   ├── Modal.tsx
    │   │   ├── Table.tsx
    │   │   ├── Input.tsx
    │   │   └── Toast.tsx
    │   └── common/
    │       ├── Header.tsx      # Thanh navbar trên cùng hiển thị thông tin user
    │       └── Sidebar.tsx     # Menu điều hướng thích ứng theo vai trò
    │
    ├── constants/              # Lưu các giá trị không đổi (enums, role keys, status)
    │   ├── roles.ts            # ADMIN, MANAGER, STAFF
    │   └── status.ts           # Trạng thái ca trực (OPEN, ACCEPTED, APPROVED, REJECTED)
    │
    ├── context/                # Các React Context (ví dụ: ThemeContext điều khiển chế độ Sáng/Tối)
    │
    ├── features/               # Các thư mục chứa màn hình/logic chuyên biệt theo vai trò
    │   ├── auth/               # Module Đăng nhập
    │   │   ├── pages/LoginPage.tsx
    │   │   └── components/LoginOverlay.tsx
    │   │
    │   ├── admin/              # Portal dành cho Quản trị viên hệ thống
    │   │   ├── pages/
    │   │   │   ├── UserManagementPage.tsx
    │   │   │   ├── GroupManagementPage.tsx
    │   │   │   ├── ApiConnectionPage.tsx
    │   │   │   ├── BranchManagementPage.tsx
    │   │   │   └── LocationManagementPage.tsx
    │   │   └── components/     # Các component con chỉ dùng trong Admin
    │   │       ├── UserModal.tsx
    │   │       ├── GroupForm.tsx
    │   │       └── ApiForm.tsx
    │   │
    │   ├── manager/            # Portal dành cho Quản lý chi nhánh
    │   │   ├── pages/
    │   │   │   ├── ScheduleManagementPage.tsx   # Lập lịch tự động (optaplanner/timefold)
    │   │   │   ├── StaffManagementPage.tsx      # Quản lý nhân viên chi nhánh
    │   │   │   ├── ShiftManagementPage.tsx      # Quản lý ca trực chi nhánh
    │   │   │   └── ZoneManagementPage.tsx       # Quản lý khu vực
    │   │   └── components/
    │   │       ├── ScheduleGrid.tsx             # Bảng lưới lịch theo Nhân sự/Khu vực
    │   │       ├── SolverProcessBar.tsx         # Thanh tiến trình tối ưu và trạng thái solver
    │   │       └── StaffFilterBar.tsx
    │   │
    │   └── staff/              # Portal dành cho Nhân viên
    │       ├── pages/
    │       │   ├── DashboardPage.tsx            # Thống kê giờ tuần, ca tiếp theo
    │       │   ├── MySchedulePage.tsx           # Lịch của tôi dạng Tuần/Tháng
    │       │   ├── LeaveRequestPage.tsx         # Xin nghỉ phép
    │       │   ├── ShiftSwapPage.tsx            # Đăng ký đổi ca / nhường ca
    │       │   └── ProfilePage.tsx              # Thông tin cá nhân
    │       └── components/
    │           ├── PersonalPlannerWeek.tsx
    │           └── PersonalPlannerMonth.tsx
    │
    ├── hooks/                  # Custom Hooks toàn cục
    │   ├── useAuth.ts          # Tiện ích truy cập thông tin auth hiện tại
    │   └── useLocalStorage.ts
    │
    ├── layouts/                # Bố cục giao diện bọc ngoài các trang
    │   ├── MainLayout.tsx      # Layout có Sidebar + Navbar (Manager / Admin / Staff)
    │   └── AuthLayout.tsx      # Layout trang đăng nhập
    │
    ├── router/                 # Cấu hình danh sách Route & guards bảo vệ
    │   ├── AppRoutes.tsx       # Khai báo định tuyến (chứa Routes, Route, Navigate)
    │   └── ProtectedRoute.tsx  # Component kiểm tra quyền truy cập hợp lệ trước khi render trang
    │
    ├── store/                  # Trạng thái toàn cục (Zustand)
    │   ├── useAuthStore.ts     # Lưu accessToken, refreshToken, userInfo
    │   └── useThemeStore.ts    # Lưu light/dark theme
    │
    ├── styles/                 # Chứa CSS gốc của ứng dụng
    │   ├── variables.css       # Các biến CSS (theme colors, spacing, glassmorphism)
    │   ├── global.css          # Reset CSS & CSS dùng chung
    │   ├── layout.css          # Layout grids & panels
    │   └── schedule.css        # CSS đặc thù cho bảng lịch (bảng ca, màu solver, grid)
    │
    └── utils/                  # Thư viện tiện ích phụ trợ
        ├── dateHelper.ts       # Định dạng ngày, tính số tuần
        └── format.ts           # Định dạng số, tiền tệ, tên viết tắt
```

---

## 6. Biến Môi Trường (`.env.example`) & Cơ Chế Dynamic Runtime Env

Trong thực tế production (nhất là chạy bằng Docker), mã React build thành file tĩnh nên các biến `.env` bị "đóng băng" cứng lúc build. Để đạt tiêu chuẩn Production, chúng ta áp dụng cơ chế **Dynamic Runtime Environments** bằng cách định nghĩa một script trong file `public/env-config.js` và nạp động lúc ứng dụng khởi chạy.

### Lựa chọn chuyên nghiệp: `public/env-config.js`
Tại file `index.html` của React, ta load:
```html
<script src="/env-config.js"></script>
```
Script này khởi tạo biến toàn cục `window._env_`:
```javascript
window._env_ = {
  API_GATEWAY_URL: "http://localhost:8080",
  WS_URL: "ws://localhost:8080/ws"
};
```
Trong code React, ta gọi: `const API_URL = window._env_?.API_GATEWAY_URL || import.meta.env.VITE_API_GATEWAY_URL;`

### File `.env.example` dự phòng (dùng khi Dev cục bộ):
```env
VITE_API_GATEWAY_URL=http://localhost:8080
VITE_WS_URL=ws://localhost:8080/ws
```

---

## 7. Cấu Hình Dockerfile & Nginx Môi Trường Production

Nginx trong môi trường Production cần được tối ưu hóa bảo mật, nén Gzip để truyền tải file tĩnh nhanh hơn và xử lý đúng đường dẫn URL SPA.

### `Dockerfile`
```dockerfile
# === STAGE 1: Build ===
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# === STAGE 2: Production Server ===
FROM nginx:1.25-alpine

# Sao chép file cấu hình Nginx tối ưu hóa
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Sao chép kết quả build từ STAGE 1
COPY --from=builder /app/dist /usr/share/nginx/html

# Tạo script docker-entrypoint để inject các biến môi trường từ container vào file env-config.js lúc start
COPY docker-entrypoint.sh /
RUN chmod +x /docker-entrypoint.sh

EXPOSE 80
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
```

### `docker-entrypoint.sh` (Runtime Env Injector)
```bash
#!/bin/sh
# Script sinh động file env-config.js dựa trên biến môi trường truyền vào Docker container
echo "window._env_ = {" > /usr/share/nginx/html/env-config.js
echo "  API_GATEWAY_URL: \"${API_GATEWAY_URL:-http://localhost:8080}\"," >> /usr/share/nginx/html/env-config.js
echo "  WS_URL: \"${WS_URL:-ws://localhost:8080/ws}\"" >> /usr/share/nginx/html/env-config.js
echo "};" >> /usr/share/nginx/html/env-config.js

exec "$@"
```

### `nginx.conf` (Tối ưu hóa Gzip & Security)
```nginx
server {
    listen 80;
    server_name localhost;

    # Kích hoạt Gzip compression để giảm kích thước truyền tải asset (JS/CSS)
    gzip on;
    gzip_vary on;
    gzip_min_length 10240;
    gzip_proxied any;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml application/javascript;

    # Cấu hình bảo mật Header cơ bản
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-XSS-Protection "1; mode=block";
    add_header X-Content-Type-Options "nosniff";

    location / {
        root /usr/share/nginx/html;
        index index.html index.htm;
        # Hướng dẫn Nginx chuyển hướng mọi đường dẫn không khớp về index.html để React Router xử lý
        try_files $uri $uri/ /index.html;
    }

    # Cache Control cho các tài nguyên tĩnh đã hash tên file
    location ~* \.(?:css|js)$ {
        root /usr/share/nginx/html;
        expires 1y;
        access_log off;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Tránh cache file index.html và env-config.js để cập nhật kịp thời
    location ~* \.(?:html|json|js)$ {
        if ($request_uri ~* "env-config.js|index.html") {
            add_header Cache-Control "no-store, no-cache, must-revalidate";
        }
    }

    error_page 500 502 503 504 /50x.html;
    location = /50x.html {
        root /usr/share/nginx/html;
    }
}
```

---

## 8. Quy Trình Chuyển Đổi Từng Bước (Migration Roadmap)

### Bước 1: Khởi Tạo Dự Án & Thiết Lập Nền Móng
1. Chạy các lệnh khởi tạo tự động ở Mục 3.
2. Sao chép và thiết lập cấu hình alias, eslint, prettier, vite.config.ts.
3. Chuyển toàn bộ các file CSS cũ (`css/app.css`, `css/layout.css`, `css/schedule.css`) vào `src/styles/` và import chúng vào `src/main.tsx`.

### Bước 2: Xây Dựng Lớp API & Quản Lý State
1. Viết cấu hình `src/apis/axiosClient.ts` để tự động xử lý đính kèm Token trong `localStorage` và xử lý mã lỗi 401 (chuyển hướng về Login).
2. Tạo các hàm gọi API trong `src/apis/*.ts` dựa trên code API hiện tại trong `js/api/*.api.js`.
3. Xây dựng store lưu trữ trạng thái đăng nhập (`useAuthStore`) bằng Zustand.

### Bước 3: Thiết Lập Định Tuyến (Routing) & Bảo Vệ Route
1. Triển khai Router trong `src/router/AppRoutes.tsx`.
2. Tạo component `ProtectedRoute` để kiểm tra:
   - Nếu chưa đăng nhập: Trả về trang `/login`.
   - Nếu đã đăng nhập nhưng truy cập sai khu vực (ví dụ: Staff vào trang Admin): Trả về trang lỗi hoặc điều hướng về trang chủ tương ứng của role đó.
3. Tạo khung bố cục chung (`src/layouts/MainLayout.tsx`) chứa Sidebar và Header.

### Bước 4: Chuyển Đổi Các Portal
Chúng ta tiến hành chuyển đổi và tái cấu trúc các file HTML cũ sang React Components:

1. **Trang Đăng Nhập (`/login`):** Tách từ thẻ `loginOverlay` ở các file HTML.
2. **Cổng Thông Tin Nhân Viên (Staff Portal - `/staff/*`):**
   - Chuyển đổi Dashboard, trang thông tin cá nhân.
   - Viết component `PersonalPlannerWeek` và `PersonalPlannerMonth` dựa trên mã hiển thị bảng lịch từ `js/app.staff.js`.
3. **Cổng Quản Trị Hệ Thống (Admin Portal - `/admin/*`):**
   - Chuyển đổi các bảng quản trị tài khoản, nhóm quyền, kết nối API, chi nhánh, địa điểm từ `admin/index.html` và `js/app.admin.js`.
4. **Cổng Quản Lý Lập Lịch (Manager Portal - `/manager/*` hoặc `/`):**
   - Đây là phần phức tạp nhất. Chuyển đổi giao diện bảng lập lịch chính và logic kết nối solver tối ưu từ `index.html` và `js/app.js`.

### Bước 5: Kiểm Thử & Kiểm Tra Hiệu Năng
1. Kiểm tra tích hợp đầy đủ luồng nghiệp vụ.
2. Tối ưu build bằng cách áp dụng code splitting qua `React.lazy` đối với các component của Admin, Manager và Staff.
3. Viết và kiểm thử file Dockerfile để sẵn sàng deploy lên môi trường Staging/Production.

---

## Verification Plan

### Automated Tests
- Kiểm tra tính đúng đắn của cấu trúc dự án sau khi tạo thông qua việc build thử dự án Vite:
  `npm run build`
- Kiểm tra lỗi biên dịch TypeScript:
  `npx tsc --noEmit`

### Manual Verification
- Chạy thử dự án React Vite ở chế độ Development và kiểm tra tính năng Hot Module Replacement (HMR).
- Chạy container Docker build cục bộ và truy cập `http://localhost:80` để kiểm tra cấu hình route của Nginx hoạt động tốt.
