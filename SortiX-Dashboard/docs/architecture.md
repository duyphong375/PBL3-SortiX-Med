# Kiến Trúc Hệ Thống SortiX-Med

> Tài liệu mô tả kiến trúc thực tế của hệ thống **SortiX-Med** (`SortiX-Dashboard` + `ai-server` + `sortix-firmware`).

---

## 1. Sơ Đồ Tổng Thể

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                             CLIENTS                                     │
│   Web Browser (Desktop/Mobile)  │  Android APK (Capacitor 8) / iOS PWA  │
└───────────────┬───────────────────────────────┬──────────────┬──────────┘
                │ HTTP REST (Bearer Token)      │ SSE          │ WSS
                ▼                               ▼              ▼
┌────────────────────────────────────┐    ┌────────────────────────────────┐
│ SortiX-Dashboard                   │    │ MQTT Broker (EMQX / TLS)       │
│ - Next.js 14 App Router (:3000)    │◄──►│ - Browser: wss://...:443/mqtt  │
│ - Standalone node:http (:5000)     │    │ - Server/AI/ESP32: mqtts://8883│
│ - JSON Store (data/*.json)         │    └───────────▲────────────▲───────┘
│ - Google Gemini Copilot & Telegram │                │            │
└───────────────▲────────────────────┘                │            │
                │ HTTP POST /api/telemetry            │            │
                │ (X-Device-Token, mỗi 5s)            │            │
┌───────────────┴────────────────────┐    ┌───────────┴────────────┴───────┐
│ sortix-firmware (ESP32-C5)         │    │ ai-server (Python :8000)       │
│ - 5 FreeRTOS tasks                 │    │ - FastAPI MJPEG /video_feed    │
│ - PCNT 63.0 counts/mm, 650mm       │    │ - YOLO11 + Auto-ROI + MQTTS    │
│ - IR S1 (GPIO3), Servos (GPIO6/7)  │    │ - Multi-item ROI auto-stop     │
└────────────────────────────────────┘    └────────────────────────────────┘
```

---

## 2. Phân Tích Các Tầng (`SortiX-Dashboard`)

### 2.1. Shared Layer (`shared/`)
- **`types/index.ts`**: Định nghĩa `TelemetryData`, `VisionDetection`, `SorterConfig`, `ClassificationRecord`, `AlertEvent`, `User`, `SafeUser`, các payload sự cố an toàn (`EmergencyStopPayload`, `JamDetectedPayload`, `BinFullPayload`, `TemperatureWarningPayload`, `DeviceOfflinePayload`, `HeartbeatPayload`, `ShiftSummaryPayload`, `MqttDisconnectedPayload`) và `CATALOG_BRANDS` (`med_syringe` Khay 1, `med_scissors` Khay 2, `med_cotton` Khay 3).
- **`schemas/index.ts`**: Toàn bộ schema **Zod** cho HTTP/MQTT. Mọi schema thiết bị dùng `.passthrough()` để không crash khi firmware bổ sung trường chẩn đoán mới.
- **`constants/index.ts`**: Định nghĩa `DEFAULT_MQTT_TOPICS` đồng bộ 1-1 với firmware.

### 2.2. Frontend & Next.js Route Handlers (`frontend/`)
- **App Router Pages:** `/`, `/conveyor`, `/analytics`, `/history`, `/alerts`, `/config`, `/devices`, `/settings`, `/settings/config`, `/settings/devices`, `/users`, `/login`.
- **State & Hooks:**
  - `DashboardLayout.tsx` cung cấp `DashboardContext` kết hợp `DashboardIncidentLayer.tsx` (E-Stop, Jam, Bin Full, Temp Warning, Device Offline, Shift Summary, MQTT Disconnected).
  - `useConveyorPhysics.ts`: mô phỏng băng tải 60fps đồng bộ trạng thái `isRunning` thống nhất, auto-stop khi toàn bộ phôi vào khay, chống ghost item.
  - `useMQTT.ts`: kết nối MQTT over WSS, gom buffer telemetry và bỏ qua message trạng thái từ `ai_server`.
  - `useSorterData.ts`: đồng bộ đa thiết bị qua `/api/sync` + SSE `/api/events` và `localStorage`.
- **Next.js API Routes (`frontend/src/app/api/`):** Phục vụ toàn bộ API chính cùng `/api/chat/copilot` (Google Gemini), `/api/telegram/webhook` (Telegram 2 chiều) và `/api/auth/token`, `/api/auth/heartbeat`.

### 2.3. Backend Standalone (`backend/`)
- Chạy bằng `node:http` thuần tại `backend/src/server.ts` (cổng `5000`, không dùng Express), chia tầng `routes/`, `controllers/`, `middlewares/`, `services/`, `models/`.
- Quản lý MQTT server-side (`mqttService.ts`), SSE broadcast (`sseService.ts`), đồng bộ trạng thái (`syncService.ts`), giám sát an toàn (`safetyService.ts`), gửi cảnh báo Email SMTP & Telegram (`alertNotificationService.ts`).

### 2.4. Trạm Thị Giác AI (`ai-server/`)
- **Runtime (`server.py` + `camera_connector.py`):**
  - Đọc luồng HTTP MJPEG từ DroidCam (tối ưu TCP_NODELAY, auto-discover IP qua `iPhone.mshome.net` / ARP khi bật `CAMERA_STRICT_IP=0`) hoặc OpenCV/Webcam USB.
  - Khóa vùng ROI băng tải xanh (`AI_ROI=auto` hoặc tọa độ cố định), làm mờ/cắt phần mạch điện và LED bên dưới để tránh nhận nhầm.
  - Hậu xử lý chống nhận nhầm nền (tỉ lệ non-green & vùng trắng cho `med_cotton`), chọn vật dẫn đầu theo chiều băng tải (`AI_BELT_FLOW`), publish `sorter/sorter_01/vision` kèm `auth_token`.
  - Theo dõi đa vật thể (`_MultiItemStopTracker`): khi có từ 2 vật trở lên đi qua ROI rồi thoát hết, phát lệnh `STOP` lên `sorter/sorter_01/control` và cảnh báo lên `sorter/sorter_01/alerts`.
- **Training (`ai-server/training/`):** Chứa `train.py`, `capture_samples.py`, `auto_label.py`, `build_local_dataset.py`, `prepare_dataset.py`, `detect_iphone.py`, `test_droidcam_frame.py`, `data.yaml`, `yolo11n.pt` và `dataset/`.

---

## 3. Lưu Trữ Dữ Liệu (Persistence)

- **Runtime hiện tại:** Lưu bằng file JSON qua `storageAdapter.ts` với cơ chế **Atomic Write** (ghi file tạm rồi rename) và bounded buffer (tối đa 1000 bản ghi):
  - `data/users.json`
  - `data/history.json`
  - `data/notifications.json`
  - `data/sync_state.json`
  - `data/telemetry_logs.json`
  - `ConfigModel` giữ cấu hình hiện hành trong bộ nhớ RAM và đồng bộ qua MQTT `sorter/sorter_01/config/set`.
- **Môi trường Serverless (Vercel):** Fallback sang `/tmp` + in-memory cache khi không có filesystem bền vững.
- **Tài liệu tham chiếu CSDL (`backend/database/`):** Chứa DDL migrations (PostgreSQL, MySQL, SQLite, MongoDB) và seed cho triển khai RDBMS/NoSQL mở rộng về sau (không được runtime hiện tại tự động chạy).

---

## 4. Bảo Mật, Xác Thực & Luồng Tương Tác 2 Chiều

### 4.1. Signed Bearer Token & RBAC
- Sau khi đăng nhập (`POST /api/auth/login`), server cấp **Bearer Token** ký `HMAC-SHA256` (payload base64url gồm `id`, `role`, `username`, `exp` 24h).
- Mọi endpoint bảo vệ ở cả Next.js (`session.ts`) và Backend (`authMiddleware.ts`) đều xác thực token bằng `crypto.timingSafeEqual` và đối chiếu trạng thái `active` mới nhất từ kho người dùng.
- Các route nội bộ firmware/hệ thống dùng `X-Device-Token` (so khớp `DEVICE_TOKEN`) hoặc `X-Internal-Secret` (so khớp `INTERNAL_API_SECRET`).
- Nhóm thao tác `admin` (`config`, `DELETE /api/history`, `/api/users/*`, `/api/safety/unlock`, `setWebhook`) trả về `403 Forbidden` nếu không phải `admin`.

### 4.2. Telegram Bot 2 Chiều & AI Copilot
- **Chiều Web -> Telegram:** Khi có sự cố (E-Stop, Jam, Bin Full, Quá nhiệt `>= 75°C`, Device Offline, Shift Summary) hoặc người dùng gửi qua `/api/chat/telegram`, server gọi Telegram Bot API gửi thông báo kèm Inline Keyboard.
- **Chiều Telegram -> Hệ thống:**
  - Production: Telegram gọi `POST /api/telegram/webhook` (xác thực header `x-telegram-bot-api-secret-token` nếu có `TELEGRAM_WEBHOOK_SECRET`).
  - Local Dev: `scripts/telegram-poller.cjs` thực hiện `getUpdates` long-polling và forward vào `/api/telegram/webhook`.
  - Lệnh SCADA (`/status`, `/temp`, `/estop`, `/start`, `/stop`, `/clear_bin 1` và callback buttons) thực thi qua `TelegramBotService.executeScadaCommand`; câu hỏi tự do được trả lời qua Google Gemini kèm ngữ cảnh telemetry hiện tại.
