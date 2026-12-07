import { DEFAULT_MQTT_TOPICS } from "@shared/constants";
import mqtt from "mqtt";

declare global {
  // eslint-disable-next-line no-var
  var __sortixControlMqttClient: mqtt.MqttClient | undefined;
  // eslint-disable-next-line no-var
  var __sortixControlMqttBroker: string | undefined;
  // eslint-disable-next-line no-var
  var __sortixControlConnectingPromise: Promise<mqtt.MqttClient> | undefined;
}

export class ControlMqttConfigError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function getControlMqttClient(
  brokerUrl: string,
  username?: string,
  password?: string
): Promise<mqtt.MqttClient> {
  const existing = globalThis.__sortixControlMqttClient;
  if (existing && globalThis.__sortixControlMqttBroker === brokerUrl && existing.connected) {
    return existing;
  }

  if (globalThis.__sortixControlConnectingPromise) {
    try {
      const client = await globalThis.__sortixControlConnectingPromise;
      if (client.connected) return client;
    } catch {
      // Thử kết nối lại bên dưới nếu promise trước đó bị lỗi
    }
  }

  if (existing) {
    try {
      existing.end(true);
    } catch {}
    globalThis.__sortixControlMqttClient = undefined;
  }

  globalThis.__sortixControlConnectingPromise = new Promise<mqtt.MqttClient>((resolve, reject) => {
    const client = mqtt.connect(brokerUrl, {
      clientId: `next_control_pub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      connectTimeout: 5000,
      keepalive: 60,
      reconnectPeriod: 2000,
      clean: true,
      ...(username ? { username, password } : {}),
    });

    const timer = setTimeout(() => {
      try {
        client.end(true);
      } catch {}
      globalThis.__sortixControlConnectingPromise = undefined;
      reject(new Error("Timeout kết nối tới MQTT Broker khi gửi lệnh điều khiển"));
    }, 5000);

    client.on("connect", () => {
      clearTimeout(timer);
      globalThis.__sortixControlMqttClient = client;
      globalThis.__sortixControlMqttBroker = brokerUrl;
      globalThis.__sortixControlConnectingPromise = undefined;
      resolve(client);
    });

    client.on("error", (err) => {
      clearTimeout(timer);
      globalThis.__sortixControlConnectingPromise = undefined;
      console.warn("[Control Route MQTT Error]:", err.message);
    });

    client.on("close", () => {
      // Tự động kết nối lại ngầm theo reconnectPeriod
    });
  });

  return globalThis.__sortixControlConnectingPromise;
}

export async function publishControlCommandServer(params: {
  command: string;
  value?: number | null;
  senderId: string;
  senderRole: string;
}): Promise<void> {
  const controlSecret = process.env.SORTIX_CONTROL_SECRET || process.env.MQTT_CONTROL_SECRET;
  if (!controlSecret || controlSecret.length < 16) {
    throw new ControlMqttConfigError(
      "Lỗi cấu hình: SORTIX_CONTROL_SECRET / MQTT_CONTROL_SECRET phải dài ít nhất 16 ký tự.",
      500
    );
  }

  const brokerUrl = process.env.MQTT_BROKER_URL?.trim() || "";
  if (
    !brokerUrl.startsWith("mqtts://") &&
    !brokerUrl.startsWith("wss://") &&
    !brokerUrl.startsWith("mqtt://") &&
    !brokerUrl.startsWith("ws://")
  ) {
    throw new ControlMqttConfigError(
      "Lỗi cấu hình: MQTT_BROKER_URL không hợp lệ (cần mqtt://, mqtts://, ws:// hoặc wss://).",
      500
    );
  }

  const mqttUsername = process.env.MQTT_USERNAME?.trim() || "";
  const mqttPassword = process.env.MQTT_PASSWORD || "";
  if ((mqttUsername === "") !== (mqttPassword === "")) {
    throw new ControlMqttConfigError(
      "Lỗi cấu hình: cần đặt đồng thời MQTT_USERNAME và MQTT_PASSWORD.",
      500
    );
  }

  const topic = process.env.MQTT_TOPIC_CONTROL || DEFAULT_MQTT_TOPICS.CONTROL || "sorter/sorter_01/control";
  const payload = JSON.stringify({
    command: params.command,
    value: params.value ?? null,
    timestamp: new Date().toISOString(),
    auth_token: controlSecret,
    sender_id: params.senderId,
    sender_role: params.senderRole,
  });

  const client = await getControlMqttClient(
    brokerUrl,
    mqttUsername || undefined,
    mqttPassword || undefined
  );

  await new Promise<void>((resolve, reject) => {
    client.publish(topic, payload, { qos: 1 }, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}
