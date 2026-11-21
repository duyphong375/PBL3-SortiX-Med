#include "motor_control.h"
#include "driver/gpio.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"

static const char *TAG = "MOTOR_CTRL";

#define MOTOR_PIN_IN1  GPIO_NUM_8
#define MOTOR_PIN_IN2  GPIO_NUM_9
#define MOTOR_BRAKE_HOLD_US 150000

static SemaphoreHandle_t s_motor_mutex = NULL;
static esp_timer_handle_t s_coast_timer = NULL;
static motor_direction_t s_current_dir = MOTOR_DIR_COAST;
static bool s_coast_after_brake = false;

static void motor_coast_timer_cb(void *arg)
{
    (void)arg;
    if (s_motor_mutex == NULL) return;
    if (xSemaphoreTake(s_motor_mutex, pdMS_TO_TICKS(20)) != pdTRUE) return;
    if (s_coast_after_brake && s_current_dir == MOTOR_DIR_BRAKE) {
        esp_err_t ret1 = gpio_set_level(MOTOR_PIN_IN1, 0);
        esp_err_t ret2 = gpio_set_level(MOTOR_PIN_IN2, 0);
        if (ret1 == ESP_OK && ret2 == ESP_OK) {
            s_current_dir = MOTOR_DIR_COAST;
        }
        s_coast_after_brake = false;
    }
    xSemaphoreGive(s_motor_mutex);
}

static esp_err_t set_motor_pins(motor_direction_t direction, int in1, int in2, bool schedule_coast)
{
    if (s_motor_mutex == NULL) return ESP_ERR_INVALID_STATE;
    if (s_coast_timer != NULL) {
        (void)esp_timer_stop(s_coast_timer);
    }
    xSemaphoreTake(s_motor_mutex, portMAX_DELAY);
    esp_err_t ret1 = gpio_set_level(MOTOR_PIN_IN1, in1);
    esp_err_t ret2 = gpio_set_level(MOTOR_PIN_IN2, in2);
    esp_err_t ret = (ret1 != ESP_OK) ? ret1 : ret2;
    if (ret == ESP_OK) {
        s_current_dir = direction;
        s_coast_after_brake = schedule_coast;
    }
    xSemaphoreGive(s_motor_mutex);
    if (ret == ESP_OK && schedule_coast && s_coast_timer != NULL) {
        (void)esp_timer_start_once(s_coast_timer, MOTOR_BRAKE_HOLD_US);
    }
    if (ret != ESP_OK) {
        ESP_LOGE(TAG, "Failed to set motor GPIO state %d: %s", direction, esp_err_to_name(ret));
    }
    return ret;
}

esp_err_t motor_control_init(void)
{
    if (s_motor_mutex == NULL) {
        s_motor_mutex = xSemaphoreCreateMutex();
        if (s_motor_mutex == NULL) {
            ESP_LOGE(TAG, "Failed to create motor mutex");
            return ESP_ERR_NO_MEM;
        }
    }

    if (s_coast_timer == NULL) {
        const esp_timer_create_args_t timer_args = {
            .callback = &motor_coast_timer_cb,
            .name = "motor_coast_timer",
        };
        esp_err_t timer_ret = esp_timer_create(&timer_args, &s_coast_timer);
        if (timer_ret != ESP_OK) {
            ESP_LOGW(TAG, "Coast timer unavailable (%s); stop transitions immediately to coast", esp_err_to_name(timer_ret));
            s_coast_timer = NULL;
        }
    }

    gpio_config_t io_conf = {
        .pin_bit_mask = (1ULL << MOTOR_PIN_IN1) | (1ULL << MOTOR_PIN_IN2),
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_ENABLE,
        .intr_type = GPIO_INTR_DISABLE,
    };

    esp_err_t ret = gpio_config(&io_conf);
    if (ret != ESP_OK) {
        ESP_LOGE(TAG, "Failed to configure motor GPIOs: %s", esp_err_to_name(ret));
        return ret;
    }

    // Mặc định dừng thả trôi (coast / stop)
    ret = gpio_set_level(MOTOR_PIN_IN1, 0);
    if (ret == ESP_OK) ret = gpio_set_level(MOTOR_PIN_IN2, 0);
    if (ret != ESP_OK) return ret;
    s_current_dir = MOTOR_DIR_COAST;

    ESP_LOGI(TAG, "Motor control initialized (IN1: GPIO%d, IN2: GPIO%d)", MOTOR_PIN_IN1, MOTOR_PIN_IN2);
    return ESP_OK;
}

esp_err_t motor_control_forward(void)
{
    esp_err_t ret = set_motor_pins(MOTOR_DIR_FORWARD, 1, 0, false);
    if (ret != ESP_OK) return ret;
    ESP_LOGD(TAG, "Motor set to FORWARD");
    return ret;
}

esp_err_t motor_control_reverse(void)
{
    esp_err_t ret = set_motor_pins(MOTOR_DIR_REVERSE, 0, 1, false);
    if (ret != ESP_OK) return ret;
    ESP_LOGD(TAG, "Motor set to REVERSE");
    return ret;
}

esp_err_t motor_control_brake(void)
{
    esp_err_t ret = set_motor_pins(MOTOR_DIR_BRAKE, 1, 1, false);
    if (ret != ESP_OK) return ret;
    ESP_LOGD(TAG, "Motor set to BRAKE");
    return ret;
}

esp_err_t motor_control_stop(void)
{
    // Áp dụng hãm động năng (IN1=1, IN2=1) trong 150ms không chặn CPU qua esp_timer,
    // sau đó tự động ngắt về COAST (0, 0) để bảo vệ L298N và không block mutex của State Machine.
    motor_direction_t current_dir = motor_control_get_direction();
    if ((current_dir == MOTOR_DIR_FORWARD || current_dir == MOTOR_DIR_REVERSE || current_dir == MOTOR_DIR_BRAKE) &&
        s_coast_timer != NULL) {
        esp_err_t ret = set_motor_pins(MOTOR_DIR_BRAKE, 1, 1, true);
        if (ret == ESP_OK) {
            ESP_LOGD(TAG, "Motor braking for 150ms then coasting (non-blocking)");
            return ESP_OK;
        }
    }
    esp_err_t ret = set_motor_pins(MOTOR_DIR_COAST, 0, 0, false);
    if (ret != ESP_OK) return ret;
    ESP_LOGD(TAG, "Motor set to COAST/STOP (safe de-energized)");
    return ret;
}

bool motor_control_is_running(void)
{
    return motor_control_get_direction() == MOTOR_DIR_FORWARD;
}

motor_direction_t motor_control_get_direction(void)
{
    if (s_motor_mutex == NULL) return MOTOR_DIR_COAST;
    xSemaphoreTake(s_motor_mutex, portMAX_DELAY);
    motor_direction_t direction = s_current_dir;
    xSemaphoreGive(s_motor_mutex);
    return direction;
}
