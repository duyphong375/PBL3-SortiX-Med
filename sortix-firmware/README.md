# SortiX Firmware (ESP-IDF v5.5.x — ESP32-C5)

Firmware thời gian thực điều khiển băng tải phân loại dụng cụ y tế **SortiX-Med** trên bo **WeAct Studio ESP32-C5-A-N8R8** (RISC-V 32-bit Single-Core @ 240 MHz, Wi-Fi 6 Dual-Band, 8 MB Flash, 8 MB Quad SPI PSRAM).

---

## 1. Cấu Trúc Thư Mục

```text
sortix-firmware/
├── CMakeLists.txt                  # CMake gốc ESP-IDF
├── sdkconfig.defaults              # Target esp32c5, Flash 8MB, PSRAM 8MB
├── partitions.csv                  # Phân vùng NVS, Otadata, OTA_0, OTA_1, Storage
├── flash_firmware.bat / .ps1       # Script nạp nhanh qua esptool
├── main/
│   ├── main.c                      # app_main(), 5 FreeRTOS tasks & queues
│   ├── pin_definitions.h           # Sơ đồ chân GPIO chuẩn hóa theo BOM
│   ├── app_config.h                # Wrapper trỏ tới components/nvs_config/include/app_config.h
│   └── version.h                   # Target chip & phiên bản firmware (v1.0.0)
├── components/                     # 14 module nhúng tách lớp
│   ├── motor_control/              # Động cơ DC qua L298N (IN1/IN2)
│   ├── encoder/                    # New PCNT driver (quadrature x4, lọc nhiễu)
│   ├── servo/                      # 2x Servo MG996R 360° non-blocking (LEDC 50Hz)
│   ├── sensors/                    # IR S1 polling 5ms & LDR DO
│   ├── button/                     # Nút Start/Stop vật lý (debounce 30ms + cooldown 300ms)
│   ├── led_indicator/              # LED xanh trạng thái (timer 100ms)
│   ├── wifi_manager/               # Wi-Fi Station (STA) tự reconnect
│   ├── mqtt_handler/               # MQTTS TLS client (auth_token + topics chuẩn Dashboard)
│   ├── http_telemetry/             # HTTP POST telemetry định kỳ 5s (header X-Device-Token)
│   ├── sorting_engine/             # Hàng đợi vòng 15 phôi, FIFO vision match, dynamic config
│   ├── state_machine/              # FSM: IDLE, RUNNING, STOPPED, JAMMED, ESTOP
│   ├── safety_monitor/             # Giám sát kẹt encoder (>1.8s) & nhiệt SoC (>75.0°C)
│   ├── nvs_config/                 # Lưu cấu hình NVS + Single Source of Truth app_config.h
│   └── captive_portal/             # HTTP server cấu hình Wi-Fi/MQTT/Token khi cần
└── test/                           # Unity tests (encoder, sorting_engine, state_machine)
```

---

## 2. Sơ Đồ Chân GPIO Thực Tế (`main/pin_definitions.h`)

Đối chiếu theo bo **WeAct Studio ESP32-C5-A-N8R8** (xem chi tiết tại [../docs/danh-sach-linh-kien.md](../docs/danh-sach-linh-kien.md) và [../docs/ESP32-C5-WROOM-1-thong-tin-pinout.md](../docs/ESP32-C5-WROOM-1-thong-tin-pinout.md)):

| Chức năng | GPIO | Header WeAct | Ghi chú cấu hình |
|---|---|---|---|
| **Encoder Phase A** | `GPIO1` | Trái Pin 6 | PCNT Pulse Counter (Edge) |
| **Cảm biến IR S1** | `GPIO3` | Trái Pin 4 | Input Pull-up, Active Low, polling 5ms (15ms blocked / 125ms clear) |
| **Encoder Phase B** | `GPIO4` | Phải Pin 8 | PCNT Pulse Counter (Level) |
| **Quang trở LDR (DO)** | `GPIO5` | Phải Pin 9 | Input Pull-up (`LDR_DARK_LEVEL = 1`) |
| **Servo 1 (Khay 1)** | `GPIO6` | Trái Pin 7 | LEDC PWM 50 Hz (Timer 0, Ch 0) |
| **Servo 2 (Khay 2)** | `GPIO7` | Trái Pin 8 | LEDC PWM 50 Hz (Timer 0, Ch 1) |
| **L298N IN1** | `GPIO8` | Trái Pin 9 | Output / LEDC PWM động cơ |
| **L298N IN2** | `GPIO9` | Trái Pin 10 | Output / LEDC PWM động cơ |
| **LED Trạng thái** | `GPIO10` | Trái Pin 11 | Output (OFF / IDLE 1Hz / RUNNING ON / JAMMED 5Hz) |
| **Nút Start/Stop** | `GPIO23` | Phải Pin 5 | Input NO, Pull-up 10k + mạch lọc RC |

> **Chân cấm sử dụng:** `GPIO15` (Quad SPI PSRAM nội), `GPIO13-GPIO14` (USB Native D-/D+ nạp/JTAG/CDC), `GPIO11-GPIO12` (UART0 Console), `GPIO26-GPIO28` (Strapping / Boot / RGB).

---

## 3. Thông Số Cơ Khí, Hiệu Chuẩn & An Toàn (`app_config.h`)

- **Cơ khí & Encoder:** Động cơ `65.0 RPM`, tỉ lệ truyền `1:1`, puly `20` răng; `CALIB_ENCODER_COUNTS_PER_REV = 3960`, **`CALIB_ENCODER_COUNTS_PER_MM = 63.0f`** (hiệu chuẩn thực tế quadrature x4).
- **Hình học băng tải (`650 mm` từ cảm biến S1 tới cuối băng tải):**
  - `DIST_S1_TO_CAMERA_MM`: **`100.0 mm`** — buồng quét DroidCam; băng tải **chạy liên tục** để AI quét on-the-fly (`sorting_engine.c`, không dừng chờ).
  - `DIST_S1_TO_SERVO1_MM`: **`250.0 mm`** — Khay 1 (Kim tiêm `med_syringe`); phanh băng tải để Servo 1 gạt phôi.
  - `DIST_S1_TO_SERVO2_MM`: **`400.0 mm`** — Khay 2 (Kéo `med_scissors`); phanh băng tải để Servo 2 gạt phôi.
  - `DIST_S1_TO_END_MM`: **`650.0 mm`** — Khay 3 cuối băng tải (Bông `med_cotton` / mặc định); thả rơi trực tiếp.
  - `SERVO_TRIGGER_WINDOW_MM`: **`±15.0 mm`**.
- **Chu kỳ Servo MG996R 360° (`servo.c`):** Quay thuận `2500 us` trong `2000 ms` -> nghỉ `200 ms` -> quay ngược `500 us` trong `2000 ms` -> phanh trung tính `1500 us` trong `80 ms`.
- **Giám sát an toàn & Dự phòng:**
  - Hàng đợi theo dõi đồng thời tối đa `MAX_TRACKED_ITEMS = 15`.
  - Chống kẹt băng tải: bỏ qua `1000 ms` đầu khi khởi động, báo `JAM` nếu không có xung encoder trong `1800 ms`.
  - Quá nhiệt SoC: đọc cảm biến nội chip, cảnh báo khi `>= 75.0 °C` (cooldown `10 s`).
  - Tự động ngủ (`AUTO_STANDBY_TIMEOUT_MS`): `15000 ms` không có phôi.
  - Chính sách mặc định khi mất kết nối/chưa có AI: `SORTIX_FALLBACK_POLICY = FALLBACK_POLICY_DIVERT_TO_DEFAULT` (trôi về Khay 3).

---

## 4. Kiến Trúc FreeRTOS & Giao Tiếp Mạng

### 5 FreeRTOS Tasks (`main/main.c`)
1. `task_conveyor` (Priority `6`): gọi `safety_monitor_check()` chu kỳ `20 ms`.
2. `task_sorting` (Priority `5`): nhận sự kiện S1 & nút `GPIO23`, điều phối auto wake-up / auto standby, xử lý `sorting_engine`.
3. `task_safety` (Priority `5`): giám sát an toàn bổ sung.
4. `task_mqtt` (Priority `4`): duy trì kết nối **MQTTS TLS** (`mqtts://broker.emqx.io:8883`), publish telemetry mỗi `1500 ms` và heartbeat mỗi `2000 ms`.
5. `task_http_tele` (Priority `2`): gửi HTTP POST telemetry mỗi `5000 ms` tới backend (`http://<host>:5000/api/telemetry`) kèm header `X-Device-Token` (fallback `control_secret` nếu dài `>= 16` ký tự).

### MQTT Topics (`SORTIX_DEVICE_ID = "sorter_01"`)
- **Subscribe:** `sorter/sorter_01/vision`, `sorter/sorter_01/control`, `sorter/sorter_01/config/set`, `conveyor/safety/estop`, `conveyor/safety/estop/release`.
- **Publish:** `sorter/sorter_01/telemetry`, `sorter/sorter_01/status`, `sorter/sorter_01/config/status`, `sorter/sorter_01/classification`, `conveyor/heartbeat`, `conveyor/sensor/jam`, `conveyor/telemetry/temp`, `conveyor/safety/estop/ack`.
- Các lệnh điều khiển/vision yêu cầu `auth_token` khớp `SORTIX_CONTROL_SECRET` (cấu hình trong NVS / Captive Portal).

---

## 5. Build, Flash & Kiểm Thử

Khuyến nghị dùng trực tiếp các script trong `../Khoidong/`:
- `05_Build_Firmware_ESP32C5.bat`: kích hoạt ESP-IDF v5.5.4 và chạy `idf.py build`.
- `06_Nap_Code_Va_Monitor_ESP32C5.bat`: chọn cổng COM và chạy `idf.py flash monitor`.
- `07_Mo_Serial_Monitor_ESP32C5.bat`: mở Serial Monitor kiểm tra log.

Hoặc chạy thủ công trong terminal ESP-IDF:

```powershell
cd sortix-firmware
idf.py set-target esp32c5
idf.py build
idf.py -p COM12 flash monitor
```

Để nạp nhanh file nhị phân đã build sẵn: chạy `flash_firmware.bat` hoặc `flash_firmware.ps1`.
