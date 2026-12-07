#pragma once

#include <stdint.h>
#include <stdbool.h>
#include "esp_err.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    SERVO_ID_1 = 0,     // Cần gạt 1: GPIO6 (Ngăn phân loại 1)
    SERVO_ID_2,         // Cần gạt 2: GPIO7 (Ngăn phân loại 2)
    SERVO_COUNT
} servo_id_t;

typedef enum {
    SERVO_STATE_IDLE = 0,    // Trạng thái chờ / thu cần gạt về
    SERVO_STATE_OPENING,     // Đang mở cần gạt ra
    SERVO_STATE_HOLDING,     // Giữ cần gạt tại vị trí gạt vật thể
    SERVO_STATE_CLOSING      // Đang đóng thu cần gạt về vị trí ban đầu
} servo_fsm_state_t;

/**
 * @brief Khởi tạo 2 động cơ servo MG996R thông qua LEDC PWM tần số 50Hz (GPIO6 và GPIO7).
 *        Thiết lập máy trạng thái (FSM) điều khiển bằng timer non-blocking (không chặn). Cả 2 cần gạt bắt đầu ở trạng thái IDLE (thu về).
 * @return ESP_OK nếu thành công.
 */
esp_err_t servo_init(void);

/**
 * @brief Kích hoạt một chu kỳ gạt phân loại non-blocking cho servo chỉ định.
 *        Chuyển đổi trạng thái FSM: IDLE -> OPENING -> HOLDING -> CLOSING -> IDLE.
 *        Hàm KHÔNG chặn (block) tác vụ gọi!
 * @param id SERVO_ID_1 hoặc SERVO_ID_2.
 * @return ESP_OK nếu kích hoạt thành công, ESP_ERR_INVALID_STATE nếu servo đang trong chu kỳ quay.
 */
esp_err_t servo_trigger(servo_id_t id);

/**
 * @brief Buộc một servo chỉ định lập tức quay về vị trí nghỉ IDLE.
 */
void servo_reset(servo_id_t id);

/**
 * @brief Buộc tất cả các servo lập tức quay về vị trí nghỉ IDLE.
 */
void servo_reset_all(void);

/** Vô hiệu hóa xung PWM tới tất cả các servo ngay lập tức để dừng khẩn cấp an toàn. */
esp_err_t servo_emergency_stop(void);

/**
 * @brief Kiểm tra xem một servo hiện có đang bận gạt vật thể hay không (khác IDLE).
 */
bool servo_is_busy(servo_id_t id);

/**
 * @brief Lấy trạng thái hiện tại trong máy trạng thái FSM của servo.
 */
servo_fsm_state_t servo_get_state(servo_id_t id);

typedef struct {
    uint32_t rest_us;       // Độ rộng xung quay ngược thu về (CCW, mặc định 500us)
    uint32_t active_us;     // Độ rộng xung quay thuận đẩy ra (CW, mặc định 2500us)
    uint32_t stop_us;       // Độ rộng xung dừng trung tính (mặc định 1500us)
    uint32_t open_time_ms;  // Thời gian quay thuận đẩy ra (ms)
    uint32_t hold_time_ms;  // Thời gian dừng nghỉ giữa chiều thuận và chiều ngược (ms)
    uint32_t close_time_ms; // Thời gian quay ngược thu về (ms)
    uint32_t brake_time_ms; // Thời gian hãm xung dừng trung tính trước khi ngắt PWM (ms)
} servo_timing_config_t;

/**
 * @brief Cấu hình các tham số độ rộng xung điều khiển chung cho cả 2 servo (micro giây).
 * @param rest_us Độ rộng xung chiều thu về.
 * @param active_us Độ rộng xung chiều đẩy ra.
 * @param hold_ms Thời gian dừng nghỉ giữa 2 chiều (ms).
 */
void servo_set_timing(uint32_t rest_us, uint32_t active_us, uint32_t hold_ms);

/**
 * @brief Cấu hình toàn bộ tham số xung và thời gian riêng cho từng servo.
 * @param id SERVO_ID_1 hoặc SERVO_ID_2.
 * @param cfg Con trỏ tới cấu trúc cấu hình thời gian/xung cho servo chỉ định.
 * @return ESP_OK nếu hợp lệ, ESP_ERR_INVALID_ARG nếu tham số không hợp lệ.
 */
esp_err_t servo_set_channel_timing(servo_id_t id, const servo_timing_config_t *cfg);

/**
 * @brief Đọc cấu hình xung và thời gian hiện tại của một servo.
 * @param id SERVO_ID_1 hoặc SERVO_ID_2.
 * @param cfg Con trỏ nhận cấu hình hiện tại.
 * @return ESP_OK nếu thành công.
 */
esp_err_t servo_get_channel_timing(servo_id_t id, servo_timing_config_t *cfg);

#ifdef __cplusplus
}
#endif
