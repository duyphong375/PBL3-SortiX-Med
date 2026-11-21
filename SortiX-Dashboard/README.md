# SortiX-Dashboard — Trung Tâm Điều Khiển SCADA, AI Camera & Mobile

Ứng dụng quản trị, giám sát thời gian thực và điều khiển hệ thống phân loại dụng cụ y tế **SortiX-Med** (Kim tiêm `med_syringe`, Kéo `med_scissors`, Bông `med_cotton`).

---

## 1. Kiến Trúc Monorepo

Workspace npm gồm 3 gói Node/TS cùng dịch vụ thị giác máy tính Python đi kèm:

```text
SortiX-Dashboard/
├── frontend/                   # Next.js 14 App Router (:3000), UI SCADA, Next API Routes & Capacitor Android
├── backend/                    # HTTP server TypeScript dùng node:http (:5000) & MQTT bridge
│   └── database/               # DDL migrations & seed tham chiếu (PostgreSQL, MySQL, SQLite, MongoDB)
├── shared/                     # Single Source of Truth: types, Zod schemas (.passthrough()), MQTT constants
├── ai-server/                  # Runtime AI Camera (FastAPI MJPEG :8000 + YOLO11 + MQTTS TLS)
│   ├── server.py               # Entrypoint stream /video_feed, /health & publish MQTT vision
│   ├── camera_connector.py     # Dò & chuẩn hóa IP DroidCam / Webcam
│   ├── weights/best.pt         # Trọng số YOLO11 deploy sẵn
│   └── training/               # Script train.py, capture_samples.py, auto_label.py, dataset/
├── data/                       # JSON runtime store (users, history, notifications, sync_state, telemetry_logs)
├── docs/                       # architecture.md & api.md
├── scripts/                    # dev-all.cjs, telegram-poller.cjs, e2e.cjs, free-port.cjs
└── tests/                      # 27 file unit/contract test suites (183 tests)
```

---

## 2. Tính Năng Cốt Lõi Theo Code Hiện Tại

1. **Digital Twin Băng Tải 60fps & Telemetry Thực:**
   - Hỗ trợ 2 chế độ **Mô phỏng** (Simulation) và **Thực tế** (Real Hardware) với guard chống kích hoạt sự cố giả lập khi ở chế độ Thực tế.
   - Đồng hồ nhiệt độ SoC ESP32-C5 (ngưỡng cảnh báo `75.0°C`), thanh trượt sức chứa từng khay (`5–50` sản phẩm), phát hiện kẹt phôi, khay đầy, mất kết nối MQTT (`>5s`), offline thiết bị (`>6s`), tổng kết ca làm việc.
   - Giao diện SCADA hỗ trợ mật độ hiển thị `Compact / Comfortable` và chế độ Kiosk toàn màn hình (`F11`).
2. **Bảo Mật Auth Bearer & Phân Quyền RBAC:**
   - Phiên đăng nhập sử dụng **Signed Bearer Token** (`HMAC-SHA256`, TTL 24h) ký bởi `AUTH_SESSION_SECRET` (fallback `INTERNAL_API_SECRET` / `JWT_SECRET`); không tin cậy header giả mạo từ client.
   - Tài khoản tự đăng ký (`/api/auth/register`) luôn bị ép `role: "user"`.
   - Quyền `admin` bắt buộc cho cấu hình hệ thống (`/api/config`), xóa lịch sử (`DELETE /api/history`, `clear_history`), quản lý người dùng (`/api/users`), mở khóa E-Stop (`/api/safety/unlock`) và cài đặt Telegram Webhook. Chặn admin tự xóa mình hoặc xóa admin cuối cùng.
   - Quên mật khẩu dùng OTP 6 chữ số (hạn 5 phút, 1 lần dùng, chặn admin reset từ màn hình login). Mật khẩu băm `bcryptjs`.
3. **AI Copilot & Telegram Bot 2 Chiều:**
   - **AI Copilot (`/api/chat/copilot`):** Yêu cầu Bearer token hợp lệ, gọi trực tiếp Google Gemini API v1beta (mặc định `gemini-3.1-flash-lite` kèm chuỗi fallback nhiều model).
   - **Telegram Bot 2 Chiều (`/api/telegram/webhook` & `scripts/telegram-poller.cjs`):** Nhận tin nhắn hỏi đáp AI hoặc lệnh SCADA (`/status`, `/temp`, `/estop`, `/start`, `/stop`, `/clear_bin 1` và Inline Keyboard). Có thể bật `TELEGRAM_WEBHOOK_SECRET` để xác thực header `x-telegram-bot-api-secret-token`.
   - Khi chạy local dev qua `npm run dev:all`, `telegram-poller.cjs` tự động chuyển tiếp `getUpdates` vào webhook Next.js.
4. **Trạm Thị Giác AI (`ai-server/`):**
   - Phát luồng MJPEG độ trễ thấp tại `http://localhost:8000/video_feed` và API trạng thái tại `GET /health`.
   - Kết nối MQTT Broker qua **TLS (`mqtts://broker.emqx.io:8883`)**, đính kèm `auth_token = SORTIX_CONTROL_SECRET`.
   - Tự động phát hiện & khóa vùng ROI băng tải xanh (`AI_ROI=auto`), lọc nền cho `cotton`, phát hiện nhiều vật thể đồng thời trong ROI và tự phát lệnh `STOP` sau khi tất cả thoát khỏi ROI.
5. **Đóng Gói Di Động (Capacitor 8 & iOS PWA):**
   - `frontend/capacitor.config.ts` đọc `CAPACITOR_SERVER_URL` để trỏ về server trung tâm hoặc deployment Vercel.

---

## 3. Biến Môi Trường (`.env.local` / `.env.example`)

Tạo file `.env.local` dựa theo `.env.example` (tuyệt đối không commit lên Git). Các nhóm biến chính:
- **Server & Auth:** `PORT` (`5000`), `AUTH_SESSION_SECRET` / `JWT_SECRET`, `INTERNAL_API_SECRET`, `DEVICE_TOKEN` (hoặc `SORTIX_DEVICE_TOKEN`), `ADMIN_BOOTSTRAP_PASSWORD`.
- **MQTT TLS:** `MQTT_BROKER_URL` (`mqtts://...:8883`), `NEXT_PUBLIC_MQTT_BROKER_URL` (`wss://.../mqtt`), `MQTT_USERNAME`, `MQTT_PASSWORD`, `SORTIX_CONTROL_SECRET`.
- **AI & Cảnh báo:** `GEMINI_API_KEY`, `GEMINI_MODEL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `ALERT_EMAIL_TO`.
- **AI Camera Server (`ai-server/`):** tự nạp `SortiX-Dashboard/.env.local`; hỗ trợ `CAMERA_SOURCE`, `CAMERA_ROTATE`, `AI_CONFIDENCE`, `AI_ROI`, `AI_BELT_FLOW`, `AI_STREAM_PORT`.

---

## 4. Trạm Thị Giác AI (`ai-server/`)

```powershell
# Chạy AI Camera Server (port 8000) — ưu tiên dùng launcher có sẵn:
.\ai-server\run_camera.bat

# Hoặc chạy trực tiếp bằng Python trong .venv:
.\ai-server\.venv\Scripts\python.exe .\ai-server\server.py http://192.168.137.155:4747/video
```

Các script thu thập mẫu, auto-label và huấn luyện lại mô hình được tách riêng trong `ai-server/training/`:
- `training/capture_samples.py`: chụp ảnh mẫu từ DroidCam/Webcam.
- `training/auto_label.py`: tự động gán nhãn theo nền băng tải xanh + fallback `weights/best.pt`.
- `training/build_local_dataset.py` / `training/prepare_dataset.py`: tổng hợp dataset vào `training/dataset/`.
- `training/train.py`: train 80 epochs từ `training/yolo11n.pt` và tự động cập nhật `weights/best.pt`.

---

## 5. Lệnh Phát Triển, Build & Kiểm Thử

Chạy tại thư mục `SortiX-Dashboard/`:

```powershell
# Phát triển
npm run dev:all              # Chạy đồng thời Frontend (:3000) + Backend (:5000) + Telegram Poller
npm run dev                  # Chỉ chạy Frontend Next.js (:3000)
npm run dev:backend          # Build và chạy Standalone Backend (:5000)
npm run dev:telegram         # Chỉ chạy Telegram Long-Polling Gateway

# Kiểm tra chất lượng & Build
npm test                     # Chạy 27 test suites (183 tests) bằng node --test
npx tsc --noEmit --pretty false
npx tsc -p backend/tsconfig.json --noEmit --pretty false
npm run lint                 # next lint (0 warnings/errors)
npm run build                # Build production Next.js
npm run build --workspace=backend
npm run test:e2e             # E2E trên Next.js production server (cổng 3100)

# Mobile Android (Capacitor)
npm run cap:sync
npm run cap:open
```

Xem chi tiết kiến trúc tại [docs/architecture.md](docs/architecture.md) và đặc tả API tại [docs/api.md](docs/api.md).
