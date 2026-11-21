# Đặc Tả API SortiX-Med

> **Phục vụ song song:**
> - **Next.js App Router (`:3000`):** `frontend/src/app/api/*` (kèm AI Copilot & Telegram Webhook).
> - **Standalone Backend (`:5000`):** `backend/src/server.ts` (`node:http`).
> - **AI Camera Server (`:8000`):** `ai-server/server.py` (FastAPI MJPEG & Health).

---

## 1. Quy Ước Xác Thực & Phân Quyền

| Cơ chế | Header / Cách truyền | Áp dụng |
|---|---|---|
| **Session Bearer Token** | `Authorization: Bearer <payload>.<hmac>` | Mọi API quản trị, sync, control, chat, safety unlock |
| **RBAC Admin (`403` nếu thiếu)** | Tài khoản trong token có `role === "admin"` | `/api/config` (POST, Next GET), `DELETE /api/history`, `/api/users*`, `/api/safety/unlock`, `setWebhook` |
| **Device Telemetry Token** | `X-Device-Token: <DEVICE_TOKEN>` | `POST /api/telemetry` từ ESP32-C5 (`backend/src/controllers/telemetryController.ts`) |
| **Internal Secret** | `x-internal-secret` hoặc `Authorization: Internal <secret>` | Các route safety nội bộ (`/api/safety/estop`, `/api/safety/jam`) |
| **Telegram Webhook Secret** | `x-telegram-bot-api-secret-token` | `POST /api/telegram/webhook` (khi cấu hình `TELEGRAM_WEBHOOK_SECRET`) |

Định dạng JSON chuẩn: `{ "success": boolean, "message"?: string, "data"?: any, "error"?: any }`.

---

## 2. Danh Mục Endpoint REST & SSE (`:3000` & `:5000`)

### 2.1. Xác Thực & Tài Khoản (`/api/auth/*`, `/api/user/*`, `/api/users*`)

| Method | Endpoint | Nơi phục vụ | Quyền | Mô tả |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Next & BE | Public | Đăng ký mới; luôn ép `role: "user"`, băm bcrypt |
| `POST` | `/api/auth/login` | Next & BE | Public | Đăng nhập bằng username/email + password, trả Bearer token & `SafeUser` |
| `POST` | `/api/auth/logout` | Next & BE | Bearer | Đánh dấu offline / kết thúc phiên |
| `POST` | `/api/auth/token` | Next | Bearer | Làm mới Bearer token từ phiên hợp lệ hiện tại |
| `POST` | `/api/auth/heartbeat` | Next | Bearer | Cập nhật trạng thái online của user |
| `POST` | `/api/auth/forgot-password` | Next & BE | Public | Tạo OTP 6 số (hạn 5 phút); chặn tài khoản `admin` |
| `POST` | `/api/auth/reset-password` | Next & BE | Public | Đặt lại mật khẩu bằng OTP hợp lệ |
| `GET`/`PUT` | `/api/user/profile` | BE | Bearer | Xem / cập nhật hồ sơ cá nhân |
| `POST` | `/api/user/change-password` | Next & BE | Bearer | Đổi mật khẩu sau khi xác minh mật khẩu cũ |
| `GET`/`POST` | `/api/users` | Next & BE | `admin` | Danh sách user / tạo tài khoản mới |
| `GET` | `/api/users/:id` | Next | Bearer | Lấy thông tin user (Next route kiểm tra quyền) |
| `PUT`/`DELETE` | `/api/users/:id` | Next & BE | `admin` | Sửa / xóa user (chặn tự xóa và chặn xóa admin cuối cùng) |

### 2.2. Vận Hành, Telemetry, Lịch Sử & Đồng Bộ

| Method | Endpoint | Nơi phục vụ | Quyền | Mô tả |
|---|---|---|---|---|
| `GET` | `/api/health` | BE | Public | Kiểm tra trạng thái backend & MQTT |
| `GET` | `/api/telemetry` | Next & BE | Public/Read | Lấy mẫu telemetry mới nhất |
| `POST` | `/api/telemetry` (alias `/api/sensors` ở BE) | Next & BE | `X-Device-Token` (BE) / Zod | Nhận telemetry từ ESP32-C5, kiểm tra auto-stop / nhiệt độ, broadcast SSE |
| `GET`/`DELETE` | `/api/telemetry/history` | Next & BE | Read / Admin | Đọc hoặc xóa chuỗi telemetry time-series |
| `GET` | `/api/bins` | BE | Read | Trạng thái 3 khay chứa |
| `GET`/`POST` | `/api/config` | Next & BE | Next: `admin` / BE: Read & `admin` POST | Đọc hoặc cập nhật cấu hình phân loại (`SorterConfigSchema`) và publish MQTT `config/set` |
| `GET`/`POST` | `/api/history` | Next & BE | Read / Auth | Đọc danh sách lịch sử phân loại hoặc ghi bản ghi mới (bounded 1000) |
| `DELETE` | `/api/history` | Next & BE | `admin` | Xóa toàn bộ lịch sử phân loại |
| `GET` | `/api/stats` | Next & BE | Read | Tổng hợp KPI sản lượng, tỷ lệ thành công theo khay/loại |
| `GET` | `/api/notifications` | Next & BE | Read | Danh sách thông báo sự cố (mới nhất trước) |
| `GET` | `/api/events` | Next & BE | Public/Stream | Luồng **Server-Sent Events** (`text/event-stream`) đẩy `state_sync`, `telemetry`, `safety_*` |
| `GET` | `/api/sync` | Next & BE | Public/Read | Snapshot đồng bộ đa thiết bị (`mode`, `isRunning`, `speed`, `binCounts`, `binCapacities`, `history`) |
| `POST` | `/api/sync` | Next & BE | Bearer (`clear_history` cần `admin`) | Mutate trạng thái (`update_state`, `sync_records`, `clear_history`, `spawn_item`), phát SSE `state_sync` |
| `POST` | `/api/control` | Next & BE | Bearer | Gửi lệnh điều khiển (`START`, `STOP`, `ESTOP`, `TEST_SERVO_1/2`, ...) lên MQTT `sorter/sorter_01/control` |

### 2.3. An Toàn Công Nghiệp (`/api/safety/*`)

| Method | Endpoint | Aliases (Backend) | Quyền | Mô tả |
|---|---|---|---|---|
| `GET` | `/api/safety/status` | — | Read | Trạng thái khóa E-Stop, Jam, Bin Full, Temp, Device Offline |
| `POST` | `/api/safety/estop` | — | Bearer / Internal | Kích hoạt dừng khẩn cấp + broadcast SSE + gửi cảnh báo |
| `POST` | `/api/safety/jam` | — | Bearer / Internal | Ghi nhận kẹt băng tải (`duration_seconds`, phân biệt `simulation`/`realtime`) |
| `POST` | `/api/safety/unlock` | — | `admin` | Mở khóa an toàn sau E-Stop / Jam (grace period `5s`) |
| `POST` | `/api/safety/bin-full` | `/api/storage/bin-status` | Auth/Device | Cảnh báo khay đầy |
| `POST` | `/api/safety/temp-warning` | `/api/telemetry/temp` | Auth/Device | Cảnh báo quá nhiệt (`>= 75°C`) |
| `POST` | `/api/safety/device-offline` | `/api/device/offline` | Auth/Device | Cảnh báo ESP32 mất heartbeat (`> 6s`) |
| `POST` | `/api/safety/heartbeat` | `/api/heartbeat`, `/api/telemetry/heartbeat` | Auth/Device | Cập nhật heartbeat thiết bị |
| `POST` | `/api/safety/shift-summary` | `/api/shift/summary` | Auth | Lưu báo cáo kết thúc ngày/ca làm việc & gửi thông báo |
| `POST` | `/api/safety/mqtt-disconnected` | `/api/mqtt/disconnected` | Auth | Cảnh báo mất kết nối MQTT Broker |
| `POST` | `/api/safety/mqtt-connected` | `/api/mqtt/connected` | Auth | Đánh dấu khôi phục kết nối MQTT |

### 2.4. Cảnh Báo, AI Copilot & Telegram 2 Chiều

| Method | Endpoint | Nơi phục vụ | Quyền | Mô tả |
|---|---|---|---|---|
| `POST` | `/api/email-alert` | Next & BE | Auth/Internal | Gửi email cảnh báo qua SMTP (Nodemailer) |
| `POST` | `/api/telegram-alert` | Next & BE | Auth/Internal | Gửi cảnh báo sự cố tới `TELEGRAM_CHAT_ID` |
| `GET`/`POST` | `/api/chat/telegram` | Next (POST) & BE (GET/POST) | Bearer | Gửi tin nhắn / tra cứu trạng thái kết nối Telegram từ Dashboard |
| `POST` | `/api/chat/copilot` | Next | Bearer | Truy vấn Google Gemini API v1beta (`chatInput` / `message`) |
| `POST` | `/api/telegram/webhook` | Next | `TELEGRAM_WEBHOOK_SECRET` (nếu cấu hình) | Nhận `update` / `callback_query` từ Telegram hoặc `telegram-poller.cjs` |
| `GET` | `/api/telegram/webhook` | Next | Public (`?action=setWebhook` cần `admin`) | Kiểm tra trạng thái bot hoặc đăng ký Webhook URL với Telegram |

---

## 3. AI Camera Server Endpoints (`http://localhost:8000`)

Cung cấp bởi `SortiX-Dashboard/ai-server/server.py` (FastAPI + Uvicorn):

- **`GET /video_feed`**: Luồng video MJPEG (`multipart/x-mixed-replace; boundary=frame`) đã vẽ bounding box, nhãn lớp (`cotton`, `scissor`, `syringe`), `LEAD`/`WAIT`, trạng thái ROI và `FPS | MQTT`.
- **`GET /health`**: Trả JSON trạng thái camera, MQTT TLS, ROI, chiều băng tải, FPS và danh sách nhận diện gần nhất:
  ```json
  {
    "status": "ok",
    "camera_source": "http://192.168.137.155:4747/video",
    "camera_connected": true,
    "mqtt_connected": true,
    "roi_mode": "auto",
    "roi_enabled": true,
    "roi": [0.0, 0.12, 1.0, 0.58],
    "belt_flow": "ltr",
    "fps": 24.5,
    "detections_count": 1,
    "multi_item_in_roi": false,
    "last_detected": ["syringe: 0.91"]
  }
  ```
