#include "wifi_manager.h"
#include "nvs_config.h"
#include "app_config.h"
#include "esp_wifi.h"
#include "esp_event.h"
#include "esp_netif.h"
#include "esp_log.h"
#include "esp_random.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/event_groups.h"
#include "esp_mac.h"
#include <stdio.h>
#include <string.h>

static const char *TAG = "WIFI_MGR";

#define WIFI_CONNECTED_BIT      BIT0
#define WIFI_FAIL_BIT           BIT1
#define WIFI_RECONNECT_DELAY_US 1500000ULL

static EventGroupHandle_t s_wifi_event_group = NULL;
static esp_netif_t *s_sta_netif = NULL;
static esp_timer_handle_t s_reconnect_timer = NULL;

static int s_retry_num = 0;
static bool s_is_connected = false;
static char s_ip_address[32] = "0.0.0.0";
static bool s_is_5ghz = false;

static void wifi_reconnect_timer_cb(void *arg)
{
    (void)arg;
    if (!s_is_connected) {
        ESP_LOGI(TAG, "Reconnecting Wi-Fi Station (attempt #%d)...", s_retry_num);
        esp_wifi_connect();
    }
}

static void wifi_event_handler(void *arg, esp_event_base_t event_base,
                               int32_t event_id, void *event_data)
{
    if (event_base == WIFI_EVENT && event_id == WIFI_EVENT_STA_START) {
        ESP_LOGI(TAG, "Wi-Fi Station started, connecting to Hotspot/AP...");
        esp_wifi_connect();
    } else if (event_base == WIFI_EVENT && event_id == WIFI_EVENT_STA_DISCONNECTED) {
        wifi_event_sta_disconnected_t *disc = (wifi_event_sta_disconnected_t *)event_data;
        uint8_t reason = (disc != NULL) ? disc->reason : 0;
        s_is_connected = false;
        strncpy(s_ip_address, "0.0.0.0", sizeof(s_ip_address));
        s_retry_num++;
        ESP_LOGW(TAG, "Wi-Fi Station disconnected (reason=%u). Scheduling reconnect #%d in 1.5s...",
                 reason, s_retry_num);
        if (s_reconnect_timer != NULL) {
            (void)esp_timer_stop(s_reconnect_timer);
            if (esp_timer_start_once(s_reconnect_timer, WIFI_RECONNECT_DELAY_US) != ESP_OK) {
                esp_wifi_connect();
            }
        } else {
            esp_wifi_connect();
        }
    } else if (event_base == IP_EVENT && event_id == IP_EVENT_STA_GOT_IP) {
        if (s_reconnect_timer != NULL) {
            (void)esp_timer_stop(s_reconnect_timer);
        }
        ip_event_got_ip_t *event = (ip_event_got_ip_t *)event_data;
        snprintf(s_ip_address, sizeof(s_ip_address), IPSTR, IP2STR(&event->ip_info.ip));
        s_is_connected = true;
        s_retry_num = 0;
        ESP_LOGI(TAG, "Wi-Fi Connected! IP Address: %s", s_ip_address);

        // Kiểm tra xem có đang kết nối trên kênh tần số 5 GHz (Wi-Fi 6) không
        wifi_ap_record_t ap_info;
        if (esp_wifi_sta_get_ap_info(&ap_info) == ESP_OK) {
            s_is_5ghz = (ap_info.primary > 14);
            ESP_LOGI(TAG, "Connected to SSID: %s, Channel: %d (%s), RSSI: %d dBm",
                     ap_info.ssid, ap_info.primary,
                     s_is_5ghz ? "5.0 GHz (Wi-Fi 6)" : "2.4 GHz", ap_info.rssi);
        }

        xEventGroupSetBits(s_wifi_event_group, WIFI_CONNECTED_BIT);
    }
}

esp_err_t wifi_manager_init(void)
{
    s_wifi_event_group = xEventGroupCreate();
    if (s_wifi_event_group == NULL) return ESP_ERR_NO_MEM;

    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    s_sta_netif = esp_netif_create_default_wifi_sta();
    if (s_sta_netif == NULL) return ESP_ERR_NO_MEM;

    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&cfg));

    esp_event_handler_instance_t instance_any_id;
    esp_event_handler_instance_t instance_got_ip;
    ESP_ERROR_CHECK(esp_event_handler_instance_register(WIFI_EVENT,
                                                        ESP_EVENT_ANY_ID,
                                                        &wifi_event_handler,
                                                        NULL,
                                                        &instance_any_id));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(IP_EVENT,
                                                        IP_EVENT_STA_GOT_IP,
                                                        &wifi_event_handler,
                                                        NULL,
                                                        &instance_got_ip));

    if (s_reconnect_timer == NULL) {
        const esp_timer_create_args_t timer_args = {
            .callback = &wifi_reconnect_timer_cb,
            .name = "wifi_reconnect"
        };
        ESP_ERROR_CHECK(esp_timer_create(&timer_args, &s_reconnect_timer));
    }

    const sortix_sys_config_t *sys_cfg = nvs_config_get();
    wifi_config_t wifi_config = {0};
    strncpy((char *)wifi_config.sta.ssid, sys_cfg->wifi_ssid, sizeof(wifi_config.sta.ssid));
    strncpy((char *)wifi_config.sta.password, sys_cfg->wifi_pass, sizeof(wifi_config.sta.password));
    wifi_config.sta.scan_method = WIFI_ALL_CHANNEL_SCAN;
    wifi_config.sta.sort_method = WIFI_CONNECT_AP_BY_SIGNAL;
    wifi_config.sta.failure_retry_cnt = 5;
    wifi_config.sta.threshold.authmode = WIFI_AUTH_WPA2_PSK;
    if (sys_cfg->wifi_pass[0] == '\0') {
        wifi_config.sta.threshold.authmode = WIFI_AUTH_OPEN;
    }

    ESP_LOGI(TAG, "Configured Wi-Fi Station target SSID: '%s'", sys_cfg->wifi_ssid);
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA, &wifi_config));
    ESP_ERROR_CHECK(esp_wifi_start());
    ESP_ERROR_CHECK(esp_wifi_set_ps(WIFI_PS_NONE)); // Tắt ngủ modem để giữ MQTT/HTTP ổn định trên Hotspot

    return ESP_OK;
}

bool wifi_manager_is_connected(void)
{
    return s_is_connected;
}

int8_t wifi_manager_get_rssi(void)
{
    if (!s_is_connected) return -100;
    wifi_ap_record_t ap_info;
    if (esp_wifi_sta_get_ap_info(&ap_info) == ESP_OK) {
        return ap_info.rssi;
    }
    return -100;
}

void wifi_manager_get_ip_str(char *buffer, size_t max_len)
{
    if (buffer == NULL || max_len == 0) return;
    strncpy(buffer, s_ip_address, max_len - 1);
    buffer[max_len - 1] = '\0';
}

const char *wifi_manager_get_band_str(void)
{
    return s_is_5ghz ? "5.0 GHz (Wi-Fi 6)" : "2.4 GHz";
}

esp_err_t wifi_manager_start_softap(void)
{
    ESP_LOGI(TAG, "SoftAP mode is disabled (System is configured for Station STA Hotspot only)");
    return ESP_OK;
}
